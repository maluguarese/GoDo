/*
 * Tela 5 — Feed de amigos
 * Cada cartão é uma sessão compartilhada depois de concluída: texto de quem publicou,
 * atividade, tempo, XP e curtidas. Nomes e avatares levam ao perfil.
 */
window.GoDo = window.GoDo || {};
GoDo.screens = GoDo.screens || {};

GoDo.screens.feed = {
  id: 'feed',
  title: 'Feed de amigos',
  theme: 'cream',
  tab: 'feed',
  auth: true,

  // Publicação recém-criada que deve aparecer com destaque na próxima renderização
  highlightPostId: null,

  render(section) {
    const ui = GoDo.ui;
    const state = GoDo.state;
    const user = state.currentUser();
    const stats = state.stats();
    const level = GoDo.xp.levelInfo(stats.xp);
    const posts = state.feedPosts();
    const highlightId = GoDo.screens.feed.highlightPostId;
    GoDo.screens.feed.highlightPostId = null;

    // Convite para compartilhar a última sessão, se ainda não foi publicada
    const result = state.lastResult();
    const sharePrompt = state.canShareLastResult()
      ? '<div class="card share-prompt">' +
          '<span class="share-prompt__icon" aria-hidden="true">' + ui.icon('share', 'icon--sm') + '</span>' +
          '<div><p class="share-prompt__title">Compartilhe sua última sessão</p>' +
          '<p class="share-prompt__text">' + ui.esc(result.activityLabel) + ' · ' +
            ui.formatDuration(result.outcome === 'completed' ? result.durationMin : Math.floor(result.elapsedMs / 60000)) +
            ' · +' + ui.formatNumber(result.credited) + ' XP</p></div>' +
          '<button type="button" class="btn btn--primary" data-action="share">' + ui.icon('share', 'icon--sm') + 'Compartilhar no feed</button>' +
        '</div>'
      : '';

    section.innerHTML =
      '<div class="screen__body feed">' +
        '<h1 class="visually-hidden">Feed de amigos</h1>' +
        ui.topbar({ eyebrow: 'Nível ' + level.level, user: user, streak: state.streak().count, linkToProfile: true }) +
        '<section class="card card--hero feed-hero" aria-label="Seu progresso de XP">' +
          '<p class="feed-hero__xp">' + ui.formatXp(stats.xp) + '</p>' +
          '<p class="feed-hero__text">Faltam ' + ui.formatNumber(level.remaining) + ' XP para o nível ' + level.nextLevel + '. Bora focar?</p>' +
          ui.progress(level.progress, { onDark: true, label: 'Progresso até o nível ' + level.nextLevel }) +
          '<img class="feed-hero__mascot" src="assets/images/mascote.png" width="624" height="647" alt="">' +
        '</section>' +
        ui.friendsStrip(state.ranking()) +
        '<div class="search" role="search">' +
          '<label class="visually-hidden" for="feed-search">Buscar amigo por nome ou ID</label>' +
          ui.icon('search', 'icon--sm search__icon') +
          '<input class="search__input" id="feed-search" type="search" placeholder="Buscar amigo por nome ou ID" ' +
            'autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search">' +
        '</div>' +
        '<section class="card people-results" data-people aria-labelledby="people-title" hidden>' +
          '<h2 class="card__title" id="people-title">' + ui.icon('users', 'icon--sm') + 'Pessoas</h2>' +
          '<div data-people-list></div>' +
        '</section>' +
        sharePrompt +
        '<section aria-labelledby="feed-title">' +
          '<h2 class="visually-hidden" id="feed-title">Sessões compartilhadas</h2>' +
          '<ul class="feed-list" role="list">' +
            posts.map((post) => ui.postCard(post, { isNew: post.id === highlightId })).join('') +
          '</ul>' +
          '<p class="empty-state" data-empty hidden></p>' +
          '<p class="visually-hidden" role="status" data-search-status></p>' +
        '</section>' +
      '</div>';

    ui.bindLikes(section);

    const shareButton = section.querySelector('[data-action="share"]');
    if (shareButton) {
      shareButton.addEventListener('click', () => {
        GoDo.screens.share.open({
          onShared(post) {
            GoDo.screens.feed.highlightPostId = post.id;
            GoDo.router.navigate('/feed');
          }
        });
      });
    }

    /*
     * Busca por nome ou pelo ID do GoDo (GD-XXXXXX; aceita sem "GD-" e em minúsculas).
     * Mostra as pessoas encontradas (cada uma abre o perfil) e filtra as sessões do feed.
     */
    const items = Array.prototype.slice.call(section.querySelectorAll('.feed-list > li'));
    const empty = section.querySelector('[data-empty]');
    const status = section.querySelector('[data-search-status]');
    const search = section.querySelector('#feed-search');
    const peopleBox = section.querySelector('[data-people]');
    const peopleList = section.querySelector('[data-people-list]');

    search.addEventListener('input', () => {
      const raw = search.value.trim();
      const result = state.searchPeople(raw);
      const ids = result.people.map((p) => p.id);

      // Pessoas
      if (!raw) {
        peopleBox.hidden = true;
      } else if (result.self) {
        peopleBox.hidden = false;
        peopleList.innerHTML = '<p class="people-results__note">Esse é o seu ID. Seus amigos encontram você por ele. ' +
          '<a class="text-link" href="#/perfil">Ver meu perfil</a></p>';
      } else if (result.people.length) {
        peopleBox.hidden = false;
        peopleList.innerHTML = ui.rankingList(result.people);
      } else {
        peopleBox.hidden = false;
        peopleList.innerHTML = '<p class="people-results__note">' + (result.byCode
          ? 'Nenhum amigo com o ID “' + ui.esc(raw.toUpperCase()) + '”. Confira se digitou certo: o ID tem o formato GD-XXXXXX.'
          : 'Nenhum amigo chamado “' + ui.esc(raw) + '”.') + '</p>';
      }

      // Sessões do feed
      const query = ui.normalizeName(raw);
      let visible = 0;
      items.forEach((item) => {
        const authorId = item.dataset.author;
        const show = !raw || (result.byCode ? ids.indexOf(authorId) !== -1 : item.dataset.name.indexOf(query) !== -1);
        item.hidden = !show;
        if (show) visible++;
      });
      empty.hidden = visible > 0 || !raw || result.self;
      empty.textContent = visible ? '' : 'Nenhuma sessão compartilhada para essa busca.';
      if (result.self) items.forEach((item) => { item.hidden = item.dataset.author !== user.id; });
      status.textContent = raw
        ? result.people.length + ' ' + ui.plural(result.people.length, 'pessoa encontrada', 'pessoas encontradas') + ', ' +
          visible + ' ' + ui.plural(visible, 'sessão', 'sessões')
        : '';
    });

    // Enter no teclado do celular só fecha o teclado (não há página de resultados)
    search.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') search.blur();
    });

    if (highlightId) {
      const fresh = section.querySelector('[data-post-id="' + highlightId + '"]');
      if (fresh) fresh.scrollIntoView({ block: 'center', behavior: ui.prefersReducedMotion() ? 'auto' : 'smooth' });
    }

    // Curtidas que chegam enquanto o feed está aberto (ex.: curtidas simuladas)
    const unsubscribe = state.on('posts', (event) => {
      const post = event && state.getPost(event.postId);
      if (post && !event.created) ui.updatePostLikes(section, post, false);
    });
    return unsubscribe;
  }
};
