const CACHE_NAME = "worktrack-cache";

const FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest"
];

// התקנה: שומר עותק של הקבצים לשימוש offline
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(FILES))
  );
  // הגרסה החדשה נכנסת לפעולה מיד, בלי לחכות
  self.skipWaiting();
});

// הפעלה: תופס שליטה בדף הפתוח
self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

// בקשות: קודם מהרשת (תמיד גרסה עדכנית), ואם אין חיבור - מהמטמון
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response && response.status === 200 && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
