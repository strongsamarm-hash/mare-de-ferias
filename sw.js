// Funcionamento offline. Ao publicar qualquer mudança, aumente a versão aqui e em VER (app.js).
// Só apaga caches deste app: os outros apps moram no mesmo endereço github.io.
const VERSAO='mare-ferias-v1.0.0';
const ARQUIVOS=['./','index.html','app.css','app.js','manifest.webmanifest','fontes/outfit.woff2','fontes/figtree.woff2','icones/icone-180.png','icones/icone-192.png','icones/icone-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSAO).then(c=>c.addAll(ARQUIVOS.map(a=>new Request(a,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('mare-ferias-')&&x!==VERSAO).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='ativar')self.skipWaiting()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
e.respondWith(caches.open(VERSAO).then(async c=>await c.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?await c.match('index.html'):null)||fetch(e.request)))});
