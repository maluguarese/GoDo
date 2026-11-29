/*
 * Service worker mínimo do GoDo: só existe para mostrar a notificação
 * "Foco interrompido!" no Android (onde new Notification() não funciona) e
 * trazer o app de volta ao tocar nela. Não guarda nada em cache.
 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((client) => 'focus' in client);
      if (open) return open.focus();
      return self.clients.openWindow ? self.clients.openWindow('./#/sessao') : null;
    })
  );
});
