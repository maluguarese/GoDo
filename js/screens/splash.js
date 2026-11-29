/* Tela 1 — Splash: logo centralizada; avança sozinha após um instante. */
window.GoDo = window.GoDo || {};
GoDo.screens = GoDo.screens || {};

GoDo.screens.splash = {
  id: 'splash',
  title: 'GoDo',
  theme: 'white',
  tab: null,
  auth: false,

  render(section) {
    section.innerHTML =
      '<div class="splash">' +
        '<h1><img class="splash__logo" src="assets/images/logo-godo.png" alt="GoDo" width="1378" height="432"></h1>' +
        '<p class="splash__caption">Bem-vindo</p>' +
      '</div>';

    // Transição: 1,8 s (1,2 s com movimento reduzido). Quem já entrou vai direto ao feed.
    const delay = GoDo.ui.prefersReducedMotion() ? 1200 : 1800;
    const next = GoDo.state.isLoggedIn() ? '/feed' : '/boas-vindas';
    const timeoutId = window.setTimeout(() => GoDo.router.navigate(next, { replace: true }), delay);
    return () => window.clearTimeout(timeoutId);
  }
};
