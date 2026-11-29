/*
 * Configurações (aberta pela engrenagem do Meu perfil e pelo menu "Configurações").
 * Antes era só um aviso de "função demonstrativa"; agora tudo aqui funciona e é salvo
 * neste navegador:
 *  - Perfil: apelido e foto.
 *  - Sessão de foco: duração, atividade e alerta padrão da Nova sessão.
 *  - Alerta de foco interrompido: som, volume, vibração e notificação do sistema (pedido do P3).
 *  - Sons, avisos no app, acessibilidade, apresentação/testes, ajuda e conta.
 */
window.GoDo = window.GoDo || {};
GoDo.screens = GoDo.screens || {};

GoDo.screens.settings = {
  id: 'settings',
  title: 'Configurações',
  theme: 'cream',
  tab: 'perfil',
  auth: true,

  render(section) {
    const ui = GoDo.ui;
    const state = GoDo.state;
    const alerts = GoDo.alerts;
    const data = GoDo.data;
    const D = data.duration;
    let dialog = null;

    /* Peças de interface ---------------------------------------------------- */

    function group(id, title, rows, note) {
      return '<section class="settings-group" aria-labelledby="' + id + '">' +
        '<h2 class="settings-group__title" id="' + id + '">' + title + '</h2>' +
        '<ul class="card settings-list" role="list">' + rows.join('') + '</ul>' +
        (note ? '<p class="settings-group__note">' + note + '</p>' : '') +
      '</section>';
    }

    function row(options) {
      const hintId = options.id + '-hint';
      return '<li class="setting-row' + (options.stacked ? ' setting-row--stacked' : '') + (options.wide ? ' setting-row--wide' : '') + '"' +
          (options.rowAttr ? ' ' + options.rowAttr : '') + '>' +
        '<span class="setting-row__icon' + (options.tone ? ' setting-row__icon--' + options.tone : '') + '" aria-hidden="true">' +
          ui.icon(options.icon, 'icon--sm') + '</span>' +
        '<div class="setting-row__text">' +
          '<label class="setting-row__title" for="' + options.id + '">' + options.title + '</label>' +
          (options.hint ? '<p class="setting-row__hint" id="' + hintId + '" data-hint-for="' + options.id + '">' + options.hint + '</p>' : '') +
        '</div>' +
        '<div class="setting-row__control">' + options.control + '</div>' +
      '</li>';
    }

    function toggle(id, name, checked, disabled) {
      return '<input class="switch" type="checkbox" role="switch" id="' + id + '" data-setting="' + name + '"' +
        ' aria-describedby="' + id + '-hint"' + (checked ? ' checked' : '') + (disabled ? ' disabled' : '') + '>';
    }

    // Botão de linha inteira (Ajuda, Conta)
    function actionRow(options) {
      return '<li class="setting-row setting-row--action">' +
        '<button type="button" class="setting-action' + (options.danger ? ' setting-action--danger' : '') + '" data-action="' + options.action + '">' +
          '<span class="setting-row__icon' + (options.tone ? ' setting-row__icon--' + options.tone : '') + '" aria-hidden="true">' +
            ui.icon(options.icon, 'icon--sm') + '</span>' +
          '<span class="setting-action__text"><span class="setting-row__title">' + options.title + '</span>' +
            (options.hint ? '<span class="setting-row__hint">' + options.hint + '</span>' : '') + '</span>' +
          (options.chevron === false ? '' : ui.icon('chevronRight', 'icon--sm setting-action__chevron')) +
        '</button></li>';
    }

    /* Desenho da tela ------------------------------------------------------- */

    function draw() {
      const user = state.currentUser();
      const settings = state.getSettings();
      const prefs = state.getSessionPrefs();
      const isDemo = state.isDemo();
      const vibrationOk = alerts.canVibrate();
      const notifSupport = alerts.notificationsSupported();
      const permission = alerts.notificationPermission();

      const notifHint = !notifSupport
        ? 'Este navegador não mostra notificações de páginas.'
        : permission === 'denied'
          ? 'Bloqueada no navegador. Libere nas configurações do site para usar.'
          : 'Avisa mesmo com você em outro app. O navegador pede permissão.';

      const activityOptions = state.activities().map((a) =>
        '<option value="' + ui.esc(a.id) + '"' + (a.id === prefs.activity ? ' selected' : '') + '>' + ui.esc(a.label) + '</option>'
      ).join('');

      section.innerHTML =
        '<div class="screen__body settings">' +
          '<header class="back-header">' +
            '<button type="button" class="icon-button icon-button--soft back-button" data-action="back" aria-label="Voltar">' +
              ui.icon('chevronLeft', 'icon--sm') + '</button>' +
            '<h1 class="page-title">Configurações</h1>' +
          '</header>' +

          // Perfil
          '<section class="card settings-profile" aria-label="Seu perfil">' +
            ui.avatar({ name: user.nickname, photo: user.photo, size: 'xl', tone: 'primary' }) +
            '<div class="settings-profile__text">' +
              '<p class="settings-profile__name">' + ui.esc(user.nickname) + '</p>' +
              '<p class="settings-profile__email">' + ui.esc(user.email) + '</p>' +
              (isDemo ? '<span class="badge">' + ui.icon('sparkles', 'icon--xs') + 'Demonstração</span>' : '') +
            '</div>' +
            '<button type="button" class="btn btn--soft" data-action="edit-profile">' + ui.icon('edit', 'icon--sm') + 'Editar</button>' +
          '</section>' +

          group('set-session', 'Sessão de foco', [
            row({ id: 'set-duration', icon: 'timer', title: 'Duração padrão', wide: true,
              hint: 'Tempo que já vem marcado na Nova sessão.',
              control: '<div class="mini-stepper" role="group" aria-label="Duração padrão">' +
                '<button type="button" class="mini-stepper__btn" data-duration-step="-1" aria-label="Diminuir 5 minutos"' + (prefs.durationMin <= D.min ? ' disabled' : '') + '>' + ui.icon('minus', 'icon--xs') + '</button>' +
                '<output class="mini-stepper__value" id="set-duration" aria-live="polite">' + prefs.durationMin + ' min</output>' +
                '<button type="button" class="mini-stepper__btn" data-duration-step="1" aria-label="Aumentar 5 minutos"' + (prefs.durationMin >= D.max ? ' disabled' : '') + '>' + ui.icon('plus', 'icon--xs') + '</button>' +
              '</div>' }),
            row({ id: 'set-activity', icon: 'star', title: 'Atividade padrão', wide: true,
              hint: 'Crie atividades novas na tela Nova sessão.',
              control: '<span class="select-wrap"><select class="select" id="set-activity" aria-describedby="set-activity-hint">' +
                activityOptions + '</select>' + ui.icon('chevronDown', 'icon--xs') + '</span>' }),
            row({ id: 'set-alert-default', icon: 'bell', title: 'Alertar uso do celular',
              hint: 'Já vem ligado em toda nova sessão.',
              control: '<input class="switch" type="checkbox" role="switch" id="set-alert-default" data-pref="alertEnabled"' +
                ' aria-describedby="set-alert-default-hint"' + (prefs.alertEnabled ? ' checked' : '') + '>' })
          ]) +

          group('set-alert', 'Alerta de foco interrompido', [
            row({ id: 'set-sound', icon: settings.alertSound ? 'volume' : 'volumeOff', title: 'Som do alerta',
              hint: 'Toca quando você sai do GoDo durante a sessão e nos últimos 5 s da contagem.',
              control: toggle('set-sound', 'alertSound', settings.alertSound) }),
            row({ id: 'set-volume', icon: 'volume', title: 'Volume', stacked: true,
              hint: settings.alertSound ? 'Ajuste e solte para ouvir.' : 'Ligue o som do alerta para ajustar.',
              rowAttr: settings.alertSound ? '' : 'data-disabled',
              control: '<div class="range-field">' +
                '<input class="range" type="range" id="set-volume" min="0" max="100" step="5" value="' + settings.volume + '"' +
                  ' aria-describedby="set-volume-hint" aria-valuetext="' + settings.volume + '%"' + (settings.alertSound ? '' : ' disabled') +
                  ' style="--range-fill:' + settings.volume + '%">' +
                '<output class="range-field__value" for="set-volume" data-volume-out>' + settings.volume + '%</output></div>' }),
            row({ id: 'set-vibration', icon: 'vibrate', title: 'Vibração',
              hint: vibrationOk ? 'Vibra junto com o som.' : 'O navegador deste aparelho não permite vibrar (iPhone não permite).',
              control: toggle('set-vibration', 'vibration', settings.vibration && vibrationOk, !vibrationOk) }),
            row({ id: 'set-system-notif', icon: 'bell', title: 'Notificação do sistema',
              hint: notifHint,
              control: toggle('set-system-notif', 'systemNotification',
                settings.systemNotification && permission === 'granted', !notifSupport || permission === 'denied') })
          ]) +
          '<div class="settings-test">' +
            '<button type="button" class="btn btn--soft btn--block" data-action="test-alert">' + ui.icon('volume', 'icon--sm') + 'Testar alerta</button>' +
            '<p class="settings-test__status" data-test-status role="status"></p>' +
          '</div>' +

          group('set-sounds', 'Sons do app', [
            row({ id: 'set-completion', icon: 'sparkles', title: 'Som ao terminar a sessão',
              hint: 'Comemoração ao concluir e um tom neutro ao encerrar antes.',
              control: toggle('set-completion', 'completionSound', settings.completionSound) })
          ]) +

          group('set-notif', 'Avisos no app', [
            row({ id: 'set-n-likes', icon: 'heart', tone: 'coral', title: 'Curtidas', hint: 'Quando alguém curte sua sessão.',
              control: toggle('set-n-likes', 'notif.likes', settings.notif.likes) }),
            row({ id: 'set-n-ranking', icon: 'trophy', tone: 'yellow', title: 'Ranking', hint: 'Quando você passa alguém ou é ultrapassado.',
              control: toggle('set-n-ranking', 'notif.ranking', settings.notif.ranking) }),
            row({ id: 'set-n-streak', icon: 'flame', title: 'Lembrete de ofensiva', hint: 'Um lembrete por dia se você ainda não focou.',
              control: toggle('set-n-streak', 'notif.streak', settings.notif.streak) }),
            row({ id: 'set-n-level', icon: 'starFilled', tone: 'yellow', title: 'Nível', hint: 'Quando sobe de nível ou está perto.',
              control: toggle('set-n-level', 'notif.level', settings.notif.level) }),
            row({ id: 'set-n-friends', icon: 'users', tone: 'brown', title: 'Atividade dos amigos', hint: 'Quando um amigo compartilha uma sessão.',
              control: toggle('set-n-friends', 'notif.friends', settings.notif.friends) })
          ], 'Avisos desligados somem do sino e não aparecem mais.') +

          group('set-a11y', 'Acessibilidade', [
            row({ id: 'set-motion', icon: 'motion', tone: 'brown', title: 'Reduzir animações',
              hint: 'Sem confete, balanço e transições de movimento.',
              control: toggle('set-motion', 'reduceMotion', settings.reduceMotion) }),
            row({ id: 'set-text', icon: 'text', tone: 'brown', title: 'Texto maior',
              hint: 'Aumenta o tamanho de todos os textos do app.',
              control: toggle('set-text', 'largeText', settings.largeText) })
          ]) +

          group('set-demo', 'Apresentação e testes', [
            row({ id: 'set-skip', icon: 'fastForward', tone: 'brown', title: 'Atalho “Pular para os últimos 10 s”',
              hint: 'Mostra o atalho na sessão para não esperar o tempo real nas gravações.',
              control: toggle('set-skip', 'demoShortcuts', settings.demoShortcuts) }),
            actionRow({ action: 'reset-demo', icon: 'refresh', tone: 'brown', title: 'Restaurar conta de demonstração',
              hint: 'Volta o João ao estado inicial: mesmo XP, histórico e feed em todos os testes.' })
          ]) +

          group('set-help', 'Ajuda', [
            actionRow({ action: 'how', icon: 'help', title: 'Como funciona o GoDo', hint: 'XP, bônus, alerta e ofensiva.' }),
            actionRow({ action: 'about', icon: 'info', title: 'Sobre o GoDo', hint: 'Versão, disciplina e equipe.' })
          ]) +

          group('set-account', 'Conta', [
            actionRow({ action: 'logout', icon: 'logout', tone: 'brown', title: 'Sair da conta', chevron: false })
          ].concat(isDemo ? [] : [
            actionRow({ action: 'delete-account', icon: 'trash', tone: 'danger', title: 'Excluir minha conta', danger: true,
              hint: 'Apaga a conta, as sessões e as publicações deste navegador.', chevron: false })
          ])) +
          '<p class="visually-hidden" role="status" data-saved></p>' +
        '</div>';
    }

    /* Ações ------------------------------------------------------------------ */

    const announce = (text) => {
      const el = section.querySelector('[data-saved]');
      if (el) el.textContent = text;
    };

    function closeDialog(restore) {
      if (dialog) dialog.close({ restoreFocus: restore !== false });
      dialog = null;
    }

    function redraw(focusSelector) {
      const y = window.scrollY;
      draw();
      section.classList.remove('screen--enter');
      window.scrollTo(0, y);
      if (focusSelector) {
        const el = section.querySelector(focusSelector);
        if (el) el.focus({ preventScroll: true });
      }
    }

    function setSetting(path, value) {
      if (path.indexOf('notif.') === 0) {
        const notif = {};
        notif[path.slice(6)] = value;
        state.updateSettings({ notif: notif });
      } else {
        const patch = {};
        patch[path] = value;
        state.updateSettings(patch);
      }
    }

    section.addEventListener('change', (event) => {
      const input = event.target;

      if (input.dataset.setting === 'systemNotification') {
        if (!input.checked) {
          setSetting('systemNotification', false);
          announce('Notificação do sistema desligada.');
          return;
        }
        // Pede permissão no momento do toque (exigência dos navegadores)
        alerts.requestNotificationPermission().then((result) => {
          const granted = result === 'granted';
          setSetting('systemNotification', granted);
          redraw('#set-system-notif');
          ui.toast(granted ? 'Pronto! O GoDo vai avisar mesmo com você em outro app.'
            : 'O navegador não liberou as notificações. O som e a vibração continuam funcionando.');
        });
        return;
      }

      if (input.dataset.setting) {
        setSetting(input.dataset.setting, input.checked);
        announce('Configuração salva.');
        // Ao ligar o som de fim de sessão, toca uma amostra
        if (input.dataset.setting === 'completionSound' && input.checked) alerts.play('success');
        // Som do alerta liga/desliga o volume e troca o ícone
        if (input.dataset.setting === 'alertSound') redraw('#set-sound');
        return;
      }

      if (input.dataset.pref === 'alertEnabled') {
        state.setSessionPrefs({ alertEnabled: input.checked });
        announce('Configuração salva.');
        return;
      }

      if (input.id === 'set-activity') {
        state.setSessionPrefs({ activity: input.value });
        announce('Atividade padrão: ' + state.activityLabel(input.value) + '.');
        return;
      }

      if (input.id === 'set-volume') {
        state.updateSettings({ volume: Number(input.value) });
        alerts.play('tick');
        announce('Volume ' + input.value + '%.');
      }
    });

    // Volume acompanha o dedo (o salvamento acontece ao soltar, no "change")
    section.addEventListener('input', (event) => {
      if (event.target.id !== 'set-volume') return;
      const value = event.target.value;
      event.target.style.setProperty('--range-fill', value + '%');
      event.target.setAttribute('aria-valuetext', value + '%');
      section.querySelector('[data-volume-out]').textContent = value + '%';
    });

    section.addEventListener('click', (event) => {
      const step = event.target.closest('[data-duration-step]');
      if (step) {
        const prefs = state.getSessionPrefs();
        const dir = Number(step.dataset.durationStep);
        const next = dir > 0 ? (Math.floor(prefs.durationMin / D.step) + 1) * D.step : (Math.ceil(prefs.durationMin / D.step) - 1) * D.step;
        const value = Math.min(D.max, Math.max(D.min, next));
        state.setSessionPrefs({ durationMin: value });
        section.querySelector('#set-duration').textContent = value + ' min';
        section.querySelector('[data-duration-step="-1"]').disabled = value <= D.min;
        section.querySelector('[data-duration-step="1"]').disabled = value >= D.max;
        return;
      }

      const button = event.target.closest('[data-action]');
      if (!button) return;
      const action = button.dataset.action;

      if (action === 'back') {
        if (GoDo.router.previousPath()) window.history.back();
        else GoDo.router.navigate('/perfil');
      } else if (action === 'edit-profile') {
        openEditProfile();
      } else if (action === 'test-alert') {
        const settings = state.getSettings();
        const result = alerts.test();
        const status = section.querySelector('[data-test-status]');
        const parts = [];
        if (settings.alertSound && settings.volume > 0) parts.push(result.sound ? 'som tocando' : 'som indisponível neste navegador');
        else parts.push('som desligado');
        if (alerts.canVibrate()) parts.push(settings.vibration ? 'vibração ligada' : 'vibração desligada');
        status.textContent = 'Teste: ' + parts.join(' · ') + '.';
        if (settings.systemNotification && alerts.notificationPermission() === 'granted') {
          alerts.showSystemNotification('Teste do GoDo', 'É assim que o alerta aparece quando você sai do app.');
        }
      } else if (action === 'reset-demo') {
        confirm({
          title: 'Restaurar conta de demonstração?',
          text: 'XP, histórico, publicações e notificações do João voltam ao início. Contas criadas por você não mudam.',
          confirmLabel: 'Restaurar',
          icon: 'refresh',
          onConfirm() {
            state.resetDemo();
            ui.toast('Conta de demonstração restaurada.', { icon: 'check' });
            redraw();
          }
        });
      } else if (action === 'how') {
        openHow();
      } else if (action === 'about') {
        openAbout();
      } else if (action === 'logout') {
        state.logout();
        GoDo.timer.stop();
        GoDo.router.navigate('/entrar', { replace: true });
        ui.toast('Você saiu da conta.');
      } else if (action === 'delete-account') {
        confirm({
          title: 'Excluir sua conta?',
          text: 'A conta, as sessões e as publicações serão apagadas deste navegador. Não dá para desfazer.',
          confirmLabel: 'Excluir conta',
          danger: true,
          icon: 'trash',
          onConfirm() {
            state.deleteAccount();
            GoDo.timer.stop();
            GoDo.router.navigate('/boas-vindas', { replace: true });
            ui.toast('Conta excluída.');
          }
        });
      }
    });

    /* Diálogos --------------------------------------------------------------- */

    function confirm(options) {
      dialog = ui.openDialog({
        labelledBy: 'confirm-title',
        describedBy: 'confirm-text',
        initialFocus: '[data-dialog="cancel"]',
        onEscape: () => closeDialog(),
        onBackdrop: () => closeDialog(),
        html:
          '<span class="modal__icon' + (options.danger ? ' modal__icon--danger' : '') + '" aria-hidden="true">' + ui.icon(options.icon) + '</span>' +
          '<h2 class="modal__title" id="confirm-title">' + options.title + '</h2>' +
          '<p class="modal__text" id="confirm-text">' + options.text + '</p>' +
          '<div class="modal__actions">' +
            '<button type="button" class="btn ' + (options.danger ? 'btn--danger' : 'btn--primary') + '" data-dialog="confirm">' +
              options.confirmLabel + '</button>' +
            '<button type="button" class="btn btn--outline" data-dialog="cancel">Cancelar</button>' +
          '</div>'
      });
      dialog.el.querySelector('[data-dialog="cancel"]').addEventListener('click', () => closeDialog());
      dialog.el.querySelector('[data-dialog="confirm"]').addEventListener('click', () => {
        closeDialog(false);
        options.onConfirm();
      });
    }

    function openEditProfile() {
      const user = state.currentUser();
      const V = GoDo.validation;
      let photo; // undefined = manter
      dialog = ui.openDialog({
        sheet: true,
        labelledBy: 'edit-title',
        initialFocus: '#edit-nickname',
        onEscape: () => closeDialog(),
        onBackdrop: () => closeDialog(),
        html:
          '<div class="sheet__header"><h2 class="modal__title" id="edit-title">Editar perfil</h2>' +
            '<button type="button" class="icon-button icon-button--soft" data-dialog="close" aria-label="Fechar">' +
            ui.icon('close', 'icon--sm') + '</button></div>' +
          '<form class="form stack--gap-4" novalidate>' +
            '<div class="edit-photo">' +
              '<button type="button" class="photo-picker" data-dialog="pick">' +
                '<span class="photo-picker__circle" data-preview>' +
                  (user.photo ? '<img src="' + ui.esc(user.photo) + '" alt="">' : ui.icon('camera')) + '</span>' +
                '<span data-photo-label>' + (user.photo ? 'Trocar foto' : 'Adicionar foto') + '</span>' +
              '</button>' +
              '<button type="button" class="link-button" data-dialog="remove-photo"' + (user.photo ? '' : ' hidden') + '>' +
                ui.icon('trash', 'icon--sm') + 'Remover foto</button>' +
            '</div>' +
            '<input class="visually-hidden" type="file" name="photo" accept="image/*" tabindex="-1" aria-hidden="true">' +
            '<div class="field">' +
              '<label class="field__label" for="edit-nickname">Apelido</label>' +
              '<input class="field__input is-filled" id="edit-nickname" name="nickname" type="text" maxlength="20" ' +
                'autocomplete="nickname" value="' + ui.esc(user.nickname) + '" aria-describedby="edit-nickname-error" required>' +
              '<p class="field__error" id="edit-nickname-error" hidden></p>' +
            '</div>' +
            '<div class="modal__actions"><button type="submit" class="btn btn--primary">' + ui.icon('check', 'icon--sm') + 'Salvar</button></div>' +
          '</form>'
      });
      const form = dialog.el.querySelector('form');
      const preview = dialog.el.querySelector('[data-preview]');
      const label = dialog.el.querySelector('[data-photo-label]');
      const remove = dialog.el.querySelector('[data-dialog="remove-photo"]');
      const rules = { nickname: V.rules.nickname };
      V.bindFieldStates(form, rules);

      dialog.el.querySelector('[data-dialog="close"]').addEventListener('click', () => closeDialog());
      dialog.el.querySelector('[data-dialog="pick"]').addEventListener('click', () => form.elements.photo.click());
      remove.addEventListener('click', () => {
        photo = null;
        preview.innerHTML = ui.icon('camera');
        label.textContent = 'Adicionar foto';
        remove.hidden = true;
      });
      form.elements.photo.addEventListener('change', async () => {
        const file = form.elements.photo.files && form.elements.photo.files[0];
        if (!file) return;
        if (!/^image\//.test(file.type)) {
          ui.toast('Escolha um arquivo de imagem (JPG, PNG ou HEIC).');
          return;
        }
        try {
          photo = await ui.resizeImage(file, 160);
          preview.innerHTML = '<img src="' + photo + '" alt="">';
          label.textContent = 'Trocar foto';
          remove.hidden = false;
        } catch (err) {
          ui.toast('Não foi possível usar essa imagem. Tente outra.');
        }
      });
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!V.validate(form, rules)) return;
        state.updateProfile({ nickname: form.elements.nickname.value, photo: photo });
        closeDialog(false);
        redraw('[data-action="edit-profile"]');
        ui.toast('Perfil atualizado.', { icon: 'check' });
      });
    }

    function infoSheet(id, title, body) {
      dialog = ui.openDialog({
        sheet: true,
        labelledBy: id,
        onEscape: () => closeDialog(),
        onBackdrop: () => closeDialog(),
        html:
          '<div class="sheet__header"><h2 class="modal__title" id="' + id + '">' + title + '</h2>' +
            '<button type="button" class="icon-button icon-button--soft" data-dialog="close" aria-label="Fechar">' +
            ui.icon('close', 'icon--sm') + '</button></div>' + body +
          '<div class="modal__actions"><button type="button" class="btn btn--primary" data-dialog="ok">Entendi</button></div>'
      });
      dialog.el.querySelector('[data-dialog="close"]').addEventListener('click', () => closeDialog());
      dialog.el.querySelector('[data-dialog="ok"]').addEventListener('click', () => closeDialog());
    }

    function openHow() {
      const R = GoDo.xp.RULES;
      const item = (icon, title, text) =>
        '<li class="how-item"><span class="how-item__icon" aria-hidden="true">' + ui.icon(icon, 'icon--sm') + '</span>' +
        '<span><strong>' + title + '</strong><br>' + text + '</span></li>';
      infoSheet('how-title', 'Como funciona o GoDo',
        '<ul class="how-list" role="list">' +
          item('play', 'Foque e ganhe XP', 'Cada minuto de sessão vale ' + R.xpPerMinute + ' XP.') +
          item('check', 'Conclua até o fim', 'Sessão completa ganha +' + R.completionBonus + ' XP de bônus.') +
          item('stop', 'Encerrou antes?', 'Você recebe o XP do tempo focado, sem o bônus.') +
          item('bell', 'Saiu do app?', 'Com o alerta ligado, você tem ' + R.interruptGraceSeconds +
            ' s para voltar. Se não voltar, a sessão termina e você perde 50% do XP dela.') +
          item('flameFilled', 'Ofensiva', 'Dias seguidos com pelo menos uma sessão de foco.') +
          item('trophy', 'Ranking', 'Seu XP total é comparado com o dos amigos o tempo todo.') +
        '</ul>');
    }

    function openAbout() {
      infoSheet('about-title', 'Sobre o GoDo',
        '<div class="about">' +
          '<img class="about__logo" src="assets/images/logo-godo.png" width="1378" height="432" alt="GoDo">' +
          '<p class="about__tagline">Transforme intenção em ação.</p>' +
          '<dl class="about__list">' +
            '<div><dt>Versão</dt><dd>1.0 · versão final pós-teste de usabilidade</dd></div>' +
            '<div><dt>Disciplina</dt><dd>Interface Humano-Computador</dd></div>' +
            '<div><dt>Equipe</dt><dd>Arthur Picoli, Franco Maurente, Larcis Jhuan, Maria Luiza Guarese e Vinicius de Moraes</dd></div>' +
            '<div><dt>Dados</dt><dd>Protótipo sem servidor: tudo fica salvo só neste navegador.</dd></div>' +
          '</dl>' +
        '</div>');
    }

    draw();

    return () => closeDialog(false);
  }
};
