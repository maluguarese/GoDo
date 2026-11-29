/*
 * Notificações: ranking, ofensiva, curtidas, nível e atividade dos amigos.
 * Aberta pelo sino do Feed e do Meu perfil. Tocar numa notificação marca como lida
 * e leva à tela relacionada.
 */
window.GoDo = window.GoDo || {};
GoDo.screens = GoDo.screens || {};

GoDo.screens.notifications = {
  id: 'notifications',
  title: 'Notificações',
  theme: 'cream',
  tab: 'notificacoes', // mostra a barra inferior sem aba ativa
  auth: true,

  render(section) {
    const ui = GoDo.ui;
    const state = GoDo.state;

    function group(id, title, items) {
      return '<section aria-labelledby="' + id + '">' +
        '<h2 class="notifications__group-title" id="' + id + '">' + title + '</h2>' +
        '<ul class="notif-list" role="list">' + items.map(ui.notificationItem).join('') + '</ul></section>';
    }

    function draw() {
      const items = state.notifications();
      const unread = items.filter((n) => !n.read);
      const read = items.filter((n) => n.read);
      section.innerHTML =
        '<div class="screen__body notifications">' +
          '<header class="notifications__header">' +
            '<div class="back-header">' +
              '<button type="button" class="icon-button icon-button--soft back-button" data-action="back" aria-label="Voltar">' +
                ui.icon('chevronLeft', 'icon--sm') + '</button>' +
              '<h1 class="page-title" tabindex="-1">Notificações</h1>' +
            '</div>' +
          '</header>' +
          (unread.length
            ? '<div><button type="button" class="link-button" data-action="read-all">' + ui.icon('check', 'icon--sm') +
              'Marcar todas como lidas</button></div>'
            : '') +
          (unread.length ? group('notif-new', 'Novas', unread) : '') +
          (read.length ? group('notif-old', 'Anteriores', read) : '') +
          (!items.length
            ? '<div class="empty-state"><img class="empty-state__mascot" src="assets/images/mascote.png" width="624" height="647" alt="">' +
              '<p>Tudo em dia por aqui! Novidades dos amigos e lembretes de ofensiva aparecem nesta tela.</p></div>'
            : '') +
        '</div>';
    }

    draw();

    // Delegação no section (que permanece) para sobreviver aos redesenhos
    section.addEventListener('click', (event) => {
      const action = event.target.closest('[data-action]');
      if (action && action.dataset.action === 'back') {
        if (GoDo.router.previousPath()) window.history.back();
        else GoDo.router.navigate('/feed');
        return;
      }
      if (action && action.dataset.action === 'read-all') {
        state.markAllNotificationsRead();
        section.querySelector('h1').focus();
        return;
      }
      const link = event.target.closest('[data-notif-id]');
      if (link) {
        // Navega pelo roteador: marcar como lida redesenha a lista e removeria o link clicado
        event.preventDefault();
        state.markNotificationRead(link.dataset.notifId);
        GoDo.router.navigate(link.getAttribute('href').replace(/^#/, ''));
      }
    });

    const unsubscribe = state.on('notifications', () => {
      draw();
      section.classList.remove('screen--enter'); // sem repetir a animação de entrada a cada atualização
    });
    return unsubscribe;
  }
};
