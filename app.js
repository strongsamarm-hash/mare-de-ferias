'use strict';
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'],MESL=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'],SEM=['dom','seg','ter','qua','qui','sex','sáb'];
const ST={planejada:'Planejada',aprovada:'Aprovada',ferias:'Em férias',confirmar:'Confirmar retorno',concluida:'Concluída',cancelada:'Cancelada'};
// datas como número de dias (UTC), sem fuso
const N=(y,m,d)=>Date.UTC(y,m,d)/864e5,D=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?N(+m[1],m[2]-1,+m[3]):NaN},dt=n=>new Date(n*864e5),iso=n=>dt(n).toISOString().slice(0,10);
const p2=n=>String(n).padStart(2,'0'),fc=n=>{const d=dt(n);return d.getUTCDate()+' '+MES[d.getUTCMonth()]},fl=n=>{const d=dt(n);return p2(d.getUTCDate())+'/'+p2(d.getUTCMonth()+1)+'/'+d.getUTCFullYear()},dow=n=>dt(n).getUTCDay();
const hoje=()=>{const d=new Date();return N(d.getFullYear(),d.getMonth(),d.getDate())},addY=(n,k)=>{const d=dt(n);return N(d.getUTCFullYear()+k,d.getUTCMonth(),d.getUTCDate())};
const pl=(n,a,b)=>n+' '+(n==1?a:b),nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const parseBR=s=>{const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s.trim());if(!m)return NaN;const n=N(+m[3],m[2]-1,+m[1]);return dt(n).getUTCMonth()==m[2]-1?n:NaN};
const CFG0={lim:2,des:'dom',fer:'',emp:''};
let real={pessoas:{},ferias:{},config:{}},S=real,demo=false,modo='load',M=null,upd=null,arrastou=false,tab='ano',fst='',Y=new Date().getFullYear()+(new Date().getMonth()>=10?1:0),edP=null,edF=null;
const cfg=()=>({...CFG0,...S.config.geral}),P=()=>Object.entries(S.pessoas).map(([id,p])=>({...p,id})).sort((a,b)=>String(a.nome).localeCompare(b.nome,'pt')),F=()=>Object.entries(S.ferias).filter(([,v])=>S.pessoas[v.p]&&!isNaN(D(v.ini))).map(([id,v])=>norm({...v,id}));
const norm=v=>{v.a=D(v.ini);v.dias=+v.dias||0;v.ab=+v.ab||0;v.b=v.a+v.dias-1;v.cic=+v.cic||0;v.s=stat(v);return v};
const stat=v=>{const h=hoje();return v.st!='aprovada'?(ST[v.st]?v.st:'planejada'):v.b<h?'confirmar':v.a<=h?'ferias':'aprovada'};
const ativa=v=>v.st!='cancelada';
// feriados nacionais + locais
let fMemo={};
function feriados(y){const c=cfg(),k=y+c.fer;if(fMemo[k])return fMemo[k];const m=new Map([[N(y,0,1),'Confraternização'],[N(y,3,21),'Tiradentes'],[N(y,4,1),'Dia do Trabalho'],[N(y,8,7),'Independência'],[N(y,9,12),'N. Sra. Aparecida'],[N(y,10,2),'Finados'],[N(y,10,15),'República'],[N(y,10,20),'Consciência Negra'],[N(y,11,25),'Natal']]);
const a=y%19,b=y/100|0,cc=y%100,d=(19*a+b-(b/4|0)-((b-((b+8)/25|0)+1)/3|0)+15)%30,e=(32+2*(b%4)+2*(cc/4|0)-d-cc%4)%7,f=d+e-7*((a+11*d+22*e)/451|0)+114;m.set(N(y,(f/31|0)-1,f%31+1)-2,'Sexta-feira Santa');
for(const l of c.fer.split('\n')){const r=/^\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\s*(.*)$/.exec(l);if(r&&(!r[3]||+r[3]==y))m.set(N(y,r[2]-1,+r[1]),r[4]||'Feriado')}
return fMemo[k]=m}
const fer=n=>feriados(dt(n).getUTCFullYear()).get(n),desc=n=>dow(n)==0||cfg().des=='sd'&&dow(n)==6,livre=n=>dow(n)%6==0||!!fer(n);
// ciclos aquisitivo/concessivo
const ciclo=(p,i)=>{const a=D(p.adm);return{i,ini:addY(a,i),aq:addY(a,i+1)-1,lim:addY(a,i+2)-1}},cicloAtual=a=>{let i=0;while(addY(a,i+2)-1<hoje())i++;return i};
const rot=c=>dt(c.ini).getUTCFullYear()+'–'+dt(c.aq+1).getUTCFullYear();
const doCiclo=(p,i,fs,x)=>fs.filter(v=>v.p==p.id&&v.cic==i&&ativa(v)&&v.id!=x),saldo=(p,i,fs,x)=>(+p.dias||30)-doCiclo(p,i,fs,x).reduce((s,v)=>s+v.dias+v.ab,0);
const daVez=(p,fs)=>{let i=+p.c0||0;while(saldo(p,i,fs)<=0&&i<(+p.c0||0)+40)i++;return i};
// k: 2 impede salvar, 1 irregular, 0 atenção
function checar(v,fs,rapido){const p={...S.pessoas[v.p],id:v.p},o=[],h=hoje(),c=ciclo(p,v.cic),dir=+p.dias||30,irm=doCiclo(p,v.cic,fs,v.id),ps=[...irm.map(x=>x.dias),v.dias],ab=irm.reduce((s,x)=>s+x.ab,0)+v.ab,res=dir-ps.reduce((a,b)=>a+b,0)-ab,add=(k,m)=>o.push({k,m});
if(!ativa(v))return o;
if(res<0)add(2,`Passa ${pl(-res,'dia','dias')} do saldo deste período.`);
const cho=fs.find(x=>x.p==v.p&&x.id!=v.id&&ativa(x)&&x.a<=v.b&&x.b>=v.a);if(cho)add(2,`Já há férias desta pessoa de ${fc(cho.a)} a ${fc(cho.b)}.`);
if(v.st=='concluida')return o;
if(dir>=14){if(v.dias<5)add(1,'Nenhum período pode ter menos de 5 dias.');if(ps.length>3)add(1,'Mais de 3 períodos no mesmo ciclo.');
if(Math.max(...ps)<14&&(res<14||ps.length>=3))add(1,'Nenhum período chega a 14 dias, e o saldo já não permite.');
if(res>0&&(res<5||ps.length>=3))add(1,`${res==1?'Sobra 1 dia':'Sobram '+res+' dias'} que não formam outro período válido.`)}
if(ab>Math.floor(dir/3))add(1,`A venda é limitada a ${Math.floor(dir/3)} dias.`);
for(const k of[1,2])if(desc(v.a+k)||fer(v.a+k)){add(1,`Início em ${SEM[dow(v.a)]}, na véspera de ${fer(v.a+k)||'descanso semanal'}.`);break}
if(desc(v.a)||fer(v.a))add(0,`Começa em ${fer(v.a)||'dia de descanso'}.`);
if(v.b>c.lim)add(1,`Passa do prazo legal (${fl(c.lim)}): risco de pagamento em dobro.`);
if(v.a<=c.aq)add(0,`Antecipada: o direito só completa em ${fl(c.aq+1)}.`);
if(v.st=='planejada'&&v.a>=h&&v.a-h<30)add(0,'Faltam menos de 30 dias para o início, prazo do aviso ao empregado.');
const lim=cfg().lim,out=fs.filter(x=>x.id!=v.id&&x.p!=v.p&&ativa(x)&&x.a<=v.b&&x.b>=v.a);let mx=0;for(const x of[v,...out]){const d=Math.max(x.a,v.a);mx=Math.max(mx,1+out.filter(z=>z.a<=d&&z.b>=d).length)}
if(mx>lim)add(0,`${mx} pessoas fora ao mesmo tempo (limite: ${lim}).`);
if(p.cob&&out.some(x=>x.p==p.cob))add(0,`${S.pessoas[p.cob]?.nome||'Quem cobre'} faz a cobertura e também estará de férias.`);
if(out.some(x=>S.pessoas[x.p]?.cob==v.p))add(0,'Esta pessoa cobre alguém que estará de férias.');
return o}
function sugerir(p,cic,dias,ab,x){const fs=F(),c=ciclo(p,cic),r=[],de=Math.max(hoje()+30,c.aq+1),ate=Math.min(c.lim-dias+1,de+420);
for(let a=de;a<=ate;a++){const v={id:x,p:p.id,cic,a,dias,ab,b:a+dias-1,st:'planejada'};if(checar(v,fs).length)continue;let e=0,k=a-1;while(livre(k)&&e<9){e++;k--}k=v.b+1;while(livre(k)&&e<9){e++;k++}
const pico=fs.filter(z=>ativa(z)&&z.id!=x&&z.a<=v.b&&z.b>=v.a).length;r.push({a,b:v.b,e,n:e-pico*2})}
r.sort((q,w)=>w.n-q.n||q.a-w.a);const s=[];for(const q of r)if(s.length<4&&s.every(w=>Math.abs(w.a-q.a)>20))s.push(q);return s.sort((q,w)=>q.a-w.a)}

// armazenamento: IndexedDB como principal, localStorage como espelho, um ponto de retorno por dia
const LS='mare-ferias',LM='mare-ferias-meta';let idb=null;
const ls=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');localStorage.setItem(k,JSON.stringify(v));return true}catch{return null}};
const meta=o=>{const m=ls(LM)||{};if(o)ls(LM,Object.assign(m,o));return m};
const abreDB=()=>new Promise(r=>{try{const q=indexedDB.open('mare-ferias',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
const lê=k=>new Promise(r=>{if(!idb)return r(null);const q=idb.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>r(q.result??null);q.onerror=()=>r(null)});
const poe=(k,v)=>new Promise(r=>{if(!idb)return r(false);const t=idb.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>r(true);t.onerror=t.onabort=()=>r(false)});
const canal='BroadcastChannel'in window?new BroadcastChannel('mare-ferias'):null;
const copia=o=>JSON.parse(JSON.stringify(o)),tem=o=>o&&Object.keys(o.pessoas||{}).length;
let fila=Promise.resolve();
function guarda(antes){const d={...copia(real),quando:Date.now()};fila=fila.then(async()=>{const hj=iso(hoje());if(tem(antes)){const ps=await lê('pontos')||[];if(!ps.some(p=>p.dia==hj)){ps.unshift({dia:hj,quando:Date.now(),dados:antes});await poe('pontos',ps.slice(0,10))}}
const a=await poe('dados',d),b=ls(LS,d);canal?.postMessage(1);const m=meta();if(!m.ini)meta({ini:Date.now()});meta({mud:(m.mud||0)+1});return a||!!b});return fila}
async function grava(ops){if(modo=='load'&&!demo)return false;const antes=demo?null:copia(real),ant=ops.map(([c,i])=>[c,i,S[c][i]||null]);
for(const[c,i,o]of ops)o?S[c][i]=o:delete S[c][i];fMemo={};render();if(demo)return ant;
if(!await guarda(antes)){for(const[c,i,o]of ant)o?real[c][i]=o:delete real[c][i];render();toast('O aparelho não deixou salvar. Verifique o espaço livre.');return false}
avisos();return ant}
canal&&(canal.onmessage=async()=>{const d=await lê('dados');if(d){for(const c of['pessoas','ferias','config'])real[c]=d[c]||{};fMemo={};render()}});
let tt;function toast(m,un,lb='Desfazer'){$('undo').textContent=lb;$('toastT').textContent=m;$('undo').hidden=!un;$('undo').onclick=()=>{$('toast').hidden=true;un()};$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,un?8000:4500)}

// desenho do mar
function mar(){const svg=$('mar'),W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const box=$('kpi').getBoundingClientRect(),pd=parseFloat(getComputedStyle($('kpi')).paddingLeft),G=box.left+pd,L=box.width-2*pd,y0=N(Y,0,1),T=N(Y+1,0,1)-y0,X=d=>G+(d-y0)/T*L,h=hoje(),lim=cfg().lim,fs=F().filter(v=>ativa(v)&&v.b>=y0&&v.a<y0+T);
const n=Array.from({length:T},(_,i)=>fs.filter(v=>v.a<=y0+i&&v.b>=y0+i).length),mx=Math.max(lim+1,...n),B=H-72,A=H*.38,yy=c=>B-c/mx*A,dl=n.map((_,i)=>Math.max(...n.slice(Math.max(0,i-5),i+6))),sm=i=>{let s=0,q=0;for(let k=-9;k<=9;k++)if(dl[i+k]!=null){const z=1+Math.cos(k/10*Math.PI);s+=dl[i+k]*z;q+=z}return s/q},wy=i=>yy(sm(Math.max(0,Math.min(T-1,i))))+Math.sin(i/5)*1.8;
let w=`M0 ${H}L0 ${wy(0)}`;for(let i=0;i<T;i+=2)w+=`L${X(y0+i).toFixed(1)} ${wy(i).toFixed(1)}`;w+=`L${W} ${wy(T-1)}L${W} ${H}Z`;
const ly=yy(lim+.45),sx=h<y0?G+L*.06:h>=y0+T?G+L*.94:X(h),sf=(sx-G)/L,sy=H*.25-Math.sin(sf*Math.PI)*H*.1+8;
let bo='',ult=-99,mn=W<600?44:38;for(const v of[...fs].sort((a,b)=>a.a-b.a)){const m=Math.max(y0,Math.min(y0+T-1,(v.a+v.b)/2|0)),x=Math.max(20,Math.min(W-20,X(m)));if(x-ult<mn)continue;ult=x;const nm=S.pessoas[v.p].nome,ini=nm.split(/\s+/).filter(Boolean).map(q=>q[0]).filter((q,i,a)=>i==0||i==a.length-1).join('').toUpperCase();
bo+=`<g class="boat" data-v="${esc(v.id)}" tabindex="0" role="button" aria-label="${esc(nm)}, ${fc(v.a)} a ${fc(v.b)}" transform="translate(${x.toFixed(1)} ${(wy(m-y0)+3).toFixed(1)})"><g><rect x="-20" y="-46" width="40" height="56" fill="transparent"/><path d="M0-6V-44" stroke="var(--ink)" stroke-width="2"/><path d="M2-42Q22-26 20-9H2Z" fill="var(--${v.s})"/><path d="M-2-38Q-14-22-15-9H-2Z" fill="var(--bg)"/><path d="M-19-5H21Q17 8 8 8H-7Q-15 8-19-5Z" fill="var(--deep)"/><path d="M-19-5H21L20-1H-18Z" fill="var(--sun)"/><text x="1" y="5.500" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${esc(ini)}</text></g></g>`}
svg.innerHTML=`<defs><clipPath id="ck"><rect width="${W}" height="${ly}"/></clipPath><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sea)"/><stop offset="1" stop-color="var(--deep)"/></linearGradient></defs>
<circle cx="${sx}" cy="${sy}" r="${W<600?20:30}" fill="var(--sun)"/><circle cx="${sx}" cy="${sy}" r="${W<600?29:43}" fill="var(--sun)" opacity=".25"/>
<path d="M0 ${H*.66}Q${W*.16} ${H*.36} ${W*.36} ${H*.6}T${W*.72} ${H*.52}T${W} ${H*.5}V${H}H0Z" fill="var(--dune)"/><path d="M${W*.16} ${H*.462}Q${W*.27} ${H*.5} ${W*.36} ${H*.6}Q${W*.3} ${H*.7} ${W*.1} ${H*.8}Q${W*.24} ${H*.6} ${W*.16} ${H*.462}Z" fill="var(--dune2)"/>
<path d="M0 ${H*.8}Q${W*.3} ${H*.62} ${W*.55} ${H*.76}T${W} ${H*.62}V${H}H0Z" fill="var(--dune2)"/>
<path d="${w}" fill="url(#ag)"/><path d="${w}" fill="var(--hot)" clip-path="url(#ck)"/>
<path d="M0 ${ly}H${W}" stroke="var(--ink)" stroke-width="1.500" stroke-dasharray="5 6" opacity=".6"/><text x="${W-G}" y="${ly-7}" text-anchor="end" font-size="13" font-weight="600" fill="var(--ink)">Limite: ${lim} fora</text>${bo}
${MES.map((m,i)=>`<text x="${(X(N(Y,i,1))+X(N(Y,i+1,1)))/2}" y="${H-12}" text-anchor="middle" font-size="13" font-weight="600" fill="#fff">${W<600?m[0].toUpperCase():m}</text>`).join('')}`}

const rest=(p,fs)=>{const i=daVez(p,fs),c=ciclo(p,i);return{c,s:saldo(p,i,fs)}};
const per=v=>`${fc(v.a)} a ${fc(v.b)} (${v.dias} d)`;
const acao=v=>v.s=='planejada'?['aprovada','Aprovar']:v.s=='confirmar'||v.s=='ferias'?['concluida','Concluir']:v.s=='concluida'?['aprovada','Reabrir']:v.s=='cancelada'?['planejada','Reativar']:null;
const btA=v=>{const a=acao(v);return a?`<button data-st="${esc(v.id)}|${a[0]}">${a[1]}</button>`:''};
const cor=s=>`style="--c:var(--${s})"`;
function render(){const ps=P(),fs=F(),h=hoje(),y0=N(Y,0,1),y1=N(Y+1,0,1)-1,c=cfg(),pronto=modo!='load'||demo;
$('ano').textContent=Y;$('carrega').hidden=pronto;$('vazio').hidden=!pronto||ps.length>0;$('app').hidden=!ps.length;
avisos();
const no=fs.filter(v=>v.b>=y0&&v.a<=y1),at=no.filter(ativa),fora=fs.filter(v=>v.s=='ferias'),prox=fs.filter(v=>ativa(v)&&v.a>h).sort((a,b)=>a.a-b.a)[0],con=at.filter(v=>v.s=='concluida').length;
let sem=0;for(const p of ps)for(let i=+p.c0||0;ciclo(p,i).lim<=y1;i++)sem+=Math.max(0,saldo(p,i,fs));
$('kpi').innerHTML=[[fora.length,fora.length?fora.map(v=>S.pessoas[v.p].nome.split(' ')[0]).join(', ')+' de férias hoje':'de férias hoje'],[prox?fc(prox.a):'–',prox?'próxima saída: '+S.pessoas[prox.p].nome:'nenhuma saída marcada'],[con+'/'+at.length,'períodos concluídos em '+Y],[sem,'dias vencem até dez/'+Y+' e estão sem data']].map(([b,t])=>`<div><b>${esc(b)}</b><span>${esc(t)}</span></div>`).join('');
mar();if(!ps.length)return;
// alertas
const al=[];for(const p of ps){const{c:k,s}=rest(p,fs),q=k.lim-h;if(q<0)al.push([0,1,`${p.nome}: prazo venceu em ${fl(k.lim)} com ${pl(s,'dia','dias')} de saldo.`,'p|'+p.id,'Programar']);else if(q<=120)al.push([1,1,`${p.nome}: ${pl(s,'dia','dias')} sem data, prazo final ${fl(k.lim)}.`,'p|'+p.id,'Programar'])}
for(const v of fs){const nm=S.pessoas[v.p].nome;if(v.s=='confirmar')al.push([2,0,`${nm}: férias terminaram em ${fc(v.b)}. Confirme o retorno.`,'s|'+v.id+'|concluida','Concluir']);else if(v.s=='planejada'&&v.a<=h)al.push([1,1,`${nm}: início em ${fc(v.a)} passou sem aprovação.`,'v|'+v.id,'Revisar']);
if(ativa(v)&&v.s!='concluida'&&v.s!='confirmar'){const i=checar(v,fs).sort((a,b)=>b.k-a.k);if(i.length)al.push([i[0].k?1:3,i[0].k?1:0,`${nm}, ${fc(v.a)}: ${i[0].m}${i.length>1?` E mais ${i.length-1}.`:''}`,'v|'+v.id,'Revisar'])}}
al.sort((a,b)=>a[0]-b[0]);$('alBox').hidden=!al.length;$('alertas').innerHTML=al.slice(0,mais?99:nAl()).map(a=>`<div class="${a[1]?'g':''}"><span>${esc(a[2])}</span><button data-al="${esc(a[3])}">${a[4]}</button></div>`).join('')+(al.length>nAl()?`<button class="lk" data-mais style="justify-self:start">${mais?'Mostrar menos':`Ver todos (${al.length})`}</button>`:'');
// filtros
const ar=[...new Set(ps.map(p=>p.area).filter(Boolean))].sort(),av=$('area').value;$('area').innerHTML='<option value="">Todas as áreas</option>'+ar.map(a=>`<option>${esc(a)}</option>`).join('');$('area').value=ar.includes(av)?av:'';$('areas').innerHTML=ar.map(a=>`<option value="${esc(a)}">`).join('');
$('chips').hidden=tab=='pes';$('chips').innerHTML=Object.entries(ST).map(([k,t])=>[k,t,no.filter(v=>v.s==k).length]).filter(x=>x[2]||x[0]==fst).map(([k,t,n])=>`<button data-f="${k}" aria-pressed="${fst==k}" ${cor(k)}><i class="dot"></i>${t} ${n}</button>`).join('');
for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-selected',b.dataset.tab==tab);
const sa=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),q=sa($('busca').value),vis=ps.filter(p=>sa(p.nome+' '+p.func).includes(q)&&(!$('area').value||p.area==$('area').value)),ids=new Set(vis.map(p=>p.id)),T=y1-y0+1,pc=d=>(d-y0)/T*100,ok=v=>!fst||v.s==fst;
let o='';
if(tab=='ano'){o=`<div class="meses">${MES.map(m=>`<span>${innerWidth<600?m[0].toUpperCase():m}</span>`).join('')}</div>`+vis.map(p=>{const mv=no.filter(v=>v.p==p.id&&ok(v)).sort((a,b)=>a.a-b.a);if(fst&&!mv.length)return'';const{c:k,s}=rest(p,fs);
return`<div class="lane"><div class="lt"><button data-p="${esc(p.id)}">${esc(p.nome)}</button><small>${mv.length?mv.map(per).join(' · '):`${s} dias sem data`}</small></div><div class="tr">${mv.map(v=>{const a=Math.max(v.a,y0),b=Math.min(v.b,y1),r=v.s!='concluida'&&checar(v,fs).some(i=>i.k);return`<button class="bar ${v.s} ${r?'r':''} ${v.s=='planejada'||v.s=='aprovada'?'mv':''}" ${cor(v.s).slice(0,-1)};left:${pc(a)}%;width:${(b-a+1)/T*100}%" data-v="${esc(v.id)}" aria-label="${esc(p.nome)}, ${per(v)}, ${ST[v.s]}"></button>`}).join('')}${k.lim>=y0&&k.lim<=y1?`<i class="lm" style="left:${pc(k.lim)}%"></i>`:''}${h>=y0&&h<=y1?`<i class="hj" style="left:${pc(h)}%"></i>`:''}</div></div>`}).join('')+`<p class="dica">Toque numa barra para editar ou arraste para mudar a data. Bandeirinha: prazo final para usar o saldo.${h>=y0&&h<=y1?' Traço escuro: hoje.':''} Contorno vermelho: regra a revisar.</p>`}
else if(tab=='mes')o=mes(ids,fs);
else if(tab=='pes')o='<div class="cards">'+vis.map(p=>{const{c:k,s}=rest(p,fs),cs=doCiclo(p,k.i,fs).sort((a,b)=>a.a-b.a),dir=+p.dias||30,cel=[],todos=fs.filter(v=>v.p==p.id&&ativa(v)&&(v.cic==k.i||v.b>=h)).sort((a,b)=>a.a-b.a);for(const v of cs)for(let i=0;i<v.dias;i++)cel.push(`<i ${cor(v.s)}></i>`);const vd=cs.reduce((a,v)=>a+v.ab,0);for(let i=0;i<vd;i++)cel.push('<i style="--c:var(--mut)"></i>');while(cel.length<dir)cel.push('<i></i>');
return`<article class="card"><div><h3>${esc(p.nome)}</h3><p>${esc([p.func,p.area].filter(Boolean).join(', '))||'Função não informada'}</p></div><div class="reg" role="img" aria-label="${dir-s} de ${dir} dias programados">${cel.join('')}</div><p><b style="color:var(--ink)">${s} de ${dir} dias sem data</b>${vd?`, ${vd} vendidos`:''}<br>Período ${rot(k)}, usar até ${fl(k.lim)}${p.cob&&S.pessoas[p.cob]?`<br>Cobertura: ${esc(S.pessoas[p.cob].nome)}`:''}</p>${todos.map(v=>`<span class="st" ${cor(v.s)}><i class="dot"></i>${per(v)}, ${ST[v.s].toLowerCase()}</span>`).join('')}<div class="row"><button class="go" data-n="${esc(p.id)}">Programar</button><button data-p="${esc(p.id)}">Editar</button></div></article>`}).join('')+'</div>';
else{const ev=no.filter(v=>ids.has(v.p)&&ok(v)).sort((a,b)=>a.a-b.a);let m=-1;o=ev.map(v=>{const d=dt(Math.max(v.a,y0)),t=d.getUTCMonth()!=m?`<h3 class="mes">${MESL[m=d.getUTCMonth()]}</h3>`:'',p=S.pessoas[v.p],fut=v.a>h&&ativa(v);
return t+`<div class="ev"><span class="d">${dt(v.a).getUTCDate()}<small>${SEM[dow(v.a)]}, ${v.dias} d</small></span><div><b>${esc(p.nome)}</b><small>${fc(v.a)} a ${fc(v.b)}${v.d13?', com 13º':''}${v.ab?`, vende ${v.ab} d`:''}</small>${fut?`<small>Avisar até ${fc(v.a-30)}, pagar até ${fc(v.a-2)}</small>`:''}${v.obs?`<small>${esc(v.obs)}</small>`:''}</div><span class="st" ${cor(v.s)}><i class="dot"></i>${ST[v.s]}</span><span class="row">${btA(v)}<button data-v="${esc(v.id)}">Editar</button></span></div>`}).join('')||`<p>Nenhum período em ${Y} com esses filtros.</p>`}
$('view').innerHTML=(vis.length?o:'<p>Ninguém encontrado com essa busca.</p>')}
let mais=false;const nAl=()=>innerWidth>=1000?7:3;
function avisos(){const m=meta(),ult=m.bk||m.ini,dd=ult?Math.floor((Date.now()-ult)/864e5):0,bk=!demo&&tem(real)&&(m.mud||0)>(m.mudBk||0)&&dd>=7;
$('aviso').hidden=!(demo||upd||bk);$('sairDemo').hidden=!demo;$('avUp').hidden=demo||!upd;$('avBk').hidden=demo||!!upd||!bk;
$('avisoT').textContent=demo?'Equipe fictícia, só para conhecer. Nada aqui é salvo.':upd?'Há uma versão nova do app.':m.bk?`Há mudanças sem cópia e o último backup foi há ${dd} dias.`:'Seus dados ainda não têm backup fora deste aparelho.'}
function mes(ids,fs){M??=hoje()>=N(Y,0,1)&&hoje()<N(Y+1,0,1)?new Date().getMonth():0;const a=N(Y,M,1),n=N(Y,M+1,1)-a,lim=cfg().lim,peq=innerWidth<=600;let o=`<div class="nm"><button data-mm="-1" aria-label="Mês anterior">‹</button><h3>${MESL[M]} ${Y}</h3><button data-mm="1" aria-label="Próximo mês">›</button></div><div class="cal">${SEM.map(s=>`<b>${s}</b>`).join('')}${'<span></span>'.repeat(dow(a))}`;
for(let d=a;d<a+n;d++){const t=fs.filter(v=>ativa(v)&&v.a<=d&&v.b>=d),l=t.filter(v=>ids.has(v.p)&&(!fst||v.s==fst));o+=`<div class="dia ${livre(d)?'liv':''} ${d==hoje()?'hoje':''} ${t.length>lim?'ch':''}"><span><strong>${d-a+1}</strong><em>${esc(fer(d)||'')}</em></span>${l.map(v=>{const nm=S.pessoas[v.p].nome;return`<button data-v="${esc(v.id)}" style="--c:var(--${v.s})" aria-label="${esc(nm)}, ${ST[v.s]}">${esc(peq?nm.split(/\s+/).map(q=>q[0]).slice(0,2).join(''):nm.split(' ').slice(0,2).join(' '))}</button>`}).join('')}</div>`}
return o+`</div><p class="dica">Dia em vermelho claro: mais de ${lim} fora ao mesmo tempo.</p>`}

// formulário de pessoa
function cicOps(sel,val){const a=D($('pAdm').value);if(isNaN(a)){sel.innerHTML='<option value="0">Informe a admissão</option>';return}const c=cicloAtual(a),p={adm:$('pAdm').value};let l=[c-1,c,c+1];if(val!=null&&!l.includes(val))l.push(val);l=l.filter(i=>i>=0).sort((x,y)=>x-y);sel.innerHTML=l.map(i=>{const k=ciclo(p,i);return`<option value="${i}">${rot(k)}, usar até ${fl(k.lim)}</option>`}).join('');sel.value=val??c}
function abreP(id,vals){edP=id||null;const p=vals||S.pessoas[id]||{};$('tP').textContent=id?'Editar pessoa':'Cadastrar pessoa';$('pNome').value=p.nome||'';$('pFunc').value=p.func||'';$('pMat').value=p.mat||'';$('pArea').value=p.area||'';$('pAdm').value=p.adm||'';$('pDias').value=p.dias??30;cicOps($('pCic'),p.adm?+p.c0||0:null);$('pCob').innerHTML='<option value="">Sem cobertura definida</option>'+P().filter(x=>x.id!=id).map(x=>`<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('');$('pCob').value=p.cob||'';if($('pCob').selectedIndex<0)$('pCob').value='';$('pDel').hidden=!id;$('eP').textContent='';if(!$('dP').open)$('dP').showModal()}
$('pAdm').onchange=()=>cicOps($('pCic'),null);
const lerP=()=>({nome:$('pNome').value.trim(),func:$('pFunc').value.trim(),mat:$('pMat').value.trim(),area:$('pArea').value.trim(),adm:$('pAdm').value,dias:+$('pDias').value,c0:+$('pCic').value||0,cob:$('pCob').value});
$('fP').onsubmit=async e=>{e.preventDefault();const p=lerP(),n=!edP;if(!p.nome)return $('eP').textContent='Informe o nome.';if(isNaN(D(p.adm))||D(p.adm)<N(1950,0,1))return $('eP').textContent='Informe a data de admissão: é dela que saem os prazos.';if(!(p.dias>=1&&p.dias<=60))return $('eP').textContent='Dias de direito deve ficar entre 1 e 60.';
const id=edP||nid();$('dP').close();if(await grava([['pessoas',id,p]]))toast(n?p.nome+' entrou na equipe.':'Cadastro atualizado.',n?()=>abreF(null,id):null,'Programar férias')};
$('pDel').onclick=async()=>{const id=edP,nm=S.pessoas[id].nome,ops=[['pessoas',id,null],...Object.entries(S.ferias).filter(([,v])=>v.p==id).map(([k])=>['ferias',k,null])];$('dP').close();const a=await grava(ops);if(a){toast(nm+' e suas férias foram excluídos.',()=>grava(a))}};

// formulário de férias
const pessoaSel=()=>({...S.pessoas[$('vPes').value],id:$('vPes').value});
function cicV(val){const p=pessoaSel(),fs=F(),i0=+p.c0||0,dv=daVez(p,fs),a=[];for(let i=Math.min(i0,val??i0);i<=Math.max(dv+1,val??0);i++)a.push(i);$('vCic').innerHTML=a.map(i=>`<option value="${i}">${rot(ciclo(p,i))}, saldo de ${saldo(p,i,fs,edF)} dias</option>`).join('');$('vCic').value=val??dv;qds()}
function qds(){const s=saldo(pessoaSel(),+$('vCic').value,F(),edF);$('qd').innerHTML=[30,20,15,14,10,5].filter(d=>d<=s).map(d=>`<button type="button" data-d="${d}">${d} dias</button>`).join('')}
function abreF(id,pid,vals){const ps=P();if(!ps.length){abreP();return toast('Cadastre a primeira pessoa para programar férias.')}edF=id||null;const v=vals||S.ferias[id]||{};$('tF').textContent=id?'Editar férias':'Programar férias';$('vPes').innerHTML=ps.map(p=>`<option value="${esc(p.id)}">${esc(p.nome)}</option>`).join('');$('vPes').value=v.p||pid||ps[0].id;if($('vPes').selectedIndex<0)$('vPes').selectedIndex=0;cicV(v.cic!=null?+v.cic:null);$('vIni').value=v.ini||'';$('vDias').value=v.dias||Math.max(5,Math.min(30,saldo(pessoaSel(),+$('vCic').value,F(),edF)));$('vAb').value=v.ab||0;$('vSt').value=v.st||'planejada';$('v13').checked=!!v.d13;$('vObs').value=v.obs||'';$('vDel').hidden=$('aviDoc').hidden=!id;$('eF').textContent='';$('sugs').innerHTML='';diag();if(!$('dF').open)$('dF').showModal()}
const lerF=()=>({p:$('vPes').value,cic:+$('vCic').value,ini:$('vIni').value,dias:Math.round(+$('vDias').value),ab:Math.round(+$('vAb').value)||0,st:$('vSt').value,d13:$('v13').checked,obs:$('vObs').value.trim()});
function diag(){const v=norm({...lerF(),id:edF}),d=$('diag');if(isNaN(v.a)||!(v.dias>0)){d.className='';d.textContent='Escolha o início e os dias. As regras são conferidas na hora.';return[]}const i=checar(v,F()).sort((a,b)=>b.k-a.k);d.className=i.some(x=>x.k)?'r':'';let ex=0,k=v.b+1;while(livre(k)&&ex<9){k++;ex++}
d.innerHTML=`<b>${SEM[dow(v.a)]}, ${fl(v.a)} a ${SEM[dow(v.b)]}, ${fl(v.b)}</b><br>Volta ao trabalho: ${SEM[dow(k)]}, ${fc(k)}. Pagar até ${fc(v.a-2)}.${i.length?'<ul>'+i.map(x=>`<li>${esc(x.m)}</li>`).join('')+'</ul>':'<br>Dentro das regras conferidas e sem conflito com a equipe.'}`;return i}
$('fF').oninput=e=>{if(e.target.id=='vPes'){$('sugs').innerHTML='';cicV(null)}if(e.target.id=='vCic'){qds();$('sugs').innerHTML=''}$('eF').textContent='';diag()};
$('fF').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.d){$('vDias').value=b.dataset.d;$('sugs').innerHTML='';diag()}if(b.dataset.s){$('vIni').value=b.dataset.s;diag()}};
$('sug').onclick=()=>{const v=lerF();if(!(v.dias>0))return $('eF').textContent='Informe os dias primeiro.';const r=sugerir(pessoaSel(),v.cic,v.dias,v.ab,edF);$('sugs').innerHTML=r.length?r.map(s=>`<button type="button" data-s="${iso(s.a)}">${fl(s.a)}${s.e?`, emenda ${s.e} d`:''}</button>`).join(''):`<span class="dica">Nenhuma data livre de alertas para ${pl(v.dias,'dia','dias')} neste período. Tente outra divisão, outro período aquisitivo ou reveja o limite da equipe.</span>`};
$('fF').onsubmit=async e=>{e.preventDefault();const v=lerF();if(isNaN(D(v.ini)))return $('eF').textContent='Escolha a data de início.';if(!(v.dias>=1&&v.dias<=60)||v.ab<0)return $('eF').textContent='Revise a quantidade de dias.';const i=diag(),b=i.find(x=>x.k==2);if(b)return $('eF').textContent=b.m;
if(v.st=='concluida'&&D(v.ini)>hoje())return $('eF').textContent='Férias que ainda não começaram não podem ficar como concluídas.';
const id=edF||nid(),y=dt(D(v.ini)).getUTCFullYear();$('dF').close();Y=y;if(await grava([['ferias',id,v]]))toast(i.length?'Férias salvas, com pontos a revisar.':'Férias salvas.')};
$('vDel').onclick=async()=>{const id=edF;$('dF').close();const a=await grava([['ferias',id,null]]);if(a){toast('Período excluído.',()=>grava(a))}};
async function muda(id,st){const v=S.ferias[id];if(!v)return;if(st!='cancelada'&&v.st=='cancelada'&&checar(norm({...v,id,st}),F()).some(i=>i.k==2))return abreF(id,null,{...v,st});const a=await grava([['ferias',id,{...v,st}]]);if(a){toast(`${S.pessoas[v.p].nome}: ${ST[stat(norm({...v,st}))].toLowerCase()}.`,()=>grava(a))}}

// lista, configuração
$('fL').onsubmit=async e=>{e.preventDefault();const ops=[],ruim=[];let rep=0;$('lTxt').value.split('\n').forEach((l,i)=>{if(!l.trim())return;const c=l.split(/[;\t]/).map(x=>x.trim()),a=parseBR(c[c.length-1]);if(!c[0]||c.length<2||isNaN(a)){ruim.push(i+1);return}if([...Object.values(S.pessoas),...ops.map(o=>o[2])].some(p=>p.nome.toLowerCase()==c[0].toLowerCase()&&p.adm==iso(a))){rep++;return}ops.push(['pessoas',nid()+i,{nome:c[0],func:c.length>2?c[1]:'',area:c.length>3?c[2]:'',adm:iso(a),dias:30,c0:cicloAtual(a),cob:''}])});
if(ruim.length)return $('eL').textContent='Confira nome e admissão (dd/mm/aaaa) na linha '+ruim.join(', ')+'.';if(!ops.length)return $('eL').textContent=rep?'Todas essas pessoas já estão cadastradas.':'Cole ao menos uma pessoa.';$('dL').close();if(await grava(ops)){$('lTxt').value='';toast(pl(ops.length,'pessoa cadastrada','pessoas cadastradas')+(rep?`. ${pl(rep,'repetida ignorada','repetidas ignoradas')}`:'')+'.')}};
$('fC').onsubmit=async e=>{e.preventDefault();const l=Math.round(+$('cLim').value);if(!(l>=1))return $('eC').textContent='O limite precisa ser 1 ou mais.';const f=$('cFer').value,r=f.split('\n').findIndex(x=>x.trim()&&!/^\s*\d{1,2}\/\d{1,2}(\/\d{4})?\s/.test(x+' '));if(r>=0)return $('eC').textContent=`Revise a linha ${r+1} dos feriados.`;$('dC').close();if(await grava([['config','geral',{lim:l,des:$('cDes').value,fer:f,emp:$('cEmp').value.trim()}]]))toast('Regras atualizadas.')};
$('cfg').onclick=()=>{const c=cfg();$('cLim').value=c.lim;$('cDes').value=c.des;$('cFer').value=c.fer;$('cEmp').value=c.emp;$('dM').close();$('eC').textContent='';$('dC').showModal()};
const abreL=()=>{$('dM').close();$('eL').textContent='';$('dL').showModal()};

// arquivos
const TIPO={png:'image/png',csv:'text/csv',json:'application/json',ics:'text/calendar'};
function baixa(nome,data){const f=new File([data],nome,{type:TIPO[nome.split('.').pop()]}),dl=()=>{const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)},feito=()=>{if(nome.endsWith('.json')&&!demo)meta({bk:Date.now(),mudBk:meta().mud||0});avisos();$('dE').close();$('dM').close()};
$('eNome').textContent=nome;let sh=false;try{sh=!!navigator.canShare?.({files:[f]})}catch{}$('eSh').hidden=!sh;$('eBx').onclick=()=>{dl();feito();toast('Arquivo enviado para Downloads.')};$('eSh').onclick=()=>navigator.share({files:[f],title:nome}).then(feito,e=>{if(e.name!='AbortError')toast('Não foi possível compartilhar. Use Baixar.')});$('dE').showModal()}
$('csv').onclick=()=>{const q=s=>{s=String(s??'');if(/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};baixa('ferias-'+Y+'.csv','\ufeff'+[['Nome','Função','Área','Período aquisitivo','Prazo final','Início','Fim','Dias','Dias vendidos','13º','Status','Observação'],...F().filter(v=>v.b>=N(Y,0,1)&&v.a<N(Y+1,0,1)).sort((a,b)=>a.a-b.a).map(v=>{const p=S.pessoas[v.p],c=ciclo(p,v.cic);return[p.nome,p.func,p.area,rot(c),fl(c.lim),fl(v.a),fl(v.b),v.dias,v.ab,v.d13?'Sim':'Não',ST[v.s],v.obs]})].map(l=>l.map(q).join(';')).join('\r\n'))};
$('bkp').onclick=()=>baixa('backup-ferias-'+iso(hoje())+'.json',JSON.stringify({app:'mare-ferias',...S},null,1));
$('rest').onclick=$('v4').onclick=()=>$('arq').click();$('avBk').onclick=()=>$('bkp').onclick();
$('ics').onclick=()=>{const q=s=>String(s).replace(/[\\;,]/g,'\\$&').replace(/\n/g,'\\n'),d=n=>iso(n).replace(/-/g,''),z=new Date().toISOString().replace(/[-:]|\.\d+/g,'');baixa('ferias-'+Y+'.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Mare de ferias//PT-BR','CALSCALE:GREGORIAN',...F().filter(v=>ativa(v)&&v.b>=N(Y,0,1)&&v.a<N(Y+1,0,1)).flatMap(v=>['BEGIN:VEVENT','UID:'+v.id+'@mare-de-ferias','DTSTAMP:'+z,'DTSTART;VALUE=DATE:'+d(v.a),'DTEND;VALUE=DATE:'+d(v.b+1),'SUMMARY:'+q('Férias: '+S.pessoas[v.p].nome),'DESCRIPTION:'+q(ST[v.s]+'. Pagar até '+fl(v.a-2)+'.'),'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+q('Avisar férias de '+S.pessoas[v.p].nome),'TRIGGER:-P30D','END:VALARM','END:VEVENT']),'END:VCALENDAR'].join('\r\n'))};
// impressão (salvar como PDF)
function imprime(h,t){$('print').innerHTML=h;const o=document.title;document.title=t;addEventListener('afterprint',()=>document.title=o,{once:true});setTimeout(()=>window.print(),60)}
const PC={planejada:'#e0a100',aprovada:'#1f74cf',ferias:'#f0492a',confirmar:'#8748c9',concluida:'#168a68'};
$('mapa').onclick=()=>{$('dM').close();const y0=N(Y,0,1),T=N(Y+1,0,1)-y0,fs=F().filter(v=>ativa(v)&&v.b>=y0&&v.a<y0+T).sort((a,b)=>a.a-b.a);imprime(`<h1>Programação de férias ${Y}</h1><p>${esc(cfg().emp)} Emitido em ${fl(hoje())}</p><table><tr><th>Nome</th><th>Função</th><th>Períodos</th><th>Janeiro a dezembro</th></tr>${P().map(p=>{const m=fs.filter(v=>v.p==p.id);return`<tr><td>${esc(p.nome)}</td><td>${esc(p.func)}</td><td>${m.map(v=>`${per(v)}, ${ST[v.s].toLowerCase()}`).join('<br>')||'Sem data'}</td><td><div class="lin">${m.map(v=>{const a=Math.max(v.a,y0),b=Math.min(v.b,y0+T-1);return`<i style="left:${(a-y0)/T*100}%;width:${(b-a+1)/T*100}%;background:${PC[v.s]}"></i>`}).join('')}</div></td></tr>`}).join('')}</table>`,'Férias '+Y)};
$('aviDoc').onclick=()=>{const i=diag();if(i.some(x=>x.k==2))return $('eF').textContent='Corrija as datas antes de gerar o aviso.';const v=norm({...lerF(),id:edF});if(isNaN(v.a)||!(v.dias>0))return;const p=pessoaSel(),c=ciclo(p,v.cic),li=x=>esc(x)||'______________________________';let k=v.b+1;while(livre(k))k++;
imprime(`<h1>Aviso de férias</h1><p>Empresa: ${li(cfg().emp)}</p><p>Empregado(a): <b>${esc(p.nome)}</b><br>Matrícula: ${li(p.mat)}<br>Função: ${li(p.func)}</p><p>Comunicamos que suas férias foram programadas conforme abaixo, nos termos do art. 135 da CLT.</p><table><tr><th>Período aquisitivo</th><td>${fl(c.ini)} a ${fl(c.aq)}</td></tr><tr><th>Período de descanso</th><td>${fl(v.a)} a ${fl(v.b)} (${pl(v.dias,'dia','dias')})</td></tr><tr><th>Retorno ao trabalho</th><td>${fl(k)}</td></tr><tr><th>Dias convertidos em abono</th><td>${v.ab||'Nenhum'}</td></tr><tr><th>Adiantamento do 13º</th><td>${v.d13?'Sim':'Não'}</td></tr></table><p style="margin-top:8mm">Local e data: ______________________________, ____/____/________</p><div class="as"><div>Empresa</div><div>${esc(p.nome)}<br>Ciente em ____/____/________</div></div>`,'Aviso de férias '+p.nome)};
$('arq').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const j=JSON.parse(await f.text());if(j.app!='mare-ferias'||!j.pessoas||!j.ferias)throw 0;const ops=[];for(const c of['pessoas','ferias','config'])for(const[k,o]of Object.entries(j[c]||{}))if(/^[\w-]+$/.test(k)&&o&&typeof o=='object'&&(c!='pessoas'||o.nome&&!isNaN(D(o.adm)))&&(c!='ferias'||!isNaN(D(o.ini))))ops.push([c,k,o]);const a=await grava(ops);if(a){$('dM').close();toast('Backup restaurado e somado aos dados atuais.',()=>grava(a))}}catch{toast('Este arquivo não é um backup do Maré de férias.')}};
$('poster').onclick=async()=>{await document.fonts?.ready;const ps=P(),fs=F().filter(ativa),y0=N(Y,0,1),T=N(Y+1,0,1)-y0,W=1800,top=430,rh=64,H=top+ps.length*rh+150,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d'),X=d=>400+(d-y0)/T*(W-470),t=(s,x,y,f,cl,al='left')=>{c.font=f;c.fillStyle=cl;c.textAlign=al;c.fillText(s,x,y)},C={planejada:'#e0a100',aprovada:'#1f74cf',ferias:'#f0492a',confirmar:'#8748c9',concluida:'#168a68'};
c.fillStyle='#fff';c.fillRect(0,0,W,H);const g=c.createLinearGradient(0,0,0,350);g.addColorStop(0,'#a5e3ea');g.addColorStop(1,'#ffe3b3');c.fillStyle=g;c.fillRect(0,0,W,350);c.fillStyle='#ffb52e';c.beginPath();c.arc(W-220,110,56,0,7);c.fill();
const n=Array.from({length:T},(_,i)=>fs.filter(v=>v.a<=y0+i&&v.b>=y0+i).length),mx=Math.max(cfg().lim+1,...n);c.fillStyle='#0b8c9c';c.beginPath();c.moveTo(0,350);c.lineTo(0,310);for(let i=0;i<T;i++){let s=0,q=0;for(let k=-4;k<=4;k++)if(n[i+k]!=null){s+=n[i+k];q++}c.lineTo(X(y0+i),310-s/q/mx*120+Math.sin(i/5)*3)}c.lineTo(W,310);c.lineTo(W,350);c.fill();
t('Programação de férias '+Y,60,110,'700 64px Outfit,sans-serif','#08303b');t(`${pl(ps.length,'pessoa','pessoas')}, ${pl(fs.filter(v=>v.b>=y0&&v.a<y0+T).length,'período','períodos')}. Atualizado em ${fl(hoje())}`,60,158,'500 28px Figtree,sans-serif','#08303b');
MES.forEach((m,i)=>{const x=X(N(Y,i,1)),x2=X(N(Y,i+1,1));if(i%2==0){c.fillStyle='#eaf6f7';c.fillRect(x,360,x2-x,H-470)}t(m,(x+x2)/2,398,'600 24px Figtree,sans-serif','#08303b','center')});
ps.forEach((p,i)=>{const y=top+i*rh;c.font='600 25px Figtree,sans-serif';let nm=p.nome;while(c.measureText(nm).width>325)nm=nm.slice(0,-2)+'…';t(nm,60,y+36,c.font,'#08303b');c.fillStyle='#d3e3e6';c.fillRect(60,y+rh-6,W-120,1);for(const v of fs.filter(v=>v.p==p.id&&v.b>=y0&&v.a<y0+T)){const a=X(Math.max(v.a,y0)),b=X(Math.min(v.b,y0+T-1)+1);c.fillStyle=C[v.s];c.beginPath();c.roundRect(a,y+6,Math.max(b-a,8),26,8);c.fill();const lb=fc(v.a)+' a '+fc(v.b);c.font='500 17px Figtree,sans-serif';const w=c.measureText(lb).width/2;t(lb,Math.max(400+w,Math.min(W-60-w,(a+b)/2)),y+51,c.font,'#4a6a73','center')}});
let x=60;for(const k in C){c.fillStyle=C[k];c.beginPath();c.roundRect(x,H-62,26,26,7);c.fill();t(ST[k],x+36,H-41,'500 23px Figtree,sans-serif','#08303b');x+=70+c.measureText(ST[k]).width}
cv.toBlob(b=>baixa('poster-ferias-'+Y+'.png',b))};

// exemplo fictício em memória
function exemplo(){const h=hoje(),a=(y,m,d)=>iso(N(y,m,d)),p={},f={},eq=[['Marina Duarte','Supervisora','Operação',8],['Caio Menezes','Técnico','Operação',10],['Lívia Prado','Analista','Planejamento',11],['Otávio Reis','Técnico','Manutenção',9],['Bianca Sales','Engenheira','Manutenção',10],['Renato Vilar','Operador','Operação',2]];
eq.forEach(([nome,func,area,m],i)=>{const adm=a(Y-5,m,4+i);p['e'+i]={nome,func,area,adm,dias:30,c0:0,cob:'e'+(i%2?i-1:i+1)};p['e'+i].c0=Y-1-1-(Y-5)});
const add=(i,m,d,dias,st)=>{let n=N(Y,m,d);while(dow(n)!=1||fer(n)||fer(n+1)||fer(n+2))n++;const pp=p['e'+i];let c=pp.c0;if(addY(D(pp.adm),c+2)-1<n+dias)c++;f['f'+i+m]={p:'e'+i,cic:c,ini:iso(n),dias,ab:0,st,d13:false,obs:''}};
S={pessoas:p,ferias:{},config:{}};add(4,1,1,15,'aprovada');add(0,2,1,30,'aprovada');add(2,4,3,20,'aprovada');add(1,6,5,20,'planejada');add(5,6,8,15,'planejada');add(3,6,12,14,'planejada');add(4,8,13,15,'planejada');add(2,9,18,10,'planejada');
f.f9={p:'e1',cic:p.e1.c0,ini:iso(h-20),dias:10,ab:0,st:'aprovada',d13:false,obs:''};S.ferias=f;demo=true;render()}
// arrastar férias na linha do ano
let ar=null;$('view').addEventListener('pointerdown',e=>{arrastou=false;const b=e.target.closest('.bar.mv');if(!b||e.button)return;const v=F().find(x=>x.id==b.dataset.v);if(v)ar={b,v,x:e.clientX,y:e.clientY,w:b.parentElement.clientWidth,d:0,on:false,pid:e.pointerId}});
addEventListener('pointermove',e=>{if(!ar||e.pointerId!=ar.pid)return;const dx=e.clientX-ar.x;if(!ar.on){if(Math.abs(dx)<7)return;ar.on=true;ar.b.classList.add('pega');try{ar.b.setPointerCapture(ar.pid)}catch{}}
const y0=N(Y,0,1),T=N(Y+1,0,1)-y0,v=ar.v;ar.d=Math.max(y0-v.a,Math.min(y0+T-1-v.a,Math.round(dx/ar.w*T)));const c={...v,a:v.a+ar.d,b:v.b+ar.d,st:'planejada'},i=checar(c,F()).sort((a,b)=>b.k-a.k);ar.i=i;ar.b.style.transform=`translateX(${ar.d/T*ar.w}px)`;const r=ar.b.getBoundingClientRect(),t=$('dica');t.hidden=false;t.textContent=`${SEM[dow(c.a)]}, ${fc(c.a)} a ${fc(c.b)}. ${i.length?i[0].m:'Sem alertas.'}`;const m=t.offsetWidth/2+12;t.style.left=Math.max(m,Math.min(innerWidth-m,r.left+r.width/2))+'px';t.style.top=Math.max(70,r.top-10)+'px'});
const solta=async(e,ok)=>{const q=ar;if(!q||e.pointerId!=q.pid)return;ar=null;$('dica').hidden=true;if(!q.on)return;arrastou=true;setTimeout(()=>arrastou=false,350);q.b.classList.remove('pega');q.b.style.transform='';if(!ok||!q.d)return;const r=q.i.find(x=>x.k==2);if(r)return toast('Não mudei: '+r.m);const o=S.ferias[q.v.id],n={...o,ini:iso(q.v.a+q.d),st:'planejada'},a=await grava([['ferias',q.v.id,n]]);if(a)toast(`${S.pessoas[o.p].nome}: início em ${fc(q.v.a+q.d)}.${o.st=='aprovada'?' Voltou para planejada; aprove de novo.':''}`,()=>grava(a))};
addEventListener('pointerup',e=>solta(e,true));addEventListener('pointercancel',e=>solta(e,false));
// temas
const TM=[['','Auto','#a5e3ea','#052a35'],['lagoa','Lagoa','#a5e3ea','#0b8c9c'],['sol','Pôr do sol','#ff9f80','#8a4585'],['mangue','Mangue','#cfeeb4','#2b7a62'],['noite','Noite','#0d2f42','#0f7383']];
function tema(t){t?document.documentElement.dataset.tema=t:delete document.documentElement.dataset.tema;document.querySelector('[name=theme-color]').content=t?TM.find(x=>x[0]==t)[2]:matchMedia('(prefers-color-scheme:dark)').matches?'#0d2f42':'#a5e3ea';$('temas').innerHTML=TM.map(x=>`<button type="button" data-tm="${x[0]}" aria-pressed="${x[0]==t}"><i style="background:linear-gradient(160deg,${x[2]} 50%,${x[3]} 51%)"></i>${x[1]}</button>`).join('')}
{const t=meta().tema||'';tema(TM.some(x=>x[0]==t)?t:'')}
$('temas').onclick=e=>{const b=e.target.closest('[data-tm]');if(b){meta({tema:b.dataset.tm});tema(b.dataset.tm);segue();mar()}};
// menu e pontos de retorno
let segue=()=>{};const VER='1.1.0';let pts=[];
$('mais').onclick=async()=>{const m=meta();$('segT').textContent=(m.bk?`Último backup: ${new Date(m.bk).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}. `:'Nenhum backup feito ainda. ')+'Os dados ficam só neste aparelho.';$('ver').textContent='Versão '+VER;pts=await lê('pontos')||[];$('pontos').innerHTML=pts.length?'<b>Voltar ao estado anterior às mudanças de</b>'+pts.map((p,i)=>`<div><span>${fl(D(p.dia))}, ${pl(Object.keys(p.dados.pessoas).length,'pessoa','pessoas')}</span><button type="button" data-pt="${i}">Voltar</button></div>`).join(''):'';$('dM').showModal()};
$('pontos').onclick=async e=>{const b=e.target.closest('[data-pt]');if(!b)return;if(demo)return toast('Saia do exemplo primeiro.');const d=pts[b.dataset.pt].dados,at=copia(real),troca=async x=>{const an=copia(real);for(const c of['pessoas','ferias','config'])real[c]=copia(x[c]||{});fMemo={};render();return guarda(an)};if(await troca(d)){$('dM').close();toast('Dados daquele dia de volta.',()=>troca(at))}};
$('sairDemo').onclick=()=>{demo=false;S=real;render()};

// eventos
$('novaP').onclick=$('v1').onclick=()=>abreP();$('novaF').onclick=()=>abreF();$('lista').onclick=$('v2').onclick=abreL;$('v3').onclick=exemplo;
$('anoM').onclick=()=>{Y--;render()};$('anoP').onclick=()=>{Y++;render()};$('busca').oninput=$('area').onchange=render;
for(const b of document.querySelectorAll('.x'))b.onclick=()=>b.closest('dialog').close();
document.addEventListener('click',e=>{if(arrastou){arrastou=false;return}const mb=e.target.closest('[data-mm]');if(mb){M+=+mb.dataset.mm;if(M<0){M=11;Y--}if(M>11){M=0;Y++}return render()}const b=e.target.closest('[data-tab],[data-f],[data-al],[data-mais],[data-st],[data-n],[data-p],[data-v]');if(!b)return;const s=b.dataset;
if(s.tab){tab=s.tab;render()}else if(s.f){fst=fst==s.f?'':s.f;render()}else if('mais'in s){mais=!mais;render()}else if(s.al){const[k,i,x]=s.al.split('|');k=='p'?abreF(null,i):k=='v'?abreF(i):muda(i,x)}else if(s.st)muda(...s.st.split('|'));else if(s.n)abreF(null,s.n);else if(s.p)abreP(s.p);else if(s.v)abreF(s.v)});
$('mar').addEventListener('keydown',e=>{const b=e.target.closest?.('.boat');if(b&&(e.key=='Enter'||e.key==' ')){e.preventDefault();abreF(b.dataset.v)}});
let lw=0;const ro=new ResizeObserver(()=>{if($('mar').clientWidth!=lw){lw=$('mar').clientWidth;render()}});ro.observe($('mar'));
let dia=hoje();setInterval(()=>{if(hoje()!=dia){dia=hoje();render()}},60000);

// instalação e atualização
let inst=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;$('inst').hidden=false});addEventListener('appinstalled',()=>{$('inst').hidden=true;toast('App instalado.')});
$('inst').onclick=async()=>{if(!inst)return;inst.prompt();await inst.userChoice;inst=null;$('inst').hidden=true};
if('serviceWorker'in navigator&&location.protocol.startsWith('http')){let tr=false;navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{const v=()=>{if(r.waiting&&navigator.serviceWorker.controller){upd=r.waiting;avisos()}};v();r.addEventListener('updatefound',()=>r.installing?.addEventListener('statechange',v));document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})}).catch(()=>{});
navigator.serviceWorker.addEventListener('controllerchange',()=>{if(tr)location.reload()});$('avUp').onclick=()=>{tr=true;upd?.postMessage('ativar')}}
// início
(async()=>{if(new URLSearchParams(location.search).has('dentro')){document.documentElement.classList.add('dentro');try{const b=parent.document.body,seg=()=>document.documentElement.style.colorScheme=meta().tema?'':getComputedStyle(b).colorScheme.includes('dark')?'dark':'light';if(parent!==self){seg();segue=seg;new MutationObserver(seg).observe(b,{attributes:true,attributeFilter:['data-theme']})}}catch{}}render();idb=await abreDB();const a=await lê('dados'),b=ls(LS),d=!a?b:!b?a:(b.quando||0)>(a.quando||0)?b:a;if(d?.pessoas)for(const c of['pessoas','ferias','config'])real[c]=d[c]||{};modo='ok';render();navigator.storage?.persist?.().catch(()=>{});
const q=new URLSearchParams(location.search).get('acao');if(q){history.replaceState(null,'',location.pathname);if(q=='ferias')abreF();if(q=='pessoa')abreP();if(q=='backup'&&tem(real))$('bkp').onclick()}})();
}
