/* Счёт-космос: работа без интернета.
   Все файлы игры кладутся в кэш при первом открытии. Дальше игра открывается из кэша,
   а свежая версия тихо скачивается в фоне и включается при следующем запуске. */
var CACHE = "schet-kosmos-v15";
var FILES = ["./", "index.html", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "apple-touch-icon.png"];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return c.addAll(FILES).then(function(){
      /* записанный голос Ани — большой файл: качаем один раз при установке версии, если он есть */
      return Promise.all(["voice.js", "voice-tasks.js"].map(function(f){
        return c.add(new Request(f, { cache:"reload" })).catch(function(){});
      }));
    });
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  if(e.request.method !== "GET") return;
  if(/\/voice(-tasks)?\.js$/.test(new URL(e.request.url).pathname)){
    e.respondWith(caches.open(CACHE).then(function(c){
      return c.match(e.request, { ignoreSearch:true }).then(function(hit){
        return hit || fetch(e.request).then(function(res){ if(res && res.ok) c.put(e.request, res.clone()); return res; });
      });
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(function(c){
    return c.match(e.request, { ignoreSearch:true }).then(function(hit){
      var net = fetch(e.request).then(function(res){
        if(res && res.ok) c.put(e.request, res.clone());
        return res;
      }).catch(function(){ return hit; });
      return hit || net;
    });
  }));
});
