/* Tela 7 — Meu perfil */
window.GoDo = window.GoDo || {};
GoDo.screens = GoDo.screens || {};

GoDo.screens.profile = {
  id: 'profile',
  // Seção para onde rolar ao abrir (ex.: "Ver ranking" no feed, "Ver calendário" na ofensiva)
  pendingScroll: null,
  title: 'Meu perfil',
  theme: 'cream',
  tab: 'perfil',
  auth: true,

  render(section) {
    const ui = GoDo.ui;
    const user = GoDo.state.currentUser();
    const stats = GoDo.state.stats();
    const level = GoDo.xp.levelInfo(stats.xp);
    const streak = GoDo.state.streak();
    const ranking = GoDo.state.ranking();
    const me = ranking.find((row) => row.isMe);
    let confirmDialog = null;

    // Publicações próprias, com a opção de excluir do feed
    const myPostsSection = () => ui.postsSection({
      id: 'my-posts-title',
      title: 'Minhas sessões compartilhadas',
      posts: GoDo.state.postsBy(user.id),
      deletable: true,
      emptyText: 'Você ainda não compartilhou nenhuma sessão. Ao concluir uma, toque em Compartilhar.',
      emptyAction: '<a class="btn btn--soft" href="#/nova-sessao">' + ui.icon('play', 'icon--sm') + 'Iniciar uma sessão</a>'
    });

    section.innerHTML =
      '<div class="screen__body profile">' +
        '<h1 class="visually-hidden">Meu perfil</h1>' +
        ui.topbar({ eyebrow: 'Nível ' + level.level, user: user, streak: streak.count, settings: true }) +
        // ID público da pessoa: gerado ao criar a conta e mostrado só aqui, no próprio perfil
        '<section class="card id-card" aria-labelledby="my-id-label">' +
          '<span class="id-card__icon" aria-hidden="true">' + ui.icon('idCard', 'icon--sm') + '</span>' +
          '<div class="id-card__text">' +
            '<p class="id-card__label" id="my-id-label">Seu ID no GoDo</p>' +
            '<p class="id-card__code" data-my-id>' + ui.esc(user.code || '') + '</p>' +
            '<p class="id-card__hint">Passe para seus amigos: eles encontram você buscando por ele.</p>' +
          '</div>' +
          '<button type="button" class="btn btn--soft id-card__copy" data-action="copy-id" aria-label="Copiar meu ID ' + ui.esc(user.code || '') + '">' +
            ui.icon('copy', 'icon--sm') + '<span data-copy-label>Copiar</span></button>' +
        '</section>' +
        '<section class="card card--dark xp-card" aria-labelledby="profile-xp-label">' +
          '<p class="xp-card__eyebrow" id="profile-xp-label">XP total</p>' +
          '<p class="xp-card__value">' + ui.formatXp(stats.xp) + '</p>' +
          '<div class="progress-label"><span class="progress-label__main">Nível ' + level.level + '</span>' +
            '<span class="progress-label__aside">faltam ' + ui.formatNumber(level.remaining) + ' XP</span></div>' +
          ui.progress(level.progress, { onDark: true, label: 'Progresso até o nível ' + level.nextLevel }) +
          '<p class="xp-card__meta">' + ui.formatHours(stats.focusMinutes) + ' de foco · ' +
            stats.sessions + ' ' + ui.plural(stats.sessions, 'sessão', 'sessões') + '</p>' +
        '</section>' +
        // Resumo no topo (recomendação 2): cada bloco leva à seção detalhada
        ui.statTiles([
          { icon: 'flameFilled', value: streak.count + ' ' + ui.plural(streak.count, 'dia', 'dias'), label: 'Ofensiva',
            action: 'streak', ariaLabel: 'Ofensiva de ' + streak.count + ' ' + ui.plural(streak.count, 'dia', 'dias') + '. Ver detalhes' },
          { icon: 'clock', tone: 'brown', value: ui.formatHours(stats.focusMinutes), label: 'De foco',
            action: 'chart', ariaLabel: ui.formatHours(stats.focusMinutes) + ' de foco no total. Ver dados de foco' },
          { icon: 'trophy', tone: 'yellow', value: me.position + 'º', label: 'No ranking',
            action: 'ranking', ariaLabel: me.position + 'º lugar no ranking de amigos. Ver ranking' }
        ]) +
        ui.calendarCard() +
        ui.chartCard() +
        '<section class="card" aria-labelledby="ranking-title" data-ranking>' +
          '<div class="card__header"><h2 class="card__title" id="ranking-title">' + ui.icon('trophy', 'icon--sm') +
            'Ranking de amigos</h2></div>' +
          '<p class="card__hint">Toque em um amigo para ver o perfil, a ofensiva e as sessões dele.</p>' +
          ui.rankingList(ranking) +
        '</section>' +
        myPostsSection() +
        '<nav class="card menu-card" aria-label="Conta">' +
          '<a class="menu-card__item" href="#/configuracoes">' +
            '<span class="menu-card__label">' + ui.icon('settings', 'icon--sm') + 'Configurações</span>' +
            ui.icon('chevronRight', 'icon--sm menu-card__chevron') + '</a>' +
          '<button type="button" class="menu-card__item" data-action="logout">' +
            '<span class="menu-card__label">' + ui.icon('logout', 'icon--sm') + 'Sair da conta</span></button>' +
        '</nav>' +
      '</div>';

    ui.mountCalendar(section, stats.log);
    ui.mountWeekChart(section, stats.log);
    ui.bindLikes(section);

    // Copiar o ID (com alternativa para navegadores que bloqueiam a área de transferência)
    section.querySelector('[data-action="copy-id"]').addEventListener('click', async (event) => {
      const button = event.currentTarget;
      const label = button.querySelector('[data-copy-label]');
      const ok = await ui.copyText(user.code);
      if (ok) {
        label.textContent = 'Copiado';
        button.classList.add('is-done');
        ui.toast('ID copiado: ' + user.code, { icon: 'check' });
        window.setTimeout(() => {
          label.textContent = 'Copiar';
          button.classList.remove('is-done');
        }, 2200);
      } else {
        ui.toast('Não foi possível copiar. Seu ID é ' + user.code + '.');
      }
    });

    // Blocos do resumo
    section.querySelector('.stat-tiles').addEventListener('click', (event) => {
      const tile = event.target.closest('[data-tile]');
      if (!tile) return;
      if (tile.dataset.tile === 'streak') GoDo.screens.streak.open();
      else if (tile.dataset.tile === 'chart') ui.scrollToSection(section, '[data-week-chart]');
      else ui.scrollToSection(section, '[data-ranking]');
    });

    // Veio de "Ver ranking" (feed) ou "Ver calendário" (ofensiva)
    const pending = GoDo.screens.profile.pendingScroll;
    GoDo.screens.profile.pendingScroll = null;
    if (pending) window.setTimeout(() => ui.scrollToSection(section, pending), 60);

    section.querySelector('[data-action="logout"]').addEventListener('click', () => {
      GoDo.state.logout();
      GoDo.timer.stop();
      GoDo.router.navigate('/entrar', { replace: true });
      ui.toast('Você saiu da conta.');
    });

    // Excluir publicação: pede confirmação e explica que o XP continua
    section.addEventListener('click', (event) => {
      const button = event.target.closest('[data-delete-post]');
      if (!button) return;
      const postId = button.dataset.deletePost;
      const close = () => {
        if (confirmDialog) confirmDialog.close();
        confirmDialog = null;
      };
      confirmDialog = ui.openDialog({
        labelledBy: 'delete-post-title',
        describedBy: 'delete-post-text',
        initialFocus: '[data-action="cancel"]',
        onEscape: close,
        onBackdrop: close,
        html:
          '<h2 class="modal__title" id="delete-post-title">Excluir publicação?</h2>' +
          '<p class="modal__text" id="delete-post-text">Ela sai do feed e do seu perfil. O XP da sessão continua com você.</p>' +
          '<div class="modal__actions">' +
            '<button type="button" class="btn btn--danger" data-action="confirm">' + ui.icon('trash', 'icon--sm') + 'Excluir</button>' +
            '<button type="button" class="btn btn--outline" data-action="cancel">Cancelar</button>' +
          '</div>'
      });
      confirmDialog.el.querySelector('[data-action="cancel"]').addEventListener('click', close);
      confirmDialog.el.querySelector('[data-action="confirm"]').addEventListener('click', () => {
        confirmDialog.close({ restoreFocus: false });
        confirmDialog = null;
        GoDo.state.deletePost(postId);
        // Redesenha só a seção de publicações e leva o foco ao título dela
        section.querySelector('[data-posts-section]').outerHTML = myPostsSection();
        section.querySelector('#my-posts-title').focus();
        ui.toast('Publicação excluída do feed.');
      });
    });

    // Curtidas que chegam enquanto o perfil está aberto
    const unsubscribe = GoDo.state.on('posts', (event) => {
      const post = event && GoDo.state.getPost(event.postId);
      if (post) ui.updatePostLikes(section, post, false);
    });
    return () => {
      unsubscribe();
      if (confirmDialog) confirmDialog.close({ restoreFocus: false });
    };
  }
};
