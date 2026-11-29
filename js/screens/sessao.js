/*
 * Tela 9 — Sessão em andamento
 *
 * Correção do teste de usabilidade (P2 e P5, severidade 3):
 * "Encerrar sessão" agora sempre termina como sessão ENCERRADA, com XP proporcional
 * ao tempo focado e sem bônus. Enquanto a confirmação está aberta o cronômetro congela,
 * então a sessão não pode ser concluída sozinha "por trás" do modal.
 */
window.GoDo = window.GoDo || {};
GoDo.screens = GoDo.screens || {};

GoDo.screens.session = {
  id: 'session',
  title: 'Sessão em andamento',
  theme: 'cream',
  tab: null,
  auth: true,

  redirect() {
    return GoDo.state.activeSession() ? null : '/nova-sessao';
  },

  render(section) {
    const ui = GoDo.ui;
    const state = GoDo.state;
    const session = state.activeSession();
    const activityLabel = session.activityLabel || state.activityLabel(session.activity);
    const settings = state.getSettings();
    const SKIP_TO_SECONDS = 10; // atalho para apresentações e gravações de teste

    const alertInfo = session.alertEnabled
      ? '<p class="session__hint">' + ui.icon(settings.alertSound ? 'volume' : 'volumeOff', 'icon--xs') +
          (settings.alertSound ? 'Se sair do GoDo, um alerta sonoro avisa você.' : 'Alerta de uso ligado, sem som.') + '</p>'
      : '<p class="session__hint">' + ui.icon('bellOff', 'icon--xs') + 'Alerta de uso do celular desligado nesta sessão.</p>';

    section.innerHTML =
      '<div class="screen__body session">' +
        '<h1 class="visually-hidden">Sessão em andamento</h1>' +
        '<p class="session__status"><span class="status-dot" aria-hidden="true"></span>' +
          'Foco ativo · ' + ui.esc(activityLabel) + '</p>' +
        '<div class="dial session__dial" role="timer" aria-label="Tempo restante da sessão">' +
          ui.ring({ size: 260, stroke: 22, fraction: 1 }) +
          '<div class="dial__center"><span class="dial__number" data-time></span>' +
          '<span class="dial__unit">restantes</span></div>' +
        '</div>' +
        '<p class="session__xp"><span data-xp></span><span class="visually-hidden"> ganhos até agora</span></p>' +
        alertInfo +
      '</div>' +
      '<div class="screen__actions">' +
        '<button type="button" class="btn btn--outline" data-action="end">' + ui.icon('stop', 'icon--sm') + 'Encerrar sessão</button>' +
        (settings.demoShortcuts
          ? '<button type="button" class="btn btn--ghost" data-action="skip">' + ui.icon('fastForward', 'icon--sm') +
            'Pular para os últimos ' + SKIP_TO_SECONDS + ' s <span class="btn__tag">demonstração</span></button>'
          : '') +
      '</div>';

    const timeEl = section.querySelector('[data-time]');
    const xpEl = section.querySelector('[data-xp]');
    const ringSvg = section.querySelector('.session__dial svg');
    const skipButton = section.querySelector('[data-action="skip"]');
    let interruptDialog = null;
    let confirmDialog = null;

    function resume() {
      state.resumeSession(Date.now());
      GoDo.timer.tickNow();
      update(Date.now());
    }

    function update(now) {
      const current = state.activeSession();
      if (!current) return; // sessão terminou neste tique; o app já está navegando
      const snap = GoDo.timer.snapshot(current, now);

      const clock = ui.formatClock(snap.remainingMs);
      if (timeEl.textContent !== clock) timeEl.textContent = clock;
      ui.setRing(ringSvg, snap.remainingMs / snap.totalMs);
      if (skipButton) {
        const canSkip = snap.remainingMs > SKIP_TO_SECONDS * 1000 && !snap.held;
        if (skipButton.hidden === canSkip) skipButton.hidden = !canSkip;
      }
      const xp = '+' + ui.formatNumber(GoDo.xp.xpForElapsed(snap.elapsedMs)) + ' XP';
      if (xpEl.textContent !== xp) xpEl.textContent = xp;

      if (snap.interrupted && !interruptDialog) {
        if (confirmDialog) closeConfirm(false);
        interruptDialog = GoDo.screens.interrupted.open({ onResume: resume });
      } else if (!snap.interrupted && interruptDialog) {
        interruptDialog.close();
        interruptDialog = null;
      }
      if (interruptDialog) interruptDialog.update(snap);
    }

    if (skipButton) {
      skipButton.addEventListener('click', () => {
        if (state.skipSessionTo(SKIP_TO_SECONDS, Date.now())) update(Date.now());
      });
    }

    // Fecha a confirmação; keep = true volta a contar o tempo ("Continuar focando")
    function closeConfirm(keep) {
      if (!confirmDialog) return;
      confirmDialog.close({ restoreFocus: keep });
      confirmDialog = null;
      if (keep) {
        state.releaseHold(Date.now());
        update(Date.now());
      }
    }

    // Encerrar antes do fim: congela o tempo, mostra o XP proporcional e só então encerra
    section.querySelector('[data-action="end"]').addEventListener('click', () => {
      const current = state.activeSession();
      if (!current || current.interruption) return;
      const now = Date.now();
      state.holdSession(now);
      const snap = GoDo.timer.snapshot(state.activeSession(), now);
      const xpNow = GoDo.xp.sessionResult(snap.elapsedMs, 'ended').credited;
      const focused = ui.formatMinutes(snap.elapsedMs);
      const xpText = xpNow > 0
        ? 'Você focou <strong>' + focused + '</strong> e vai receber <strong>+' + ui.formatNumber(xpNow) + ' XP</strong> por esse tempo.'
        : 'Você ainda não completou um minuto de foco, então esta sessão <strong>não vai render XP</strong>.';

      confirmDialog = ui.openDialog({
        labelledBy: 'end-title',
        describedBy: 'end-text end-note',
        initialFocus: '[data-action="keep"]',
        onEscape: () => closeConfirm(true),
        onBackdrop: () => closeConfirm(true),
        html:
          '<span class="modal__icon" aria-hidden="true">' + ui.icon('pause') + '</span>' +
          '<h2 class="modal__title" id="end-title">Encerrar sessão agora?</h2>' +
          '<p class="modal__text" id="end-text">' + xpText + '</p>' +
          '<p class="modal__note" id="end-note">Sessões encerradas antes do fim não ganham o bônus de conclusão (+' +
            GoDo.xp.RULES.completionBonus + ' XP). O cronômetro fica pausado enquanto você decide.</p>' +
          '<div class="modal__actions">' +
            '<button type="button" class="btn btn--primary" data-action="keep">' + ui.icon('play', 'icon--sm') + 'Continuar focando</button>' +
            '<button type="button" class="btn btn--outline" data-action="confirm-end">Encerrar e receber ' +
              (xpNow > 0 ? '+' + ui.formatNumber(xpNow) + ' XP' : '0 XP') + '</button>' +
          '</div>'
      });
      confirmDialog.el.querySelector('[data-action="keep"]').addEventListener('click', () => closeConfirm(true));
      confirmDialog.el.querySelector('[data-action="confirm-end"]').addEventListener('click', () => {
        closeConfirm(false);
        state.finishSession('ended', Date.now());
        GoDo.alerts.sessionEnd('ended');
        GoDo.router.navigate('/concluida', { replace: true });
      });
    });

    update(Date.now());
    const unsubscribe = GoDo.timer.subscribe(update);
    GoDo.timer.start();

    return () => {
      unsubscribe();
      if (interruptDialog) interruptDialog.close({ restoreFocus: false });
      // Saiu da tela com a confirmação aberta (ex.: botão Voltar): o tempo volta a contar
      if (confirmDialog) closeConfirm(true);
    };
  }
};
