const V="karkaba-v56";
const FILES=["./", "index.html", "css/style.css", "js/icons.js", "js/icons.js", "js/app.js", "js/data.js", "js/data2.js", "js/data3.js", "js/g_akbar.js", "js/g_ana.js", "js/g_aqrab.js", "js/g_bara.js", "js/g_bomb.js", "js/g_dice.js", "js/g_fawazir.js", "js/g_fina.js", "js/g_gabein.js", "js/g_ghamza.js", "js/g_group.js", "js/g_hakem.js", "js/g_hokaya.js", "js/g_lawha.js", "js/g_ghorfa.js", "js/g_bakas.js", "js/g_gawabghalat.js", "js/g_kelma.js", "js/g_mafia.js", "js/g_mamnooa.js", "js/g_mumathil.js", "js/g_quiz.js", "js/g_rassam.js", "js/g_roulette.js", "js/g_tlatla.js", "js/g_trivia.js", "js/intro.js", "js/g_emoji.js"].map(f=>f+(f.endsWith(".css")||f.endsWith(".js")?"?v=56":""));
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(FILES.map(f=>c.add(new Request(f,{cache:"reload"})).catch(()=>{})))).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{
  const r=e.request; if(r.method!=="GET") return;
  const u=new URL(r.url);
  if(r.mode==="navigate"||((r.headers.get("accept")||"").includes("text/html"))){
    e.respondWith(fetch(r).then(res=>{
      if(res&&res.status===200){const cp=res.clone();return caches.open(V).then(c=>c.put(r,cp)).catch(()=>{}).then(()=>res);}
      return res;
    }).catch(()=>caches.match(r,{ignoreSearch:false}).then(m=>m||caches.match(r,{ignoreSearch:true})).then(m=>m||caches.match("index.html"))));
    return;
  } if(u.pathname.indexOf("/download/")===0) return;
  if(/nap5k|n6wxm|monetag/.test(u.host)) return;
  e.respondWith(caches.match(r,{ignoreSearch:false}).then(m=>m||caches.match(r,{ignoreSearch:true})).then(m=>m||fetch(r).then(res=>{
    if(res&&res.status===200&&(u.origin===location.origin||/fonts\.(googleapis|gstatic)\.com/.test(u.host))){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));}
    return res;}).catch(()=>caches.match("index.html"))));
});
