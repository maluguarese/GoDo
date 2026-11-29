/* Tela 2 — Boas-vindas */
window.GoDo = window.GoDo || {};
GoDo.screens = GoDo.screens || {};

GoDo.screens.welcome = {
  id: 'welcome',
  title: 'Boas-vindas',
  theme: 'cream',
  tab: null,
  auth: false,

  render(section) {
    section.innerHTML =
      '<div class="screen__body welcome">' +
        '<div class="welcome__stage">' +
          '<img class="welcome__mascot" src="assets/images/mascote.png" width="624" height="647" ' +
            'alt="Mascote do GoDo: uma lâmpada de óculos lendo um livro">' +
        '</div>' +
        '<h1 class="welcome__title">Bem-vindo(a) ao <span class="text-primary">GoDo</span></h1>' +
        '<p class="welcome__text">Foque, ganhe XP e compare seu progresso com os amigos.</p>' +
      '</div>' +
      '<div class="screen__actions">' +
        '<a class="btn btn--primary" href="#/entrar">Começar</a>' +
'</div>';
  }
};
