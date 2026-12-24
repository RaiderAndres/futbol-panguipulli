(()=>{
'use strict';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ADMIN=document.documentElement.dataset.admin==='1';
const ls={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const DK='fcp-draft',PK='fcp-pref',GK='fcp-gh';
const VIEWS={inicio:'Inicio',noticias:'Noticias',fotos:'Fotos',canchas:'Canchas',auspicia:'Auspiciadores'};
const LSUB={fixture:'Partidos',posiciones:'Posiciones',goleadores:'Goleadores',clubes:'Clubes'};
const EXTRA={};

let lg='',S=null,ORIG=null,SHA=null,GH=null,comp=null,serie='Todas',dirty=false,cur=null,restore=null,BASE='';
const PREVIEW={};
const pref=ls.get(PK)||{};

const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const slug=s=>String(s).normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'x';
const played=m=>Number.isInteger(m.hg)&&Number.isInteger(m.ag);
const num=v=>{v=String(v??'').trim();return /^\d{1,3}$/.test(v)?+v:null};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const TODAY=iso(new Date());
const fdate=(d,short)=>{if(!d)return 'fecha por confirmar';const[y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd).toLocaleDateString('es-CL',short?{day:'numeric',month:'long',year:'numeric'}:{weekday:'long',day:'numeric',month:'long',year:'numeric'})};
const getF=id=>S.fechas.find(f=>f.id===id);
const leagueOf=cid=>S.leagues.find(l=>l.id===S.comps.find(c=>c.id===cid)?.league);
const SER=(cid=comp)=>leagueOf(cid)?.series?.length?leagueOf(cid).series:S.series;
const compName=id=>S.comps.find(c=>c.id===id)?.name||'';
const fullComp=id=>[leagueOf(id)?.short||leagueOf(id)?.name,compName(id)].filter(Boolean).join(' · ');
const savePref=()=>ls.set(PK,{comp,serie,lg});
const hash=s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return String(h)};
const img=p=>esc(PREVIEW[p]||p);
{const mm=location.pathname.match(/\/noticia\/([^/]+)\/?$/);if(mm&&!location.hash)history.replaceState(null,'',location.pathname+'#noticia/'+mm[1])}
const LIVE=/futbolpanguipulli\.cl$|github\.io$/.test(location.hostname)&&!ADMIN;
const NH=id=>LIVE?'/noticia/'+encodeURIComponent(id)+'/':'#noticia/'+encodeURIComponent(id);
const route=()=>{const h=decodeURIComponent(location.hash.slice(1));const i=h.indexOf('/');return i<0?[h||'inicio','']:[h.slice(0,i),h.slice(i+1)]};
const view=()=>{const v=route()[0];return VIEWS[v]||EXTRA[v]||v==='club'||v==='noticia'||v==='album'||v==='liga'?v:'inicio'};
const lsub=()=>{const x=route()[1].split('/')[1];return LSUB[x]?x:'fixture'};
const LH=(sub,id)=>`#liga/${encodeURIComponent(id||lg||S.leagues[0]?.id||'')}/${sub}`;
const editing=()=>ADMIN&&!!GH&&!!S;

const crestSrc=n=>S.crests[n]||S.crests[S.aliases?.[n]];
const isClub=n=>S.teams.includes(n)||!!crestSrc(n);
const crest=n=>{const s=crestSrc(n);if(s)return `<img class="cr" src="${img(s)}" alt="" loading="lazy">`;const i=String(n||'?').split(/\s+/).filter(w=>w.length>2||/^[A-ZÁÉÍÓÚÑ]/.test(w)).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?';return `<span class="cr ph" aria-hidden="true">${esc(i)}</span>`};
const clubKey=n=>S.teams.includes(n)?n:(S.aliases?.[n]||n);
const tlink=(n,inner)=>editing()||!isClub(n)?inner:`<a href="#club/${encodeURIComponent(clubKey(n))}">${inner}</a>`;

/* ---------- datos ---------- */
const sortFechasDesc=(a,b)=>!a.date&&!b.date?0:!a.date?1:!b.date?-1:b.date.localeCompare(a.date);
function defaultComp(first){
  const cs=lgComps();
  if(first&&cs.some(c=>c.id===pref.comp))return pref.comp;
  const cu=cs.find(c=>S.leagues.some(l=>l.current===c.id));if(cu)return cu.id;
  const fs=S.fechas.filter(f=>cs.some(c=>c.id===f.comp)).sort(sortFechasDesc);
  return (fs.find(f=>f.matches.some(played))||fs[0])?.comp||cs[0]?.id||null;
}
const lgComps=()=>lg?S.comps.filter(c=>c.league===lg):S.comps;
const curLg=()=>S.leagues.find(l=>l.id===lg);
const badge=(l,cls='lb')=>l.badge?`<img class="${cls}" src="${img(l.badge)}" alt="">`:`<span class="${cls} ph" aria-hidden="true">${esc((l.short||l.name).replace(/[^A-ZÁÉÍÓÚÑ]/g,'').slice(0,3)||(l.short||l.name).slice(0,2).toUpperCase())}</span>`;
const lgTeams=l=>{const t=new Set(l.teams||[]);for(const f of S.fechas)if(S.comps.find(c=>c.id===f.comp)?.league===l.id&&!(l.teams||[]).length)for(const m of f.matches){t.add(m.home);t.add(m.away)}return [...t].filter(Boolean)};
function setLg(id){lg=id;if(!lgComps().some(c=>c.id===comp))comp=defaultComp();savePref();render()}
function noComp(){const l=curLg();return `<p class="empty">${l?`${esc(l.short||l.name)} aún no tiene campeonatos cargados.`:'Aún no hay campeonatos cargados.'}${editing()?' Usa el selector de competencia y elige “+ Nueva competencia”.':''}</p>`}
function tabla(sv,cid=comp){
  const T={},g=n=>T[n]??={n,pj:0,pg:0,pe:0,pp:0,gf:0,gc:0};
  for(const f of S.fechas)if(f.comp===cid)for(const m of f.matches)if(m.serie===sv){
    const a=g(m.home),b=g(m.away);if(!played(m))continue;
    a.pj++;b.pj++;a.gf+=m.hg;a.gc+=m.ag;b.gf+=m.ag;b.gc+=m.hg;
    if(m.hg>m.ag){a.pg++;b.pp++}else if(m.hg<m.ag){b.pg++;a.pp++}else{a.pe++;b.pe++}
  }
  return Object.values(T).map(t=>({...t,dg:t.gf-t.gc,pts:t.pg*3+t.pe})).sort((x,y)=>y.pts-x.pts||y.dg-x.dg||y.gf-x.gf||x.n.localeCompare(y.n,'es'));
}
const isKO=(cid=comp)=>S.comps.find(c=>c.id===cid)?.format==='ko';
const isInt=Number.isInteger;
function ties(sv,cid=comp){
  const T=new Map();
  const fs=S.fechas.filter(f=>f.comp===cid).sort((a,b)=>byDateAsc(a,b)||a.name.localeCompare(b.name,'es'));
  for(const f of fs)for(const m of f.matches)if(m.serie===sv){
    const st=m.stage||f.stage||f.name.replace(/\s*[·\-–]\s*(ida|vuelta)\s*$/i,'').trim()||f.name;
    const k=st+'|'+[m.home,m.away].sort().join('|');
    const t=T.get(k)||{stage:st,a:m.home,b:m.away,legs:[],leg:m.leg??f.leg};t.legs.push({f,m});T.set(k,t);
  }
  for(const t of T.values()){
    let ga=0,gb=0,pa=null,pb=null;const lg0=t.legs.map(x=>x.m.leg??x.f.leg).find(Boolean);const two=t.legs.length>1||(lg0?lg0!=='unico':(/\bida\b/i.test(t.legs[0].f.name)||/octav|cuart/i.test(t.stage)));
    for(const {m} of t.legs)if(played(m)){const h=m.home===t.a;ga+=h?m.hg:m.ag;gb+=h?m.ag:m.hg;if(isInt(m.hp)&&isInt(m.ap)){pa=h?m.hp:m.ap;pb=h?m.ap:m.hp}}
    const allPlayed=t.legs.every(x=>played(x.m))&&(!two||t.legs.length>1);
    t.ga=ga;t.gb=gb;t.pa=pa;t.pb=pb;t.two=two;t.done=allPlayed;t.any=t.legs.some(x=>played(x.m));
    t.win=!allPlayed?null:ga>gb?t.a:gb>ga?t.b:(pa!==null&&pa!==pb?(pa>pb?t.a:t.b):null);
  }
  const O=s=>/octav/i.test(s)?1:/cuart/i.test(s)?2:/semi/i.test(s)?3:/final/i.test(s)?4:0;
  return [...T.values()].sort((x,y)=>O(x.stage)-O(y.stage));
}
const STG=s=>/octav/i.test(s)?'8vos de final':/cuart/i.test(s)?'4tos de final':/semi/i.test(s)?'Semifinal':/final/i.test(s)?'Final':s;
function fN(f,ms){
  if(!f||!isKO(f.comp))return f?.name||'';
  ms=typeof ms==='string'?f.matches.filter(m=>m.serie===ms):(ms||f.matches);
  const G=new Map();
  for(const m of ms){const st=m.stage||f.stage;if(!st)return f.name;const lg=m.leg??f.leg??'';(G.get(lg)||G.set(lg,new Set()).get(lg)).add(STG(st))}
  if(!G.size)return f.name;
  const O=s=>/8vos/.test(s)?1:/4tos/.test(s)?2:/Semi/.test(s)?3:4;
  return [...G].map(([lg,ss])=>{const a=[...ss].sort((x,y)=>O(x)-O(y));const df=a.length>1&&a.every(x=>/ de final$/.test(x));const t=df?a.map(x=>x.replace(/ de final$/,'')).join(' y ')+' de final':a.join(' y ');return (lg==='ida'?'Partido Ida ':lg==='vuelta'?'Partido Vuelta ':'')+t}).join(' · ');
}
function goles(sv,cid=comp){
  const P={};
  for(const f of S.fechas)if(f.comp===cid)for(const m of f.matches)if(m.serie===sv)for(const x of m.goals){
    const t=x.team==='a'?m.away:m.home,p=String(x.player||'').trim();if(!p)continue;
    const k=p.toLowerCase()+'|'+t;(P[k]??={p,t,n:0}).n+=(+x.n||1);
  }
  return Object.values(P).sort((a,b)=>b.n-a.n||a.p.localeCompare(b.p,'es'));
}

/* ---------- vistas ---------- */
function shell(){
  document.body.innerHTML=`${ADMIN?'<div class="adm" id="adm"></div>':''}
<header class="top"><div class="wrap hero"><h1 class="brand"><a class="mark" href="#inicio"><img id="sname" src="logo.webp" width="900" height="647" alt="Fútbol Panguipulli"></a></h1><span class="cname" aria-hidden="true">Fútbol Panguipulli</span><div class="ht"><p class="place"><span class="pf">Fútbol en la </span>Comuna de Panguipulli</p><p class="region">Región de Los Ríos</p><p class="kick" id="tag"></p></div><span class="hsp" aria-hidden="true"></span></div></header>
<nav class="tabs" aria-label="Secciones"><div class="wrap scroll" id="tabs"></div></nav>
<div class="lgbar"><div class="wrap scroll" id="lgbar" role="group" aria-label="Liga"></div></div>
<div class="wrap" id="lghead"></div>
<div class="wrap compbar" id="cbar"><label for="comp">Liga y competencia</label><select id="comp"></select></div>
<div class="wrap chips scroll" id="chips" role="group" aria-label="Serie"></div>
<main class="wrap" id="main"></main>
<footer class="wrap" id="foot"></footer>
<div class="bar" id="bar" hidden></div>
<div class="ov" id="ov" hidden></div>`;
}
function renderTop(){
  const v=view();
  $('#sname').alt=S.site.name;$('#tag').textContent=S.site.tagline||'';
  document.title=(ADMIN?'Administrar · ':'')+(S.site.title||S.site.name);
  const tv=v==='noticia'?'noticias':v==='album'?'fotos':v;const sub=v==='liga'?lsub():'';
  const cl=v==='club'?S.leagues.find(l=>(l.teams||[]).includes(route()[1])):null;
  $('#tabs').innerHTML=`<a href="#inicio"${tv==='inicio'?' aria-current="page"':''}>Inicio</a>`+S.leagues.map(l=>`<a href="${LH('fixture',l.id)}"${(v==='liga'&&l.id===lg)||cl===l?' aria-current="page"':''}>${esc(l.short||l.name)}</a>`).join('')+`<a href="#noticias"${tv==='noticias'?' aria-current="page"':''}>Noticias</a>`;
  const showComp=v==='liga'&&['resumen','fixture','posiciones','goleadores'].includes(sub);
  $('#cbar').hidden=!showComp||(!editing()&&lgComps().length<2);
  const showLg=false;
  $('#lgbar').parentElement.hidden=!showLg;
  $('#lgbar').innerHTML=`<span class="lgl">Ligas</span>`+S.leagues.map(l=>`<a class="lgb" href="${LH('fixture',l.id)}"${v==='liga'&&l.id===lg?' aria-current="page"':''}>${badge(l,'lgi')}${esc(l.short||l.name)}</a>`).join('');
  const L=curLg();
  $('#lghead').innerHTML=v==='liga'&&L?`${editing()?`<div class="lgh">${badge(L,'lgx')}<div><h2>${esc(L.short||L.name)}</h2>${L.full&&L.full!==L.short?`<p class="sub">${esc(L.full)}</p>`:''}</div>${editing()?`<button class="btn" type="button" data-act="editlg">Editar liga</button>`:''}</div>`:''}<nav class="ltabs scroll" aria-label="Secciones de la liga">${Object.entries(LSUB).filter(([k])=>k===sub||(showTab(k,comp)&&(k!=='posiciones'||comp||editing())&&(k!=='clubes'||(L.teams||[]).length||editing()))).map(([k,t])=>`<a href="${LH(k)}"${k===sub?' aria-current="page"':''}>${k==='posiciones'&&isKO()?'Llaves':t}</a>`).join('')}</nav>`:'';
  $('#cbar').querySelector('label').textContent=lg?'Competencia':'Liga y competencia';$('#cbar').querySelector('label').className=editing()?'':'sr-only';
  const copt=c=>`<option value="${esc(c.id)}"${c.id===comp?' selected':''}>${esc(lg?compName(c.id):fullComp(c.id))}</option>`;
  const groups=lg?[[L?.short||'',lgComps()]]:[...S.leagues.map(l=>[l.short||l.name,S.comps.filter(c=>c.league===l.id)]),['Otras competencias',S.comps.filter(c=>!S.leagues.some(l=>l.id===c.league))]].filter(g=>g[1].length);
  $('#comp').innerHTML=(lgComps().length?'':'<option value="">Sin campeonatos aún</option>')+groups.map(([n,cs])=>`<optgroup label="${esc(n)}">${cs.map(copt).join('')}</optgroup>`).join('')+(editing()?'<option value="__new">+ Nueva competencia…</option>':'');
  if(ADMIN)$('#adm').innerHTML=`<div class="wrap"><b>Panel de administración</b><span class="sp"></span><button class="btn" type="button" data-act="settings">Nombre del sitio</button><a href="./" class="btn">Ver sitio</a><button class="btn" type="button" data-act="logout">Desconectar</button></div>`;
}
function renderChips(){
  const v=view();
  const sub=v==='liga'?lsub():'';
  if(!comp||!['resumen','fixture','posiciones','goleadores'].includes(sub)){$('#chips').innerHTML='';$('#chips').hidden=true;return}
  $('#chips').hidden=false;
  const all=sub==='fixture'||sub==='resumen';
  const list=all?['Todas',...SER()]:SER();
  const sel=all?serie:(serie==='Todas'?SER()[0]:serie);
  $('#chips').innerHTML=list.map(s=>`<button type="button" class="chip" data-act="serie" data-s="${esc(s)}" aria-pressed="${s===sel}">${s==='Todas'?'Todas las series':'Serie '+esc(s)}</button>`).join('');
}
function render(){
  {const v0=view(),arg=route()[1];
  if(v0==='liga'){const id=decodeURIComponent(arg.split('/')[0]);if(S.leagues.some(l=>l.id===id)&&lg!==id){lg=id;if(!lgComps().some(c=>c.id===comp))comp=defaultComp();savePref()}}
  }
  document.body.classList.toggle('inner',view()!=='inicio');
  renderTop();renderChips();
  document.documentElement.style.setProperty('--th',($('.tabs')?.offsetHeight||48)+'px');
  {const a=document.querySelector('.ltabs [aria-current]');if(a){const n=a.parentElement;n.scrollLeft=a.offsetLeft-n.offsetLeft-n.clientWidth/2+a.clientWidth/2}}
  if(serie!=='Todas'&&!SER().includes(serie))serie='Todas';
  const v0=view(),arg=route()[1];
  const v=v0==='liga'?(lsub()==='resumen'?'lresumen':lsub()):v0==='inicio'?'home':v0,sv=serie==='Todas'?SER()[0]:serie;
  if(!comp&&['lresumen','fixture','posiciones','goleadores'].includes(v)){$('#main').innerHTML=noComp()}else
  $('#main').innerHTML=v==='posiciones'?rTabla(sv):v==='goleadores'?rGoles(sv):v==='clubes'?rClubes():v==='club'?rClub(arg):v==='noticias'?rNoticias():v==='canchas'?rCanchas():v==='fotos'?rFotos():v==='album'?rAlbum(arg):v==='auspicia'?rAuspicia():v==='noticia'?rNoticia(arg):v==='fixture'?rFixture():v==='lresumen'?rInicio():rHome();
  loadViews();
  $('#foot').innerHTML=`${sponsorStrip('Auspician este sitio')}${S.site.facebook?`<p class="fsoc"><a class="btn fbf" href="${esc(S.site.facebook)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M14 8V6.5c0-.7.5-1 1-1h2V2h-3c-3 0-4 2-4 4.2V8H7.5v3.5H10V22h4V11.5h2.8l.5-3.5z"/></svg>Síguenos en Facebook</a></p>`:''}<p class="disc">${esc(S.site.note||'')}</p>${S.site.email?`<p class="fmail">¿Tienes resultados, fotos o noticias? ¿Quieres publicitar tu marca? Escríbenos a <a href="mailto:${esc(S.site.email)}">${esc(S.site.email)}</a></p>`:''}<nav class="flinks" aria-label="Más secciones"><a href="#canchas">Canchas</a>${albumsSorted().length||editing()?'<a href="#fotos">Fotos</a>':''}<a href="#auspicia">Auspiciadores · Auspicia aquí</a></nav>`;
  renderBar();
}
function card(f,m){
  const p=played(m),w=p?(m.hg>m.ag?'h':m.ag>m.hg?'a':''):'',ed=editing();
  const gs=t=>m.goals.filter(g=>g.team===t).map(g=>esc(g.player)+(g.n>1?` (${g.n})`:'')).join(', ');
  const at=ed?` role="button" tabindex="0" data-act="editmatch" data-f="${esc(f.id)}" data-m="${esc(m.id)}" aria-label="Editar ${esc(m.home)} contra ${esc(m.away)}"`:'';
  const gh=gs('h'),ga=gs('a');
  return `<div class="m${ed?' ed':''}"${at}>
<div class="meta"><span class="tag s${S.series.indexOf(m.serie)}">${esc(m.serie)}</span><span>${esc(m.time||'')}${m.time&&m.venue?' · ':''}${m.venue&&!ed?`<a class="vl" href="#canchas" data-act="venue" data-v="${esc(m.venue)}">${esc(m.venue)}</a>`:esc(m.venue||'')}</span></div>
<div class="tr${w==='h'?' win':''}"><span class="tn">${tlink(m.home,crest(m.home)+esc(m.home))}</span><b class="sc">${p?m.hg:'–'}</b></div>${gh?`<div class="gl">${gh}</div>`:''}
<div class="tr${w==='a'?' win':''}"><span class="tn">${tlink(m.away,crest(m.away)+esc(m.away))}</span><b class="sc">${p?m.ag:'–'}</b></div>${ga?`<div class="gl">${ga}</div>`:''}
${liveLink(f,m)}${p&&isInt(m.hp)&&isInt(m.ap)?`<div class="pens">Penales: ${m.hp}-${m.ap}</div>`:''}${p?'':`<div class="pend${pendM(f,m)?' pendr':''}">${pendM(f,m)?'Resultado pendiente':'Por jugar'}${ed?' · toca para cargar el marcador':''}</div>`}</div>`;
}
function serieGroups(f,ms){
  const by={};for(const m of ms)(by[m.serie||'']??=[]).push(m);
  const ord=[...S.series.filter(x=>by[x]),...Object.keys(by).filter(x=>!S.series.includes(x))];
  const tm=(a,b)=>(a.time||'99').localeCompare(b.time||'99')||(a.venue||'').localeCompare(b.venue||'');
  return `<div class="sgs">${ord.map(x=>`<div class="sg"><h3 class="sgh s${S.series.indexOf(x)}">${x?'Serie '+esc(x):'Otros partidos'}</h3>${by[x].sort(tm).map(m=>card(f,m)).join('')}</div>`).join('')}</div>`;
}
function fechaBlock(f,filter){
  const ms=f.matches.filter(m=>!filter||filter(m)).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99')||(a.venue||'').localeCompare(b.venue||''));
  const done=f.matches.filter(played).length,ed=editing();
  let h=`<section class="fecha"><div class="fh"><div><h2>${esc(fN(f,serie==='Todas'?null:serie))}</h2><p class="sub">${esc(fdate(f.date))}${f.note?' · '+esc(f.note):''} · ${done} de ${f.matches.length} partidos jugados</p>${presented(f)}</div><div class="acts"><button class="btn" type="button" data-act="copy" data-f="${esc(f.id)}">Copiar para WhatsApp</button><button class="btn" type="button" data-act="shareimg" data-f="${esc(f.id)}">Imagen para redes</button>${ed?`<button class="btn" type="button" data-act="editfecha" data-f="${esc(f.id)}">Editar fecha</button>`:''}</div></div>`;
  h+=ms.length?serieGroups(f,ms):`<p class="empty">Sin partidos${serie==='Todas'?'':' de serie '+esc(serie)} en esta fecha.</p>`;
  if(ed)h+=`<button class="btn add" type="button" data-act="newmatch" data-f="${esc(f.id)}">+ Agregar partido a ${esc(f.name)}</button>`;
  return h+'</section>';
}
const pastF=f=>!!f.date&&f.date<TODAY,pendM=(f,m)=>!played(m)&&pastF(f),upM=(f,m)=>!played(m)&&!pastF(f),doneM=(f,m)=>played(m)||pastF(f);
const pending=f=>!f.matches.length||f.matches.some(m=>!played(m));
const byDateAsc=(a,b)=>!a.date&&!b.date?0:!a.date?1:!b.date?-1:a.date.localeCompare(b.date);
function rFixture(){
  const fs=S.fechas.filter(f=>f.comp===comp),ed=editing();
  const filt=serie==='Todas'?null:m=>m.serie===serie;
  const up=fs.filter(pending).sort(byDateAsc),done=fs.filter(f=>!pending(f)).sort(sortFechasDesc);
  let h=ed?'<p><button class="btn pri" type="button" data-act="newfecha">+ Nueva fecha</button></p>':'';
  if(!fs.length)return h+`<p class="empty">Aún no hay fechas cargadas en ${esc(compName(comp))}.${ed?' Toca “Nueva fecha” para empezar.':''}</p>`;
  if(up.length)h+='<p class="kick2">Próximos partidos</p>';
  for(const f of up)h+=fechaBlock(f,filt);
  if(done.length)h+='<p class="kick2">Resultados</p>';
  for(const f of done)h+=fechaBlock(f,filt);
  return h;
}
const nlg=n=>{const l=n.league&&S.leagues.find(x=>x.id===n.league);return l?`<span class="nlg">${esc(l.short||l.name)}</span> `:''};
/* contador público de lecturas (abacus.jasoncameron.dev, gratis, sin clave) */
const VC={},NVNS='futbolpanguipulli-cl';
const nvTxt=n=>`👁 ${n.toLocaleString('es-CL')} ${n===1?'lectura':'lecturas'}`;
const nvSpan=(id,art)=>`<span class="nviews" data-nv="${esc(id)}"${art?' data-art="1"':''}>${VC[id]!=null?nvTxt(VC[id]):''}</span>`;
async function loadViews(){
  if(!/futbolpanguipulli\.cl$|github\.io$/.test(location.hostname))return;
  for(const el of document.querySelectorAll('[data-nv]')){
    const id=el.dataset.nv,k=slug(id).slice(0,60);
    let mode='get';
    if(el.dataset.art&&!ADMIN){const sk='nv-'+id;try{if(!sessionStorage.getItem(sk)){sessionStorage.setItem(sk,'1');mode='hit'}}catch(_){}}
    if(mode==='get'&&VC[id]!=null){el.textContent=nvTxt(VC[id]);continue}
    try{const r=await fetch(`https://abacus.jasoncameron.dev/${mode}/${NVNS}/${k}`,{cache:'no-store'});
      if(r.ok){const j=await r.json();if(Number.isInteger(j.value)){VC[id]=j.value;document.querySelectorAll(`[data-nv="${CSS.escape(id)}"]`).forEach(e=>e.textContent=nvTxt(j.value))}}}catch(_){}
  }
}
function newsCard(n){
  const ex=String(n.body||'').replace(/\s+/g,' ').slice(0,140);
  return `<a class="nc" href="${NH(n.id)}">${n.img?`<img src="${img(n.img)}" alt="" loading="lazy"${n.pos?` style="object-position:${esc(n.pos)}"`:''}>`:''}<div>${nlg(n)}<time>${esc(fdate(n.date,true))}</time>${nvSpan(n.id)}<h3>${esc(n.title)}</h3><p>${esc(ex)}${String(n.body||'').length>140?'…':''}</p></div></a>`;
}
const newsSorted=()=>[...S.news].sort((a,b)=>(b.date||'').localeCompare(a.date||''));
function compFor(l){
  const cs=S.comps.filter(c=>c.league===l.id);if(!cs.length)return null;
  if(l.current&&cs.some(c=>c.id===l.current))return l.current;
  const fs=S.fechas.filter(f=>cs.some(c=>c.id===f.comp)).sort(sortFechasDesc);
  return (fs.find(f=>f.matches.some(played))||fs[0])?.comp||cs[0].id;
}
function clubSearch(){return `<div class="qbox"><label class="sr-only" for="qclub">Busca tu club</label><input id="qclub" type="search" placeholder="🔍 Busca tu club (ej: Peñarol, Puyehue)" autocomplete="off" enterkeyhint="search"><ul class="qres" id="qres" hidden></ul></div>`}
const fold=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function searchTeams(){const s=new Set(allTeams());for(const l of S.leagues)for(const t of l.teams||[])s.add(t);return [...s].sort((a,b)=>a.localeCompare(b,'es'))}
function qClub(q){const r=$('#qres');if(!r)return;q=fold(q.trim());if(!q){r.hidden=true;r.innerHTML='';return}
  const hits=searchTeams().filter(t=>fold(t).includes(q)).slice(0,8);
  r.innerHTML=hits.length?hits.map(t=>`<li><a href="#club/${encodeURIComponent(t)}">${crest(t)}<span>${esc(t)}</span></a></li>`).join(''):'<li class="qno">No encontramos ese club.</li>';r.hidden=false}
const liveName=()=>S.site.liveName||'Todo el deporte';
const fbEmbed=u=>`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u)}&show_text=false&width=560&height=315&t=0`;
const canEmbed=u=>/facebook\.com\/(?!share\/)/i.test(u||'')&&/(\/videos\/|watch\/?\?v=|video\.php|\/reel\/)/i.test(u||'');
function liveLink(f,m){const u=safeUrl(m.live);if(!u)return '';const t=played(m)?'Ver repetición':f.date===TODAY?'Ver en vivo':'Ver transmisión';return editing()?`<div class="lvl">📺 Con transmisión</div>`:`<a class="lvl" href="${esc(u)}" target="_blank" rel="noopener">📺 ${t}</a>`}
function liveToday(){const r=[];for(const f of S.fechas)if(f.date===TODAY)for(const m of f.matches)if(safeUrl(m.live))r.push({f,m});return r.sort((a,b)=>(a.m.time||'99').localeCompare(b.m.time||'99'))}
let liveSel=null;
function rLive(){
  const ls=liveToday(),pg=safeUrl(S.site.liveUrl),nm=esc(liveName());
  if(!ls.length){if(!S.fechas.some(f=>f.date===TODAY)||!pg)return '';return `<a class="lvbar" href="${esc(pg)}" target="_blank" rel="noopener"><span class="lvi">📺</span><span>Hoy algunos partidos se transmiten en vivo por <b>${nm}</b></span><span class="lvgo">Ver en Facebook →</span></a>`}
  const i=liveSel!=null&&ls[liveSel]?liveSel:Math.max(0,ls.findIndex(x=>!played(x.m))),{m}=ls[i];
  const lbl=x=>`${esc(x.m.home)} vs ${esc(x.m.away)}`;
  return `<section class="live"><div class="lvh"><span class="lvdot"></span><h2>En vivo</h2><span class="lvby">Transmite <b>${nm}</b></span></div>
<div class="lvm"><span class="tag s${S.series.indexOf(m.serie)}">${esc(m.serie)}</span><span class="lvw">${esc(m.time||'')}${m.time&&m.venue?' · ':''}${esc(m.venue||'')}</span><div class="lvt">${['home','away'].map(k=>`<div class="tr"><span class="tn">${tlink(m[k],crest(m[k])+esc(m[k]))}</span><b class="sc">${played(m)?m[k==='home'?'hg':'ag']:''}</b></div>`).join('')}</div></div>
${canEmbed(m.live)?`<div class="lvv"><iframe src="${esc(fbEmbed(m.live))}" title="Transmisión ${lbl(ls[i])}" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe></div>`:`<a class="lvv lvbig" href="${esc(safeUrl(m.live))}" target="_blank" rel="noopener"><span class="lvplay">▶</span><span class="lvbt">${played(m)?'Ver la repetición':'Ver el partido en vivo'}</span><span class="lvbs">en Facebook · ${nm}</span></a>`}
<div class="lvf">${ls.length>1?`<div class="lvo">${ls.map((x,j)=>`<button type="button" class="chip" data-act="livesel" data-i="${j}" aria-pressed="${j===i}">${esc(x.m.serie)} · ${lbl(x)}</button>`).join('')}</div>`:''}${canEmbed(m.live)?`<a class="lvfb" href="${esc(safeUrl(m.live))}" target="_blank" rel="noopener">¿No carga el video? Ábrelo en Facebook →</a>`:''}</div></section>`;
}
/* inicio: noticias + afiche de los próximos partidos de cada liga, sin resultados.
   l.poster={img,until}: imagen subida desde "Editar liga", se muestra hasta el día "until"; sin imagen vigente se arma un afiche con los partidos cargados */
function nextMatches(l){
  const cid=compFor(l),fs=S.fechas.filter(f=>f.comp===cid&&f.matches.some(m=>upM(f,m))).sort(byDateAsc),d0=fs[0]?.date;
  return fs.filter(f=>f===fs[0]||(d0&&f.date&&(Date.parse(f.date)-Date.parse(d0))/864e5<=2)).map(f=>({f,ms:f.matches.filter(m=>upM(f,m))}));
}
const posterOK=l=>!!l.poster?.img&&(!l.poster.until||l.poster.until>=TODAY);
function autoPoster(l,nx){
  const G=new Map(),days=new Set(nx.map(x=>x.f.date));
  for(const {f,ms} of nx)for(const m of ms){const k=f.date+'|'+(m.venue||'');(G.get(k)||G.set(k,{f,v:m.venue,ms:[]}).get(k)).ms.push(m)}
  const day=d=>d?fdate(d).replace(/ de \d{4}$/,''):'';
  return `<div class="ap"><div class="aph">${badge(l,'apb')}<div><b>${esc(fN(nx[0].f,nx[0].ms).split(' · ')[0])}</b><small>${esc(compName(nx[0].f.comp))}</small><small>${esc([...days].filter(Boolean).map(day).join(' y '))}</small></div></div>${[...G.values()].map(g=>`<div class="apv"><b>${esc(g.v||'Cancha por confirmar')}</b>${days.size>1?`<span>${esc(day(g.f.date).split(',')[0])}</span>`:''}</div>${g.ms.sort((a,b)=>(a.time||'99').localeCompare(b.time||'99')).map(m=>`<div class="apr"><div><time>${esc(m.time||'')}</time><em class="s${S.series.indexOf(m.serie)}">${esc(m.serie)}</em></div><span class="aph1">${esc(m.home)}${crest(m.home)}</span><i>vs</i><span>${crest(m.away)}${esc(m.away)}</span></div>`).join('')}`).join('')}</div>`;
}
function rPosters(){
  const soon=[];let h='';
  for(const l of S.leagues){
    const nm=esc(l.short||l.name),nx=nextMatches(l),ok=posterOK(l);
    if(!ok&&!nx.length){soon.push(l);continue}
    h+=`<div class="po"><a href="${LH('fixture',l.id)}">${ok?`<img src="${img(l.poster.img)}" alt="Próximos partidos de ${nm}" width="1080" height="1350" loading="lazy">`:autoPoster(l,nx)}<span class="pogo">Ver partidos de ${nm} →</span></a></div>`;
  }
  return `<section class="hsec"><div class="sh"><h2>Próximos partidos</h2></div>${h?`<div class="pos">${h}</div>`:''}${soon.length?`<p class="soon">${soon.map(l=>`<a href="${LH('fixture',l.id)}">${esc(l.short||l.name)}</a>`).join(soon.length>1?', ':'').replace(/, ([^,]*)$/,' y $1')}: pronto publicaremos aquí sus próximos partidos.</p>`:''}</section>`;
}
function rHomeNews(){
  const ns=newsSorted().slice(0,3);
  return ns.length?`<section class="hsec hnews"><div class="sh"><h2>Noticias</h2><a href="#noticias">Todas</a></div><div class="news">${ns.map(newsCard).join('')}</div></section>`:'';
}
/* bienvenida: texto en site.welcome={title,text} (panel, "Nombre del sitio"); los accesos salen de las secciones que tienen contenido */
function rWelcome(){
  const w=S.site.welcome||{},join=a=>a.length>1?a.slice(0,-1).join(', ')+' y '+a.at(-1):a[0]||'';
  const lgs=S.leagues.map(l=>{
    const cid=compFor(l),ms=S.fechas.filter(f=>f.comp===cid).flatMap(f=>f.matches),n=(l.teams||[]).length;
    const has=[ms.length&&'partidos',ms.some(played)&&'resultados',ms.length&&isKO(cid)&&'llaves',n&&'clubes'].filter(Boolean),t=join(has);
    return `<a class="wl${has.length?'':' off'}" href="${LH('fixture',l.id)}">${badge(l,'wlb')}<span><b>${esc(l.short||l.name)}</b>${l.full&&l.full!==(l.short||l.name)?`<small class="wlf">${esc(l.full)}</small>`:''}<small>${has.length?`${esc(t[0].toUpperCase()+t.slice(1))}`+(n?` · ${n} equipos`:''):'Pronto publicaremos su información'}</small></span><i aria-hidden="true">→</i></a>`}).join('');
  const secs=[S.news.length&&['#noticias','📰','Noticias','Lo que pasa en el fútbol de la comuna'],venueList().length&&['#canchas','📍','Canchas','Cómo llegar y qué partidos hay'],albumsSorted().length&&['#fotos','📷','Fotos','Los equipos de la comuna'],['#auspicia','🤝','Auspicia aquí','Publicita tu marca en el sitio']].filter(Boolean);
  return `<section class="wel"><h2>${esc(w.title||S.site.title||S.site.name)}</h2>${String(w.text||'').split(/\n+/).filter(x=>x.trim()).map(x=>`<p>${esc(x)}</p>`).join('')}</section>
<section class="hsec"><div class="sh"><h2>Elige tu liga</h2></div><div class="wls">${lgs}</div></section>
<section class="hsec"><div class="sh"><h2>También puedes ver</h2></div><div class="wss">${secs.map(([h,i,t,d])=>`<a class="ws" href="${h}"><span aria-hidden="true">${i}</span><b>${t}</b><small>${d}</small></a>`).join('')}</div></section>`;
}
function rHome(){
  if(S.site.home==='bienvenida')return rLive()+rWelcome()+`<section class="hsec"><div class="sh"><h2>Busca tu club</h2></div>${clubSearch()}</section>`;
  const al=albumsSorted().slice(0,2),n=rHomeNews(),p=rPosters();
  return clubSearch()+rLive()+(S.site.home==='partidos'?p+n:n+p)+(al.length?`<section class="hsec"><div class="sh"><h2>Fotos</h2><a href="#fotos">Galería</a></div><div class="albs">${al.map(albumCard).join('')}</div></section>`:'');
}
function rInicio(){
  const fs=S.fechas.filter(f=>f.comp===comp);
  const last=fs.filter(f=>f.matches.some(m=>doneM(f,m))).sort(sortFechasDesc)[0];
  const next=fs.filter(f=>f.matches.some(m=>upM(f,m))&&f!==last).sort(byDateAsc)[0];
  const sf=m=>serie==='Todas'||m.serie===serie;
  const blk=(f,filter)=>{const ms=f.matches.filter(m=>filter(m)&&sf(m)).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'));return `<p class="sub" style="margin:-4px 0 10px">${esc(fN(f,ms))} · ${esc(fdate(f.date))}</p>${presented(f)}${ms.length?`<div class="grid">${ms.map(m=>card(f,m)).join('')}</div>`:`<p class="empty">Sin partidos de serie ${esc(serie)} en esta fecha.</p>`}`};
  let main=`<section><div class="sh"><h2>Últimos resultados</h2><a href="${LH('fixture')}">Ver todo</a></div>${last?blk(last,m=>doneM(last,m)):'<p class="empty">Aún no hay resultados cargados en esta competencia.</p>'}</section>`;
  main+=`<section><div class="sh"><h2>Próximos partidos</h2><a href="${LH('fixture')}">Fixture completo</a></div>${next?blk(next,m=>upM(next,m)):'<p class="empty">No hay partidos programados por ahora.</p>'}</section>`;
  const ns=newsSorted().filter(n=>!n.league||n.league===lg).slice(0,3);
  main+=`<section><div class="sh"><h2>Noticias</h2><a href="#noticias">Todas</a></div>${editing()?'<p><button class="btn pri" type="button" data-act="newnews">+ Nueva noticia</button></p>':''}${ns.length?`<div class="news">${ns.map(newsCard).join('')}</div>`:'<p class="empty">Todavía no hay noticias publicadas.</p>'}</section>`;
  const al=albumsSorted().slice(0,2);
  if(al.length)main+=`<section><div class="sh"><h2>Fotos</h2><a href="#fotos">Galería</a></div><div class="albs">${al.map(albumCard).join('')}</div></section>`;
  let side='';
  if(isKO())for(const s of SER().filter(x=>serie==='Todas'||x===serie)){const ts=ties(s);if(!ts.length)continue;
    side+=`<section><div class="sh"><h2 style="font-size:24px">Serie ${esc(s)}</h2><a href="${LH('posiciones')}" data-act="serie" data-s="${esc(s)}">Ver llaves</a></div><div class="kmini">${ts.map(t=>`<div class="km"><span class="${t.win===t.a?'kw':''}">${esc(t.a)}</span><b>${t.any?`${t.ga}-${t.gb}`:'vs'}</b><span class="${t.win===t.b?'kw':''}">${esc(t.b)}</span></div>`).join('')}</div></section>`}
  else for(const s of SER().filter(x=>serie==='Todas'||x===serie)){
    const t=tabla(s).filter(x=>x.pj).slice(0,4),g=goles(s)[0];
    if(!t.length)continue;
    side+=`<section><div class="sh"><h2 style="font-size:24px">Serie ${esc(s)}</h2><a href="${LH('posiciones')}" data-act="serie" data-s="${esc(s)}">Tabla completa</a></div><table class="mini"><thead><tr><th>#</th><th class="tm">Equipo</th><th>PJ</th><th>Pts</th></tr></thead><tbody>${t.map((x,i)=>`<tr${i===0?' class="lead"':''}><td>${i+1}</td><td class="tm"><span class="tw">${tlink(x.n,crest(x.n)+esc(x.n))}</span></td><td>${x.pj}</td><td class="pts">${x.pts}</td></tr>`).join('')}</tbody></table>${g?`<p class="note">Goleador: <b>${esc(g.p)}</b> (${esc(g.t)}), ${g.n} ${g.n===1?'gol':'goles'}</p>`:''}</section>`;
  }
  if(!side)side='<section><div class="sh"><h2 style="font-size:24px">'+(isKO()?'Llaves':'Posiciones')+'</h2></div><p class="empty">Las tablas aparecen solas cuando se cargan los primeros marcadores.</p></section>';
  return `<div class="home"><div>${main}</div><aside class="side">${side}</aside></div>`;
}
const koNote='<p class="note">Octavos y cuartos de final: ida y vuelta, sin puntos. Pasa el equipo con más goles en el global (suma de los dos partidos); si empatan, se define a penales. Desde semifinales: partido único, y si hay empate, penales.</p>';
function tieRow(t){
  const nm=(n,w)=>`<span class="tw${w?' tw-w':''}">${tlink(n,crest(n)+esc(n))}</span>`;
  const leg=x=>played(x.m)?`${x.m.home===t.a?x.m.hg:x.m.ag}-${x.m.home===t.a?x.m.ag:x.m.hg}`:'–';
  const legs=t.legs.map((x,i)=>`<span class="kl"><small>${t.two?(i?'Vuelta':'Ida'):'Partido'}</small>${leg(x)}</span>`).join('');
  const st=t.win?`Pasa ${esc(t.win)}`:t.done?'Empate: falta el resultado de los penales':t.two&&t.any?'Se define en la vuelta':'Por jugar';
  return `<div class="kt${t.win?' kd':''}"><div class="kn">${nm(t.a,t.win===t.a)}${nm(t.b,t.win===t.b)}</div><div class="ks">${legs}${t.two?`<span class="kl kg"><small>Global</small>${t.any?`${t.ga}-${t.gb}`:'–'}</span>`:''}</div><div class="kr">${st}${t.pa!==null?` <small>(penales ${t.pa}-${t.pb})</small>`:''}</div></div>`;
}
function rLlaves(sv){
  const ts=ties(sv);
  if(!ts.length)return `<p class="empty">Todavía no hay llaves de serie ${esc(sv)} en ${esc(compName(comp))}.</p>`;
  const by={};for(const t of ts)(by[t.stage]??=[]).push(t);
  return `<h2>Llaves serie ${esc(sv)}</h2><p class="sub">${esc(fullComp(comp))}</p>${Object.entries(by).map(([st,a])=>`<section class="ko"><h3>${esc(st)}</h3>${a.map(tieRow).join('')}</section>`).join('')}${koNote}`;
}
function rTabla(sv){
  if(isKO())return rLlaves(sv);
  const r=tabla(sv);
  if(!r.length)return `<p class="empty">Todavía no hay partidos de serie ${esc(sv)} en ${esc(compName(comp))}.</p>`;
  const any=r.some(t=>t.pj);
  return `<h2>Tabla serie ${esc(sv)}</h2><p class="sub">${esc(fullComp(comp))}</p><div class="scroll" style="margin-top:12px"><table><thead><tr><th>#</th><th class="tm">Equipo</th><th>PJ</th><th>PG</th><th>PE</th><th>PP</th><th>GF</th><th>GC</th><th>DG</th><th>Pts</th></tr></thead><tbody>${r.map((t,i)=>`<tr${i===0&&t.pj?' class="lead"':''}><td>${i+1}</td><td class="tm"><span class="tw">${tlink(t.n,crest(t.n)+esc(t.n))}</span></td><td>${t.pj}</td><td>${t.pg}</td><td>${t.pe}</td><td>${t.pp}</td><td>${t.gf}</td><td>${t.gc}</td><td>${t.dg>0?'+':''}${t.dg}</td><td class="pts">${t.pts}</td></tr>`).join('')}</tbody></table></div>${any?'':'<p class="note">Aún no hay marcadores cargados; la tabla se llena sola al cargar resultados.</p>'}`;
}
function rGoles(sv){
  const r=goles(sv);
  if(!r.length)return `<p class="empty">Aún no hay goleadores cargados en serie ${esc(sv)}.</p>`;
  const mx=r[0].n;let rk=0,prev=-1;
  return `<h2>Goleadores serie ${esc(sv)}</h2><p class="sub">${esc(fullComp(comp))}</p><div class="gs" style="margin-top:12px">${r.map((x,i)=>{if(x.n!==prev){rk=i+1;prev=x.n}return `<div class="gsr"><span class="rk">${rk}</span><div class="pl"><b>${esc(x.p)}</b><small class="tw">${tlink(x.t,crest(x.t)+esc(x.t))}</small><div class="barw"><i style="width:${Math.round(x.n/mx*100)}%"></i></div></div><span class="gn">${x.n}</span></div>`}).join('')}</div>`;
}
function clubGrid(ts){const ed=editing();return `<ul class="clubs">${[...ts].sort((a,b)=>a.localeCompare(b,'es')).map(t=>`<li>${ed?`<button type="button" class="cb ed" data-act="editclub" data-t="${esc(t)}">`:`<a href="#club/${encodeURIComponent(t)}">`}${crest(t)}<span>${esc(t)}</span>${ed?'</button>':'</a>'}</li>`).join('')}</ul>`}
function rClubes(){
  const ed=editing(),hint=ed?'<p class="hint">Toca un club para cambiar su escudo o quitarlo. Para sumar clubes a una liga usa “Editar liga”.</p>':'';
  if(lg){const ts=lgTeams(curLg());return `<h2>Clubes</h2><p class="sub">${ts.length} clubes</p>${hint}${ts.length?clubGrid(ts):'<p class="empty">Esta liga aún no tiene clubes cargados.</p>'}`}
  const used=new Set();let h=`<h2>Clubes</h2>${hint}`;
  for(const l of S.leagues){const ts=lgTeams(l);ts.forEach(t=>used.add(t));if(ts.length)h+=`<section class="fecha"><div class="sh"><h2 class="tw">${badge(l,'lgi')}${esc(l.short||l.name)}</h2><span class="sub">${ts.length} clubes</span></div>${clubGrid(ts)}</section>`}
  const rest=S.teams.filter(t=>!used.has(t));if(rest.length)h+=`<section class="fecha"><div class="sh"><h2>Otros clubes</h2></div>${clubGrid(rest)}</section>`;
  return h+(ed?'<form class="addteam" id="tf"><input name="t" placeholder="Nombre del club nuevo" autocomplete="off" aria-label="Nuevo club"><button class="btn pri">Agregar</button></form>':'');
}
function rClub(n){
  if(!n)return rClubes();
  const names=new Set([n,...Object.entries(S.aliases||{}).filter(([,v])=>v===n).map(([k])=>k)]);
  const rows=[];
  for(const f of S.fechas)for(const m of f.matches)if(names.has(m.home)||names.has(m.away))rows.push({f,m});
  const pj=rows.filter(r=>played(r.m));
  let w=0,d=0,l=0,gf=0;
  for(const {m} of pj){const h=names.has(m.home),a=h?m.hg:m.ag,b=h?m.ag:m.hg;gf+=a;if(a>b)w++;else if(a<b)l++;else d++}
  const up=rows.filter(r=>upM(r.f,r.m)).sort((x,y)=>byDateAsc(x.f,y.f));
  const last=pj.sort((x,y)=>sortFechasDesc(x.f,y.f));
  const pos=[];
  for(const c of S.comps.filter(c=>!isKO(c.id)))for(const s of SER(c.id)){const t=tabla(s,c.id);const i=t.findIndex(x=>names.has(x.n));if(i>=0&&t[i].pj)pos.push(`<span class="stat"><b>${i+1}º</b>Serie ${esc(s)} · ${esc(c.name)} (${t[i].pts} pts)</span>`)}
  const sc={};for(const {m} of pj)for(const g of m.goals){const team=g.team==='a'?m.away:m.home;if(names.has(team)&&g.player){const k=g.player.trim();sc[k]=(sc[k]||0)+(+g.n||1)}}
  const top=Object.entries(sc).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const grp=(list)=>`<div class="grid">${list.map(r=>card(r.f,r.m).replace('<div class="meta">',`<div class="meta"><span>${esc(fN(r.f,[r.m]))} · ${esc(fdate(r.f.date,true))}</span></div><div class="meta">`)).join('')}</div>`;
  return `<a class="back" href="${LH('clubes',(S.leagues.find(l=>(l.teams||[]).includes(n))||{}).id)}">← Clubes de la liga</a><div class="clubh">${crest(n)}<div><h2>${esc(n)}</h2><p class="sub">${pj.length} partidos jugados · ${w} ganados, ${d} empatados, ${l} perdidos · ${gf} goles a favor</p></div></div>
${pos.length?`<div class="stats">${pos.join('')}</div>`:''}
${clubFicha(n)}<section class="fecha"><div class="sh"><h2>Próximos partidos</h2></div>${up.length?grp(up):'<p class="empty">Sin partidos programados.</p>'}</section>
<section class="fecha"><div class="sh"><h2>Últimos resultados</h2></div>${last.length?grp(last.slice(0,12)):'<p class="empty">Aún no hay resultados de este club.</p>'}</section>
${(()=>{const a=albumsSorted().filter(x=>names.has(x.club));return a.length?`<section class="fecha"><div class="sh"><h2>Fotos</h2></div><div class="albs">${a.map(albumCard).join('')}</div></section>`:''})()}${top.length?`<section class="fecha"><div class="sh"><h2>Goleadores del club</h2></div><div class="gs">${top.map(([p,g],i)=>`<div class="gsr"><span class="rk">${i+1}</span><div class="pl"><b>${esc(p)}</b></div><span class="gn">${g}</span></div>`).join('')}</div></section>`:''}`;
}
function clubFicha(n){
  const c=S.clubs[n]||{},ed=editing();
  const lgs=S.leagues.filter(l=>(l.teams||[]).includes(n)).map(l=>l.short||l.name).join(', ');
  const R=[['Fundación',c.founded],['Sector',c.place],['Cancha de local',c.venue],['Liga',c.league||lgs],['Series',c.series]].filter(x=>x[1]);
  const tt=String(c.titles||'').split('\n').map(x=>x.trim()).filter(Boolean);
  if(!R.length&&!tt.length&&!ed)return '';
  return `<section class="fecha ficha"><div class="sh"><h2>Ficha del club</h2>${ed?`<button class="btn" type="button" data-act="editclub" data-n="${esc(n)}">Editar ficha</button>`:''}</div>${R.length?`<dl>${R.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:''}${tt.length?`<h3>Títulos</h3><ul>${tt.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${!R.length&&!tt.length?'<p class="empty">Sin datos aún.</p>':''}</section>`;
}
function drawClub(n){
  const c=S.clubs[n]||{};cur={club:n};
  openOv(`<form class="sheet" id="cif"><h2>Ficha de ${esc(n)}</h2>
<label>Fundación<input name="founded" value="${esc(c.founded||'')}" placeholder="21 de noviembre de 1983"></label>
<label>Sector (localidad)<input name="place" value="${esc(c.place||'')}"></label>
<label>Cancha de local<input name="venue" value="${esc(c.venue||'')}"></label>
<label>Liga (vacío = la del sitio)<input name="league" value="${esc(c.league||'')}"></label>
<label>Series<input name="series" value="${esc(c.series||'')}" placeholder="Honor y Reserva"></label>
<label>Títulos (uno por línea)<textarea name="titles">${esc(c.titles||'')}</textarea></label>
<div class="foot"><span class="sp"></span><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn pri">Listo</button></div></form>`);
}
function rNoticias(){
  const ns=newsSorted();
  return `<h2>Noticias</h2>${editing()?'<p><button class="btn pri" type="button" data-act="newnews">+ Nueva noticia</button></p>':''}<div style="margin-top:12px">${ns.length?`<div class="news">${ns.map(newsCard).join('')}</div>`:'<p class="empty">Todavía no hay noticias publicadas.</p>'}</div>`;
}
function newsUrl(n){
  return 'https://'+siteHost()+'/noticia/'+encodeURIComponent(n.id)+'/';
}
function newsShare(n){
  const u=newsUrl(n),tx=n.title,eu=encodeURIComponent(u);
  return `<div class="nshare"><span>Compartir</span>${navigator.share?`<button class="btn pri" type="button" data-act="nshare" data-id="${esc(n.id)}">Compartir…</button>`:''}<a class="btn wa" href="https://wa.me/?text=${encodeURIComponent(tx+' '+u)}" target="_blank" rel="noopener">WhatsApp</a><a class="btn fb" href="https://www.facebook.com/sharer/sharer.php?u=${eu}" target="_blank" rel="noopener">Facebook</a><button class="btn ig" type="button" data-act="nstory" data-id="${esc(n.id)}">Historia de Instagram</button><button class="btn" type="button" data-act="ncopy" data-id="${esc(n.id)}">Copiar enlace</button></div>`;
}
function rNoticia(id){
  const n=S.news.find(x=>x.id===id);
  if(!n)return '<p class="empty">Esta noticia no existe o fue eliminada.</p><a class="back" href="#noticias">← Noticias</a>';
  const paras=String(n.body||'').split(/\n\s*\n/).map(p=>{p=p.trim();return p.startsWith('## ')?`<h3>${esc(p.slice(3))}</h3>`:`<p>${esc(p)}</p>`}).join('');
  return `<article class="art"><a class="back" href="#noticias">← Noticias</a><br>${nlg(n)}<time>${esc(fdate(n.date))}</time>${nvSpan(n.id,1)}<h2>${esc(n.title)}</h2>${n.img?`<figure class="nfig"><img src="${img(n.img)}" alt="${esc(n.cap||'')}">${n.cap?`<figcaption>${esc(n.cap)}</figcaption>`:''}</figure>`:''}${paras}${newsShare(n)}${editing()?`<p><button class="btn" type="button" data-act="editnews" data-id="${esc(n.id)}">Editar noticia</button></p>`:''}</article>`;
}

const safeUrl=u=>/^https?:\/\//i.test(u||'')?u:'';
const spInfo=x=>x.info?`<small class="spinf">${String(x.info).split(/\n/).map(l=>esc(l.trim())).filter(Boolean).join('<br>')}</small>`:'';
function sponsorStrip(title){
  if(!S.sponsors.length)return '';
  return `<section class="spons"><p class="spt">${esc(title)}</p><div class="spl">${S.sponsors.map(x=>{const inner=(x.logo?`<img src="${img(x.logo)}" alt="${esc(x.name)}" loading="lazy">`:`<span>${esc(x.name)}</span>`)+spInfo(x);const u=safeUrl(x.url);return u&&!editing()?`<a href="${esc(u)}" target="_blank" rel="noopener sponsored" title="${esc(x.name)}">${inner}</a>`:`<span class="spi" title="${esc(x.name)}">${inner}</span>`}).join('')}</div></section>`;
}
function presented(f){
  const x=f.sponsor&&S.sponsors.find(y=>y.id===f.sponsor);if(!x)return '';
  const u=safeUrl(x.url);const nm=u&&!editing()?`<a href="${esc(u)}" target="_blank" rel="noopener sponsored">${esc(x.name)}</a>`:esc(x.name);
  return `<p class="pres">${x.logo?`<img src="${img(x.logo)}" alt="">`:''}<span>Fecha presentada por <b>${nm}</b></span></p>`;
}
function rAuspicia(){
  const ed=editing(),c=S.site.contact;
  const paras=String(c||'').split(/\n\s*\n/).filter(Boolean).map(p=>`<p>${linkify(p.trim())}</p>`).join('');
  const grid=S.sponsors.length?`<ul class="spg">${S.sponsors.map(x=>{const u=safeUrl(x.url);const inner=`${x.logo?`<img src="${img(x.logo)}" alt="">`:''}<b>${esc(x.name)}</b>${spInfo(x)}`;return `<li>${ed?`<button type="button" class="cb ed" data-act="editsponsor" data-id="${esc(x.id)}">${inner}</button>`:u?`<a href="${esc(u)}" target="_blank" rel="noopener sponsored">${inner}</a>`:`<div>${inner}</div>`}</li>`}).join('')}</ul>`:'<p class="empty">Aún no hay auspiciadores. ¡Puedes ser el primero!</p>';
  return `<article class="art"><h2>Auspiciadores</h2><p class="sub">Gracias a quienes apoyan el fútbol de Panguipulli.</p>
${ed?'<p><button class="btn pri" type="button" data-act="newsponsor">+ Agregar auspiciador</button></p>':''}
${grid}
<div class="sh" style="margin-top:28px"><h2>Auspicia aquí</h2></div>
<p>Este sitio reúne cada semana los resultados, tablas y goleadores del fútbol de Panguipulli, y lo visitan jugadores, familias e hinchas de todos los clubes. Tu marca puede aparecer en esta sección y al pie de cada página.</p>
${paras||'<p class="empty">Pronto publicaremos aquí cómo contactarnos.</p>'}${ed?'<p><button class="btn" type="button" data-act="editcontact">Editar texto de contacto</button></p>':''}</article>`;
}
function linkify(t){
  return esc(t).replace(/(https?:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g,'<a href="mailto:$1">$1</a>').replace(/(^|\s)@([\w.]{2,30})/g,'$1<a href="https://instagram.com/$2" target="_blank" rel="noopener">@$2</a>');
}
function venueList(){
  const V={};
  for(const f of S.fechas)for(const m of f.matches)if(m.venue){(V[m.venue]??={n:m.venue,up:[],pj:0});if(played(m))V[m.venue].pj++;else if(upM(f,m))V[m.venue].up.push({f,m})}
  for(const n of Object.keys(S.venues))V[n]??={n,up:[],pj:0};
  return Object.values(V).sort((a,b)=>a.n.localeCompare(b.n,'es'));
}
const mapsUrl=n=>safeUrl(S.venues[n]?.maps)||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(n+(/panguipulli|los lagos|mariquina|lanco|valdivia/i.test(n)?'':', Panguipulli')+', Chile');
function rCanchas(){
  const vs=venueList(),ed=editing();
  if(!vs.length)return '<h2>Canchas</h2><p class="empty">Las canchas aparecen aquí cuando se cargan partidos.</p>';
  return `<h2>Canchas</h2><p class="sub">${vs.length} canchas${ed?' · toca “Editar” para agregar dirección o enlace de Google Maps':''}</p><div class="vgrid">${vs.map(v=>{const d=S.venues[v.n]||{};const up=v.up.sort((a,b)=>byDateAsc(a.f,b.f)||(a.m.time||'').localeCompare(b.m.time||'')).slice(0,4);
  return `<section class="vc" id="v-${esc(slug(v.n))}"><h3>${esc(v.n)}</h3>${d.address?`<p class="sub">${esc(d.address)}</p>`:''}${d.notes?`<p class="note">${esc(d.notes)}</p>`:''}
<div class="acts" style="margin:10px 0"><a class="btn pri" href="${esc(mapsUrl(v.n))}" target="_blank" rel="noopener">Cómo llegar</a>${ed?`<button class="btn" type="button" data-act="editvenue" data-v="${esc(v.n)}">Editar</button>`:''}</div>
${up.length?`<p class="spt">Próximos partidos</p><ul class="vup">${up.map(({f,m})=>`<li><span class="tag s${S.series.indexOf(m.serie)}">${esc(m.serie)}</span> ${esc(m.home)} vs ${esc(m.away)}<small>${esc(f.date?fdate(f.date,true):f.name)}${m.time?' · '+esc(m.time):''}</small></li>`).join('')}</ul>`:'<p class="note">Sin partidos programados.</p>'}${v.pj?`<p class="note">${v.pj} partidos jugados aquí.</p>`:''}</section>`}).join('')}</div>${S.venues&&Object.values(S.venues).some(x=>x.maps)?'':'<p class="note">“Cómo llegar” abre Google Maps buscando la cancha por su nombre.</p>'}`;
}

function renderHero(){
  const cs=lgComps().map(c=>c.id),inC=f=>cs.includes(f.comp);
  let pj=0,gl=0;const ven=new Set();
  for(const f of S.fechas)if(inC(f))for(const m of f.matches){if(m.venue)ven.add(m.venue);if(played(m)){pj++;gl+=m.hg+m.ag}}
  const L=curLg(),clubs=L?lgTeams(L).length:S.teams.length;
  const st=[[L?1:S.leagues.length,L?'liga':'ligas'],[clubs,'clubes'],pj?[pj,'partidos jugados']:[ven.size,'canchas'],pj?[gl,'goles']:null].filter(Boolean);
  $('#hstats').innerHTML=st.map(([n,l])=>`<span><b>${n}</b>${esc(n===1&&l==='ligas'?'liga':l)}</span>`).join('');
  const fs=S.fechas.filter(inC);
  const last=fs.filter(f=>f.matches.some(played)).sort(sortFechasDesc)[0];
  const next=fs.filter(f=>f.matches.some(m=>!played(m))&&(!f.date||f.date>=TODAY)).sort(byDateAsc)[0];
  const showLast=last&&(!next||(last.date&&(Date.parse(TODAY)-Date.parse(last.date))/864e5<=3));
  const f=showLast?last:next;
  if(!f){$('#hcard').hidden=true;return}
  $('#hcard').hidden=false;
  const ms=f.matches.filter(m=>showLast?played(m):!played(m)).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99')).slice(0,4);
  const more=f.matches.filter(m=>showLast?played(m):!played(m)).length-ms.length;
  $('#hcard').innerHTML=`<p class="hc-t">${showLast?'Últimos resultados':'Próxima fecha'}</p><p class="hc-s">${esc(fullComp(f.comp))} · ${esc(f.date?fdate(f.date,true):f.name)}</p><ul>${ms.map(m=>`<li><span class="hc-tm">${crest(m.home)}<span>${esc(m.home)}</span></span><b>${played(m)?`${m.hg}-${m.ag}`:esc(m.time||'vs')}</b><span class="hc-tm r"><span>${esc(m.away)}</span>${crest(m.away)}</span></li>`).join('')}</ul><a href="#fixture">${more>0?`Ver los ${more} partidos restantes`:'Ver fixture completo'}</a>`;
}

/* ---------- galería ---------- */
const hasGoals=cid=>!!cid&&S.fechas.some(f=>f.comp===cid&&f.matches.some(m=>(m.goals||[]).some(g=>g.player)));
const showTab=(k,cid)=>editing()||(k==='goleadores'?hasGoals(cid):k==='posiciones'?!S.comps.find(c=>c.id===cid)?.noTable:true);
const albumsSorted=()=>[...S.gallery].filter(a=>a.photos.length||editing()).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
function albumCard(a){
  const meta=[fdate(a.date,true),a.club,a.fecha&&getF(a.fecha)?.name].filter(Boolean).map(esc).join(' · ');
  return `<a class="nc" href="#album/${esc(a.id)}">${a.photos[0]?`<img src="${img(a.photos[0])}" alt="" loading="lazy">`:'<div class="noph">Sin fotos aún</div>'}<div><time>${a.photos.length} ${a.photos.length===1?'foto':'fotos'}</time><h3>${esc(a.title)}</h3><p>${meta}</p></div></a>`;
}
function rFotos(){
  const al=albumsSorted(),ed=editing();
  return `<h2>Fotos</h2><p class="sub">Álbumes de los partidos y clubes</p>${ed?'<p><button class="btn pri" type="button" data-act="newalbum">+ Nuevo álbum</button></p>':''}<div style="margin-top:12px">${al.length?`<div class="albs">${al.map(albumCard).join('')}</div>`:'<p class="empty">Todavía no hay fotos publicadas.</p>'}</div>`;
}
function rAlbum(id){
  const a=S.gallery.find(x=>x.id===id),ed=editing();
  if(!a)return '<p class="empty">Este álbum no existe o fue eliminado.</p><a class="back" href="#fotos">← Fotos</a>';
  const f=a.fecha&&getF(a.fecha);
  return `<a class="back" href="#fotos">← Fotos</a><h2 style="margin-top:10px">${esc(a.title)}</h2><p class="sub">${esc(fdate(a.date))}${a.club?` · ${tlink(a.club,esc(a.club))}`:''}${f?` · ${esc(f.name)}`:''} · ${a.photos.length} ${a.photos.length===1?'foto':'fotos'}</p>
${ed?`<div class="acts" style="margin:12px 0"><button class="btn pri" type="button" data-act="addphotos">+ Agregar fotos</button><button class="btn" type="button" data-act="editalbum" data-id="${esc(a.id)}">Editar álbum</button><input type="file" id="addph" data-a="${esc(a.id)}" accept="image/*" multiple hidden><span class="hint" id="phst" role="status"></span></div>`:''}
${a.photos.length?`<div class="phg">${a.photos.map((p,i)=>`<div class="ph"><button type="button" data-act="photo" data-a="${esc(a.id)}" data-i="${i}" aria-label="Ver foto ${i+1}"><img src="${img(p)}" alt="" loading="lazy"></button>${ed?`<button type="button" class="x" data-act="delphoto" data-a="${esc(a.id)}" data-i="${i}" aria-label="Quitar foto">×</button>`:''}</div>`).join('')}</div>`:`<p class="empty">Este álbum aún no tiene fotos.${ed?' Toca “Agregar fotos”; puedes elegir varias a la vez.':''}</p>`}`;
}
function lightbox(aid,i){
  const a=S.gallery.find(x=>x.id===aid);if(!a||!a.photos.length)return;
  i=(i+a.photos.length)%a.photos.length;cur={lb:{a:aid,i}};
  const o=$('#ov');o.hidden=false;document.body.style.overflow='hidden';
  o.innerHTML=`<div class="lb"><img src="${img(a.photos[i])}" alt="Foto ${i+1} de ${a.photos.length}"><div class="lbb"><button type="button" class="btn" data-act="lbnav" data-d="-1" aria-label="Anterior">‹</button><span>${i+1} / ${a.photos.length}</span><button type="button" class="btn" data-act="lbnav" data-d="1" aria-label="Siguiente">›</button><span class="sp"></span><button type="button" class="btn" data-act="close">Cerrar</button></div></div>`;
}
function drawAlbum(a,isNew){
  cur={album:{id:a.id,title:a.title,date:a.date,club:a.club||'',fecha:a.fecha||'',photos:a.photos},isNew};
  const fs=[...S.fechas].sort(sortFechasDesc);
  openOv(`<form class="sheet" id="gf"><h2>${isNew?'Nuevo álbum':'Editar álbum'}</h2>
<label>Título<input name="title" value="${esc(a.title)}" placeholder="Alianza vs Peñarol, fecha 3" autocomplete="off"></label>
<label>Fecha<input name="date" type="date" value="${esc(a.date)}"></label>
<label>Club (opcional)<select name="club"><option value="">Ninguno</option>${[...S.teams].sort((x,y)=>x.localeCompare(y,'es')).map(t=>`<option${t===a.club?' selected':''}>${esc(t)}</option>`).join('')}</select></label>
<label>Fecha del campeonato (opcional)<select name="fecha"><option value="">Ninguna</option>${fs.map(f=>`<option value="${esc(f.id)}"${f.id===a.fecha?' selected':''}>${esc(f.name)} · ${esc(compName(f.comp))}</option>`).join('')}</select></label>
<p class="hint" id="err" role="alert"></p>
<div class="foot">${isNew?'':'<button type="button" class="btn danger" data-act="delalbum">Eliminar álbum</button>'}<span class="sp"></span><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn pri">${isNew?'Crear y agregar fotos':'Listo'}</button></div></form>`);
}

/* ---------- imagen para redes ---------- */
const imgCache={};
function loadImg(src){return imgCache[src]??=new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src})}
function openImg(fid){
  const f=getF(fid);const ss=SER(f.comp).filter(s=>f.matches.some(m=>m.serie===s));
  cur={img:{fid,fmt:'post',serie:serie!=='Todas'&&ss.includes(serie)?serie:(f.matches.length>10&&ss.length?ss[0]:'Todas')}};
  const ch=(k,v,l)=>`<button type="button" class="chip" data-act="imgopt" data-k="${k}" data-v="${esc(v)}" aria-pressed="${cur.img[k]===v}">${esc(l)}</button>`;
  openOv(`<div class="sheet wide"><h2>Imagen para redes</h2>
<div class="chips scroll" style="padding-block:4px">${ch('fmt','post','Publicación (cuadrada)')}${ch('fmt','story','Historia')}</div>
<div class="chips scroll" style="padding-block:4px">${ch('serie','Todas','Todas las series')}${ss.map(s=>ch('serie',s,'Serie '+s)).join('')}</div>
<div class="imgbox"><canvas id="cv" hidden></canvas><img id="cvimg" alt="Vista previa de la imagen para redes"></div>
<p class="hint" id="imgmsg" role="status"></p>
<div class="foot"><span class="sp"></span><button type="button" class="btn" data-act="close">Cerrar</button><button type="button" class="btn" data-act="dlimg">Descargar</button><button type="button" class="btn pri" data-act="shimg">Compartir</button></div></div>`);
  drawShare();
}
async function drawShare(){
  const o=cur.img,f=getF(o.fid),cv=$('#cv');if(!cv)return;
  const W=1080,H=o.fmt==='story'?1920:1080;cv.width=W;cv.height=H;
  try{await Promise.all([document.fonts.load('600 60px Oswald'),document.fonts.load('600 30px Inter'),document.fonts.load('400 30px Inter')])}catch(_){}
  const ms=f.matches.filter(m=>o.serie==='Todas'||m.serie===o.serie).sort((a,b)=>S.series.indexOf(a.serie)-S.series.indexOf(b.serie)||(a.time||'99').localeCompare(b.time||'99'));
  const c=cv.getContext('2d'),OS='Oswald, Impact, sans-serif',IN='Inter, system-ui, sans-serif';
  const sp=f.sponsor&&S.sponsors.find(y=>y.id===f.sponsor);
  c.fillStyle='#07152b';c.fillRect(0,0,W,H);
  const hh=o.fmt==='story'?330:200;
  c.fillStyle='#fff';c.fillRect(0,0,W,hh);c.fillStyle='#7cc242';c.fillRect(0,hh-8,W,8);
  const lg=await loadImg('logo.webp'),lh=hh-(o.fmt==='story'?70:40),lw=lg?lh*lg.width/lg.height:0;if(lg)c.drawImage(lg,W-50-lw,(hh-8-lh)/2,lw,lh);
  const TW=W-120-(lg?lw+20:0);
  c.fillStyle='#0b1e3a';c.textBaseline='alphabetic';
  c.font=`600 ${o.fmt==='story'?44:34}px ${IN}`;c.fillText(fit(c,S.site.name.toUpperCase(),TW),60,o.fmt==='story'?120:68);
  const anyP=ms.some(played);
  {const L=leagueOf(f.comp),ln=L?(L.short||L.name):'',t=anyP?'Resultados':'Programación',by=o.fmt==='story'?250:158;let fs=o.fmt==='story'?96:78;
  const pf=()=>Math.round(fs*.62),pw=()=>{c.font=`600 ${pf()}px ${OS}`;return ln?c.measureText(ln).width+pf()*1.1:0};
  c.font=`600 ${fs}px ${OS}`;while(fs>40&&c.measureText(t).width+(ln?pw()+24:0)>TW){fs-=2;c.font=`600 ${fs}px ${OS}`}
  c.fillStyle='#0b1e3a';c.fillText(t,60,by);
  if(ln){const tw=c.measureText(t).width,w=pw(),h=pf()*1.45,x=60+tw+24,y=by-fs*.72/2-h/2;c.fillStyle='#7cc242';rr(c,x,y,w,h,h*.28);c.fill();c.fillStyle='#0b1e3a';c.font=`600 ${pf()}px ${OS}`;c.textBaseline='middle';c.fillText(ln,x+pf()*.55,y+h/2+2);c.textBaseline='alphabetic'}}
  const ST=o.fmt==='story',ttl=fN(f,ms),ser=o.serie==='Todas'?'':'Serie '+o.serie,dt=f.date?fdate(f.date,true):'';
  const many=ms.length>8,bh=many?(ST?200:130):(ST?250:160);c.fillStyle='#0f2a52';c.fillRect(0,hh,W,bh);c.fillStyle='#7cc242';c.fillRect(0,hh+bh-4,W,4);
  c.textAlign='center';c.textBaseline='middle';const BW=W-80;
  let t1=many?(ST?60:46):(ST?72:60);c.font=`600 ${t1}px ${OS}`;while(c.measureText(ttl.toUpperCase()).width>BW&&t1>34){t1--;c.font=`600 ${t1}px ${OS}`}
  c.fillStyle='#7cc242';c.fillText(fit(c,ttl.toUpperCase(),BW),W/2,hh+bh*(many?.33:.36));
  const l2=[ser,dt].filter(Boolean).join('  ·  ');let t2=many?(ST?38:30):(ST?46:40);c.font=`700 ${t2}px ${IN}`;while(c.measureText(l2).width>BW&&t2>24){t2--;c.font=`700 ${t2}px ${IN}`}
  c.fillStyle='#fff';c.fillText(fit(c,l2,BW),W/2,hh+bh*(many?.72:.74));c.textAlign='left';c.textBaseline='alphabetic';
  const foot=sp?150:90,top=hh+bh+24,avail=H-top-foot-10;
  // tarjetas por serie, como en el sitio
  const SC=[['#0b1e3a','#7cc242'],['#1f5fbf','#fff'],['#23733a','#fff'],['#b3261e','#fff'],['#6b3fa0','#fff'],['#c2410c','#fff']];
  const grp=[];for(const m of ms){let g=grp.find(x=>x.s===m.serie);if(!g)grp.push(g={s:m.serie,ms:[]});g.ms.push(m)}
  const U={gh:64,mh:160,gap:22};const gH=g=>U.gh+g.ms.length*U.mh;
  let cols=[grp],tot=grp.reduce((a,g)=>a+gH(g),0)+U.gap*(grp.length-1);
  let sc=Math.min(ST?1.5:1.15,avail/Math.max(1,tot));
  if(sc<.72&&grp.length>1){let best=null;for(let k=1;k<grp.length;k++){const a=grp.slice(0,k),b=grp.slice(k);const h=Math.max(...[a,b].map(c=>c.reduce((x,g)=>x+gH(g),0)+U.gap*(c.length-1)));if(!best||h<best[0])best=[h,a,b]}
    const s2=Math.min(1.15,avail/best[0]);if(s2>sc*1.15){cols=[best[1],best[2]];sc=s2}}
  const CW=(W-60-(cols.length-1)*24)/cols.length;
  const stg=m=>isKO(f.comp)&&(m.stage||f.stage)?' · '+STG(m.stage||f.stage):'';
  const colH=Math.max(...cols.map(col=>col.reduce((x,g)=>x+gH(g),0)*sc+U.gap*sc*(col.length-1)));
  for(const [ci,col] of cols.entries()){
    let y=top+Math.max(0,(avail-colH)/(ST?2:3));const x=30+ci*(CW+24);
    for(const g of col){
      const gh=U.gh*sc,h=gH(g)*sc,[bg,fg]=SC[S.series.indexOf(g.s)]||['#555','#fff'];
      c.save();rr(c,x,y,CW,h,18*sc);c.clip();c.fillStyle='#1a1d1b';c.fillRect(x,y,CW,h);c.fillStyle=bg;c.fillRect(x,y,CW,gh);
      c.fillStyle=fg;c.textBaseline='middle';c.font=`600 ${Math.round(36*sc)}px ${OS}`;c.fillText(fit(c,('Serie '+g.s+(o.serie==='Todas'?stg(g.ms[0]):'')).toUpperCase(),CW-40*sc),x+26*sc,y+gh/2+2);
      let yy=y+gh;
      for(const [k,m] of g.ms.entries()){
        if(k){c.fillStyle='#2b2f2c';c.fillRect(x,yy,CW,2)}
        const meta=[m.time,m.venue].filter(Boolean).join(' · ')||'Horario por confirmar';
        c.fillStyle='#a4a8a1';c.font=`500 ${Math.round(26*sc)}px ${IN}`;c.fillText(fit(c,meta,CW-52*sc),x+26*sc,yy+32*sc);
        const p=played(m),w=p?(m.hg>m.ag?'h':m.ag>m.hg?'a':isInt(m.hp)&&isInt(m.ap)&&m.hp!==m.ap?(m.hp>m.ap?'h':'a'):''):'';
        for(const [r,[t,gv,pv]] of [[m.home,m.hg,m.hp],[m.away,m.ag,m.ap]].entries()){
          const cy=yy+(62+r*52)*sc+22*sc,cs=44*sc;
          await drawCrest(c,t,x+26*sc,cy-cs/2,cs);
          const win=w===(r?'a':'h');
          c.fillStyle=win||!p?'#f1f1ee':'#c9ccc6';c.font=`${win?700:500} ${Math.round(32*sc)}px ${IN}`;c.textAlign='left';
          c.fillText(fit(c,t,CW-190*sc),x+(26+44+18)*sc,cy+1);
          c.textAlign='right';
          if(p){c.font=`600 ${Math.round(40*sc)}px ${OS}`;c.fillStyle=win?'#7cc242':'#f1f1ee';c.fillText(String(gv)+(isInt(pv)?` (${pv})`:''),x+CW-28*sc,cy+2)}
          else{c.fillStyle='#f1f1ee';c.fillRect(x+CW-28*sc-26*sc,cy-2*sc,26*sc,5*sc)}
          c.textAlign='left';
        }
        yy+=U.mh*sc;
      }
      c.restore();c.textBaseline='alphabetic';
      y+=h+U.gap*sc;
    }
  }
  if(!ms.length){c.fillStyle='#bbb';c.font=`500 36px ${IN}`;c.fillText('Sin partidos en esta serie.',60,top+60)}
  const fy=H-foot;
  c.fillStyle='#7cc242';c.fillRect(0,fy,W,4);
  c.fillStyle='#fff';c.font=`500 26px ${IN}`;c.textBaseline='middle';
  if(sp){
    c.fillText('Fecha presentada por',60,fy+48);
    let lx=60;if(sp.logo){const li=await loadImg(img(sp.logo));if(li){const h=64,w=Math.min(200,li.width*h/li.height);c.fillStyle='#fff';c.fillRect(lx,fy+72,w+16,h+8);c.drawImage(li,lx+8,fy+76,w,h);lx+=w+32}}
    c.fillStyle='#fff';c.font=`600 34px ${IN}`;c.fillText(fit(c,sp.name,W-lx-60),lx,fy+108);
  }
  if(sp){c.font=`700 30px ${IN}`;c.fillStyle='#7cc242';c.textAlign='right';c.fillText(siteHost(),W-60,fy+48);c.textAlign='left'}
  else{const t1=S.site.name+'  ·  ',t2=siteHost();c.font=`600 34px ${IN}`;const w1=c.measureText(t1).width;c.font=`700 40px ${IN}`;const w2=c.measureText(t2).width;let x=(W-w1-w2)/2;c.font=`600 34px ${IN}`;c.fillStyle='#fff';c.fillText(t1,x,fy+foot/2+2);c.font=`700 40px ${IN}`;c.fillStyle='#7cc242';c.fillText(t2,x+w1,fy+foot/2+2)}
  const pv=$('#cvimg');if(pv)pv.src=cv.toDataURL('image/png');
}
function siteHost(){return S.site.url||'www.futbolpanguipulli.cl'}
function wrapName(c,t,w,x,mid,fs,rh){
  t=String(t||'');if(c.measureText(t).width<=w||rh<fs*2.4){c.fillText(fit(c,t,w),x,mid);return}
  const ws=t.split(/\s+/);let best=null;
  for(let i=1;i<ws.length;i++){const a=ws.slice(0,i).join(' '),b=ws.slice(i).join(' ');const m=Math.max(c.measureText(a).width,c.measureText(b).width);if(!best||m<best[2])best=[a,b,m]}
  if(!best){c.fillText(fit(c,t,w),x,mid);return}
  const lh=fs*1.08;c.fillText(fit(c,best[0],w),x,mid-lh/2);c.fillText(fit(c,best[1],w),x,mid+lh/2);
}
function fit(c,t,w){t=String(t||'');if(c.measureText(t).width<=w)return t;while(t.length>1&&c.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…'}
async function drawCrest(c,n,x,y,s){
  const src=crestSrc(n);const im=src&&await loadImg(img(src));
  c.save();rr(c,x,y,s,s,s*.2);c.clip();
  if(im){c.fillStyle='#fff';c.fillRect(x,y,s,s);c.drawImage(im,x,y,s,s)}
  else{c.fillStyle='#333';c.fillRect(x,y,s,s);c.fillStyle='#ccc';c.font=`600 ${Math.round(s*.36)}px Inter, sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(String(n||'?').split(/\s+/).filter(w=>w.length>2).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?',x+s/2,y+s/2);c.textAlign='left'}
  c.restore();
}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
const imgName=()=>{if(cur.story)return slug('historia-'+cur.story)+'.png';const o=cur.img,f=getF(o.fid);return slug(`${f.name}-${o.serie}-${o.fmt}`)+'.png'};
function cvBlob(){return new Promise(r=>$('#cv').toBlob(r,'image/png'))}
async function dlImg(){
  try{const b=await cvBlob();const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=imgName();document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);$('#imgmsg').textContent='Si no se descargó, mantén presionada la imagen y elige “Guardar imagen”.'}
  catch(_){$('#imgmsg').textContent='Mantén presionada la imagen y elige “Guardar imagen”.'}
}
async function shareImg(){
  try{const b=await cvBlob();const file=new File([b],imgName(),{type:'image/png'});
    if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return}
    $('#imgmsg').textContent='Este navegador no permite compartir directo. Usa “Descargar” y súbela desde la galería.'}
  catch(e){if(e?.name!=='AbortError')$('#imgmsg').textContent='No se pudo compartir. Usa “Descargar”.'}
}

/* ---------- historia de Instagram para noticias ---------- */
function openStory(id){
  const n=S.news.find(x=>x.id===id);if(!n)return;cur={story:id};
  openOv(`<div class="sheet wide"><h2>Historia de Instagram</h2>
<div class="imgbox"><canvas id="cv" hidden></canvas><img id="cvimg" alt="Vista previa de la historia"></div>
<ol class="ststeps"><li>Toca <b>Compartir imagen</b> y elige <b>Instagram → Historia</b> (o descárgala y súbela desde la galería).</li><li>En la historia toca el ícono de stickers y elige <b>Enlace</b>.</li><li>Pega el enlace de la noticia (se copia solo al compartir) y ponlo sobre el recuadro “Toca aquí”.</li></ol>
<p class="stlink"><code>${esc(newsUrl(n))}</code></p>
<p class="hint" id="imgmsg" role="status"></p>
<div class="foot"><span class="sp"></span><button type="button" class="btn" data-act="close">Cerrar</button><button type="button" class="btn" data-act="stcopy">Copiar enlace</button><button type="button" class="btn" data-act="stdl">Descargar</button><button type="button" class="btn pri" data-act="stshare">Compartir imagen</button></div></div>`);
  drawStory(n);
}
function lines(c,t,w,max){const ws=String(t||'').split(/\s+/).filter(Boolean),L=[];let cur='';for(const x of ws){const tt=cur?cur+' '+x:x;if(c.measureText(tt).width<=w||!cur)cur=tt;else{L.push(cur);cur=x}}if(cur)L.push(cur);if(L.length>max){L.length=max;L[max-1]=fit(c,L[max-1]+'…',w)}return L}
async function drawStory(n){
  const cv=$('#cv');if(!cv)return;const W=1080,H=1920;cv.width=W;cv.height=H;
  try{await Promise.all([document.fonts.load('600 60px Oswald'),document.fonts.load('700 30px Inter'),document.fonts.load('500 30px Inter')])}catch(_){}
  const c=cv.getContext('2d'),OS='Oswald, Impact, sans-serif',IN='Inter, system-ui, sans-serif';
  c.fillStyle='#07152b';c.fillRect(0,0,W,H);
  const hh=260;c.fillStyle='#fff';c.fillRect(0,0,W,hh);c.fillStyle='#7cc242';c.fillRect(0,hh-8,W,8);
  const lg=await loadImg('logo.webp');if(lg){const h=200,w=h*lg.width/lg.height;c.drawImage(lg,60,(hh-8-h)/2,w,h);
    c.fillStyle='#0b1e3a';c.textBaseline='middle';c.font=`600 76px ${OS}`;c.fillText('NOTICIAS',60+w+40,(hh-8)/2-20);c.font=`500 34px ${IN}`;c.fillText(fit(c,S.site.name,W-w-160),60+w+40,(hh-8)/2+42)}
  let y=hh+50;
  if(n.img){const im=await loadImg(img(n.img));if(im){const bw=W-120,bh=640,r=Math.max(bw/im.width,bh/im.height),sw=bw/r,sh=bh/r;c.save();rr(c,60,y,bw,bh,28);c.clip();c.drawImage(im,(im.width-sw)/2,(im.height-sh)/2,sw,sh,60,y,bw,bh);c.restore();y+=bh+60}}
  else y+=60;
  const l=n.league&&S.leagues.find(x=>x.id===n.league);c.textBaseline='alphabetic';
  const meta=[l&&(l.short||l.name),fdate(n.date,true)].filter(Boolean).join(' · ').toUpperCase();
  c.font=`700 34px ${IN}`;c.fillStyle='#7cc242';c.fillText(fit(c,meta,W-120),60,y+10);y+=40;
  let fs=n.img?84:100,L;const maxY=H-520;
  for(;fs>=52;fs-=4){c.font=`600 ${fs}px ${OS}`;L=lines(c,n.title.toUpperCase(),W-120,n.img?5:7);if(y+L.length*fs*1.12<=maxY)break}
  c.fillStyle='#fff';for(const t of L){y+=fs*1.12;c.fillText(t,60,y)}
  // recuadro para el sticker de enlace
  const by=H-430,bx=140,bw=W-280,bh=150;
  c.setLineDash([22,16]);c.lineWidth=5;c.strokeStyle='#7cc242';rr(c,bx,by,bw,bh,30);c.stroke();c.setLineDash([]);
  c.fillStyle='#7cc242';c.textAlign='center';c.textBaseline='middle';c.font=`700 48px ${IN}`;c.fillText('Toca aquí para leer la noticia',W/2,by+bh/2);
  c.fillStyle='#fff';c.font=`500 34px ${IN}`;c.fillText('Lee la noticia completa en',W/2,H-200);
  c.fillStyle='#7cc242';c.font=`700 46px ${IN}`;c.fillText(fit(c,siteHost(),W-120),W/2,H-140);
  c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle='#7cc242';c.fillRect(0,H-12,W,12);
  const pv=$('#cvimg');if(pv)pv.src=cv.toDataURL('image/png');
}
async function shareStory(){
  const n=S.news.find(x=>x.id===cur.story);if(!n)return;const u=newsUrl(n);
  const cp=navigator.clipboard?.writeText(u).then(()=>1,()=>0);
  try{const b=await cvBlob();const file=new File([b],imgName(),{type:'image/png'});
    if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});$('#imgmsg').textContent=(await cp)?'Enlace copiado: pégalo en el sticker “Enlace” de la historia.':'';return}
    $('#imgmsg').textContent='Este navegador no permite compartir directo. Usa “Descargar” y súbela desde la galería.'}
  catch(e){if(e?.name!=='AbortError')$('#imgmsg').textContent='No se pudo compartir. Usa “Descargar”.'}
}

/* ---------- edición ---------- */
function renderBar(){
  const b=$('#bar');if(!b)return;
  if(restore&&!dirty){b.hidden=false;b.innerHTML='<div class="wrap"><p>Tienes cambios de antes que no se publicaron.</p><button class="btn" type="button" data-act="dropdraft">Descartar</button><button class="btn pri" type="button" data-act="restore">Recuperar</button></div>';return}
  b.hidden=!dirty;
  if(dirty)b.innerHTML='<div class="wrap"><p>Cambios sin publicar. Se guardan en este teléfono hasta que publiques.</p><button class="btn" type="button" data-act="discard">Descartar</button><button class="btn pri" type="button" id="pub" data-act="publish">Publicar</button></div>';
}
function markDirty(){dirty=true;restore=null;ls.set(DK,{base:BASE,s:S});render()}
function toast(t){const e=document.createElement('div');e.className='toast';e.setAttribute('role','status');e.textContent=t;document.body.append(e);setTimeout(()=>e.remove(),3200)}
function openOv(h){const o=$('#ov');o.innerHTML=h;o.hidden=false;document.body.style.overflow='hidden';setTimeout(()=>o.querySelector('input:not([type=hidden]):not([type=file]),select,textarea')?.focus({preventScroll:true}),30)}
function closeOv(){const o=$('#ov');o.hidden=true;o.innerHTML='';cur=null;document.body.style.overflow=''}
const opts=(arr,sel)=>arr.map(x=>`<option${x===sel?' selected':''}>${esc(x)}</option>`).join('');
function allTeams(){const s=new Set(S.teams);for(const f of S.fechas)for(const m of f.matches){s.add(m.home);s.add(m.away)}return [...s].filter(Boolean).sort((a,b)=>a.localeCompare(b,'es'))}
function allVenues(){const s=new Set();for(const f of S.fechas)for(const m of f.matches)if(m.venue)s.add(m.venue);return [...s].sort()}
function allPlayers(){const s=new Set();for(const f of S.fechas)for(const m of f.matches)for(const g of m.goals)if(g.player)s.add(g.player.trim());return [...s].sort((a,b)=>a.localeCompare(b,'es'))}
const dl=(id,a)=>`<datalist id="${id}">${a.map(x=>`<option value="${esc(x)}"></option>`).join('')}</datalist>`;
function goalRows(){const m=cur.m;return m.goals.map((g,i)=>`<div class="gr"><input name="gp" list="dl-p" placeholder="Jugador" value="${esc(g.player)}" autocomplete="off" aria-label="Jugador"><select name="gt" aria-label="Equipo"><option value="h"${g.team!=='a'?' selected':''}>${esc(m.home||'Local')}</option><option value="a"${g.team==='a'?' selected':''}>${esc(m.away||'Visita')}</option></select><input name="gn" inputmode="numeric" value="${g.n||1}" aria-label="Goles"><button type="button" class="x" data-act="delgoal" data-i="${i}" aria-label="Quitar goleador">×</button></div>`).join('')}
function drawMatch(){
  const m=cur.m;
  openOv(`<form class="sheet" id="mf" novalidate><h2>${cur.isNew?'Nuevo partido':'Editar partido'}</h2>
<div class="g2"><label>Serie<select name="serie">${opts(SER(getF(cur.fid)?.comp),m.serie)}</select></label><label>Hora<input name="time" type="time" value="${esc(m.time)}"></label></div>
<label>Local<input name="home" list="dl-t" value="${esc(m.home)}" autocomplete="off" placeholder="Escribe o elige"></label>
<label>Visita<input name="away" list="dl-t" value="${esc(m.away)}" autocomplete="off" placeholder="Escribe o elige"></label>
<label>Cancha<input name="venue" list="dl-v" value="${esc(m.venue)}" autocomplete="off"></label>
<fieldset><legend>Marcador</legend>
${['hg','ag'].map(k=>`<div class="sr"><span data-n="${k}">${esc((k==='hg'?m.home:m.away)||(k==='hg'?'Local':'Visita'))}</span><button type="button" class="stp" data-act="dec" data-k="${k}" aria-label="Restar gol">−</button><input name="${k}" inputmode="numeric" value="${m[k]??''}" aria-label="Goles"><button type="button" class="stp" data-act="inc" data-k="${k}" aria-label="Sumar gol">+</button></div>`).join('')}
<p class="hint">Déjalo vacío si el partido aún no se juega.</p>
${isKO(getF(cur.fid)?.comp)?`<div class="g2"><label>Fase<input name="mst" value="${esc(m.stage||'')}" placeholder="${esc(getF(cur.fid)?.stage||'Cuartos de final')}"></label><label>Partido<select name="mlg"><option value="">Según la fecha</option><option value="unico"${m.leg==='unico'?' selected':''}>Único</option><option value="ida"${m.leg==='ida'?' selected':''}>Ida</option><option value="vuelta"${m.leg==='vuelta'?' selected':''}>Vuelta</option></select></label></div><div class="g2"><label>Penales local<input name="hp" inputmode="numeric" value="${m.hp??''}"></label><label>Penales visita<input name="ap" inputmode="numeric" value="${m.ap??''}"></label></div><p class="hint">Solo si la llave se definió a penales (en la vuelta o en partido único).</p>`:''}</fieldset>
<label>📺 Transmisión en vivo (link del video de Facebook, opcional)<input name="live" type="url" inputmode="url" value="${esc(m.live||'')}" placeholder="https://www.facebook.com/…/videos/…" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
<p class="hint">Pega el link del video o del en vivo de ${esc(liveName())}. Aparece arriba en Inicio el día del partido y con el ícono 📺 en el partido.</p>
<fieldset><legend>Goleadores</legend><div id="gls">${goalRows()}</div><button type="button" class="btn" data-act="addgoal">+ Agregar goleador</button></fieldset>
<p class="hint" id="err" role="alert"></p>
<div class="foot">${cur.isNew?'':'<button type="button" class="btn danger" data-act="delmatch">Eliminar partido</button>'}<span class="sp"></span><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn pri">Listo</button></div>
</form>${dl('dl-t',allTeams())}${dl('dl-v',allVenues())}${dl('dl-p',allPlayers())}`);
}
function syncMatch(){
  const F=$('#mf');if(!F||!cur)return;const E=F.elements,m=cur.m;
  m.serie=E.serie.value;m.time=E.time.value;m.home=E.home.value.trim();m.away=E.away.value.trim();m.venue=E.venue.value.trim();m.live=safeUrl(E.live.value.trim())||undefined;
  m.hg=num(E.hg.value);m.ag=num(E.ag.value);if(E.mst){m.stage=E.mst.value.trim()||undefined;m.leg=E.mlg.value||undefined}if(E.hp){m.hp=num(E.hp.value);m.ap=num(E.ap.value);if(m.hp===null||m.ap===null){delete m.hp;delete m.ap}}
  m.goals=[...F.querySelectorAll('.gr')].map(r=>({player:r.querySelector('[name=gp]').value,team:r.querySelector('[name=gt]').value,n:num(r.querySelector('[name=gn]').value)||1}));
}
function saveMatch(){
  syncMatch();const m=cur.m,err=$('#err');
  if(!m.home||!m.away){err.textContent='Falta el equipo local o visita.';return}
  if(m.home===m.away){err.textContent='Local y visita no pueden ser el mismo equipo.';return}
  if((m.hg===null)!==(m.ag===null)){err.textContent='Completa los goles de ambos equipos, o deja los dos vacíos.';return}
  m.goals=m.goals.filter(g=>g.player.trim()).map(g=>({...g,player:g.player.trim()}));
  const f=getF(cur.fid),i=f.matches.findIndex(x=>x.id===m.id);
  if(i<0)f.matches.push(m);else f.matches[i]=m;
  closeOv();markDirty();
}
function drawFecha(f,isNew){
  openOv(`<form class="sheet" id="ff"><h2>${isNew?'Nueva fecha':'Editar fecha'}</h2>
<label>Nombre<input name="name" value="${esc(f.name)}" placeholder="Fecha 1"></label>
<label>Día<input name="date" type="date" value="${esc(f.date)}"></label>
<div class="g2"><label>Fase (eliminación directa, opcional)<input name="stage" value="${esc(f.stage||'')}" placeholder="Octavos de final"></label><label>Partido<select name="leg"><option value="">Único</option><option value="ida"${f.leg==='ida'?' selected':''}>Ida</option><option value="vuelta"${f.leg==='vuelta'?' selected':''}>Vuelta</option></select></label></div>
<label>Competencia<select name="comp">${S.comps.map(c=>`<option value="${esc(c.id)}"${c.id===f.comp?' selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
<label>Presentada por (auspiciador)<select name="sponsor"><option value="">Ninguno</option>${S.sponsors.map(x=>`<option value="${esc(x.id)}"${x.id===f.sponsor?' selected':''}>${esc(x.name)}</option>`).join('')}</select></label>${S.sponsors.length?'':'<p class="hint">Agrega auspiciadores en la página “Auspicia aquí”.</p>'}
<div class="foot">${isNew?'':'<button type="button" class="btn danger" data-act="delfecha">Eliminar fecha</button>'}<span class="sp"></span><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn pri">Listo</button></div></form>`);
  cur={fecha:f,isNew};
}
function drawNews(n,isNew){
  cur={news:structuredClone(n),isNew};
  openOv(`<form class="sheet" id="nf"><h2>${isNew?'Nueva noticia':'Editar noticia'}</h2>
<label>Título<input name="title" value="${esc(n.title)}" autocomplete="off"></label>
<label>Fecha<input name="date" type="date" value="${esc(n.date)}"></label>
<label>Liga<select name="league"><option value="">General (todas)</option>${S.leagues.map(l=>`<option value="${esc(l.id)}"${l.id===n.league?' selected':''}>${esc(l.short||l.name)}</option>`).join('')}</select></label>
<label>Foto (opcional)<input name="file" type="file" accept="image/*"></label>
<div id="nimg">${n.img?`<img class="imgp" src="${img(n.img)}" alt=""><button type="button" class="btn" data-act="noimg">Quitar foto</button>`:''}</div>
<label>Pie de foto (opcional)<input name="cap" value="${esc(n.cap||'')}" autocomplete="off"></label>
<label>Texto<textarea name="body" placeholder="Escribe la noticia. Deja una línea en blanco entre párrafos. Para un subtítulo, empieza la línea con ## y un espacio.">${esc(n.body)}</textarea></label>
<p class="hint" id="err" role="alert"></p>
<div class="foot">${isNew?'':'<button type="button" class="btn danger" data-act="delnews">Eliminar</button>'}<span class="sp"></span><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn pri" id="nsave">Listo</button></div></form>`);
}
function drawClub(t){
  cur={club:t};
  openOv(`<form class="sheet" id="clf"><h2>${esc(t)}</h2><div class="clubh">${crest(t)}<p class="hint">El escudo se ve en resultados, tablas y en la página del club.</p></div>
<label>Cambiar escudo<input name="file" type="file" accept="image/*"></label>
<p class="hint" id="err" role="alert"></p>
<div class="foot"><button type="button" class="btn danger" data-act="delteam">Quitar club de la lista</button><span class="sp"></span><button type="button" class="btn" data-act="close">Cerrar</button></div></form>`);
}
function drawSponsor(x,isNew){
  cur={sp:structuredClone(x),isNew};
  openOv(`<form class="sheet" id="spf"><h2>${isNew?'Nuevo auspiciador':'Editar auspiciador'}</h2>
<label>Nombre<input name="name" value="${esc(x.name)}" autocomplete="off"></label>
<label>Enlace (sitio web, Instagram o WhatsApp, opcional)<input name="url" value="${esc(x.url)}" placeholder="https://instagram.com/…" autocomplete="off" autocapitalize="off"></label>
<label>Datos de contacto bajo el logo (opcional, una línea cada uno)<textarea name="info" rows="2" placeholder="correo@ejemplo.cl&#10;Cel: +56 9 …">${esc(x.info||'')}</textarea></label>
<label>Logo<input name="file" type="file" accept="image/*"></label>
<div id="slogo">${x.logo?`<img class="imgp sl" src="${img(x.logo)}" alt=""><button type="button" class="btn" data-act="nologo">Quitar logo</button>`:''}</div>
<p class="hint" id="err" role="alert"></p>
<div class="foot">${isNew?'':'<button type="button" class="btn danger" data-act="delsponsor">Eliminar</button>'}<span class="sp"></span><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn pri">Listo</button></div></form>`);
}
function drawContact(){
  openOv(`<form class="sheet" id="ctf"><h2>Contacto para auspiciadores</h2>
<label>Texto<textarea name="contact" placeholder="Escríbenos por Instagram @… o al WhatsApp +56 9 …">${esc(S.site.contact)}</textarea></label>
<p class="hint">Los enlaces que empiezan con https:// y los usuarios de Instagram con @ se vuelven clicables.</p>
<div class="foot"><span class="sp"></span><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn pri">Listo</button></div></form>`);
}
function drawVenue(n){
  cur={venue:n};const d=S.venues[n]||{};
  openOv(`<form class="sheet" id="vf"><h2>${esc(n)}</h2>
<label>Dirección o referencia<input name="address" value="${esc(d.address)}" placeholder="Camino a Coñaripe km 12" autocomplete="off"></label>
<label>Enlace de Google Maps (opcional)<input name="maps" value="${esc(d.maps)}" placeholder="https://maps.app.goo.gl/…" autocomplete="off" autocapitalize="off"></label>
<p class="hint">En Google Maps, mantén presionado el lugar, toca “Compartir” y copia el enlace.</p>
<label>Notas<input name="notes" value="${esc(d.notes)}" placeholder="Camarines, estacionamiento, etc." autocomplete="off"></label>
<div class="foot"><span class="sp"></span><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn pri">Listo</button></div></form>`);
}
function drawLg(l){
  cur={lg:{id:l.id,short:l.short||l.name}};
  openOv(`<form class="sheet" id="lgf"><h2>Editar liga</h2>
<div class="g2"><label>Nombre corto<input name="short" value="${esc(l.short||l.name)}" autocomplete="off"></label><div id="lgimg" style="display:grid;place-items:center">${badge(l,'lgx')}</div></div>
<label>Nombre completo<input name="full" value="${esc(l.full)}" autocomplete="off"></label>
<label>Insignia<input name="file" type="file" accept="image/*"></label>
<fieldset><legend>Imagen de los próximos partidos (inicio)</legend><div id="lgpo">${l.poster?.img?`<img class="imgp" src="${img(l.poster.img)}" alt="">`:''}</div><label>Cambiar imagen<input name="pfile" type="file" accept="image/*"></label><label>Mostrar hasta el día<input name="puntil" type="date" value="${esc(l.poster?.until||'')}"></label><p class="hint">Después de ese día, o si no subes imagen, el inicio arma el afiche solo con los partidos cargados.</p></fieldset>
<label>Series, separadas por coma<input name="series" value="${esc((l.series||S.series).join(', '))}" autocomplete="off"></label>
<label>Clubes de la liga, uno por línea<textarea name="teams">${esc((l.teams||[]).join('\n'))}</textarea></label>
<p class="hint" id="err" role="alert"></p>
<div class="foot"><span class="sp"></span><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn pri">Listo</button></div></form>`);
}
function drawSettings(){
  openOv(`<form class="sheet" id="sf"><h2>Nombre del sitio</h2>
<label>Nombre<input name="name" value="${esc(S.site.name)}" autocomplete="off"></label>
<label>Frase bajo el nombre<input name="tagline" value="${esc(S.site.tagline)}" autocomplete="off"></label>
<label>Título de bienvenida (inicio)<input name="wtitle" value="${esc(S.site.welcome?.title)}" autocomplete="off"></label>
<label>Texto de bienvenida (inicio)<textarea name="wtext">${esc(S.site.welcome?.text)}</textarea></label>
<label>Aviso al pie de página<input name="note" value="${esc(S.site.note)}" autocomplete="off"></label>
<label>Página que transmite en vivo (nombre)<input name="liveName" value="${esc(S.site.liveName||'Todo el deporte')}" autocomplete="off"></label>
<label>Link de esa página de Facebook<input name="liveUrl" type="url" value="${esc(S.site.liveUrl||'')}" placeholder="https://www.facebook.com/…" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
<label>Página de Facebook del sitio<input name="facebook" type="url" value="${esc(S.site.facebook||'')}" autocomplete="off" autocapitalize="off"></label>
<label>Código de Cloudflare Web Analytics (contador de visitas, opcional)<input name="analytics" value="${esc(S.site.analytics)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
<div class="foot"><span class="sp"></span><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn pri">Listo</button></div></form>`);
}
function summary(f){
  const L=[`${fullComp(f.comp)} · ${fN(f)}`,fdate(f.date).replace(/^./,c=>c.toUpperCase())];
  const sp=f.sponsor&&S.sponsors.find(y=>y.id===f.sponsor);if(sp)L.push(`Presentada por ${sp.name}`);
  for(const s of SER(f.comp)){const ms=f.matches.filter(m=>m.serie===s);if(!ms.length)continue;L.push('',`Serie ${s}${isKO(f.comp)?' · '+fN(f,ms):''}`);
    for(const m of ms){L.push(played(m)?`${m.home} ${m.hg}-${m.ag} ${m.away}${isInt(m.hp)&&isInt(m.ap)?` (penales ${m.hp}-${m.ap})`:''}`:`${m.home} vs ${m.away}${m.time?' '+m.time:''}`);
      const g=m.goals.map(x=>`${x.player}${x.n>1?` (${x.n})`:''}, ${x.team==='a'?m.away:m.home}`);if(g.length)L.push('   Goles: '+g.join(' · '))}}
  if(!ADMIN||location.protocol==='https:')L.push('',location.href.replace(/admin\.html.*$/,'').replace(/#.*$/,'')+LH('fixture',leagueOf(f.comp)?.id));
  return L.join('\n');
}

/* ---------- GitHub ---------- */
const bytesB64=u8=>{let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)};
const b64dec=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
async function gh(path,opt={}){
  const r=await fetch('https://api.github.com'+path,{cache:'no-store',...opt,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+GH.token,'X-GitHub-Api-Version':'2022-11-28',...(opt.body?{'Content-Type':'application/json'}:{})}});
  if(!r.ok){const e=new Error('HTTP '+r.status);e.status=r.status;throw e}
  return r.status===204?null:r.json();
}
async function ghLoad(){
  const r=await gh(`/repos/${GH.repo}/contents/data.json`);
  SHA=r.sha;return JSON.parse(b64dec(r.content));
}
async function putFile(path,b64,msg,sha){return gh(`/repos/${GH.repo}/contents/${path}`,{method:'PUT',body:JSON.stringify({message:msg,content:b64,...(sha?{sha}:{})})})}
async function resize(file,max,type){
  const u=URL.createObjectURL(file);const im=new Image();im.src=u;await im.decode();
  const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));
  const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
  return new Promise(res=>c.toBlob(res,type,.85));
}
async function upload(file,dir,base,max,type){
  const blob=await resize(file,max,type);
  const ext=blob.type==='image/webp'?'webp':blob.type==='image/png'?'png':'jpg';
  const path=`${dir}/${base}-${Date.now().toString(36)}.${ext}`;
  await putFile(path,bytesB64(new Uint8Array(await blob.arrayBuffer())),`Imagen: ${path}`);
  PREVIEW[path]=URL.createObjectURL(blob);
  return path;
}
function ghErr(e){return e.status===401?'La clave no es válida o venció. Desconecta y vuelve a conectar.':e.status===403||e.status===404?'La clave no tiene permiso sobre este sitio.':e.status===409||e.status===422?'conflict':'No se pudo guardar. Revisa tu conexión e intenta de nuevo.'}
function newsPage(n){
  const u='https://'+siteHost(),ex=String(n.body||'').replace(/\s+/g,' ').slice(0,180);
  const im=(n.og||n.img)?u+'/'+(n.og||n.img):u+'/og.jpg';
  const v=(document.querySelector('script[src*="app.js"]')?.getAttribute('src')||'').split('?')[1]||'';
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<base href="/">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(n.title)} · ${esc(S.site.name)}</title>
<meta name="description" content="${esc(ex)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(n.title)}">
<meta property="og:description" content="${esc(ex)}">
<meta property="og:image" content="${esc(im)}">
<meta property="og:url" content="${esc(u+'/noticia/'+n.id+'/')}">
<link rel="canonical" href="${esc(u+'/noticia/'+n.id+'/')}">
<meta name="theme-color" content="#0b1e3a">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Oswald:wght@500;600&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css${v?'?'+v:''}">
<script src="/app.js${v?'?'+v:''}" defer></script>
</head>
<body>
<noscript>Este sitio necesita JavaScript activado.</noscript>
</body>
</html>
`;
}
async function syncNewsPages(){
  const old=new Map((ORIG?.news||[]).map(n=>[n.id,JSON.stringify([n.title,n.body,n.img])]));
  for(const n of S.news){
    if(old.get(n.id)===JSON.stringify([n.title,n.body,n.img]))continue;
    const path=`noticia/${encodeURIComponent(n.id)}/index.html`;let sha;
    try{sha=(await gh(`/repos/${GH.repo}/contents/${path}`)).sha}catch(_){}
    try{await putFile(path,bytesB64(new TextEncoder().encode(newsPage(n))),`Página de noticia: ${n.title}`,sha)}catch(_){}
  }
  const ids=S.news.map(n=>n.id).sort().join(','),oids=(ORIG?.news||[]).map(n=>n.id).sort().join(',');
  if(ids!==oids||S.news.some(n=>!old.has(n.id)||old.get(n.id)!==JSON.stringify([n.title,n.body,n.img])))try{let sha;try{sha=(await gh(`/repos/${GH.repo}/contents/sitemap.xml`)).sha}catch(_){}
    await putFile('sitemap.xml',bytesB64(new TextEncoder().encode(sitemapXml())),'Actualiza sitemap',sha)}catch(_){}
}
function sitemapXml(){
  const u='https://'+siteHost(),d=TODAY;
  const urls=[[u+'/',d,'daily','1.0'],...S.news.map(n=>[u+'/noticia/'+encodeURIComponent(n.id)+'/',n.date||d,'monthly','0.7'])];
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(([l,m,c,pr])=>`  <url><loc>${esc(l)}</loc><lastmod>${m}</lastmod><changefreq>${c}</changefreq><priority>${pr}</priority></url>`).join('\n')+'\n</urlset>\n';
}
async function publish(){
  const b=$('#pub');if(b){b.disabled=true;b.textContent='Publicando…'}
  try{
    const txt=JSON.stringify(S,null,1)+'\n';
    const r=await putFile('data.json',bytesB64(new TextEncoder().encode(txt)),'Actualización desde el panel',SHA);
    try{await syncNewsPages()}catch(_){}
    SHA=r.content.sha;ORIG=structuredClone(S);BASE=hash(JSON.stringify(ORIG));ls.del(DK);dirty=false;render();
    toast('Publicado. Se verá en el sitio en 1 a 2 minutos.');
  }catch(e){
    const m=ghErr(e);if(b){b.disabled=false;b.textContent='Publicar'}
    if(m==='conflict'){toast('Los datos cambiaron desde otro dispositivo. Recargando; tus cambios quedan para recuperar.');await loadAdmin()}else toast(m);
  }
}

/* ---------- eventos ---------- */
document.addEventListener('click',async e=>{
  const t=e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act;
  if(a==='venue'){e.preventDefault();location.hash='#canchas';setTimeout(()=>document.getElementById('v-'+slug(t.dataset.v))?.scrollIntoView(),60);return}
  if(a==='livesel'){liveSel=+t.dataset.i;render();return}
  if(a==='lg'){setLg(t.dataset.l);return}
  if(a==='serie'){serie=t.dataset.s;savePref();if(t.tagName!=='A')render()}
  else if(a==='nshare'||a==='ncopy'){const n=S.news.find(x=>x.id===t.dataset.id);if(!n)return;const u=newsUrl(n);
    if(a==='nshare'){try{await navigator.share({title:n.title,text:n.title,url:u})}catch(_){}return}
    try{await navigator.clipboard.writeText(u);toast('Enlace copiado')}catch(_){prompt('Copia este enlace:',u)}}
  else if(a==='copy'){const txt=summary(getF(t.dataset.f));try{await navigator.clipboard.writeText(txt);toast('Resultados copiados')}catch(_){openOv(`<div class="sheet"><h2>Copiar resultados</h2><p class="hint">Mantén presionado el texto para copiarlo.</p><textarea readonly id="cpy">${esc(txt)}</textarea><div class="foot"><span class="sp"></span><button type="button" class="btn pri" data-act="close">Cerrar</button></div></div>`);$('#cpy').select()}}
  else if(a==='close'){closeOv()}
  else if(a==='nstory'){openStory(t.dataset.id)}
  else if(a==='stshare'){shareStory()}
  else if(a==='stdl'){dlImg()}
  else if(a==='stcopy'){const u=newsUrl(S.news.find(x=>x.id===cur.story));try{await navigator.clipboard.writeText(u);toast('Enlace copiado')}catch(_){prompt('Copia este enlace:',u)}}
  else if(a==='shareimg'){openImg(t.dataset.f)}
  else if(a==='imgopt'){t.parentElement.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c===t));cur.img[t.dataset.k]=t.dataset.v;drawShare()}
  else if(a==='dlimg'){dlImg()}
  else if(a==='shimg'){shareImg()}
  else if(a==='photo'){lightbox(t.dataset.a,+t.dataset.i)}
  else if(a==='lbnav'){lightbox(cur.lb.a,cur.lb.i+(+t.dataset.d))}
  if(!editing())return;
  if(a==='newfecha'){const d=new Date();d.setDate(d.getDate()+((7-d.getDay())%7));drawFecha({id:uid('f'),comp,name:`Fecha ${S.fechas.filter(f=>f.comp===comp).length+1}`,date:iso(d),matches:[]},true)}
  else if(a==='editfecha'){drawFecha(getF(t.dataset.f),false)}
  else if(a==='delfecha'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='¿Seguro? Toca otra vez';return}S.fechas=S.fechas.filter(f=>f!==cur.fecha);closeOv();markDirty()}
  else if(a==='newmatch'){const f=getF(t.dataset.f);const last=f.matches[f.matches.length-1];cur={fid:f.id,isNew:true,m:{id:uid('m'),serie:serie==='Todas'?(last?.serie||SER(f.comp)[0]):serie,home:'',away:'',venue:last?.venue||'',time:'',hg:null,ag:null,goals:[]}};drawMatch()}
  else if(a==='editmatch'){const f=getF(t.dataset.f);cur={fid:f.id,isNew:false,m:structuredClone(f.matches.find(x=>x.id===t.dataset.m))};drawMatch()}
  else if(a==='delmatch'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='¿Seguro? Toca otra vez';return}const f=getF(cur.fid);f.matches=f.matches.filter(x=>x.id!==cur.m.id);closeOv();markDirty()}
  else if(a==='inc'||a==='dec'){const i=$('#mf').elements[t.dataset.k];const v=num(i.value)??0;i.value=a==='inc'?v+1:Math.max(0,v-1)}
  else if(a==='addgoal'){syncMatch();const m=cur.m;const used={h:0,a:0};m.goals.forEach(g=>used[g.team==='a'?'a':'h']+=g.n);m.goals.push({player:'',team:(m.ag??0)>used.a&&(m.hg??0)<=used.h?'a':'h',n:1});$('#gls').innerHTML=goalRows();const ins=$('#gls').querySelectorAll('[name=gp]');ins[ins.length-1].focus()}
  else if(a==='delgoal'){syncMatch();cur.m.goals.splice(+t.dataset.i,1);$('#gls').innerHTML=goalRows()}
  else if(a==='newnews'){drawNews({id:uid('n'),title:'',date:TODAY,body:'',img:'',league:lg||''},true)}
  else if(a==='editnews'){drawNews(S.news.find(x=>x.id===t.dataset.id),false)}
  else if(a==='noimg'){cur.news.img='';$('#nimg').innerHTML=''}
  else if(a==='delnews'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='¿Seguro? Toca otra vez';return}S.news=S.news.filter(x=>x.id!==cur.news.id);closeOv();location.hash='#noticias';markDirty()}
  else if(a==='editclub'){drawClub(t.dataset.t)}
  else if(a==='delteam'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='¿Seguro? Toca otra vez';return}S.teams=S.teams.filter(x=>x!==cur.club);closeOv();markDirty()}
  else if(a==='settings'){drawSettings()}
  else if(a==='newsponsor'){drawSponsor({id:uid('a'),name:'',url:'',logo:''},true)}
  else if(a==='editsponsor'){drawSponsor(S.sponsors.find(x=>x.id===t.dataset.id),false)}
  else if(a==='nologo'){cur.sp.logo='';$('#slogo').innerHTML=''}
  else if(a==='delsponsor'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='¿Seguro? Toca otra vez';return}S.sponsors=S.sponsors.filter(x=>x.id!==cur.sp.id);for(const f of S.fechas)if(f.sponsor===cur.sp.id)delete f.sponsor;closeOv();markDirty()}
  else if(a==='editcontact'){drawContact()}
  else if(a==='editvenue'){drawVenue(t.dataset.v)}
  else if(a==='editlg'){drawLg(curLg())}
  else if(a==='editclub'){drawClub(t.dataset.n)}
  else if(a==='newalbum'){drawAlbum({id:uid('g'),title:'',date:TODAY,club:'',fecha:'',photos:[]},true)}
  else if(a==='editalbum'){drawAlbum(S.gallery.find(x=>x.id===t.dataset.id),false)}
  else if(a==='delalbum'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='¿Seguro? Toca otra vez';return}S.gallery=S.gallery.filter(x=>x.id!==cur.album.id);closeOv();location.hash='#fotos';markDirty()}
  else if(a==='delphoto'){const al=S.gallery.find(x=>x.id===t.dataset.a);al.photos.splice(+t.dataset.i,1);markDirty()}
  else if(a==='addphotos'){$('#addph').click()}
  else if(a==='logout'){if(dirty&&!confirm('Tienes cambios sin publicar. ¿Desconectar igual?'))return;ls.del(GK);GH=null;location.reload()}
  else if(a==='publish'){publish()}
  else if(a==='discard'){S=structuredClone(ORIG);dirty=false;ls.del(DK);render();toast('Cambios descartados')}
  else if(a==='restore'){S=restore;restore=null;dirty=true;ls.set(DK,{base:BASE,s:S});render()}
  else if(a==='dropdraft'){restore=null;ls.del(DK);render()}
});
document.addEventListener('keydown',e=>{if(e.target.id==='qclub'&&e.key==='Enter'){const a=$('#qres a');if(a){e.preventDefault();location.hash=a.getAttribute('href')}return}
  if(cur?.lb&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){lightbox(cur.lb.a,cur.lb.i+(e.key==='ArrowRight'?1:-1));return}
  if(e.key==='Escape'&&$('#ov')&&!$('#ov').hidden)closeOv();
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('.m[role=button]')){e.preventDefault();e.target.click()}
});
document.addEventListener('click',e=>{if(e.target.id==='ov')closeOv()});
document.addEventListener('change',async e=>{
  const el=e.target;
  if(el.id==='comp'){
    if(el.value==='__new'){el.value=comp;openOv(`<form class="sheet" id="cf"><h2>Nueva competencia</h2><label>Nombre<input name="n" placeholder="Campeonato 2027" autocomplete="off"></label><label>Formato<select name="fmt"><option value="">Todos contra todos (tabla de puntos)</option><option value="ko">Eliminación directa (llaves)</option></select></label>
<label>Liga<select name="lg"><option value="">Sin liga</option>${S.leagues.map(l=>`<option value="${esc(l.id)}"${l.id===(lg||leagueOf(comp)?.id)?' selected':''}>${esc(l.name)}</option>`).join('')}<option value="__new">+ Liga nueva…</option></select></label>
<div id="nlg" hidden><label>Nombre de la liga<input name="ln" placeholder="Liga de Fútbol de Panguipulli" autocomplete="off"></label><label>Sigla (opcional)<input name="ls" placeholder="LFP" autocomplete="off"></label><label>Series, separadas por coma<input name="lser" value="${esc(S.series.slice(0,4).join(', '))}" autocomplete="off"></label></div>
<p class="hint" id="err" role="alert"></p><div class="foot"><span class="sp"></span><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn pri">Crear</button></div></form>`);return}
    comp=el.value;savePref();render();return;
  }
  if(el.name==='lg'){$('#nlg').hidden=el.value!=='__new';return}
  if(el.id==='addph'&&el.files.length&&editing()){
    const al=S.gallery.find(x=>x.id===el.dataset.a),files=[...el.files],st=$('#phst');let ok=0;
    for(const [i,f] of files.entries()){st.textContent=`Subiendo foto ${i+1} de ${files.length}…`;try{al.photos.push(await upload(f,'galeria',slug(al.title||'foto').slice(0,30),1600,'image/jpeg'));ok++}catch(x){toast(x.status?ghErr(x):'Una foto no se pudo leer.')}}
    el.value='';if(ok){markDirty();toast(`${ok} ${ok===1?'foto subida':'fotos subidas'}. Toca “Publicar” para mostrarlas.`)}else st.textContent='';
    return;
  }
  if(el.type==='file'&&el.files[0]&&editing()){
    const F=el.form,err=F.querySelector('#err');err.textContent='Subiendo imagen…';el.disabled=true;
    try{
      if(F.id==='nf'){const p=await upload(el.files[0],'fotos',slug(F.elements.title.value||'noticia').slice(0,40),1400,'image/jpeg');cur.news.img=p;$('#nimg').innerHTML=`<img class="imgp" src="${img(p)}" alt=""><button type="button" class="btn" data-act="noimg">Quitar foto</button>`;err.textContent=''}
      else if(F.id==='spf'){const p=await upload(el.files[0],'auspiciadores',slug(F.elements.name.value||'logo').slice(0,40),600,'image/webp');cur.sp.logo=p;$('#slogo').innerHTML=`<img class="imgp sl" src="${img(p)}" alt=""><button type="button" class="btn" data-act="nologo">Quitar logo</button>`;err.textContent=''}
      else if(F.id==='lgf'&&el.name==='pfile'){const p=await upload(el.files[0],'afiches',slug(cur.lg.short||'liga'),1080,'image/webp');cur.lg.poster=p;const u=nextMatches(S.leagues.find(x=>x.id===cur.lg.id)).at(-1)?.f.date;if(u)F.elements.puntil.value=u;$('#lgpo').innerHTML=`<img class="imgp" src="${img(p)}" alt="">`;err.textContent=''}
      else if(F.id==='lgf'){const p=await upload(el.files[0],'ligas',slug(cur.lg.short||'liga'),256,'image/webp');cur.lg.badge=p;$('#lgimg').innerHTML=`<img class="lgx" src="${img(p)}" alt="">`;err.textContent=''}
      else if(F.id==='clf'){const t=cur.club;const p=await upload(el.files[0],'escudos',slug(t),256,'image/webp');S.crests[t]=p;closeOv();markDirty();toast('Escudo cargado. Toca “Publicar” para guardarlo.')}
    }catch(x){err.textContent=x.status?ghErr(x):'No se pudo leer la imagen. Prueba con otra foto.'}
    el.disabled=false;
  }
});
document.addEventListener('submit',async e=>{
  e.preventDefault();const F=e.target;
  if(F.id==='login'){await doLogin(F);return}
  if(!editing())return;
  if(F.id==='mf')saveMatch();
  else if(F.id==='ff'){const E=F.elements,f=cur.fecha;f.name=E.name.value.trim()||'Fecha';f.stage=E.stage.value.trim()||undefined;f.leg=E.leg.value||undefined;f.date=E.date.value;f.comp=E.comp.value;f.sponsor=E.sponsor.value||undefined;if(cur.isNew)S.fechas.push(f);comp=f.comp;savePref();closeOv();markDirty()}
  else if(F.id==='cf'){const E=F.elements,n=E.n.value.trim();if(!n){F.querySelector('#err').textContent='Falta el nombre.';return}let lg=E.lg.value;
    if(lg==='__new'){const ln=E.ln.value.trim(),ser=E.lser.value.split(',').map(x=>x.trim()).filter(Boolean);if(!ln||!ser.length){F.querySelector('#err').textContent='Falta el nombre de la liga o sus series.';return}lg=uid('l');S.leagues.push({id:lg,name:ln,short:E.ls.value.trim(),series:ser});for(const x of ser)if(!S.series.includes(x))S.series.push(x)}
    const c={id:uid('c'),name:n,...(lg?{league:lg}:{}),...(E.fmt.value?{format:E.fmt.value}:{})};S.comps.push(c);comp=c.id;savePref();closeOv();markDirty()}
  else if(F.id==='tf'){const n=F.elements.t.value.trim();if(n&&!S.teams.includes(n)){S.teams.push(n);markDirty()}}
  else if(F.id==='nf'){const E=F.elements,n=cur.news;n.title=E.title.value.trim();n.date=E.date.value||TODAY;n.body=E.body.value.trim();n.league=E.league.value;n.cap=E.cap.value.trim()||undefined;if(!n.title){F.querySelector('#err').textContent='Falta el título.';return}const i=S.news.findIndex(x=>x.id===n.id);if(i<0)S.news.push(n);else S.news[i]=n;closeOv();location.hash='#noticia/'+n.id;markDirty()}
  else if(F.id==='spf'){const E=F.elements,x=cur.sp;x.name=E.name.value.trim();x.url=E.url.value.trim();x.info=E.info.value.trim();if(x.url&&!/^https?:\/\//i.test(x.url))x.url='https://'+x.url;if(!x.name){F.querySelector('#err').textContent='Falta el nombre.';return}const i=S.sponsors.findIndex(y=>y.id===x.id);if(i<0)S.sponsors.push(x);else S.sponsors[i]=x;closeOv();markDirty()}
  else if(F.id==='gf'){const E=F.elements,x=cur.album;x.title=E.title.value.trim();x.date=E.date.value||TODAY;x.club=E.club.value;x.fecha=E.fecha.value;if(!x.title){F.querySelector('#err').textContent='Falta el título.';return}const i=S.gallery.findIndex(y=>y.id===x.id);if(i<0)S.gallery.push(x);else S.gallery[i]={...S.gallery[i],...x,photos:S.gallery[i].photos};closeOv();location.hash='#album/'+x.id;markDirty()}
  else if(F.id==='lgf'){const E=F.elements,l=S.leagues.find(x=>x.id===cur.lg.id);l.short=E.short.value.trim()||l.short;l.name=l.short;l.full=E.full.value.trim();const ser=E.series.value.split(',').map(x=>x.trim()).filter(Boolean);if(ser.length){l.series=ser;for(const x of ser)if(!S.series.includes(x))S.series.push(x)}l.teams=[...new Set(E.teams.value.split('\n').map(x=>x.trim()).filter(Boolean))];for(const t of l.teams)if(!S.teams.includes(t))S.teams.push(t);if(cur.lg.badge!==undefined)l.badge=cur.lg.badge;{const pi=cur.lg.poster||l.poster?.img;if(pi)l.poster={img:pi,until:E.puntil.value}}closeOv();markDirty()}
  else if(F.id==='cif'){const E=F.elements,o={};for(const k of ['founded','place','venue','league','series','titles']){const v=E[k].value.trim();if(v)o[k]=v}if(Object.keys(o).length)S.clubs[cur.club]=o;else delete S.clubs[cur.club];closeOv();markDirty()}
  else if(F.id==='ctf'){S.site.contact=F.elements.contact.value.trim();closeOv();markDirty()}
  else if(F.id==='vf'){const E=F.elements,v={address:E.address.value.trim(),maps:E.maps.value.trim(),notes:E.notes.value.trim()};if(v.maps&&!/^https?:\/\//i.test(v.maps))v.maps='https://'+v.maps;if(v.address||v.maps||v.notes)S.venues[cur.venue]=v;else delete S.venues[cur.venue];closeOv();markDirty()}
  else if(F.id==='sf'){const E=F.elements;S.site.welcome={title:E.wtitle.value.trim(),text:E.wtext.value.trim()};S.site={...S.site,name:E.name.value.trim()||S.site.name,tagline:E.tagline.value.trim(),note:E.note.value.trim(),liveName:E.liveName.value.trim(),liveUrl:safeUrl(E.liveUrl.value.trim()),analytics:E.analytics.value.trim().replace(/[^a-f0-9]/gi,''),facebook:E.facebook.value.trim()};closeOv();markDirty()}
});
document.addEventListener('input',e=>{if(e.target.id==='qclub'){qClub(e.target.value);return}
  const F=e.target.form;if(!F||F.id!=='mf'||!['home','away'].includes(e.target.name))return;
  const k=e.target.name,lab=e.target.value.trim()||(k==='home'?'Local':'Visita');
  F.querySelector(`[data-n=${k==='home'?'hg':'ag'}]`).textContent=lab;
  F.querySelectorAll(`[name=gt] option[value=${k==='home'?'h':'a'}]`).forEach(o=>o.textContent=lab);
});
const legacy=()=>{const v=route()[0];if(LSUB[v]&&v!=='resumen'){history.replaceState(null,'',LH(v));return true}return false};
addEventListener('hashchange',()=>{if(S){legacy();render();scrollTo(0,0)}});
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});

/* ---------- arranque ---------- */
function boot(data){
  S=data;S.news??=[];S.sponsors??=[];S.leagues??=[];S.gallery??=[];S.venues??={};S.clubs??={};S.site.contact??='';S.crests??={};S.site??={name:'Resultados'};
  ORIG=structuredClone(S);BASE=hash(JSON.stringify(ORIG));
  lg=S.leagues.some(l=>l.id===pref.lg)?pref.lg:(S.leagues[0]?.id||'');
  comp=defaultComp(true);
  serie=pref.serie&&(pref.serie==='Todas'||S.series.includes(pref.serie))?pref.serie:'Todas';
  if(ADMIN){const d=ls.get(DK);if(d&&d.base===BASE&&d.s&&JSON.stringify(d.s)!==JSON.stringify(ORIG))restore=d.s;else if(d&&d.s&&d.base!==BASE)restore=d.s}
  shell();legacy();render();
  if(!ADMIN&&/^[a-f0-9]{16,64}$/i.test(S.site.analytics||'')&&location.protocol==='https:'){const sc=document.createElement('script');sc.defer=true;sc.src='https://static.cloudflareinsights.com/beacon.min.js';sc.dataset.cfBeacon=JSON.stringify({token:S.site.analytics});document.head.append(sc)}
}
async function loadPublic(){try{const r=await fetch('data.json?t='+Date.now(),{cache:'no-store'});if(r.ok)return await r.json()}catch(_){}return (await fetch('data.json')).json()}
async function loadAdmin(){
  try{boot(await ghLoad())}
  catch(e){if(e.status===401||e.status===403||e.status===404){ls.del(GK);GH=null;loginScreen(ghErr(e))}else{document.body.innerHTML='<div class="login"><h2>Sin conexión</h2><p>No se pudieron cargar los datos. Revisa tu conexión y recarga la página.</p></div>'}}
}
async function loginScreen(msg){
  let repo='';try{repo=(await loadPublic()).repo||''}catch(_){}
  document.body.innerHTML=`<form class="login" id="login"><h2>Panel de administración</h2>
<p>Para publicar resultados desde este teléfono, pega la clave de acceso una sola vez. Queda guardada solo en este navegador.</p>
<label>Sitio (usuario/repositorio)<input name="repo" value="${esc(repo)}" placeholder="usuario/nombre-del-sitio" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
<label>Clave de acceso<input name="token" type="password" placeholder="github_pat_…" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
<p class="hint" id="err" role="alert">${esc(msg||'')}</p>
<div class="foot"><a href="./">← Volver al sitio</a><span class="sp"></span><button class="btn pri">Conectar</button></div></form>`;
}
async function doLogin(F){
  const repo=F.elements.repo.value.trim().replace(/^https?:\/\/github\.com\//,'').replace(/\/$/,''),token=F.elements.token.value.trim(),err=F.querySelector('#err');
  if(!/^[\w.-]+\/[\w.-]+$/.test(repo)){err.textContent='Escribe el sitio como usuario/repositorio.';return}
  if(!token){err.textContent='Falta la clave.';return}
  err.textContent='Conectando…';GH={repo,token};
  try{const r=await gh(`/repos/${repo}`);if(r.permissions&&!r.permissions.push){throw Object.assign(new Error(),{status:403})}ls.set(GK,GH);await loadAdmin()}
  catch(e){GH=null;err.textContent=e.status?ghErr(e):'No se pudo conectar. Revisa tu conexión.'}
}
(async()=>{
  if(ADMIN){GH=ls.get(GK);if(GH?.token)await loadAdmin();else await loginScreen()}
  else{try{boot(await loadPublic())}catch(e){document.body.innerHTML='<div class="login"><p>No se pudieron cargar los resultados. Recarga la página.</p></div>'}}
})();
})();
