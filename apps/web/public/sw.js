/* Service worker: shows push notifications and handles their buttons. No offline cache yet. */

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  /** @type {{ title?: string, body?: string, url?: string, tag?: string, actionToken?: string, actionLabel?: string }} */
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  const options = {
    body: data.body ?? '',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-96.png',
    lang: 'ro',
    tag: data.tag,
    renotify: Boolean(data.tag),
    data: { url: data.url ?? '/today', actionToken: data.actionToken },
    actions: data.actionToken ? [{ action: 'done', title: data.actionLabel ?? 'Făcut' }] : [],
  };
  event.waitUntil(self.registration.showNotification(data.title ?? 'Deprinderi', options));
});

self.addEventListener('notificationclick', (event) => {
  const { url = '/today', actionToken } = event.notification.data ?? {};
  event.notification.close();
  if (event.action === 'done' && actionToken) {
    event.waitUntil(checkIn(actionToken, url));
  } else {
    event.waitUntil(openApp(url));
  }
});

async function checkIn(token, url) {
  try {
    const res = await fetch('/api/push/action/check-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await broadcast({ type: 'checked-in' });
  } catch {
    // Could not check in from here (offline, or the habit changed): open the app instead.
    await openApp(url);
  }
}

async function broadcast(message) {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const client of windows) client.postMessage(message);
}

async function openApp(url) {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const existing = windows.find((c) => new URL(c.url).origin === self.location.origin);
  if (existing) {
    await existing.focus();
    existing.postMessage({ type: 'navigate', url });
    return;
  }
  await self.clients.openWindow(url);
}
