/*
 * Inicialização do GoDo: rotas, barra inferior, controle global da sessão e erros visíveis.
 */
(function () {
  const S = GoDo.screens;
  const router = GoDo.router;
  const state = GoDo.state;
  const ui = GoDo.ui;

  const THEME_COLORS = { cream: '#FFF7F3', white: '#FFFFFF' };

  router.register('/', S.splash);
  router.register('/boas-vindas', S.welcome);
  router.register('/entrar', S.login);
  router.register('/criar-conta', S.signup);
  router.register('/feed', S.feed);
  router.register('/nova-sessao', S.newSession);
  router.register('/perfil', S.profile);
  router.register('/amigo/:id', S.friend);
  router.register('/sessao', S.session);
  router.register('/concluida', S.result);
  router.register('/notificacoes', S.notifications);
  router.register('/configuracoes', S.settings);

  /* Barra inferior ----------------------------------------------------------- */
  const tabbar = document.getElementById('tabbar');
  tabbar.querySelectorAll('[data-icon]').forEach((slot) => {
    slot.outerHTML = ui.icon(slot.dataset.icon, slot.dataset.iconClass);
  });

  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function onRouteChange(change) {
    const tab = change.screen.tab;
    tabbar.hidden = !tab;
    tabbar.querySelectorAll('[data-tab]').forEach((link) => {
      if (link.dataset.tab === tab) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    themeMeta.setAttribute('content', THEME_COLORS[change.screen.theme] || THEME_COLORS.cream);
  }

  /* Configurações visuais ------------------------------------------------------- */
  function applySettings(settings) {
    const html = document.documentElement;
    html.classList.toggle('reduce-motion', !!settings.reduceMotion);
    html.classList.toggle('text-lg', !!settings.largeText);
  }
  applySettings(state.getSettings());
  state.on('settings', applySettings);

  /* Controle global da sessão --------------------------------------------------
     Roda em qualquer tela: conclui a sessão quando o tempo acaba e encerra quando
     a pessoa não volta ao foco dentro do prazo. O crédito de XP acontece uma vez só.
     Também comanda o alerta sonoro/vibração do "Foco interrompido!". */
  let alerting = false;

  function checkActiveSession(now) {
    const session = state.activeSession();
    if (!session) {
      if (alerting) GoDo.alerts.interruptEnd('none');
      alerting = false;
      GoDo.timer.stop();
      return;
    }
    const snap = GoDo.timer.snapshot(session, now);

    if (snap.interrupted && !snap.abandoned) {
      if (!alerting) {
        alerting = true;
        GoDo.alerts.interruptStart();
      }
      GoDo.alerts.interruptTick(Math.ceil(snap.interruptRemainingMs / 1000));
    } else if (!snap.interrupted && alerting) {
      alerting = false;
      GoDo.alerts.interruptEnd('resumed');
    }

    if (snap.completed || snap.abandoned) {
      if (alerting) GoDo.alerts.interruptEnd(snap.abandoned ? 'abandoned' : 'none');
      alerting = false;
      state.finishSession(snap.completed ? 'completed' : 'abandoned', now);
      if (snap.completed) GoDo.alerts.sessionEnd('completed');
      router.navigate('/concluida', { replace: router.currentPath() === '/sessao' });
    }
  }

  GoDo.timer.subscribe(checkActiveSession);

  // Sair da página durante a sessão conta como interrupção (só com o alerta ligado e na tela da sessão).
  // O tique imediato toca o som e mostra a notificação do sistema ainda no momento da saída.
  document.addEventListener('visibilitychange', () => {
    const session = state.activeSession();
    if (!session || !session.alertEnabled) return;
    if (document.visibilityState === 'hidden') {
      if (router.currentPath() === '/sessao' && state.interruptSession('visibility', Date.now())) {
        GoDo.timer.tickNow();
      }
    } else {
      GoDo.timer.tickNow();
      if (alerting) GoDo.alerts.interruptSeen();
    }
  });

  /* Notificações ----------------------------------------------------------------
     O contador do sino acompanha qualquer mudança; uma notificação nova faz o sino
     balançar e, se for curtida (que chega depois de publicar), aparece também um aviso. */
  state.on('notifications', () => ui.updateBadges(false));
  state.on('notification:new', (item) => {
    ui.updateBadges(true);
    if (item.type === 'like' && router.currentPath() !== '/notificacoes') {
      ui.toast(ui.notificationText(item), { icon: 'heartFilled' });
    }
  });

  /* Ações globais ------------------------------------------------------------
     A chama da ofensiva aparece no Feed e no Meu perfil; "Ver ranking" no feed
     abre o perfil já rolado até o ranking. */
  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-open-streak]')) {
      GoDo.screens.streak.open();
      return;
    }
    if (event.target.closest('[data-goto-ranking]')) {
      GoDo.screens.profile.pendingScroll = '[data-ranking]';
    }
  });

  /* Erros visíveis ---------------------------------------------------------- */
  let lastErrorToast = 0;
  function showUnexpectedError() {
    const now = Date.now();
    if (now - lastErrorToast < 5000) return;
    lastErrorToast = now;
    ui.toast('Algo deu errado nesta tela. Tente de novo ou volte ao início.');
  }
  window.addEventListener('error', showUnexpectedError);
  window.addEventListener('unhandledrejection', showUnexpectedError);

  /* Início ---------------------------------------------------------------------- */
  router.start(document.getElementById('screen-root'), onRouteChange);
  if (state.activeSession()) GoDo.timer.start();

  if (!state.storageAvailable()) {
    window.setTimeout(() => {
      ui.toast('Armazenamento local indisponível: os dados valem só até fechar esta página.');
    }, 2200);
  }
})();
