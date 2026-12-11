/* Счёт-космос: работа без интернета.
   Все файлы игры кладутся в кэш при первом открытии.
   Страница игры: сначала сеть (если есть интернет — сразу свежая версия), без сети — из кэша.
   Голос: из кэша, заново скачивается только когда меняется номер версии кэша.
   Прогресс ребёнка хранится не здесь (localStorage) и при обновлении не трогается. */
var CACHE = "schet-kosmos-v21";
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
  if(e.request.mode === "navigate"){
    /* сеть с ожиданием не дольше 4 секунд, иначе — сохранённая копия */
    e.respondWith(caches.open(CACHE).then(function(c){
      return new Promise(function(resolve){
        var done = false;
        function fromCache(){ c.match("index.html").then(function(hit){ if(!done){ done = true; resolve(hit || fetch(e.request)); } }); }
        var timer = setTimeout(fromCache, 4000);
        fetch(e.request, { cache:"no-cache" }).then(function(res){
          if(res && res.ok){ c.put("index.html", res.clone()); if(!done){ done = true; clearTimeout(timer); resolve(res); } }
          else { clearTimeout(timer); fromCache(); }
        }).catch(function(){ clearTimeout(timer); fromCache(); });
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
