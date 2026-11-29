/*
 * Tela 8 — Perfil de amigo
 * Diferenças em relação ao Meu perfil (seguindo a referência): botão voltar, sem ofensiva/sino,
 * cartão escuro sem nível/barra, sem ranking e sem opções de conta.
 */
window.GoDo = window.GoDo || {};
GoDo.screens = GoDo.screens || {};

GoDo.screens.friend = {
  id: 'friend',
  title: (params) => {
    const friend = GoDo.state.friend(params.id);
    return friend ? 'Perfil de ' + friend.name : 'Perfil de amigo';
  },
  theme: 'cream',
  tab: 'feed',
  auth: true,

  redirect(params) {
    return GoDo.state.friend(params.id) ? null : '/feed';
  },

  render(section, params) {
    const ui = GoDo.ui;
    const friend = GoDo.state.friend(params.id);
    const ranking = GoDo.state.ranking();
    const position = ranking.find((row) => row.id === friend.id).position;
    const diff = friend.xp - GoDo.state.stats().xp;
    const streakCount = GoDo.history.streak(friend.log, Date.now()).count;
    const diffText = diff > 0
      ? 'você está ' + ui.formatXp(diff) + ' atrás'
      : diff < 0 ? 'você está ' + ui.formatXp(-diff) + ' à frente' : 'vocês estão empatados';

    section.innerHTML =
      '<div class="screen__body profile">' +
        '<header class="back-header friend-header">' +
          '<button type="button" class="icon-button icon-button--soft back-button" data-action="back" aria-label="Voltar">' +
            ui.icon('chevronLeft', 'icon--sm') + '</button>' +
          ui.avatar({ name: friend.name, size: 'xl', tone: friend.tone }) +
          '<div><h1 class="friend-header__name">' + ui.esc(friend.name) + '</h1>' +
          '<p class="friend-header__meta">Amigo · ' + position + 'º no seu ranking</p></div>' +
        '</header>' +
        '<section class="card card--dark xp-card" aria-labelledby="friend-xp-label">' +
          '<p class="xp-card__eyebrow" id="friend-xp-label">XP total de ' + ui.esc(friend.name) + '</p>' +
          '<p class="xp-card__value">' + ui.formatXp(friend.xp) + '</p>' +
          '<p class="xp-card__meta">' + diffText + '</p>' +
        '</section>' +
        // Mesmo resumo do Meu perfil: a ofensiva do amigo fica visível logo no topo (P4)
        ui.statTiles([
          { icon: 'flameFilled', value: streakCount + ' ' + ui.plural(streakCount, 'dia', 'dias'), label: 'Ofensiva' },
          { icon: 'clock', tone: 'brown', value: ui.formatHours(friend.focusMinutes), label: 'De foco' },
          { icon: 'trophy', tone: 'yellow', value: position + 'º', label: 'No ranking' }
        ]) +
        ui.calendarCard() +
        ui.chartCard() +
        ui.postsSection({
          id: 'friend-posts-title',
          title: 'Sessões compartilhadas por ' + friend.name,
          posts: GoDo.state.postsBy(friend.id),
          emptyText: friend.name + ' ainda não compartilhou nenhuma sessão.'
        }) +
      '</div>';

    ui.mountCalendar(section, friend.log);
    ui.mountWeekChart(section, friend.log);
    ui.bindLikes(section);

    section.querySelector('[data-action="back"]').addEventListener('click', () => {
      // Volta no histórico quando veio de outra tela do app; senão, vai ao feed
      if (GoDo.router.previousPath()) {
        window.history.back();
      } else {
        GoDo.router.navigate('/feed');
      }
    });

    return GoDo.state.on('posts', (event) => {
      const post = event && GoDo.state.getPost(event.postId);
      if (post) ui.updatePostLikes(section, post, false);
    });
  }
};
