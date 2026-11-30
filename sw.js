// TeacherFlow 서비스 워커: 한 번 열어 본 화면은 인터넷이 약해도 열리게 해 줍니다.
// 항상 인터넷에서 최신 파일을 먼저 받아오고, 실패하면 저장해 둔 파일을 보여줍니다.
const CACHE = "teacherflow-v7-2";
const PRECACHE = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];
const SKIP_HOSTS = ["firestore.googleapis.com", "identitytoolkit.googleapis.com", "securetoken.googleapis.com", "firebaseio.com"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const host = new URL(r.url).hostname;
  if (SKIP_HOSTS.some((h) => host === h || host.endsWith("." + h))) return; // 로그인·저장 통신은 건드리지 않음
  if (!["document", "script", "style", "font", "image", "manifest"].includes(r.destination)) return;
  e.respondWith(
    fetch(r)
      .then((res) => {
        if (res && (res.ok || res.type === "opaque")) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(r, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(r).then((m) => m || (r.destination === "document" ? caches.match("./index.html") : undefined)))
  );
});
