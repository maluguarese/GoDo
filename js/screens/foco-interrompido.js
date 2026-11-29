/*
 * Tela 10 — Foco interrompido (modal sobre a sessão em andamento).
 *
 * Uma página web no iPhone não consegue detectar o uso de outros aplicativos.
 * O modal abre por um mecanismo explícito: a pessoa saiu da página do GoDo com o alerta
 * ligado (evento visibilitychange do navegador). O botão de simulação foi removido a pedido
 * da usuária. Som, vibração e notificação do sistema ficam em js/alerts.js.
 */
window.GoDo = window.GoDo || {};
GoDo.screens = GoDo.screens || {};

GoDo.screens.interrupted = {
  open(options) {
    const ui = GoDo.ui;
    const graceSeconds = GoDo.xp.RULES.interruptGraceSeconds;
    const settings = GoDo.state.getSettings();
    const sound = settings.alertSound && settings.volume > 0;
    const vibration = settings.vibration && GoDo.alerts.canVibrate();

    const dialog = ui.openDialog({
      solid: true,
      role: 'alertdialog',
      labelledBy: 'interrupt-title',
      describedBy: 'interrupt-text interrupt-note',
      initialFocus: '[data-action="resume"]',
      onEscape: options.onResume,
      html:
        '<div class="interrupt__icon" aria-hidden="true">' +
          ui.ring({ size: 56, stroke: 4, fraction: 0.85, variant: 'ring--brown' }) +
          '<span class="interrupt__icon-mark">!</span>' +
        '</div>' +
        '<h2 class="modal__title" id="interrupt-title">Foco interrompido!</h2>' +
        '<p class="modal__text" id="interrupt-text">' +
          'Você saiu do GoDo durante a sessão. Volte agora para manter o foco.' +
        '</p>' +
        '<div class="dial interrupt__dial" role="timer" aria-label="Segundos para voltar ao foco">' +
          ui.ring({ size: 130, stroke: 13, fraction: 1 }) +
          '<div class="dial__center"><span class="dial__number" data-seconds>' + graceSeconds + '</span>' +
          '<span class="dial__unit">segundos</span></div>' +
        '</div>' +
        '<p class="interrupt__note" id="interrupt-note">Se não voltar em ' + graceSeconds +
          ' segundos, a sessão será encerrada e você perderá 50% do XP desta sessão.</p>' +
        (sound
          ? '<p class="interrupt__sound">' + ui.icon('volume', 'icon--xs') + 'Alerta sonoro' + (vibration ? ' e vibração' : '') + ' ativados</p>'
          : '') +
        '<div class="modal__actions">' +
          '<button type="button" class="btn btn--primary" data-action="resume">' + ui.icon('play', 'icon--sm') + 'Voltar ao foco</button>' +
        '</div>'
    });

    const secondsEl = dialog.el.querySelector('[data-seconds]');
    const ringSvg = dialog.el.querySelector('.interrupt__dial svg');
    dialog.el.querySelector('[data-action="resume"]').addEventListener('click', options.onResume);

    return {
      close: dialog.close,
      update(snap) {
        const seconds = String(Math.ceil(snap.interruptRemainingMs / 1000));
        if (secondsEl.textContent !== seconds) secondsEl.textContent = seconds;
        ui.setRing(ringSvg, snap.interruptRemainingMs / snap.graceMs);
        // Últimos 5 s: anel pulsa junto com o tique sonoro
        dialog.el.classList.toggle('is-urgent', Number(seconds) <= 5);
      }
    };
  }
};
