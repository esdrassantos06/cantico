// Service Worker versionado da PWA Cântico.
// Assets estáticos com hash usam cache-first; navegação usa network-first com
// fallback para os ecrãs offline. Nunca guarda API, Server Actions ou partilha.

self.__CANTICO_PRECACHE__ = self.__CANTICO_PRECACHE__ || {
  version: "fallback",
  assets: [
    "/offline",
    "/offline/eventos",
    "/offline/repertorio",
    "/manifest.webmanifest",
    "/icons/icon-192x192.png",
    "/icons/icon-512x512.png",
    "/icons/badge-72x72.png",
  ],
};

try {
  importScripts("/sw-precache.js");
} catch {
  // Em desenvolvimento o manifesto gerado no build pode não existir.
}

const manifest = self.__CANTICO_PRECACHE__;
const CACHE_PREFIX = "cantico-";
const CACHE_NAME = `${CACHE_PREFIX}${manifest.version}`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const asset of manifest.assets) {
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            const response = await fetch(asset, { cache: "reload" });
            if (response.ok) {
              await cache.put(asset, response);
              break;
            }
          } catch {
            // Tenta novamente antes de seguir para o próximo asset.
          }
        }
      }
      await self.skipWaiting();
    }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(request, url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/brand/") ||
    url.pathname === "/manifest.webmanifest" ||
    ["script", "style", "font", "image", "manifest"].includes(
      request.destination,
    )
  );
}

async function cacheFirst(request) {
  const cached = await caches.match(request, {
    ignoreSearch: true,
    ignoreVary: true,
  });
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok && response.type === "basic") {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  }
  return response;
}

async function offlineFallback(pathname) {
  const target = pathname.startsWith("/eventos")
    ? "/offline/eventos"
    : pathname.startsWith("/repertorio")
      ? "/offline/repertorio"
      : "/offline";
  const cached = await caches.match(target, { ignoreVary: true });
  if (cached) return cached;
  const shell = await caches.match("/offline", { ignoreVary: true });
  return (
    shell ??
    new Response("Sem ligação. Abra a aplicação online para sincronizar dados.", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8" },
    })
  );
}

async function networkFirstNavigation(request, url) {
  try {
    return await fetch(request);
  } catch {
    return offlineFallback(url.pathname);
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/partilhar/")
  ) {
    return;
  }
  if (
    request.headers.get("RSC") === "1" ||
    request.headers.get("Next-Router-Prefetch") === "1" ||
    url.searchParams.has("_rsc")
  ) {
    return;
  }

  if (isStaticAsset(request, url)) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request, url));
  }
});

self.addEventListener("push", (event) => {
  let payload = {
    title: "Cântico",
    body: "",
    data: { url: "/" },
  };

  if (event.data) {
    try {
      const data = event.data.json();
      payload = {
        title: typeof data.title === "string" ? data.title : payload.title,
        body: typeof data.body === "string" ? data.body : "",
        data:
          data.data && typeof data.data === "object"
            ? { url: typeof data.data.url === "string" ? data.data.url : "/" }
            : { url: "/" },
      };
    } catch {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icons/icon-192x192.png",
      badge: "/icons/badge-72x72.png",
      data: payload.data,
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl =
    event.notification.data && typeof event.notification.data.url === "string"
      ? event.notification.data.url
      : "/";
  const url = new URL(targetUrl, self.location.origin);

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url === url.href && "focus" in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow) return self.clients.openWindow(url.href);
        return undefined;
      }),
  );
});
