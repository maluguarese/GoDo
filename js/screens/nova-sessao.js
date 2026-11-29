/*
 * Tela 6 — Nova sessão (visual sóbrio, a pedido da usuária)
 * - Tempo: roda que gira com o dedo + um único controle para digitar ou ajustar de 5 em 5
 *   (mínimo 15 min, máximo 4 h).
 * - Atividade: um campo que abre a lista (favoritas com estrela no topo) e, ao lado,
 *   o botão + para criar uma atividade personalizada.
 */
window.GoDo = window.GoDo || {};
GoDo.screens = GoDo.screens || {};

GoDo.screens.newSession = {
  id: 'new-session',
  title: 'Nova sessão',
  theme: 'cream',
  tab: 'iniciar',
  auth: true,

  render(section) {
    const ui = GoDo.ui;
    const V = GoDo.validation;
    const state = GoDo.state;
    const data = GoDo.data;
    const D = data.duration;
    const prefs = state.getSessionPrefs();
    const active = state.activeSession();

    const clampDuration = (v) => Math.min(D.max, Math.max(D.min, Math.round(v)));
    let duration = clampDuration(prefs.durationMin);
    let activityId = prefs.activity;
    let sheet = null;

    // Evita duas sessões simultâneas: com uma sessão ativa, só é possível voltar a ela
    const activeNotice = active
      ? '<div class="notice" role="status"><p class="notice__title">Você já tem uma sessão em andamento.</p>' +
        '<p>Só um cronômetro pode ficar ativo por vez.</p>' +
        '<a class="link-button" href="#/sessao">Voltar à sessão</a></div>'
      : '';

    section.innerHTML =
      '<div class="screen__body new-session">' +
        '<h1 class="page-title">Nova sessão</h1>' +
        activeNotice +
        '<form class="form new-session__form" novalidate>' +
          '<fieldset>' +
            '<legend class="section-label new-session__subtitle">Definir tempo de sessão</legend>' +
            '<div class="dial dial--interactive new-session__dial" data-dial role="slider" tabindex="0" ' +
              'aria-label="Tempo da sessão (gire a roda ou use as setas)" aria-valuemin="' + D.min + '" aria-valuemax="' + D.max + '">' +
              ui.durationDial(188, 18) +
              '<div class="dial__center"><span class="dial__number" data-dial-number></span>' +
              '<span class="dial__unit">minutos</span></div>' +
            '</div>' +
            '<div class="stepper">' +
              '<button type="button" class="stepper__btn" data-step="-1" aria-label="Diminuir 5 minutos">' + ui.icon('minus', 'icon--sm') + '</button>' +
              '<label class="stepper__field"><span class="visually-hidden">Minutos de foco</span>' +
                '<input class="stepper__input" name="durationMin" type="number" inputmode="numeric" ' +
                  'min="' + D.min + '" max="' + D.max + '" step="1">' +
                '<span class="stepper__unit" aria-hidden="true">min</span></label>' +
              '<button type="button" class="stepper__btn" data-step="1" aria-label="Aumentar 5 minutos">' + ui.icon('plus', 'icon--sm') + '</button>' +
            '</div>' +
            '<p class="stepper__help stepper__help--error" role="status" data-duration-help hidden></p>' +
          '</fieldset>' +
          '<fieldset>' +
            '<legend class="section-label new-session__activity-label">Definir atividade da sessão</legend>' +
            '<div class="activity-picker">' +
              '<button type="button" class="select-button" data-action="choose-activity" aria-haspopup="dialog">' +
                '<span class="select-button__value" data-activity-label></span>' + ui.icon('chevronDown', 'icon--sm') +
              '</button>' +
              '<button type="button" class="icon-button icon-button--square" data-action="add-activity" ' +
                'aria-label="Adicionar atividade personalizada">' + ui.icon('plus', 'icon--sm') + '</button>' +
            '</div>' +
          '</fieldset>' +
          '<div class="card setting-card">' +
            '<div><label class="setting-card__title" for="alert-toggle">Alertar uso do celular</label>' +
            '<p class="setting-card__hint" id="alert-hint">Som e vibração se você sair do app. 15 s para voltar antes de perder 50% do XP</p></div>' +
            '<input class="switch" type="checkbox" role="switch" id="alert-toggle" name="alertEnabled" ' +
              'aria-describedby="alert-hint"' + (prefs.alertEnabled ? ' checked' : '') + '>' +
          '</div>' +
          '<div class="screen__actions">' +
            '<button type="submit" class="btn btn--primary"' + (active ? ' disabled' : '') + '>' +
              ui.icon('play', 'icon--sm') + 'Iniciar</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    const form = section.querySelector('form');
    const dial = section.querySelector('[data-dial]');
    const dialSvg = dial.querySelector('svg');
    const dialNumber = section.querySelector('[data-dial-number]');
    const input = form.elements.durationMin;
    const help = section.querySelector('[data-duration-help]');
    const minus = section.querySelector('[data-step="-1"]');
    const plus = section.querySelector('[data-step="1"]');
    const activityButton = section.querySelector('[data-action="choose-activity"]');
    const activityLabel = section.querySelector('[data-activity-label]');

    function savePrefs() {
      state.setSessionPrefs({ durationMin: duration, activity: activityId, alertEnabled: form.elements.alertEnabled.checked });
    }

    /* Tempo -------------------------------------------------------------------- */

    // Aviso só aparece quando um valor digitado é corrigido (sem texto de ajuda fixo)
    function showHelp(message) {
      help.textContent = message || '';
      help.hidden = !message;
    }

    function renderDuration() {
      dialNumber.textContent = duration;
      ui.setDurationDial(dialSvg, duration);
      dial.setAttribute('aria-valuenow', duration);
      dial.setAttribute('aria-valuetext', ui.formatDuration(duration));
      minus.disabled = duration <= D.min;
      plus.disabled = duration >= D.max;
    }

    // keepInput: enquanto a pessoa digita, o campo não é reescrito
    function setDuration(value, keepInput) {
      duration = clampDuration(value);
      if (!keepInput) input.value = duration;
      renderDuration();
      savePrefs();
    }

    // − e + levam ao múltiplo de 5 anterior/seguinte (47 → 45 ou 50)
    section.querySelectorAll('[data-step]').forEach((button) => {
      button.addEventListener('click', () => {
        const dir = Number(button.dataset.step);
        const next = dir > 0
          ? (Math.floor(duration / D.step) + 1) * D.step
          : (Math.ceil(duration / D.step) - 1) * D.step;
        showHelp();
        setDuration(next);
      });
    });

    input.addEventListener('input', () => {
      const typed = parseInt(input.value, 10);
      if (typed >= D.min && typed <= D.max) {
        showHelp();
        setDuration(typed, true);
      }
    });

    // Ao sair do campo, valores fora do limite são corrigidos com aviso
    input.addEventListener('change', () => {
      const typed = parseInt(input.value, 10);
      if (isNaN(typed)) {
        setDuration(duration);
      } else if (typed < D.min) {
        showHelp('O mínimo é ' + D.min + ' minutos. Ajustamos para ' + D.min + '.');
        setDuration(D.min);
      } else if (typed > D.max) {
        showHelp('O máximo é ' + ui.formatDuration(D.max) + ' (' + D.max + ' min). Ajustamos para ' + D.max + '.');
        setDuration(D.max);
      } else {
        setDuration(typed);
      }
    });

    // Enter no campo só confirma o número (não inicia a sessão)
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        input.blur();
      }
    });

    /*
     * Roda giratória: o ângulo do dedo vira minutos (uma volta = 60 min, de 5 em 5).
     * Ao passar pelo topo no sentido horário a roda entra na volta seguinte (até 4 voltas);
     * no sentido anti-horário, volta.
     */
    let dragging = false;
    let lap = 0;
    let lastAngleMin = 0;

    function angleMinutes(event) {
      const rect = dial.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      let angle = Math.atan2(dx, -dy);
      if (angle < 0) angle += 2 * Math.PI;
      return (angle / (2 * Math.PI)) * D.lapMinutes;
    }

    function applyAngle(angleMin) {
      const raw = lap * D.lapMinutes + angleMin;
      setDuration(Math.round(raw / D.step) * D.step);
    }

    dial.addEventListener('pointerdown', (event) => {
      dragging = true;
      dial.setPointerCapture(event.pointerId);
      dial.classList.add('is-dragging');
      lastAngleMin = angleMinutes(event);
      // Começa na volta cujo valor fica mais perto do tempo atual
      let best = 0;
      for (let l = 0; l < D.max / D.lapMinutes; l++) {
        if (Math.abs(l * D.lapMinutes + lastAngleMin - duration) < Math.abs(best * D.lapMinutes + lastAngleMin - duration)) best = l;
      }
      lap = best;
      showHelp();
      applyAngle(lastAngleMin);
    });

    dial.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      const angleMin = angleMinutes(event);
      const quarter = D.lapMinutes / 4;
      if (lastAngleMin > D.lapMinutes - quarter && angleMin < quarter) lap++;
      else if (lastAngleMin < quarter && angleMin > D.lapMinutes - quarter) lap--;
      lap = Math.max(-1, Math.min(D.max / D.lapMinutes, lap));
      lastAngleMin = angleMin;
      applyAngle(angleMin);
    });

    const endDrag = () => {
      dragging = false;
      dial.classList.remove('is-dragging');
    };
    dial.addEventListener('pointerup', endDrag);
    dial.addEventListener('pointercancel', endDrag);

    // Teclado na roda (role="slider")
    dial.addEventListener('keydown', (event) => {
      const moves = { ArrowUp: D.step, ArrowRight: D.step, ArrowDown: -D.step, ArrowLeft: -D.step, PageUp: 15, PageDown: -15 };
      if (event.key in moves) setDuration(duration + moves[event.key]);
      else if (event.key === 'Home') setDuration(D.min);
      else if (event.key === 'End') setDuration(D.max);
      else return;
      event.preventDefault();
      showHelp();
    });

    /* Atividade ------------------------------------------------------------------ */

    function renderActivity() {
      const selected = state.activities().find((a) => a.id === activityId) || state.activities()[0];
      activityId = selected.id;
      activityLabel.textContent = selected.label;
      activityButton.setAttribute('aria-label', 'Atividade: ' + selected.label + '. Toque para trocar');
    }

    function closeSheet(restoreFocus) {
      if (sheet) sheet.close({ restoreFocus: restoreFocus !== false });
      sheet = null;
    }

    function openActivityList() {
      sheet = ui.openDialog({
        sheet: true,
        labelledBy: 'activity-list-title',
        describedBy: 'activity-list-desc',
        initialFocus: '[aria-current="true"]',
        onEscape: () => closeSheet(),
        onBackdrop: () => closeSheet(),
        html:
          '<div class="sheet__header"><h2 class="modal__title" id="activity-list-title">Atividade da sessão</h2>' +
            '<button type="button" class="icon-button icon-button--soft" data-action="close" aria-label="Fechar">' +
            ui.icon('close', 'icon--sm') + '</button></div>' +
          '<p class="modal__text" id="activity-list-desc">Toque na estrela para fixar uma atividade no topo da lista.</p>' +
          '<ul class="activity-list" role="list" data-list></ul>' +
          '<button type="button" class="link-button activity-list__add" data-action="new">' + ui.icon('plus', 'icon--sm') +
            'Nova atividade</button>'
      });
      const list = sheet.el.querySelector('[data-list]');

      function renderList(focusSelector) {
        list.innerHTML = state.activities().map((a) => {
          const selected = a.id === activityId;
          const label = ui.esc(a.label);
          return '<li class="activity-row' + (selected ? ' activity-row--selected' : '') + '">' +
            '<button type="button" class="activity-row__select" data-select="' + ui.esc(a.id) + '"' + (selected ? ' aria-current="true"' : '') + '>' +
              '<span class="activity-row__check" aria-hidden="true">' + (selected ? ui.icon('check', 'icon--sm') : '') + '</span>' +
              '<span class="activity-row__label">' + label + '</span>' +
              (selected ? '<span class="visually-hidden"> (selecionada)</span>' : '') +
            '</button>' +
            (a.custom
              ? '<button type="button" class="activity-row__icon" data-remove="' + ui.esc(a.id) + '" aria-label="Remover ' + label + '">' +
                ui.icon('trash', 'icon--sm') + '</button>'
              : '') +
            '<button type="button" class="activity-row__icon activity-row__star" data-star="' + ui.esc(a.id) + '" ' +
              'aria-pressed="' + a.favorite + '" aria-label="Fixar ' + label + ' no topo">' +
              ui.icon(a.favorite ? 'starFilled' : 'star', 'icon--sm') + '</button>' +
          '</li>';
        }).join('');
        if (focusSelector) {
          const target = list.querySelector(focusSelector);
          if (target) target.focus();
        }
      }

      sheet.el.addEventListener('click', (event) => {
        const target = event.target.closest('button');
        if (!target) return;
        if (target.dataset.action === 'close') closeSheet();
        else if (target.dataset.action === 'new') {
          closeSheet(false);
          openAddActivity();
        } else if (target.dataset.select) {
          activityId = target.dataset.select;
          renderActivity();
          savePrefs();
          closeSheet();
        } else if (target.dataset.star) {
          const pinned = state.toggleFavoriteActivity(target.dataset.star);
          renderList('[data-star="' + target.dataset.star + '"]');
          ui.toast(pinned ? 'Fixada no topo da lista.' : 'Removida do topo da lista.');
        } else if (target.dataset.remove) {
          const id = target.dataset.remove;
          const label = state.activityLabel(id);
          state.removeCustomActivity(id);
          if (activityId === id) activityId = data.sessionDefaults.activity;
          renderActivity();
          savePrefs();
          renderList('[aria-current="true"]');
          ui.toast('Atividade “' + label + '” removida.');
        }
      });

      renderList();
      const current = list.querySelector('[aria-current="true"]');
      if (current) current.focus();
    }

    function openAddActivity() {
      sheet = ui.openDialog({
        sheet: true,
        labelledBy: 'activity-title',
        describedBy: 'activity-desc',
        initialFocus: '#activity-name',
        onEscape: () => closeSheet(),
        onBackdrop: () => closeSheet(),
        html:
          '<div class="sheet__header"><h2 class="modal__title" id="activity-title">Nova atividade</h2>' +
            '<button type="button" class="icon-button icon-button--soft" data-action="close" aria-label="Fechar">' +
            ui.icon('close', 'icon--sm') + '</button></div>' +
          '<p class="modal__text" id="activity-desc">Dê um nome para o que você vai focar: idioma, instrumento, treino, projeto…</p>' +
          '<form class="form stack--gap-3" novalidate>' +
            '<div class="field">' +
              '<label class="field__label" for="activity-name">Nome da atividade</label>' +
              '<input class="field__input" id="activity-name" name="label" type="text" maxlength="20" autocomplete="off" ' +
                'placeholder="Ex.: Inglês" aria-describedby="activity-name-error" required>' +
              '<p class="field__error" id="activity-name-error" hidden></p>' +
            '</div>' +
            '<div class="modal__actions"><button type="submit" class="btn btn--primary">' +
              ui.icon('plus', 'icon--sm') + 'Adicionar atividade</button></div>' +
          '</form>'
      });
      const sheetForm = sheet.el.querySelector('form');
      const rules = { label: (value) => (value.trim().length < 2 ? 'Use de 2 a 20 caracteres no nome da atividade.' : '') };
      V.bindFieldStates(sheetForm, rules);
      sheet.el.querySelector('[data-action="close"]').addEventListener('click', () => closeSheet());
      sheetForm.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!V.validate(sheetForm, rules)) return;
        const result = state.addCustomActivity(sheetForm.elements.label.value);
        if (!result.ok) {
          V.setFieldError(sheetForm.elements.label, result.message);
          sheetForm.elements.label.focus();
          return;
        }
        closeSheet(false);
        activityId = result.activity.id;
        renderActivity();
        savePrefs();
        activityButton.focus();
        ui.toast('Atividade “' + result.activity.label + '” criada e selecionada.', { icon: 'check' });
      });
    }

    activityButton.addEventListener('click', openActivityList);
    section.querySelector('[data-action="add-activity"]').addEventListener('click', openAddActivity);
    form.elements.alertEnabled.addEventListener('change', savePrefs);

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (state.activeSession()) {
        GoDo.router.navigate('/sessao');
        return;
      }
      state.startSession({ durationMin: duration, activity: activityId, alertEnabled: form.elements.alertEnabled.checked });
      GoDo.timer.start();
      GoDo.router.navigate('/sessao');
    });

    input.value = duration;
    renderDuration();
    renderActivity();
    showHelp();

    return () => closeSheet(false);
  }
};
