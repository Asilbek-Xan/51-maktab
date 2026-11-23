/* Admin panel push bildirishnomalari (sayt yopiq bo'lsa ham ishlaydi). */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data ? event.data.text() : '' }; }
  event.waitUntil(self.registration.showNotification(data.title || 'Yangi murojaat', {
    body: data.body || '',
    icon: '/icon.png',
    badge: '/icon.png',
    tag: data.tag || 'panel-new-message',
    renotify: true,
    data: { url: data.url || '/admin/messages' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/admin/messages', self.location.origin).href;
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of list) {
      if (new URL(client.url).pathname.startsWith('/admin')) {
        await client.focus();
        if ('navigate' in client) await client.navigate(url).catch(() => null);
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
