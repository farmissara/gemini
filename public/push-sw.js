self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      try {
        const text = event.data.text();
        payload = text ? { body: text } : {};
      } catch {
        payload = {};
      }
    }
  }

  const rawTitle = typeof payload.title === 'string' && payload.title.trim()
    ? payload.title.trim()
    : 'BaanPakKru (บ้านพักครู)';
  const title = /baanpakkru|บ้านพักครู/i.test(rawTitle)
    ? rawTitle
    : `BaanPakKru · ${rawTitle}`;
  const body = typeof payload.body === 'string' && payload.body.trim()
    ? payload.body.trim()
    : 'มีการแจ้งเตือนใหม่จากโรงเรียน';
  const url = typeof payload.url === 'string' && payload.url.trim() ? payload.url.trim() : '/';
  const tag = typeof payload.tag === 'string' && payload.tag.trim()
    ? payload.tag.trim()
    : `baanpakkru-${Date.now()}`;
  const isUrgent = Boolean(payload.urgent || payload.priority === 'urgent');
  const vibrate = Array.isArray(payload.vibrate) && payload.vibrate.length > 0
    ? payload.vibrate
    : isUrgent
      ? [280, 100, 280, 100, 320]
      : [200, 100, 200];

  const options = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-badge-96x96.png',
    tag,
    renotify: true,
    silent: false,
    vibrate,
    requireInteraction: isUrgent,
    timestamp: Date.now(),
    data: {
      url,
      category: typeof payload.category === 'string' ? payload.category : 'system',
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const rawUrl = event.notification?.data?.url || '/';
  let requestedUrl = `${self.location.origin}/`;
  try {
    const parsed = new URL(rawUrl, self.location.origin);
    requestedUrl = parsed.origin === self.location.origin ? parsed.href : `${self.location.origin}/`;
  } catch {
    requestedUrl = `${self.location.origin}/`;
  }

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin)) {
        if ('navigate' in client && client.url !== requestedUrl && rawUrl !== '/') {
          try {
            await client.navigate(requestedUrl);
          } catch {
            // ignore navigation failure on frozen tab
          }
        }
        await client.focus();
        return;
      }
    }
    await self.clients.openWindow(requestedUrl);
  })());
});
