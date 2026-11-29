/*
 * Resumo da ofensiva (folha que sobe do rodapé).
 * Aberto pela chama do cabeçalho (Feed e Meu perfil) e pelo bloco "Ofensiva" do perfil.
 * Antes a chama não respondia ao toque (P4: "tem uns botões que não funcionam").
 */
window.GoDo = window.GoDo || {};
GoDo.screens = GoDo.screens || {};

GoDo.screens.streak = {
  open() {
    const ui = GoDo.ui;
    const state = GoDo.state;
    const H = GoDo.history;
    const stats = state.stats();
    if (!stats) return null;
    const now = Date.now();
    const streak = state.streak();
    const best = Math.max(H.longestStreak(stats.log), streak.count);
    const today = H.startOfDay(new Date(now));
    const days = streak.count;

    // Últimos 7 dias, terminando hoje
    const week = [6, 5, 4, 3, 2, 1, 0].map((back) => {
      const date = H.addDays(today, -back);
      const key = H.dayKey(date);
      const focused = (stats.log[key] || 0) > 0;
      const initial = GoDo.data.weekdayInitials[date.getDay()];
      const name = GoDo.data.weekdayNames[date.getDay()];
      return '<li class="streak-week__day' + (focused ? ' is-done' : '') + (back === 0 ? ' is-today' : '') + '">' +
        '<span class="streak-week__dot" aria-hidden="true">' + ui.icon(focused ? 'flameFilled' : 'flame', 'icon--xs') + '</span>' +
        '<span class="streak-week__label" aria-hidden="true">' + initial + '</span>' +
        '<span class="visually-hidden">' + (back === 0 ? 'Hoje' : name) + ': ' + (focused ? 'com foco' : 'sem foco') + '</span></li>';
    }).join('');

    let status;
    if (streak.activeToday) {
      status = 'Hoje já conta! Volte amanhã para chegar a <strong>' + (days + 1) + ' dias</strong>.';
    } else if (days > 0) {
      status = 'Faça uma sessão hoje para chegar a <strong>' + (days + 1) + ' dias</strong> e não perder a sequência.';
    } else {
      status = 'Uma sessão de foco hoje já começa a sua ofensiva.';
    }

    const canStart = !streak.activeToday && !state.activeSession();
    const onProfile = GoDo.router.currentPath() === '/perfil';

    let dialog = null;
    const close = (restore) => {
      if (dialog) dialog.close({ restoreFocus: restore !== false });
      dialog = null;
    };

    dialog = ui.openDialog({
      sheet: true,
      labelledBy: 'streak-title',
      describedBy: 'streak-status',
      onEscape: () => close(),
      onBackdrop: () => close(),
      html:
        '<div class="sheet__header"><h2 class="modal__title" id="streak-title">Sua ofensiva</h2>' +
          '<button type="button" class="icon-button icon-button--soft" data-action="close" aria-label="Fechar">' +
          ui.icon('close', 'icon--sm') + '</button></div>' +
        '<div class="streak-hero">' +
          '<span class="streak-hero__flame" aria-hidden="true">' + ui.icon('flameFilled') + '</span>' +
          '<p class="streak-hero__value">' + days + ' ' + ui.plural(days, 'dia', 'dias') + '</p>' +
          '<p class="streak-hero__label">de ofensiva · melhor sequência: ' + best + ' ' + ui.plural(best, 'dia', 'dias') + '</p>' +
        '</div>' +
        '<ul class="streak-week" role="list" aria-label="Últimos 7 dias">' + week + '</ul>' +
        '<p class="modal__text" id="streak-status">' + status + '</p>' +
        '<p class="modal__note">A ofensiva conta os dias seguidos com pelo menos uma sessão de foco concluída ou encerrada.</p>' +
        '<div class="modal__actions">' +
          (canStart
            ? '<a class="btn btn--primary" href="#/nova-sessao" data-action="start">' + ui.icon('play', 'icon--sm') + 'Iniciar sessão</a>'
            : '') +
          '<button type="button" class="btn btn--outline" data-action="calendar">' + ui.icon('flame', 'icon--sm') +
            (onProfile ? 'Ver no calendário' : 'Ver calendário no perfil') + '</button>' +
        '</div>'
    });

    dialog.el.querySelector('[data-action="close"]').addEventListener('click', () => close());
    const start = dialog.el.querySelector('[data-action="start"]');
    if (start) start.addEventListener('click', () => close(false));
    dialog.el.querySelector('[data-action="calendar"]').addEventListener('click', () => {
      close(false);
      if (GoDo.router.currentPath() === '/perfil') {
        ui.scrollToSection(document, '[data-calendar]');
      } else {
        GoDo.screens.profile.pendingScroll = '[data-calendar]';
        GoDo.router.navigate('/perfil');
      }
    });

    return { close: close };
  }
};
