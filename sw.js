/* Космоматика 5.13.11. Венера. Прежние адрес и ключи прогресса сохранены.
   Записи мастерской, Урана и Венеры встроены в index.html. Переиспользуем только неизменённые voice.js и voice-tasks.js. */
var CACHE = "schet-kosmos-v41";
var VOICE_SOURCES = ["schet-kosmos-v40", "schet-kosmos-v39", "schet-kosmos-v38", "schet-kosmos-v37", "schet-kosmos-v36", "schet-kosmos-v35", "schet-kosmos-v34", "schet-kosmos-v33", "schet-kosmos-v32", "schet-kosmos-v31", "schet-kosmos-v30", "schet-kosmos-v29", "schet-kosmos-v28", "schet-kosmos-v27", "schet-kosmos-v26", "schet-kosmos-v25", "schet-kosmos-v24", "schet-kosmos-v23", "schet-kosmos-v22"];
var FILES = ["index.html", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "apple-touch-icon.png"];

function cacheVoice(c, f){
  var req = new Request(f, { cache:"reload" });
  // В предыдущих сборках были те же записи. Обновление доступно с любой из них.
  function reuse(index){
    if(index >= VOICE_SOURCES.length) return c.add(req);
    return caches.match(req, { cacheName:VOICE_SOURCES[index], ignoreSearch:true }).then(function(hit){
      if(hit && hit.ok && hit.status === 200) return c.put(req, hit);
      return reuse(index + 1);
    });
  }
  return reuse(0);
}
self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return c.addAll(FILES.map(function(f){ return new Request(f, { cache:"reload" }); })).then(function(){
      return Promise.all(["voice.js", "voice-tasks.js"].map(function(f){ return cacheVoice(c, f); }));
    });
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){
      return /^schet-kosmos-v[0-9]+$/.test(k) && Number(k.split("-v")[1]) < Number(CACHE.split("-v")[1]);
    }).map(function(k){ return caches.delete(k); }));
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
