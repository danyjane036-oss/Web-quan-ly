/* Nhận thông báo nhắc hẹn của sổ Calories */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.title || 'Calories', { body: d.body || '', tag: d.tag || 'calo', icon: '/icon-192.png', data: { url: d.url || '/calories' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = e.notification.data.url;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async all => {
    const open = all.find(c => new URL(c.url).pathname === '/calories');
    if (!open) return self.clients.openWindow(url);
    await open.focus(); open.postMessage({ go: url });
  }));
});
