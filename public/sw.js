// Service Worker base da PWA Cântico.
// O tratamento completo de eventos push e clique em notificações será expandido na Fase 5.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});
