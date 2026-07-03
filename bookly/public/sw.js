const CACHE = "bookly-v1";
const urlsToCache = ["/"];

self.addEventListener("install", (event: ExtendableEvent) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(urlsToCache))
  );
});

self.addEventListener("fetch", (event: FetchEvent) => {
  event.respondWith(
    caches.match(event.request).then((response) => response ?? fetch(event.request))
  );
});

self.addEventListener("push", (event: PushEvent) => {
  let data: { title?: string; body?: string; icon?: string } = {};
  try {
    data = event.data?.json() ?? {};
  } catch {
    data = { title: "BOOKLY" };
  }

  const options: NotificationOptions = {
    body: data.body ?? "",
    icon: data.icon ?? "/favicon.ico",
    badge: "/favicon.ico",
  };

  event.waitUntil(
    self.registration.showNotification(data.title ?? "BOOKLY", options)
  );
});
