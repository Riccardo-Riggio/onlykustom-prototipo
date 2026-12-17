{
const A='<svg class="ic" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5"/></svg>';
const B='<svg class="ic" viewBox="0 0 12 12" aria-hidden="true"><path d="M10 6H2M5.5 2.5 2 6l3.5 3.5"/></svg>';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const th=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const eur=n=>th(n)+' €';
const km=n=>th(n)+' km';

/* Dati dal server (app/pagina.php): annunci online, utente, campi e tariffe. Stessi nomi del prototipo. */
const OK=window.OK||{moto:[]};
const M=OK.moto;
const BYN={};M.forEach(m=>BYN[m.n]=m);
const pad=n=>String(n).padStart(3,'0');
const PH=g=>'/uploads/'+g+'-l.webp';
const PHS=g=>'/uploads/'+g+'-s.webp';
const COV=m=>m.gal&&m.gal.length?PHS(m.gal[0]):'/img/favicon.svg';
const nome=m=>m.mod;
/* chiamate al server: JSON o FormData, sempre con il token anti-CSRF */
async function api(p,d){const fd=d instanceof FormData;const r=await fetch('/api/'+p,{method:'POST',credentials:'same-origin',headers:fd?{'X-CSRF':OK.csrf}:{'X-CSRF':OK.csrf,'Content-Type':'application/json'},body:fd?d:JSON.stringify(d||{})});
let j;try{j=await r.json()}catch(e){j={ok:false,errore:'Il server non risponde. Riprova tra poco.'}}if(!r.ok&&j.ok!==false)j.ok=false;return j}

const ARR='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 5l7 7-7 7"/></svg>';
const BACK='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 5l-7 7 7 7"/></svg>';
const CHK='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>';
const PRZ=[['Tutti i prezzi',0,1e9],['Fino a 10.000 €',0,10000],['Da 10.000 a 15.000 €',10000,15000],['Da 15.000 a 25.000 €',15000,25000],['Oltre 25.000 €',25000,1e9]];
const ANN=[['Tutti gli anni',0,9999],['Prima del 1985',0,1984],['Dal 1985 al 1999',1985,1999],['Dal 2000 al 2014',2000,2014],['Dal 2015 in poi',2015,9999]];
const REG=['Tutta Italia',...[...new Set(M.map(m=>m.reg))].sort()];
const ORD=['Più recenti','Prezzo più basso','Prezzo più alto','Anno, dalla più vecchia','Anno, dalla più nuova'];
const STI=OK.campi.stili;
const MAR=['Tutte le marche',...OK.campi.marche];
const CC=[['Tutte le cilindrate',0,1e9],['Fino a 900 cc',0,900],['Da 901 a 1.340 cc',901,1340],['Da 1.341 a 1.600 cc',1341,1600],['Oltre 1.600 cc',1601,1e9]];
const KM=[['Tutti i chilometri',0,1e9],['Fino a 10.000 km',0,10000],['Da 10.000 a 30.000 km',10001,30000],['Da 30.000 a 50.000 km',30001,50000],['Oltre 50.000 km',50001,1e9]];
const S0={q:'',mar:0,prz:0,ann:0,cc:0,km:0,reg:0,ord:0};
const S={...S0};let FO=false;
const marca=m=>m.mar||'';
const testo=m=>(marca(m)+' '+m.mod+' '+m.d+' '+m.reg).toLowerCase();
const rng=(v,r)=>v!=null&&v>=r[1]&&v<=r[2];
const ok=(m,t)=>(!t.q||t.q.trim().toLowerCase().split(/\s+/).every(w=>testo(m).includes(w)))&&(t.mar==0||marca(m)==MAR[t.mar])&&(t.cc==0||rng(m.cc,CC[t.cc]))&&(t.km==0||rng(m.km,KM[t.km]))&&m.p>=PRZ[t.prz][1]&&m.p<PRZ[t.prz][2]&&(t.ann==0||rng(m.anno,ANN[t.ann]))&&(t.reg==0||m.reg==REG[t.reg]);
const filt=()=>{const o=S.ord;return M.filter(m=>ok(m,S)).sort((a,b)=>o==1?a.p-b.p:o==2?b.p-a.p:o==3?(a.anno||9999)-(b.anno||9999):o==4?(b.anno||0)-(a.anno||0):b.n-a.n)};

const card=m=>`<a class="card" href="${m.url}"><img src="${COV(m)}" width="600" height="800" loading="lazy" alt=""><p class="no"><span class="sr">Annuncio </span>${pad(m.n)}</p><div class="tx"><h3>${esc(m.mod)}</h3><p class="meta">${esc(m.reg)}</p><p class="pz">${eur(m.p)}</p></div></a>`;

const FAQ=[
['Quanto costa pubblicare un annuncio?','9,99 € per 3 settimane oppure 14,99 € per 5 settimane, IVA inclusa. La prima settimana la regaliamo noi: paghi 2 o 4 settimane, cioè meno di 50 centesimi al giorno. Paghi una volta sola, senza rinnovi automatici.'],
['Devo registrarmi?','Per vendere sì: serve un account, gratuito, con email e password. Dall\'account gestisci e rinnovi i tuoi annunci. Per guardare le moto e chiamare chi vende non serve.'],
['Il mio numero di telefono sarà visibile?','Sì, perché chi è interessato ti contatta solo al telefono: sul sito non ci sono messaggi. Il numero appare dopo un clic su “Mostra il numero”, così i programmi che raccolgono numeri non lo leggono.'],
['Quando pago?','Quando invii l\'annuncio l\'importo viene solo bloccato sulla carta. Controlliamo ogni annuncio prima di metterlo online, di solito entro 24 ore: se lo approviamo addebitiamo il pagamento, se no il blocco si annulla e non paghi nulla. I pagamenti passano da Stripe: i dati della carta non arrivano mai a noi.'],
['Cosa succede quando l\'annuncio scade?','Esce dal sito. Tre giorni prima ti mandiamo un\'email: se vuoi lo ripubblichi con un clic.'],
['Come faccio foto buone con il telefono?','Di giorno, all\'aperto, con la moto intera di lato. Poi motore, cruscotto e dettagli. Almeno 6 foto.'],
['Non voglio occuparmene io. Cosa posso fare?','Se è una Harley-Davidson, Kustomporn a Vidigulfo (PV) la vende per te in conto vendita.'],
['Come segnalo un annuncio sospetto?','In ogni annuncio c\'è il link “Segnala l\'annuncio”. Rispondiamo entro 48 ore.']];
const faq=l=>`<div class="faq">${l.map(([q,a])=>`<details><summary>${q}</summary><div class="dc"><p>${a}</p></div></details>`).join('')}</div>`;

const steps=`<div class="steps">
<div class="step"><span class="num">01</span><h3>Crea il tuo account</h3><p>Nome, email e password. È gratis e ti serve per gestire i tuoi annunci.</p></div>
<div class="step"><span class="num">02</span><h3>Descrivi la moto</h3><p>Modello, anno, chilometri, prezzo e foto. Quelle fatte con il telefono vanno benissimo.</p></div>
<div class="step"><span class="num">03</span><h3>Scegli la durata e pubblica</h3><p>3 o 5 settimane, la prima è in regalo. Paghi solo quando approviamo l'annuncio.</p></div></div>`;
const pricesB=b=>`<div class="prices"><div class="price"><p>3 settimane online</p><p class="v">9,99 €</p><p class="gr">Ne paghi 2, una è in regalo.<br>IVA inclusa.</p></div><div class="price"><p>5 settimane online</p><p class="v">14,99 €</p><p class="gr">Ne paghi 4, una è in regalo.<br>IVA inclusa.</p></div><div class="price pn"><p>Pagamento unico</p><p class="pt2">La prima settimana la regaliamo noi.<br>Meno di 50 centesimi al giorno.<br>Nessun rinnovo automatico.</p>${b||''}</div></div>`;
const prices=pricesB();

function home(){
return `<section class="hero hh"><div class="w g">
<h1 class="h1x">Compra e vendi moto custom, da privato a privato.</h1>
<div class="hl"><p class="lead">Ogni moto ha una storia.<br>Trova la tua.</p><ul class="trust"><li>Solo moto custom</li><li>Contatto diretto</li><li>Nessun rinnovo automatico</li></ul></div>
</div>
<div class="choose">
<a class="choice c1" href="/moto"><span class="t">Cerca una moto ${ARR}</span><span class="s">${M.length} moto in vendita in tutta Italia</span></a>
<a class="choice c2" href="/vendi"><span class="t">Vendi la tua moto ${ARR}</span><span class="s">Annuncio online in pochi minuti, da 9,99 €</span></a>
</div>
</section>
<section class="sec gs"><div class="w"><div class="sh ru"><h2>Ultime moto in vendita</h2><a class="tl" href="/moto">Tutte le ${M.length} moto ${ARR}</a></div>
<div class="cards">${M.slice(0,6).map(card).join('')}</div></div></section>
<section class="sec soft"><div class="w"><div class="sh"><h2>Vendere è semplice</h2></div>${steps}
${pricesB(`<p class="hbtn"><a class="btn b1" href="/vendi">Vendi la tua moto ${ARR}</a></p>`)}</div></section>
<section class="sec"><div class="w"><div class="sh"><h2>Domande frequenti</h2><a class="tl" href="/domande">Tutte le domande ${ARR}</a></div>${faq(FAQ.slice(0,4))}</div></section>`}

function catalogo(){
const r=filt();
const sel=(k,t,o)=>`<div class="fld" style="margin:0"><label for="f-${k}">${t}</label><select id="f-${k}" data-k="${k}">${o.map((x,i)=>{const c=k=='ord'||i==0?-1:M.filter(m=>ok(m,{...S,[k]:i})).length;return `<option value="${i}" ${S[k]==i?'selected':''}${c==0&&k=='mar'?' disabled':''}>${esc(x)}${c<0?'':' ('+c+')'}</option>`}).join('')}</select></div>`;
const any=Object.keys(S0).some(k=>k!='ord'&&S[k]);
const na=Object.keys(S0).filter(k=>k!='ord'&&k!='q'&&S[k]).length;
return `<div class="fbar2" role="search" aria-label="Filtra le moto"><div class="frow"><button type="button" class="fbtn" data-fo aria-expanded="${FO}" aria-controls="fpan">Filtri${na?` (${na})`:''}<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></button><div class="fq2"><label class="sr" for="f-q">Cerca per parola</label><input type="search" id="f-q" value="${esc(S.q)}" placeholder="Cerca per modello o parola" autocomplete="off"></div><p class="res" aria-live="polite">${r.length} ${r.length==1?'moto trovata':'moto trovate'}</p></div>
<div class="fpan" id="fpan"${FO?'':' hidden'}>${sel('mar','Marca',MAR)}${sel('prz','Prezzo',PRZ.map(x=>x[0]))}${sel('ann','Anno',ANN.map(x=>x[0]))}${sel('cc','Cilindrata',CC.map(x=>x[0]))}${sel('km','Chilometri',KM.map(x=>x[0]))}${sel('reg','Regione',REG)}${sel('ord','Ordina per',ORD)}<div class="fpa"><button type="button" class="btn b1" data-fc>Mostra ${r.length} ${r.length==1?'moto':'moto'} ${ARR}</button>${any?`<button type="button" class="btn b3" data-reset>Togli i filtri</button>`:''}</div></div></div>

${r.length?`<div class="cards">${r.map(card).join('')}</div>`:`<div class="notice"><p>Nessuna moto con questi filtri. Prova a togliere qualche filtro.</p><p style="margin-top:12px"><button type="button" class="btn b2 sm" data-reset>Togli i filtri</button></p></div>`}`}
function moto(){return `<section class="hero"><div class="w g"><h1>Moto in vendita</h1><div class="hl"><p class="lead">Annunci di privati.<br>Filtra per marca, prezzo, anno, cilindrata, chilometri e regione.</p></div></div></section><section class="gs"><div class="w" id="catw">${catalogo()}</div></section>`}

/* campi dell'annuncio come sul sito attuale onlykustom.it */
const CAMPI=m=>[['Marca',m.mar],['Modello',m.mo2],['Anno di immatricolazione',m.anno],['Cilindrata (cc)',m.cc!=null?th(m.cc):null],['Chilometraggio (km)',m.km!=null?th(m.km):null],['Stile della moto',m.sti],['Provincia',m.prov]].filter(x=>x[1]!=null&&x[1]!=='');
function annuncio(m){
const gal=m.gal&&m.gal.length?m.gal:[];
const altre=M.filter(x=>x!==m).sort((a,b)=>Math.abs(a.p-m.p)-Math.abs(b.p-m.p)).slice(0,3);
const T=[['Categoria',m.cat||'Moto custom'],...CAMPI(m),['Regione',m.reg],['Pubblicato',m.q],['Venditore',m.ven]];
return `<div class="back"><div class="w g"><a class="tl" href="/moto">${BACK} Torna alle moto</a></div></div>
<article class="w sk">
<div class="gal"><div class="gm">${gal.length?`<img id="gm" src="${PH(gal[0])}" alt="${esc(m.mod)}, foto 1 di ${gal.length}" fetchpriority="high">`:''}</div>
${gal.length>1?`<div class="gnav"><button type="button" class="gb" data-s="-1" aria-label="Foto precedente">${BACK}</button><p class="gr" id="gc" aria-live="polite">Foto 1 di ${gal.length}</p><button type="button" class="gb" data-s="1" aria-label="Foto successiva">${ARR}</button></div>
<div class="thumbs">${gal.map((g,k)=>`<button type="button" data-g="${k}" ${k?'':'aria-current="true"'} aria-label="Mostra foto ${k+1}"><img src="${PHS(g)}" alt="" loading="lazy"></button>`).join('')}</div>`:''}
<section><h2>Descrizione</h2><p class="desc" style="margin-top:12px">${esc(m.d||'').replace(/\n/g,'<br>')}</p></section>
<section><h2>Dati della moto</h2><dl class="spec">${T.map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></section>

</div>
<aside class="ib" aria-label="Riepilogo e contatti"><p class="no">Annuncio n. ${pad(m.n)}</p><h1>${esc(m.mod)}</h1><p class="pz">${eur(m.p)}</p><p class="gr">${esc(m.reg)} · ${m.q}</p>
<div class="acts"><a class="btn b1" id="tel" href="#">Mostra il numero</a><button type="button" class="btn b3 ig" data-ig>Condividi nelle storie</button></div>
<p class="links"><button type="button" class="tl" id="share">Copia il link</button><button type="button" class="tl" id="rep" aria-expanded="false" aria-controls="repf">Segnala l'annuncio</button></p><p class="gr" id="info2" aria-live="polite"></p>
<form class="pf2 repf" id="repf" hidden novalidate><div class="fld"><label for="rm">Motivo</label><textarea id="rm" placeholder=" "></textarea><p class="err" id="rm-e" hidden></p></div><div class="fld"><label for="rx">La tua email</label><input type="email" id="rx" placeholder=" "><p class="hint">Facoltativa, se vuoi una risposta.</p><p class="err" id="rx-e" hidden></p></div><div class="fa"><button class="btn b1" type="submit">Invia la segnalazione ${ARR}</button></div></form></aside>
</article>
<section class="sec" style="margin-top:var(--s)"><div class="w"><div class="sh"><h2>Moto simili</h2><a class="tl" href="/moto">Tutte le moto ${ARR}</a></div><div class="cards">${altre.map(card).join('')}</div></div></section>`}

/* campi della moto: stessi del sito attuale (titolo, prezzo, marca, modello, anno, cilindrata, km, stile, provincia, regione, descrizione, foto) */
const opz=(l,v,vuota)=>(vuota?`<option value="">${vuota}</option>`:'')+l.map(x=>`<option${x==v?' selected':''}>${esc(x)}</option>`).join('');
const fmoto=(m,pre)=>{m=m||{};const f=(id,l,v,t='text',h='',im='')=>`<div class="fld"><label for="${pre}${id}">${l}</label><input type="${t}" id="${pre}${id}" name="${id}" value="${esc(v==null?'':String(v))}" placeholder=" "${im?` inputmode="${im}"`:''}>${h?`<p class="hint">${h}</p>`:''}<p class="err" id="${pre}${id}-e" hidden></p></div>`;
const s=(id,l,o,v,vu)=>`<div class="fld"><label for="${pre}${id}">${l}</label><select id="${pre}${id}" name="${id}">${opz(o,v,vu)}</select><p class="err" id="${pre}${id}-e" hidden></p></div>`;
return f('titolo','Titolo',m.mod,'text','Per esempio Softail Custom 1340.')+f('prezzo','Prezzo (€)',m.p,'text','Solo il numero, senza punti.','numeric')
+s('marca','Marca',OK.campi.marche,m.mar,'Scegli')+f('modello','Modello',m.mo2)+f('anno','Anno di immatricolazione',m.anno,'text','','numeric')+f('cilindrata','Cilindrata (cc)',m.cc,'text','','numeric')+f('km','Chilometraggio (km)',m.km,'text','','numeric')
+s('stile','Stile della moto',OK.campi.stili,m.sti,'Scegli')+f('provincia','Provincia',m.prov)+s('regione','Regione',OK.campi.regioni,m.reg,'Scegli')
+`<div class="fld"><label for="${pre}descrizione">Descrizione</label><textarea id="${pre}descrizione" name="descrizione" placeholder=" ">${esc(m.d||'')}</textarea><p class="hint">Cosa hai modificato, tagliandi, eventuali difetti.</p></div>`};
/* foto: anteprime con "Copertina" e "Togli"; le nuove restano nel browser fino all'invio */
const fotoBox=pre=>`<div class="rw"><p class="rl">Foto</p><label class="up rv"><input class="sr" type="file" id="${pre}foto" accept="image/jpeg,image/png,image/webp" multiple><strong>Aggiungi le foto</strong></label><p class="hint">Fino a 20 foto. La prima sarà la copertina.</p><p class="err" id="${pre}foto-e" hidden></p><div class="prev ph" id="${pre}pv"></div></div>`;
function gestFoto(pre,attuali){const L=(attuali||[]).map(g=>({g,src:PHS(g)}));const box=$(pre+'pv'),inp=$(pre+'foto');
const draw=()=>{box.innerHTML=L.map((x,i)=>`<figure><img src="${x.src}" alt="Foto ${i+1}${i?'':', copertina'}"><figcaption>${i?`<button type="button" class="tl" data-fc="${i}">Copertina</button>`:'<span class="mo">Copertina</span>'}<button type="button" class="tl" data-fx="${i}">Togli</button></figcaption></figure>`).join('')};
inp.onchange=()=>{[...inp.files].forEach(f=>{if(L.length<20)L.push({f,src:URL.createObjectURL(f)})});inp.value='';draw();err(pre+'foto','')};
box.onclick=e=>{const c=e.target.closest('[data-fc]'),x=e.target.closest('[data-fx]');if(c){L.unshift(L.splice(+c.dataset.fc,1)[0]);draw()}if(x){L.splice(+x.dataset.fx,1);draw()}};
draw();return {fd:fd=>{fd.append('ordine',JSON.stringify(L.filter(x=>x.g).map(x=>x.g)));L.filter(x=>x.f).forEach(x=>fd.append('foto[]',x.f))},n:()=>L.length}}
/* errori dal server nei campi */
const errori=(pre,c)=>{let first=null;Object.entries(c||{}).forEach(([k,v])=>{const id=pre+k;if($(id+'-e')){err(id,v);first=first||id}});if(first&&$(first))$(first).focus();return first};

function vendi(){const U=OK.utente,T=OK.tariffe;
return `<section class="hero"><div class="w g"><h1>Vendi la tua moto</h1><div class="hl"><p class="lead">Crei il tuo account, descrivi la moto, scegli la durata.<br>Chi è interessato ti chiama direttamente.</p></div></div></section>
<section class="sec soft"><div class="w"><div class="sh"><h2>Come funziona</h2></div>${steps}${prices}</div></section>
<section class="sec" id="modulo"><div class="w"><div class="form">
<div class="sh ru"><h2 id="wt">Pubblica il tuo annuncio</h2></div>
<ol class="wsteps" aria-label="Passaggi"><li class="on" aria-current="step"><span class="n">01</span> <span class="sl">Il tuo account</span><span class="ts">Account</span></li><li><span class="n">02</span> <span class="sl">La tua moto</span><span class="ts">Moto</span></li><li><span class="n">03</span> <span class="sl">Durata e pubblicazione</span><span class="ts">Durata</span></li></ol>
<form id="pf" novalidate>
<fieldset class="ws" data-w="0" style="border:0;padding:0;margin:0"><legend class="sr">Il tuo account</legend>
${U?`<div class="rw"><p class="rl">Account</p><p class="rv">Sei entrato come ${esc(U.nome)}. <button type="button" class="tl" data-act="out">Esci</button></p></div>`:`<div class="rw"><p class="rl">Hai già un account?</p><p class="rv"><a href="/accedi?torna=pubblica">Accedi</a></p></div>
<div class="fld"><label for="vnome">Nome e cognome</label><input type="text" id="vnome" autocomplete="name" placeholder=" "><p class="err" id="vnome-e" hidden></p></div>
<div class="fld"><label for="vemail">Email</label><input type="email" id="vemail" autocomplete="email" placeholder=" "><p class="hint">Qui ricevi gli avvisi sul tuo annuncio.</p><p class="err" id="vemail-e" hidden></p></div>
<div class="fld"><label for="vpassword">Password</label><input type="password" id="vpassword" autocomplete="new-password" placeholder=" "><p class="hint">Almeno 8 caratteri.</p><p class="err" id="vpassword-e" hidden></p></div>
<div class="rw"><p class="rl">Condizioni</p><label class="chk rv"><input type="checkbox" id="vcondizioni"><span>Accetto le <a href="/legale#condizioni" target="_blank">condizioni</a> e ho letto l'<a href="/legale#privacy" target="_blank">informativa privacy</a></span></label><p class="err" id="vcondizioni-e" hidden></p></div>`}
</fieldset>
<fieldset class="ws" data-w="1" hidden style="border:0;padding:0;margin:0"><legend class="sr">La tua moto</legend>
${fmoto(null,'v')}${fotoBox('v')}
</fieldset>
<fieldset class="ws" data-w="2" hidden style="border:0;padding:0;margin:0"><legend class="sr">Durata e pubblicazione</legend>
<div class="rw"><p class="rl">Per quanto tempo?</p><div class="opts2 rv"><label class="opt"><input type="radio" name="durata" value="21" checked>${T[21].etichetta}<span class="v">${T[21].euro}</span></label><label class="opt"><input type="radio" name="durata" value="35">${T[35].etichetta}<span class="v">${T[35].euro}</span></label></div><p class="err" id="vdurata-e" hidden></p></div>
<div class="fld"><label for="vtelefono">Telefono</label><input type="tel" id="vtelefono" name="telefono" autocomplete="tel" placeholder=" "><p class="hint">Chi è interessato ti chiama a questo numero.</p><p class="err" id="vtelefono-e" hidden></p></div>
</fieldset>
<div class="fa"><button class="btn b1" type="submit" id="wnext">Continua ${ARR}</button><button type="button" class="btn b3" id="wback" hidden>${BACK} Indietro</button></div>
<p id="pmsg" aria-live="polite"></p>
</form></div></div></section>
<section class="sec"><div class="w"><div class="sh"><h2>Domande</h2></div>${faq(FAQ.slice(0,6))}</div></section>`}

function domande(){return `<div class="fill"><section class="hero"><div class="w g"><h1>Domande frequenti</h1><div class="hl"><p class="lead">Prezzi, annunci, contatti e sicurezza.<br>Se non trovi la tua risposta, <a href="/legale#contatti">scrivici</a>.</p></div></div></section><section style="padding-bottom:var(--s)"><div class="w g fqa">${faq(FAQ)}<span class="aq" aria-hidden="true"></span></div></section></div>`}
function accedi(){return `<section class="hero"><div class="w g"><h1>Accedi</h1><div class="hl"><p class="lead">Entra per gestire e rinnovare i tuoi annunci.<br>Se non hai un account, lo crei mentre pubblichi.</p></div></div></section>
<section><div class="w"><div class="acc">
<div><h2>Hai già un account</h2>
<form id="af" novalidate><div class="fld"><label for="aemail">Email</label><input type="email" id="aemail" autocomplete="email"><p class="err" id="aemail-e" hidden></p></div><div class="fld"><label for="apassword">Password</label><input type="password" id="apassword" autocomplete="current-password"><p class="hint"><button type="button" class="tl" id="pwd">Password dimenticata?</button></p><p class="err" id="apassword-e" hidden></p></div><div class="fa"><button class="btn b1" type="submit">Accedi ${ARR}</button></div><p id="amsg" aria-live="polite" style="margin-top:12px"></p></form></div>
<div><h2>Sei nuovo su OnlyKustom</h2><p class="lead" style="color:var(--ink)">Per vendere serve un account. Lo crei nel primo passaggio dell'annuncio.</p>
<ul class="lst"><li><span>01</span><span>Crea il tuo account</span></li><li><span>02</span><span>Descrivi la moto</span></li><li><span>03</span><span>Scegli la durata e pubblica</span></li></ul>
<a class="btn b2" href="/pubblica">Crea il tuo account ${ARR}</a></div>
</div></div></section>`}
function password(){return `<section class="hero"><div class="w g"><h1>Nuova password</h1><div class="hl"><p class="lead">Scegli la nuova password del tuo account.<br>Poi entri direttamente nei tuoi annunci.</p></div></div></section><section class="apan"><div class="w"><form class="pf2" id="nwf" novalidate><div class="fld"><label for="npassword">Nuova password</label><input type="password" id="npassword" autocomplete="new-password" placeholder=" "><p class="hint">Almeno 8 caratteri.</p><p class="err" id="npassword-e" hidden></p></div><div class="fa"><button class="btn b1" type="submit">Salva la password ${ARR}</button></div><p class="emsg" aria-live="polite"></p></form></div></section>`}
const AZ=OK.azienda||{},az=v=>!v||/DA INSERIRE|^0+$/.test(v)?'<span class="gr">Da inserire</span>':esc(v);
function legale(){return `<section class="hero"><div class="w"><div class="form"><h1>Note legali</h1><p class="lead" style="margin-top:var(--s)">I testi vanno scritti e verificati da un consulente prima di attivare i pagamenti.</p>
<dl class="spec" id="contatti" style="margin-top:32px">${[['Ragione sociale',AZ.ragione_sociale],['Sede',AZ.sede],['Partita IVA',AZ.piva],['Email',AZ.email],['PEC',AZ.pec],['Punto di contatto (DSA)',AZ.contatto_dsa]].map(([a,b])=>`<div><dt>${a}</dt><dd>${az(b)}</dd></div>`).join('')}</dl>
${[['condizioni','Condizioni d\'uso e di vendita','Cosa si può pubblicare, responsabilità, foto, prezzi IVA inclusa, recesso e rimborsi.'],['segnalazioni','Segnalazioni e rimozioni','Come si segnala un annuncio, tempi di risposta, come contestare una decisione.'],['privacy','Privacy','Quali dati raccogliamo, perché e per quanto tempo.'],['cookie','Cookie','Solo cookie tecnici (la sessione di accesso), nessun tracciamento pubblicitario.'],['accessibilita','Dichiarazione di accessibilità','Livello di conformità alle WCAG 2.2 AA, parti non ancora accessibili e come segnalarle.']].map(([i,t,d])=>`<h2 id="${i}" style="margin-top:32px">${t}</h2><p class="gr" style="margin-top:8px">${d} Testo da inserire.</p>`).join('')}</div></div></section>`}
function nf(){return `<section class="hero"><div class="w"><h1>Pagina non trovata</h1><p class="lead" style="margin-top:var(--s)">L'indirizzo è sbagliato oppure l'annuncio è scaduto.</p><p style="margin-top:var(--s)"><a class="btn b1" href="/moto">Vedi le moto in vendita ${ARR}</a></p></div></section>`}
function attesa(){return `<section class="hero"><div class="w g"><h1>&nbsp;</h1></div></section>`}

document.getElementById('footer').innerHTML=`<div class="w"><div class="cols">
<div><p style="color:#fff;max-width:32ch">Compravendita di moto custom e Harley&#8209;Davidson tra privati.</p></div>
<div><h2>Moto</h2><ul><li><a href="/moto">Cerca una moto</a></li><li><a href="/vendi">Vendi la tua moto</a></li><li><a href="/account">I tuoi annunci</a></li></ul></div>
<div><h2>Aiuto</h2><ul><li><a href="/domande">Domande frequenti</a></li><li><a href="/legale#segnalazioni">Segnala un annuncio</a></li><li><a href="/legale#contatti">Contatti</a></li></ul></div>
<div><h2>Legale</h2><ul><li><a href="/legale#condizioni">Condizioni</a></li><li><a href="/legale#privacy">Privacy</a></li><li><a href="/legale#cookie">Cookie</a></li><li><a href="/legale#accessibilita">Dichiarazione di accessibilità</a></li></ul></div>
<p class="cpy">© ${new Date().getFullYear()} ${AZ.ragione_sociale&&!/DA INSERIRE/.test(AZ.ragione_sociale)?esc(AZ.ragione_sociale):'Ragione sociale'}, P.IVA ${esc(AZ.piva||'00000000000')}. Prezzi IVA inclusa.</p></div>
<p class="wm"><span class="lck lckd"><svg class="lckt" viewBox="471.48 666.34 451.77 108.78" fill="currentColor" role="img" aria-label="Only Kustom Motorcycles"><g><path d="M495.93,719.21c-15.74,0-20.27-4.73-20.27-25.91s3.62-26.95,20.27-26.95,20.27,6.76,20.27,26.95-4.53,25.91-20.27,25.91ZM495.93,675.54c-5.92,0-5.92,4.46-5.92,17.83,0,11.7,0,16.65,5.92,16.65s5.92-4.81,5.92-16.72c0-13.37,0-17.76-5.92-17.76Z"/><path d="M540.71,717.96l-8.43-40.47v40.47h-11.35v-50.35h20.55l8.43,40.46v-40.46h11.35v50.35h-20.55Z"/><path d="M567.95,717.96v-50.35h14.35v41.09h15.46v9.26h-29.81Z"/><path d="M618.8,702.7v15.25h-14.35v-15.25l-14.21-35.1h15.04l6.34,22.36,7.31-22.36h14.63l-14.77,35.1Z"/><path d="M653.27,717.96v-50.35h14.35v50.35h-14.35ZM678.35,717.96l-10.66-27.65,9.61-22.7h16.02l-11.49,22.15,12.75,28.21h-16.23Z"/><path d="M716.59,719.21c-13.37,0-20.2-5.01-20.2-18.18v-33.43h14.35v33.71c0,5.85,1.39,8.71,5.85,8.71,4.88,0,5.85-3.21,5.85-8.71v-33.71h14v33.29c0,14.35-7.1,18.32-19.85,18.32Z"/><path d="M759.15,719.21c-11.7,0-18.67-3.34-18.67-16.78v-1.05h14v1.39c0,5.15,1.39,7.24,4.88,7.24,2.71,0,4.39-1.81,4.39-4.04,0-3.48-3-5.92-7.1-7.94l-4.53-2.23c-5.92-2.93-10.93-6.13-10.93-14.56,0-11.7,8.85-14.9,19.01-14.9,11.21,0,17.14,3.83,17.14,14.9v1.12h-13.86v-1.32c0-2.72-.21-5.5-3.9-5.5-2.44,0-4.04,1.12-4.04,3.48s2.23,4.53,5.36,6.13l4.25,2.23c10.73,5.64,13.02,8.71,13.02,16.99,0,11.7-9.4,14.83-19.01,14.83Z"/><path d="M803.1,676.79v41.16h-14.35v-41.16h-10.59v-9.19h35.52v9.19h-10.59Z"/><path d="M833.6,719.21c-15.74,0-20.27-4.73-20.27-25.91s3.62-26.95,20.27-26.95,20.27,6.76,20.27,26.95-4.53,25.91-20.27,25.91ZM833.6,675.54c-5.92,0-5.92,4.46-5.92,17.83,0,11.7,0,16.65,5.92,16.65s5.92-4.81,5.92-16.72c0-13.37,0-17.76-5.92-17.76Z"/><path d="M901.58,717.96v-41.09l-7.59,41.09h-15.88l-7.59-41.51v41.51h-11.91v-50.35h22.5l5.15,34.61,5.64-34.61h22.57v50.35h-12.88Z"/><path d="M514.45,773.85v-41.09l-7.59,41.09h-15.88l-7.59-41.51v41.51h-11.91v-50.35h22.5l5.15,34.61,5.64-34.61h22.57v50.35h-12.88Z"/><path d="M552.35,775.1c-15.74,0-20.27-4.73-20.27-25.91s3.62-26.95,20.27-26.95,20.27,6.76,20.27,26.95-4.53,25.91-20.27,25.91ZM552.35,731.43c-5.92,0-5.92,4.46-5.92,17.83,0,11.7,0,16.65,5.92,16.65s5.92-4.81,5.92-16.72c0-13.37,0-17.76-5.92-17.76Z"/><path d="M597.2,732.69v41.16h-14.35v-41.16h-10.59v-9.19h35.52v9.19h-10.59Z"/><path d="M627.71,775.1c-15.74,0-20.27-4.73-20.27-25.91s3.62-26.95,20.27-26.95,20.27,6.76,20.27,26.95-4.53,25.91-20.27,25.91ZM627.71,731.43c-5.92,0-5.92,4.46-5.92,17.83,0,11.7,0,16.65,5.92,16.65s5.92-4.81,5.92-16.72c0-13.37,0-17.76-5.92-17.76Z"/><path d="M677.37,773.85c-.35-2.3-.49-3.83-.49-6.55,0-10.52-.21-13.09-6.62-13.09h-3.2v19.64h-14.35v-50.35h21.17c9.19,0,17.48,1.46,17.48,13.58,0,6.96-2.09,11.28-9.26,12.67,7.03.76,9.05,3.27,9.05,11.28.07,8.43.07,9.26.97,12.81h-14.76ZM670.61,732.55h-3.97v13.23h4.18c4.53,0,6.48-2.51,6.48-6.27,0-5.57-2.51-6.96-6.69-6.96Z"/><path d="M715.19,775.1c-15.39,0-19.92-4.87-19.92-25.28,0-17.27,1.25-27.58,19.43-27.58,10.93,0,19.57,1.88,19.57,16.23v2.02h-14.14v-1.53c0-4.04-.35-7.52-5.09-7.52-5.36,0-5.43,6.34-5.43,16.37,0,13.44.42,18.11,5.57,18.11s5.15-4.04,5.15-9.19v-1.39h14.35v1.53c0,13.86-5.71,18.25-19.5,18.25Z"/><path d="M762,758.6v15.25h-14.35v-15.25l-14.21-35.1h15.04l6.34,22.36,7.31-22.36h14.63l-14.77,35.1Z"/><path d="M796.55,775.1c-15.39,0-19.92-4.87-19.92-25.28,0-17.27,1.25-27.58,19.43-27.58,10.93,0,19.57,1.88,19.57,16.23v2.02h-14.14v-1.53c0-4.04-.35-7.52-5.09-7.52-5.36,0-5.43,6.34-5.43,16.37,0,13.44.42,18.11,5.57,18.11s5.15-4.04,5.15-9.19v-1.39h14.35v1.53c0,13.86-5.71,18.25-19.5,18.25Z"/><path d="M819.67,773.85v-50.35h14.35v41.09h15.46v9.26h-29.81Z"/><path d="M852.69,773.85v-50.35h31.34v9.05h-16.99v11.49h14.76v8.57h-14.76v12.19h16.99v9.05h-31.34Z"/><path d="M904.23,775.1c-11.7,0-18.67-3.34-18.67-16.78v-1.05h14v1.39c0,5.15,1.39,7.24,4.88,7.24,2.71,0,4.39-1.81,4.39-4.04,0-3.48-3-5.92-7.1-7.94l-4.53-2.23c-5.92-2.93-10.93-6.13-10.93-14.56,0-11.7,8.85-14.9,19.01-14.9,11.21,0,17.14,3.83,17.14,14.9v1.12h-13.86v-1.32c0-2.72-.21-5.5-3.9-5.5-2.44,0-4.04,1.12-4.04,3.48s2.23,4.53,5.36,6.13l4.25,2.23c10.73,5.64,13.02,8.71,13.02,16.99,0,11.7-9.4,14.83-19.01,14.83Z"/></g></svg><svg class="lcko" viewBox="471.48 778.49 451.76 108.75" preserveAspectRatio="none" fill="currentColor" aria-hidden="true"><g><path d="M571.42,778.49c-61.3,0-99.94,11.98-99.94,31.2v46.48c0,19.09,38.64,31.07,99.94,31.07s100.09-11.98,100.09-31.07v-46.48c0-19.22-38.64-31.2-100.09-31.2ZM603.23,854.46c0,11.32-13.19,19.22-31.81,19.22s-31.66-7.9-31.66-19.22v-43.19c0-11.32,13.19-19.22,31.66-19.22s31.81,7.9,31.81,19.22v43.19Z"/><g><polygon points="769.92 801.01 783.58 801.01 783.58 783.1 678.36 783.1 678.36 801.01 701.64 801.01 701.64 864.86 678.36 864.86 678.36 882.64 783.58 882.64 783.58 864.86 769.92 864.86 769.92 801.01"/><polygon points="845.81 824.84 888.95 801.01 923.24 801.01 923.24 783.1 810.89 783.1 810.89 801.01 838.82 801.01 781.41 832.87 830.6 864.86 810.89 864.86 810.89 882.64 923.24 882.64 923.24 864.86 907.73 864.86 845.81 824.84"/></g></g></svg></span><svg class="lck lckm" viewBox="471.48 666.34 451.77 220.9" preserveAspectRatio="xMinYMax meet" fill="currentColor" role="img" aria-label="Only Kustom Motorcycles"><g><path d="M495.93,719.21c-15.74,0-20.27-4.73-20.27-25.91s3.62-26.95,20.27-26.95,20.27,6.76,20.27,26.95-4.53,25.91-20.27,25.91ZM495.93,675.54c-5.92,0-5.92,4.46-5.92,17.83,0,11.7,0,16.65,5.92,16.65s5.92-4.81,5.92-16.72c0-13.37,0-17.76-5.92-17.76Z"/><path d="M540.71,717.96l-8.43-40.47v40.47h-11.35v-50.35h20.55l8.43,40.46v-40.46h11.35v50.35h-20.55Z"/><path d="M567.95,717.96v-50.35h14.35v41.09h15.46v9.26h-29.81Z"/><path d="M618.8,702.7v15.25h-14.35v-15.25l-14.21-35.1h15.04l6.34,22.36,7.31-22.36h14.63l-14.77,35.1Z"/><path d="M653.27,717.96v-50.35h14.35v50.35h-14.35ZM678.35,717.96l-10.66-27.65,9.61-22.7h16.02l-11.49,22.15,12.75,28.21h-16.23Z"/><path d="M716.59,719.21c-13.37,0-20.2-5.01-20.2-18.18v-33.43h14.35v33.71c0,5.85,1.39,8.71,5.85,8.71,4.88,0,5.85-3.21,5.85-8.71v-33.71h14v33.29c0,14.35-7.1,18.32-19.85,18.32Z"/><path d="M759.15,719.21c-11.7,0-18.67-3.34-18.67-16.78v-1.05h14v1.39c0,5.15,1.39,7.24,4.88,7.24,2.71,0,4.39-1.81,4.39-4.04,0-3.48-3-5.92-7.1-7.94l-4.53-2.23c-5.92-2.93-10.93-6.13-10.93-14.56,0-11.7,8.85-14.9,19.01-14.9,11.21,0,17.14,3.83,17.14,14.9v1.12h-13.86v-1.32c0-2.72-.21-5.5-3.9-5.5-2.44,0-4.04,1.12-4.04,3.48s2.23,4.53,5.36,6.13l4.25,2.23c10.73,5.64,13.02,8.71,13.02,16.99,0,11.7-9.4,14.83-19.01,14.83Z"/><path d="M803.1,676.79v41.16h-14.35v-41.16h-10.59v-9.19h35.52v9.19h-10.59Z"/><path d="M833.6,719.21c-15.74,0-20.27-4.73-20.27-25.91s3.62-26.95,20.27-26.95,20.27,6.76,20.27,26.95-4.53,25.91-20.27,25.91ZM833.6,675.54c-5.92,0-5.92,4.46-5.92,17.83,0,11.7,0,16.65,5.92,16.65s5.92-4.81,5.92-16.72c0-13.37,0-17.76-5.92-17.76Z"/><path d="M901.58,717.96v-41.09l-7.59,41.09h-15.88l-7.59-41.51v41.51h-11.91v-50.35h22.5l5.15,34.61,5.64-34.61h22.57v50.35h-12.88Z"/><path d="M514.45,773.85v-41.09l-7.59,41.09h-15.88l-7.59-41.51v41.51h-11.91v-50.35h22.5l5.15,34.61,5.64-34.61h22.57v50.35h-12.88Z"/><path d="M552.35,775.1c-15.74,0-20.27-4.73-20.27-25.91s3.62-26.95,20.27-26.95,20.27,6.76,20.27,26.95-4.53,25.91-20.27,25.91ZM552.35,731.43c-5.92,0-5.92,4.46-5.92,17.83,0,11.7,0,16.65,5.92,16.65s5.92-4.81,5.92-16.72c0-13.37,0-17.76-5.92-17.76Z"/><path d="M597.2,732.69v41.16h-14.35v-41.16h-10.59v-9.19h35.52v9.19h-10.59Z"/><path d="M627.71,775.1c-15.74,0-20.27-4.73-20.27-25.91s3.62-26.95,20.27-26.95,20.27,6.76,20.27,26.95-4.53,25.91-20.27,25.91ZM627.71,731.43c-5.92,0-5.92,4.46-5.92,17.83,0,11.7,0,16.65,5.92,16.65s5.92-4.81,5.92-16.72c0-13.37,0-17.76-5.92-17.76Z"/><path d="M677.37,773.85c-.35-2.3-.49-3.83-.49-6.55,0-10.52-.21-13.09-6.62-13.09h-3.2v19.64h-14.35v-50.35h21.17c9.19,0,17.48,1.46,17.48,13.58,0,6.96-2.09,11.28-9.26,12.67,7.03.76,9.05,3.27,9.05,11.28.07,8.43.07,9.26.97,12.81h-14.76ZM670.61,732.55h-3.97v13.23h4.18c4.53,0,6.48-2.51,6.48-6.27,0-5.57-2.51-6.96-6.69-6.96Z"/><path d="M715.19,775.1c-15.39,0-19.92-4.87-19.92-25.28,0-17.27,1.25-27.58,19.43-27.58,10.93,0,19.57,1.88,19.57,16.23v2.02h-14.14v-1.53c0-4.04-.35-7.52-5.09-7.52-5.36,0-5.43,6.34-5.43,16.37,0,13.44.42,18.11,5.57,18.11s5.15-4.04,5.15-9.19v-1.39h14.35v1.53c0,13.86-5.71,18.25-19.5,18.25Z"/><path d="M762,758.6v15.25h-14.35v-15.25l-14.21-35.1h15.04l6.34,22.36,7.31-22.36h14.63l-14.77,35.1Z"/><path d="M796.55,775.1c-15.39,0-19.92-4.87-19.92-25.28,0-17.27,1.25-27.58,19.43-27.58,10.93,0,19.57,1.88,19.57,16.23v2.02h-14.14v-1.53c0-4.04-.35-7.52-5.09-7.52-5.36,0-5.43,6.34-5.43,16.37,0,13.44.42,18.11,5.57,18.11s5.15-4.04,5.15-9.19v-1.39h14.35v1.53c0,13.86-5.71,18.25-19.5,18.25Z"/><path d="M819.67,773.85v-50.35h14.35v41.09h15.46v9.26h-29.81Z"/><path d="M852.69,773.85v-50.35h31.34v9.05h-16.99v11.49h14.76v8.57h-14.76v12.19h16.99v9.05h-31.34Z"/><path d="M904.23,775.1c-11.7,0-18.67-3.34-18.67-16.78v-1.05h14v1.39c0,5.15,1.39,7.24,4.88,7.24,2.71,0,4.39-1.81,4.39-4.04,0-3.48-3-5.92-7.1-7.94l-4.53-2.23c-5.92-2.93-10.93-6.13-10.93-14.56,0-11.7,8.85-14.9,19.01-14.9,11.21,0,17.14,3.83,17.14,14.9v1.12h-13.86v-1.32c0-2.72-.21-5.5-3.9-5.5-2.44,0-4.04,1.12-4.04,3.48s2.23,4.53,5.36,6.13l4.25,2.23c10.73,5.64,13.02,8.71,13.02,16.99,0,11.7-9.4,14.83-19.01,14.83Z"/></g><g><path d="M571.42,778.49c-61.3,0-99.94,11.98-99.94,31.2v46.48c0,19.09,38.64,31.07,99.94,31.07s100.09-11.98,100.09-31.07v-46.48c0-19.22-38.64-31.2-100.09-31.2ZM603.23,854.46c0,11.32-13.19,19.22-31.81,19.22s-31.66-7.9-31.66-19.22v-43.19c0-11.32,13.19-19.22,31.66-19.22s31.81,7.9,31.81,19.22v43.19Z"/><g><polygon points="769.92 801.01 783.58 801.01 783.58 783.1 678.36 783.1 678.36 801.01 701.64 801.01 701.64 864.86 678.36 864.86 678.36 882.64 783.58 882.64 783.58 864.86 769.92 864.86 769.92 801.01"/><polygon points="845.81 824.84 888.95 801.01 923.24 801.01 923.24 783.1 810.89 783.1 810.89 801.01 838.82 801.01 781.41 832.87 830.6 864.86 810.89 864.86 810.89 882.64 923.24 882.64 923.24 864.86 907.73 864.86 845.81 824.84"/></g></g></svg></p></div>`;

/* area personale (/account) e pannello del proprietario (/admin): dati letti dal server */
let ME=null,AD=null,AF='tutti';
const DT=s=>{const x=new Date(s.replace(' ','T'));return String(x.getDate()).padStart(2,'0')+'/'+String(x.getMonth()+1).padStart(2,'0')};
const GG=s=>Math.ceil((new Date(s.replace(' ','T'))-new Date())/864e5);
const SPK=v=>{const mx=Math.max(1,...v);return `<svg class="spk" viewBox="0 0 140 32" preserveAspectRatio="none" role="img" aria-label="Visite negli ultimi 14 giorni"><g>${v.map((x,i)=>`<rect x="${i*10+1}" y="${32-x/mx*32}" width="8" height="${x/mx*32}"/>`).join('')}</g></svg>`};
const STA=a=>{if(a.stato=='scaduto')return['Scaduto',a.scade?`Scaduto il ${DT(a.scade)}`:'','x'];if(a.stato=='sospeso')return['Sospeso','Contattaci per sapere perché.','x'];
if(!a.scade)return['Online','Senza scadenza','o'];const g=GG(a.scade);return g<=3?[g<=1?'Scade domani':`Scade tra ${g} giorni`,`Scade il ${DT(a.scade)}`,'w']:['Online',`Scade il ${DT(a.scade)}`,'o']};
const rnw=a=>`<div class="rnw" hidden><p class="mo">Rinnova per</p><div class="opts2">${[21,35].map((d,i)=>`<label class="opt"><input type="radio" name="r${a.n}" value="${d}"${i?'':' checked'}> ${OK.tariffe[d].etichetta}<span class="v">${OK.tariffe[d].euro}</span></label>`).join('')}</div><button type="button" class="btn b1" data-act="pay">Continua al pagamento ${ARR}</button><p class="gr rmsg" aria-live="polite"></p></div>`;
function arow(a){const img=`<img src="${COV(a)}" alt="" loading="lazy">`;
if(['in_approvazione','in_pagamento','rifiutato'].includes(a.stato)){const T={in_approvazione:['In approvazione','Di solito entro 24 ore.',a.pag?`${a.pag.importo}`:'',"Bloccato sulla carta, non addebitato. Lo addebitiamo quando l'annuncio va online."],
in_pagamento:['Da pagare','Il pagamento non è stato completato.','','Paga per inviarci l\'annuncio: prima lo blocchiamo sulla carta, lo addebitiamo solo quando lo approviamo.'],
rifiutato:['Non approvato',a.motivo?`Motivo: ${esc(a.motivo)}`:'Ti abbiamo scritto per email.','','Non ti abbiamo addebitato nulla. Correggi l\'annuncio e invialo di nuovo.']}[a.stato];
return `<div class="arow" data-n="${a.n}"><span class="aim">${img}</span><div class="ainf"><p class="no">Annuncio n. ${pad(a.n)}</p><h3>${esc(a.mod)}</h3><p class="pz">${eur(a.p)}</p><p class="gr">${esc(a.reg)}</p></div><div class="ast"><p class="mo">Stato</p><p class="sv s-${a.stato=='rifiutato'?'x':'w'}">${T[0]}</p><p class="gr">${T[1]}</p></div><div class="avi"><p class="mo">Pagamento</p>${T[2]?`<p class="sv">${T[2]}</p>`:''}<p class="gr">${T[3]}</p></div><div class="aac"><a class="btn b3" href="/account/modifica/${pad(a.n)}">Modifica</a>${a.stato!='in_approvazione'?`<button type="button" class="btn b1" data-act="paga">${a.stato=='rifiutato'?'Invia di nuovo':'Completa il pagamento'}</button>`:''}</div><p class="gr rmsg" aria-live="polite"></p></div>`}
const [s,sd,k]=STA(a);const on=a.stato=='online';return `<div class="arow" data-n="${a.n}">
${on?`<a class="aim" href="${a.url}">${img}</a>`:`<span class="aim">${img}</span>`}
<div class="ainf"><p class="no">Annuncio n. ${pad(a.n)}</p><h3>${esc(a.mod)}</h3><p class="pz">${eur(a.p)}</p><p class="gr">${esc(a.reg)}${a.q?' · '+a.q:''}</p></div>
<div class="ast"><p class="mo">Stato</p><p class="sv s-${k}">${s}</p><p class="gr">${sd}</p></div>
<div class="avi"><p class="mo">Visite</p><p class="sv">${th(a.visite)}</p>${SPK(a.giorni)}<p class="gr">Ultimi 14 giorni. Numero mostrato ${a.telefono} volte.</p></div>
<div class="aac"><a class="btn b3" href="/account/modifica/${pad(a.n)}">Modifica</a>${a.stato!='sospeso'&&a.scade!==null?`<button type="button" class="btn ${k=='o'?'b3':'b1'}" data-act="rnw" aria-expanded="false">Rinnova</button>`:''}${on?`<a class="btn b3" href="${a.url}">Vedi</a>`:''}</div>
${rnw(a)}</div>`}
function account(){if(!OK.utente)return accedi();if(!ME)return attesa();
const L=ME.annunci,on=L.filter(a=>a.stato=='online').length,q=new URLSearchParams(location.search);
const msg=q.has('inviato')?'Annuncio inviato. Il pagamento è bloccato sulla carta: lo addebitiamo quando approviamo l\'annuncio, di solito entro 24 ore. Ti scriviamo per email.':q.has('rinnovato')?'Annuncio rinnovato. Ti abbiamo mandato la ricevuta per email.':q.has('annullato')?'Pagamento annullato: non ti abbiamo addebitato nulla. Puoi riprovare quando vuoi.':'';
return `<section class="hero"><div class="w g"><h1>I tuoi annunci</h1><div class="hl"><p class="lead">Ciao ${esc(ME.utente.nome.split(' ')[0])}, qui modifichi, rinnovi e controlli i tuoi annunci.<br>Le visite si aggiornano ogni giorno.</p></div></div></section>
<section class="apan"><div class="w">${msg?`<p class="notice" role="status">${msg}</p>`:''}<div class="prices kp"><div class="price"><p>Annunci online</p><p class="v">${on}</p><p class="gr">su ${L.length} pubblicati</p></div><div class="price"><p>Visite in 30 giorni</p><p class="v">${th(L.reduce((s,a)=>s+a.visite,0))}</p><p class="gr">Persone che hanno aperto i tuoi annunci.</p></div><div class="price"><p>Numero mostrato</p><p class="v">${L.reduce((s,a)=>s+a.telefono,0)}</p><p class="gr">Volte in cui qualcuno ha chiesto il tuo numero.</p></div></div>
<div class="alist">${L.map(arow).join('')||'<p class="notice">Non hai ancora annunci.</p>'}</div>
<div class="afoot"><a class="btn b1" href="/pubblica">Pubblica un nuovo annuncio ${ARR}</a><button type="button" class="btn b3" data-act="out">Esci</button></div></div></section>`}
function editf(m,back,adm){
return `<form class="pf2" id="ef" novalidate data-n="${m.n}">${fmoto(m,'e')}<div class="fld"><label for="etelefono">Telefono</label><input type="tel" id="etelefono" name="telefono" value="${esc(m.tel||'')}" placeholder=" "><p class="hint">Chi è interessato ti chiama a questo numero.</p><p class="err" id="etelefono-e" hidden></p></div>${adm?`<div class="fld"><label for="evenditore">Venditore</label><input type="text" id="evenditore" name="venditore" value="${esc(m.ven||'')}" placeholder=" "><p class="hint">Il nome che compare nella scheda.</p></div>`:''}
${fotoBox('e')}
<div class="fa"><button class="btn b1" type="submit">Salva le modifiche ${ARR}</button><a class="btn b3" href="${back}">${BACK} Annulla</a></div><p class="emsg" aria-live="polite"></p></form>`}
function modifica(m,adm){if(!m)return nf();return `<section class="hero"><div class="w g"><h1>Modifica annuncio</h1><div class="hl"><p class="lead">Annuncio n. ${pad(m.n)}, ${esc(m.mod)}.<br>Le modifiche sono online appena salvi.</p></div></div></section><section class="apan"><div class="w">${editf(m,adm?'/admin':'/account',adm)}</div></section>`}

const atabs=c=>`<ul class="wsteps atabs">${[['admin/approva','Da approvare',AD.pen.length],['admin','Annunci',AD.annunci.length],['admin/nuovo','Nuovo annuncio',''],['admin/segnalazioni','Segnalazioni',AD.seg.length]].map(([h,t,n])=>`<li class="${h==c?'on':''}"><a href="/${h}" ${h==c?'aria-current="page"':''}><span class="n">${t}</span>${n!==''?` <span class="gr">${n}</span>`:''}</a></li>`).join('')}</ul>`;
function ahero(){return `<section class="hero"><div class="w g"><h1>Pannello</h1><div class="hl"><p class="lead">Gestisci gli annunci, pubblicane di nuovi e controlla le segnalazioni.<br>Questa area la vede solo chi gestisce OnlyKustom.</p></div></div></section>`}
function alogin(){return `<section class="hero"><div class="w g"><h1>Area riservata</h1><div class="hl"><p class="lead">Accesso per chi gestisce OnlyKustom.<br>Gli utenti entrano da Accedi.</p></div></div></section><section class="apan"><div class="w"><form class="pf2" id="lf" novalidate><div class="fld"><label for="lemail">Email</label><input type="email" id="lemail" autocomplete="username"><p class="err" id="lemail-e" hidden></p></div><div class="fld"><label for="lpassword">Password</label><input type="password" id="lpassword" autocomplete="current-password"><p class="err" id="lpassword-e" hidden></p></div><div class="fa"><button class="btn b1" type="submit">Entra ${ARR}</button></div></form></div></section>`}
const isA=()=>OK.utente&&OK.utente.ruolo=='admin';
const ast=s=>({online:'Online',sospeso:'Sospeso',scaduto:'Scaduto'}[s]);
function admin(){if(!isA())return alogin();if(!AD)return attesa();
const L=AD.annunci,on=L.filter(m=>m.stato=='online').length,R=AF=='tutti'?L:AF=='scad'?L.filter(m=>m.in_scadenza):L.filter(m=>m.stato==AF);
return ahero()+`<section class="apan"><div class="w"><div class="prices kp k4"><div class="price"><p>Da approvare</p><p class="v">${AD.pen.length}</p><p class="gr"><a href="/admin/approva">Vedi gli annunci</a></p></div><div class="price"><p>Annunci online</p><p class="v">${on}</p><p class="gr">${L.filter(m=>m.stato=='sospeso').length} sospesi</p></div><div class="price"><p>Incassi del mese</p><p class="v">${AD.incassi}</p><p class="gr">${AD.pagati} pagamenti addebitati.</p></div><div class="price"><p>Visite del mese</p><p class="v">${th(AD.visite)}</p><p class="gr">Su tutti gli annunci.</p></div></div>
${atabs('admin')}
<div class="afl" role="group" aria-label="Filtra per stato">${[['tutti','Tutti'],['online','Online'],['scad','In scadenza'],['sospeso','Sospesi']].map(([k,t])=>`<button type="button" data-af="${k}" aria-pressed="${AF==k}">${t}</button>`).join('')}</div>
<div class="atab"><div class="trow th"><span>N.</span><span>Moto</span><span>Venditore</span><span>Prezzo</span><span>Stato</span><span>Visite</span><span>Azioni</span></div>
${R.map(m=>`<div class="trow" data-n="${m.n}"><span class="mo">${pad(m.n)}</span><a class="tm" href="${m.url}">${esc(m.mod)} ${m.anno?`<span class="gr">${m.anno}</span>`:''}</a><span>${esc(m.ven)}</span><span>${eur(m.p)}</span><span class="s-${m.stato=='online'?(m.in_scadenza?'scad':'on'):'sosp'}">${m.in_scadenza?'In scadenza':ast(m.stato)}</span><span>${th(m.visite)}</span><span class="tac"><a class="tl" href="/admin/modifica/${pad(m.n)}">Modifica</a>${m.stato=='scaduto'?'':`<button type="button" class="tl" data-act="${m.stato=='sospeso'?'riattiva':'sospendi'}">${m.stato=='sospeso'?'Riattiva':'Sospendi'}</button>`}<button type="button" class="tl" data-act="elimina">Elimina</button></span></div>`).join('')||'<p class="notice">Nessun annuncio in questo stato.</p>'}</div>
<p class="gr amsg" aria-live="polite"></p><div class="afoot"><button type="button" class="btn b3" data-act="out">Esci</button></div></div></section>`}
function anuovo(){if(!isA())return alogin();if(!AD)return attesa();
return ahero()+`<section class="apan"><div class="w">${atabs('admin/nuovo')}<form class="pf2" id="nf2" novalidate>${fmoto(null,'n')}<div class="fld"><label for="ntelefono">Telefono</label><input type="tel" id="ntelefono" name="telefono" placeholder=" "><p class="hint">Il numero che vedono gli interessati.</p><p class="err" id="ntelefono-e" hidden></p></div><div class="fld"><label for="nvenditore">Venditore</label><input type="text" id="nvenditore" name="venditore" value="OnlyKustom" placeholder=" "><p class="hint">Lascia OnlyKustom se la moto è tua.</p></div>
${fotoBox('n')}
<div class="rw"><p class="rl">Durata</p><div class="opts2 o3 rv"><label class="opt"><input type="radio" name="durata" value="21" checked>3 settimane</label><label class="opt"><input type="radio" name="durata" value="35">5 settimane</label><label class="opt"><input type="radio" name="durata" value="nessuna">Senza scadenza</label></div><p class="hint">Gli annunci caricati da qui non si pagano e vanno online subito.</p></div>
<div class="fa"><button class="btn b1" type="submit">Pubblica l'annuncio ${ARR}</button></div><p class="emsg" aria-live="polite"></p></form></div></section>`}
function aapprova(){if(!isA())return alogin();if(!AD)return attesa();
return ahero()+`<section class="apan"><div class="w">${atabs('admin/approva')}<div class="atab">${AD.pen.map(p=>`<div class="prow" data-n="${p.n}"><img src="${COV(p)}" alt=""><div><p class="no">Annuncio n. ${pad(p.n)}</p><h3>${esc(p.mod)}</h3><p class="pz">${eur(p.p)}</p><p class="gr">${[p.anno,p.km!=null?km(p.km):null,p.prov,p.reg].filter(Boolean).map(esc).join(' · ')}</p><p class="gr"><button type="button" class="tl" data-act="vedi" aria-expanded="false">Vedi descrizione e foto</button></p><div class="pdet" hidden><p class="desc">${esc(p.d||'').replace(/\n/g,'<br>')}</p><div class="eph">${p.gal.map(g=>`<a href="${PH(g)}" target="_blank"><img src="${PHS(g)}" alt="" loading="lazy"></a>`).join('')}</div></div></div><div><p class="mo">Inviato</p><p>${p.inviato}, da ${esc(p.chi)}</p><p>Telefono ${esc(p.tel)}</p><p class="mo" style="margin-top:12px">Pagamento</p><p>${p.imp} per ${p.dur}</p><p class="gr">Bloccato sulla carta. Si annulla da solo tra ${p.hold} giorni se non approvi.</p></div><div class="pac"><button type="button" class="btn b1" data-act="approva">Approva e addebita ${p.imp}</button><button type="button" class="btn b3" data-act="rifiuta">Rifiuta</button><div class="fld rif" hidden><label for="mot${p.n}">Motivo del rifiuto</label><input type="text" id="mot${p.n}" placeholder=" "><p class="hint">Arriva a chi vende per email.</p></div><p class="gr pmsg2" aria-live="polite"></p></div></div>`).join('')||'<p class="notice">Nessun annuncio da approvare.</p>'}</div><p class="gr anote">Per ogni nuovo annuncio ti arriva un'email con il link a questa pagina.</p></div></section>`}
function asegn(){if(!isA())return alogin();if(!AD)return attesa();
return ahero()+`<section class="apan"><div class="w">${atabs('admin/segnalazioni')}<div class="atab">${AD.seg.map(s=>`<div class="srow" data-n="${s.n}" data-s="${s.id}"><p class="mo">${s.d}</p><div><p class="no">Annuncio n. ${pad(s.n)}</p><h3>${esc(s.mod)}</h3></div><div><p>${esc(s.mot)}</p><p class="gr">Da ${esc(s.da)}</p></div><span class="tac"><a class="tl" href="${s.url}">Vedi</a><button type="button" class="tl" data-act="sospendi2">${s.stato=='sospeso'?'Sospeso':'Sospendi'}</button><button type="button" class="tl" data-act="archivia">Archivia</button></span></div>`).join('')||'<p class="notice">Nessuna segnalazione aperta.</p>'}</div></div></section>`}

const main=document.getElementById('main'),mbar=document.getElementById('mbar');
const $=id=>document.getElementById(id);
const err=(id,msg)=>{const e=$(id+'-e'),f=$(id);if(!e)return;if(msg){e.textContent=msg;e.hidden=false;if(f){f.setAttribute('aria-invalid','true');f.setAttribute('aria-describedby',id+'-e')}}else{e.hidden=true;if(f)f.removeAttribute('aria-invalid')}};
const TT={'':'OnlyKustom: compra e vendi moto custom e Harley-Davidson tra privati',moto:'Moto custom e Harley-Davidson usate in vendita, OnlyKustom',vendi:'Vendi la tua moto, OnlyKustom',pubblica:'Pubblica il tuo annuncio, OnlyKustom',domande:'Domande frequenti, OnlyKustom',accedi:'Accedi, OnlyKustom',legale:'Note legali, OnlyKustom',account:'I tuoi annunci, OnlyKustom',password:'Nuova password, OnlyKustom',admin:'Pannello, OnlyKustom','admin/nuovo':'Nuovo annuncio, pannello OnlyKustom','admin/segnalazioni':'Segnalazioni, pannello OnlyKustom','admin/approva':'Da approvare, pannello OnlyKustom'};
const D0=document.querySelector('meta[name=description]').content;
async function carica(k){if(k=='me'){const j=await api('me');ME=j.ok&&j.utente?j:{utente:null,annunci:[]};if(!j.utente)OK.utente=null}else{const j=await api('admin/dati');AD=j.ok?j:{pen:[],annunci:[],seg:[],incassi:'0,00 €',pagati:0,visite:0}}}
const ricarica=async k=>{await carica(k);route(true)};
const vai=(u,sost)=>{history[sost?'replaceState':'pushState']({},'',u);route()};

/* link interni: niente ricarica della pagina (come nel prototipo) */
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||a.hasAttribute('download'))return;
const u=new URL(a.href,location.href);if(u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname.startsWith('/uploads/'))return;
if(u.pathname==location.pathname&&u.hash){return}
e.preventDefault();vai(u.pathname+u.search+u.hash)});
addEventListener('popstate',()=>route());

main.addEventListener('click',async e=>{const b=e.target.closest('[data-act],[data-af]');if(!b)return;const r=b.closest('[data-n]'),n=r&&+r.dataset.n,a=b.dataset.act;
if(b.dataset.af){AF=b.dataset.af;route(true);return}
if(a=='out'){const j=await api('esci');if(j.csrf)OK.csrf=j.csrf;OK.utente=null;ME=null;AD=null;vai(location.pathname.startsWith('/admin')?'/admin':'/accedi');return}
if(a=='rnw'){const p=r.querySelector('.rnw');p.hidden=!p.hidden;b.setAttribute('aria-expanded',!p.hidden);return}
if(a=='pay'||a=='paga'){const d=r.querySelector('input[type=radio]:checked');b.disabled=true;const j=await api(`annunci/${n}/${a=='pay'?'rinnova':'paga'}`,{durata:d?+d.value:null});if(j.ok){location.href=j.pagamento;return}b.disabled=false;r.querySelector('.rmsg').textContent=j.errore;return}
if(a=='vedi'){const d=r.querySelector('.pdet');d.hidden=!d.hidden;b.setAttribute('aria-expanded',!d.hidden);return}
const msg=t=>{const x=r&&r.querySelector('.pmsg2')||main.querySelector('.amsg');if(x)x.textContent=t};
if(a=='approva'){b.disabled=true;msg('Addebito in corso…');const j=await api(`admin/${n}/approva`);if(!j.ok){b.disabled=false;msg(j.errore);return}msg('Approvato: annuncio online e pagamento addebitato. A chi vende arriva un\'email di conferma.');r.querySelectorAll('.btn,.rif').forEach(x=>x.remove());AD=null;carica('admin');return}
if(a=='rifiuta'){const f=r.querySelector('.rif');if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Conferma il rifiuto';b.classList.add('s-x');f.hidden=false;f.querySelector('input').focus();msg('Il blocco sulla carta viene annullato: chi vende non paga nulla e riceve un\'email con il motivo.');return}
b.disabled=true;const j=await api(`admin/${n}/rifiuta`,{motivo:f.querySelector('input').value});if(!j.ok){b.disabled=false;msg(j.errore);return}msg('Rifiutato. Blocco annullato, nessun addebito.');r.querySelectorAll('.btn,.rif').forEach(x=>x.remove());AD=null;carica('admin');return}
if(a=='sospendi'||a=='riattiva'){const j=await api(`admin/${n}/${a}`);if(!j.ok){msg(j.errore);return}ricarica('admin');return}
if(a=='sospendi2'){const j=await api(`admin/${n}/sospendi`);if(j.ok)b.textContent='Sospeso';return}
if(a=='archivia'){const j=await api(`admin/segnalazioni/${r.dataset.s}/archivia`);if(j.ok){r.remove();AD.seg=AD.seg.filter(s=>s.id!=r.dataset.s)}return}
if(a=='elimina'){if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Conferma';b.classList.add('s-x');return}const j=await api(`admin/${n}/elimina`);if(!j.ok){msg(j.errore);return}await ricarica('admin');const x=main.querySelector('.amsg');if(x)x.textContent=`Annuncio n. ${pad(n)} eliminato.`}});

const invia=async(f,url,fd,pre,ok)=>{const b=f.querySelector('[type=submit]'),m=f.querySelector('.emsg');b.disabled=true;if(m)m.textContent='Salvataggio…';f.querySelectorAll('.err').forEach(x=>{x.hidden=true});
const j=await api(url,fd);b.disabled=false;if(!j.ok){if(m)m.textContent=j.errore;errori(pre,j.campi);return}if(m)m.textContent='';ok(j)};
main.addEventListener('submit',async e=>{const f=e.target;e.preventDefault();
if(f.id=='lf'){const j=await api('accedi',{email:$('lemail').value,password:$('lpassword').value,admin:1});if(!j.ok){errori('l',j.campi);if(!Object.keys(j.campi||{}).length)err('lemail',j.errore);return}OK.utente={ruolo:j.ruolo};await carica('admin');route(true);return}
if(f.id=='ef'){const g=f._foto,fd=new FormData(f);g.fd(fd);const adm=location.pathname.startsWith('/admin');
invia(f,(adm?'admin/':'annunci/')+f.dataset.n+(adm?'/modifica':'/modifica'),fd,'e',()=>{ME=null;AD=null;f.querySelector('.emsg').textContent='Modifiche salvate. Ricarica la pagina dell\'annuncio per vederle.'});return}
if(f.id=='nf2'){const fd=new FormData(f);f._foto.fd(fd);invia(f,'admin/nuovo',fd,'n',j=>{location.href=j.url});return}
if(f.id=='nwf'){invia(f,'password-nuova',{token:location.pathname.split('/')[2]||'',password:$('npassword').value},'n',()=>{location.href='/account'});return}
if(f.id=='repf'){const j=await api('segnala/'+f.closest('[data-n]')?.dataset.n,{motivo:$('rm').value,email:$('rx').value});if(!j.ok){errori('r',{motivo:j.campi&&j.campi.motivo,email:j.campi&&j.campi.email});if(!j.campi)$('info2').textContent=j.errore;return}f.hidden=true;$('rep').setAttribute('aria-expanded','false');$('info2').textContent='Segnalazione inviata. Rispondiamo entro 48 ore.'}});

function route(fermo){
const p=location.pathname.replace(/\/+$/,'')||'/',S=p.slice(1).split('/'),h0=S[0],PA=h0==='pubblica',h=PA?'vendi':h0;let html,key=h,m=null,me=null,tt=null;
if(h=='moto'&&S[1]){m=BYN[parseInt(S[1],10)];if(!m)key=''}
const R={'':home,moto,vendi,domande,accedi,legale,account,password,admin};
const AR={'':admin,approva:aapprova,nuovo:anuovo,segnalazioni:asegn};
if(h=='account'&&OK.utente&&!ME){carica('me').then(()=>route(true))}
if(h=='admin'&&isA()&&!AD){carica('admin').then(()=>route(true))}
if(h=='moto'&&S[1])html=m?annuncio(m):nf();
else if(h=='account'&&S[1]=='modifica'){if(!OK.utente)html=accedi();else if(!ME)html=attesa();else{me=ME.annunci.find(a=>a.n==+S[2]);html=modifica(me,false)};tt='Modifica annuncio, OnlyKustom'}
else if(h=='admin'&&S[1]=='modifica'){if(!isA())html=alogin();else if(!AD)html=attesa();else{me=AD.annunci.find(a=>a.n==+S[2])||AD.pen.find(a=>a.n==+S[2]);html=modifica(me,true)};tt='Modifica annuncio, OnlyKustom'}
else if(h=='admin'){const f=AR[S[1]||''];html=f?f():nf();if(!f)key='';else tt=TT[S[1]?'admin/'+S[1]:'admin']}
else if(h=='password'&&S[1])html=password();
else if(R[h]&&!S[1])html=R[h]();
else{html=nf();key=''}
if(h=='account'||h=='password')key='accedi';
const LG=!!OK.utente&&OK.utente.ruolo!='admin';document.querySelectorAll('header a[href="/accedi"],header a[href="/account"],#mmenu a[href="/accedi"],#mmenu a[href="/account"]').forEach(a=>{a.href=LG?'/account':'/accedi';a.textContent=LG?'Account':'Accedi';if(a.dataset.nav)a.dataset.nav='accedi'});
main.innerHTML=html;
$('mdesc').content=m?`${m.mod}, ${eur(m.p)}, ${m.reg}. Moto custom in vendita su OnlyKustom.`:D0;
document.title=tt||(m?`${m.mod} in vendita, OnlyKustom`:key===''&&h!==''?'Pagina non trovata, OnlyKustom':(TT[PA?'pubblica':h]||TT['']));
document.querySelectorAll('[data-nav]').forEach(a=>a.dataset.nav==key?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
if(m){mbar.hidden=false;document.body.classList.add('has-mbar');mbar.innerHTML=`<a class="btn b1" id="mtel" href="#">Mostra il numero</a><button type="button" class="btn b3 ig" data-ig>Storie Instagram</button>`}else{mbar.hidden=true;document.body.classList.remove('has-mbar')}
if(!fermo){if(location.hash&&$(location.hash.slice(1)))$(location.hash.slice(1)).scrollIntoView();else window.scrollTo(0,0);const h1=main.querySelector('h1');if(h1){h1.tabIndex=-1;h1.focus({preventScroll:true})}}
if(PA&&$('modulo')&&!fermo){$('modulo').scrollIntoView();const t=$('wt');t.tabIndex=-1;t.focus({preventScroll:true})}
bind(m,me)}

function bind(m,me){
const cw=$('catw');if(cw){cw.onchange=e=>{const x=e.target.closest('select[data-k]');if(!x)return;S[x.dataset.k]=+x.value;cw.innerHTML=catalogo();csAll(cw);($('f-'+x.dataset.k+'-b')||$('f-'+x.dataset.k)).focus()};cw.oninput=e=>{if(e.target.id!='f-q')return;S.q=e.target.value;const c=e.target.selectionStart;cw.innerHTML=catalogo();const q=$('f-q');q.focus();q.setSelectionRange(c,c)};cw.onclick=e=>{const fo=e.target.closest('[data-fo]'),fc=e.target.closest('[data-fc]');
if(fo||fc){FO=fo?!FO:false;const p=$('fpan'),b=cw.querySelector('.fbtn');p.hidden=!FO;b.setAttribute('aria-expanded',FO);if(fc){b.focus();const c=cw.querySelector('.cards,.notice');if(c)c.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}else if(FO){const f=p.querySelector('.csb');if(f)f.focus()}return}
if(!e.target.closest('[data-reset]'))return;Object.assign(S,{...S0,ord:S.ord});cw.innerHTML=catalogo();$('f-q').focus()}}
if(m){const gal=m.gal||[];let k=0;
const set=j=>{k=(j+gal.length)%gal.length;$('gm').src=PH(gal[k]);$('gm').alt=`${m.mod}, foto ${k+1} di ${gal.length}`;if($('gc'))$('gc').textContent=`Foto ${k+1} di ${gal.length}`;main.querySelectorAll('[data-g]').forEach(b=>+b.dataset.g==k?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))};
main.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>set(k+ +b.dataset.s));
main.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>set(+b.dataset.g));
api('visita/'+m.n);
/* il numero non è nella pagina: arriva dal server al clic (i programmi che raccolgono numeri non lo leggono) */
const showTel=async e=>{const a=e.currentTarget;if(a.dataset.on)return;e.preventDefault();const j=await api('telefono/'+m.n);if(!j.ok){$('info2').textContent=j.errore;return}
[$('tel'),$('mtel')].forEach(x=>{if(!x)return;x.dataset.on=1;x.href='tel:'+j.tel.replace(/[^\d+]/g,'');x.textContent='Chiama '+j.tel})};
if($('tel'))$('tel').onclick=showTel;if($('mtel'))$('mtel').onclick=showTel;
document.querySelectorAll('[data-ig]').forEach(b=>b.onclick=()=>igShare(m));igMake(m);
$('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+m.url);$('info2').textContent='Link copiato.'}catch(e){$('info2').textContent='Copia il link dalla barra degli indirizzi.'}};
$('rep').onclick=()=>{const f=$('repf');f.hidden=!f.hidden;$('rep').setAttribute('aria-expanded',!f.hidden);$('info2').textContent='';if(!f.hidden)$('rm').focus()};
$('repf').dataset.n=m.n}
const pf=$('pf');
if(pf){let w=0;const ws=[...pf.querySelectorAll('.ws')],U=OK.utente,fo=gestFoto('v',[]);
if(U)(ME?Promise.resolve():carica('me')).then(()=>{if(ME&&ME.utente&&ME.utente.telefono&&!$('vtelefono').value)$('vtelefono').value=ME.utente.telefono});
const show=()=>{ws.forEach((f,i)=>f.hidden=i!=w);document.querySelectorAll('.wsteps li').forEach((l,i)=>{l.classList.toggle('on',i==w);l.classList.toggle('done',i<w);if(i==w)l.setAttribute('aria-current','step');else l.removeAttribute('aria-current')});$('wback').hidden=!w;$('wnext').innerHTML=w==2?'Continua al pagamento':'Continua '+ARR;$('pmsg').textContent='';$('modulo').scrollIntoView();$('wt').tabIndex=-1;$('wt').focus({preventScroll:true})};
const passo={nome:0,email:0,password:0,condizioni:0,titolo:1,prezzo:1,marca:1,modello:1,anno:1,cilindrata:1,km:1,stile:1,provincia:1,regione:1,foto:1,durata:2,telefono:2};
$('wback').onclick=()=>{w--;show()};
pf.onsubmit=async e=>{e.preventDefault();
if(w==0&&!U){const n=$('vnome').value.trim(),em=$('vemail').value.trim(),a=/^\S+@\S+\.\S+$/.test(em),p=$('vpassword').value.length>=8,c=$('vcondizioni').checked;err('vnome',n?'':'Scrivi nome e cognome.');err('vemail',a?'':'Scrivi un indirizzo email valido.');err('vpassword',p?'':'Servono almeno 8 caratteri.');err('vcondizioni',c?'':'Accetta le condizioni per continuare.');if(!n){$('vnome').focus();return}if(!a){$('vemail').focus();return}if(!p){$('vpassword').focus();return}if(!c)return;
const j=await api('controlla-email',{email:em});if(j.ok&&j.esiste){err('vemail','Esiste già un account con questa email: accedi.');$('vemail').focus();return}}
if(w==1){const a=$('vtitolo').value.trim(),b=$('vprezzo').value.replace(/\D/g,''),r=$('vregione').value,f=fo.n();err('vtitolo',a?'':'Scrivi il titolo.');err('vprezzo',b?'':'Scrivi il prezzo che chiedi.');err('vregione',r?'':'Scegli la regione.');err('vfoto',f?'':'Aggiungi almeno una foto.');if(!a){$('vtitolo').focus();return}if(!b){$('vprezzo').focus();return}if(!r){($('vregione-b')||$('vregione')).focus();return}if(!f)return}
if(w==2){const t=$('vtelefono').value.replace(/\D/g,'').length>=9;err('vtelefono',t?'':'Scrivi il numero a cui chiamarti.');if(!t){$('vtelefono').focus();return}}
if(w<2){w++;show();return}
const fd=new FormData(pf);if(!U){fd.append('nome',$('vnome').value);fd.append('email',$('vemail').value);fd.append('password',$('vpassword').value);fd.append('condizioni',$('vcondizioni').checked?'1':'')}fo.fd(fd);
$('wnext').disabled=true;$('pmsg').textContent='Invio dell\'annuncio e delle foto…';
const j=await api('annunci',fd);
if(j.ok){$('pmsg').textContent='Ti portiamo alla pagina di pagamento sicura di Stripe.';location.href=j.pagamento;return}
$('wnext').disabled=false;$('pmsg').textContent=j.errore;
const c=j.campi||{},ks=Object.keys(c);if(ks.length){w=Math.min(...ks.map(k=>passo[k]??2));show();errori('v',c)}}}
const af=$('af');if(af){af.onsubmit=async e=>{e.preventDefault();const em=$('aemail').value.trim(),a=/^\S+@\S+\.\S+$/.test(em);err('aemail',a?'':'Scrivi un indirizzo email valido.');if(!a){$('aemail').focus();return}
const j=await api('accedi',{email:em,password:$('apassword').value});if(!j.ok){if(!errori('a',j.campi))$('amsg').textContent=j.errore;return}
OK.utente={ruolo:j.ruolo};ME=null;const t=new URLSearchParams(location.search).get('torna');vai(t=='pubblica'?'/pubblica':j.ruolo=='admin'?'/admin':'/account')};
$('pwd').onclick=async()=>{const em=$('aemail').value.trim();if(!/^\S+@\S+\.\S+$/.test(em)){err('aemail','Scrivi qui la tua email, poi premi di nuovo “Password dimenticata?”.');$('aemail').focus();return}
const j=await api('password-dimenticata',{email:em});$('amsg').textContent=j.ok?'Se l\'email è registrata, ti abbiamo mandato un link per scegliere una nuova password. Vale un\'ora.':j.errore}}
const ef=$('ef');if(ef&&me)ef._foto=gestFoto('e',me.gal);
const nf2=$('nf2');if(nf2)nf2._foto=gestFoto('n',[]);
}

route();
}

;(()=>{const m=document.getElementById('mmenu'),b=document.querySelector('header .mbtn');if(!m||!b)return;
m.querySelector('.mlogo').innerHTML=document.querySelector('.logo svg').outerHTML;
const open=()=>{m.hidden=false;b.setAttribute('aria-expanded','true');document.body.style.overflow='hidden';const k='/'+(location.pathname.split('/')[1]||'');m.querySelectorAll('nav a').forEach(a=>a.getAttribute('href')==k?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));m.querySelector('nav a').focus()};
const close=(f)=>{m.hidden=true;b.setAttribute('aria-expanded','false');document.body.style.overflow='';if(f)b.focus()};
b.onclick=open;m.querySelector('.mx').onclick=()=>close(true);
m.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>close(false)));
addEventListener('keydown',e=>{if(e.key==='Escape'&&!m.hidden)close(true)});})();

/* menu a tendina con l'estetica del sito: il select nativo resta nascosto e sincronizzato */
window.csAll=root=>{(root||document).querySelectorAll('select:not([data-cs])').forEach(sel=>{
sel.dataset.cs=1;const w=document.createElement('div');w.className='csel';sel.parentNode.insertBefore(w,sel);w.appendChild(sel);
sel.tabIndex=-1;sel.setAttribute('aria-hidden','true');
const id=sel.id||('cs'+Math.random().toString(36).slice(2));const lab=sel.id?document.querySelector('label[for="'+sel.id+'"]'):null;
const b=document.createElement('button');b.type='button';b.className='csb';b.id=id+'-b';b.setAttribute('aria-haspopup','listbox');b.setAttribute('aria-expanded','false');
if(lab){lab.id=lab.id||id+'-l';lab.htmlFor=b.id;b.setAttribute('aria-labelledby',lab.id+' '+b.id)}
const ul=document.createElement('ul');ul.className='csl';ul.setAttribute('role','listbox');ul.hidden=true;if(lab)ul.setAttribute('aria-labelledby',lab.id);
[...sel.options].forEach((o,i)=>{const li=document.createElement('li');li.setAttribute('role','option');li.tabIndex=-1;li.textContent=o.textContent;li.dataset.i=i;if(o.disabled)li.setAttribute('aria-disabled','true');ul.appendChild(li)});
const sync=()=>{const o=sel.options[sel.selectedIndex];b.textContent=o?o.textContent:'';[...ul.children].forEach((li,i)=>li.setAttribute('aria-selected',i==sel.selectedIndex))};
const items=()=>[...ul.children].filter(li=>!li.hasAttribute('aria-disabled'));
const close=f=>{ul.hidden=true;b.setAttribute('aria-expanded','false');w.classList.remove('on');if(f)b.focus()};
const open=()=>{document.querySelectorAll('.csel.on').forEach(x=>{if(x!==w&&x._close)x._close()});ul.hidden=false;b.setAttribute('aria-expanded','true');w.classList.add('on');(ul.children[sel.selectedIndex]||items()[0]).focus()};
w._close=()=>close(false);
const pick=li=>{if(!li||li.hasAttribute('aria-disabled'))return;sel.selectedIndex=+li.dataset.i;sync();close(true);sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}))};
b.onclick=()=>{if(ul.hidden)open();else close(true)};
b.onkeydown=e=>{if(e.key=='ArrowDown'||e.key=='ArrowUp'){e.preventDefault();open()}};
ul.onclick=e=>pick(e.target.closest('li'));
ul.onkeydown=e=>{const it=items(),k=it.indexOf(document.activeElement);
if(e.key=='ArrowDown'){e.preventDefault();(it[k+1]||it[k]||it[0]).focus()}else if(e.key=='ArrowUp'){e.preventDefault();(it[k-1]||it[0]).focus()}
else if(e.key=='Home'){e.preventDefault();it[0].focus()}else if(e.key=='End'){e.preventDefault();it[it.length-1].focus()}
else if(e.key=='Enter'||e.key==' '){e.preventDefault();pick(document.activeElement)}else if(e.key=='Escape'){e.preventDefault();close(true)}else if(e.key=='Tab'){close(false)}};
w.insertBefore(b,sel);w.appendChild(ul);sync();sel.addEventListener('change',sync)})};
document.addEventListener('click',e=>{document.querySelectorAll('.csel.on').forEach(w=>{if(!w.contains(e.target))w._close()})});
new MutationObserver(()=>csAll(document)).observe(document.getElementById('main'),{childList:true,subtree:true});csAll(document);
/* tipografia (Riccardo 14/12): articoli, congiunzioni e preposizioni vanno a capo con la parola che segue; € e unità restano attaccati ai numeri */
;(()=>{const W='il|lo|la|i|gli|le|un|uno|una|e|ed|o|od|ma|né|che|se|oppure|perché|però|anche|di|a|da|in|con|su|per|tra|fra|del|dello|della|dei|degli|delle|al|allo|alla|ai|agli|alle|dal|dallo|dalla|dai|dagli|dalle|nel|nello|nella|nei|negli|nelle|sul|sullo|sulla|sui|sugli|sulle|col|non';
const re=new RegExp('(?<![\\p{L}\\d’\'])('+W+') +(?=\\S)','giu');
const fix=t=>t.replace(re,'$1 ').replace(/(\d) +(€|cc|km|giorni|ore)(?![\p{L}])/gu,'$1 $2').replace(/€ +(\d)/g,'€ $1').replace(/(\S) +([èÈ])(?![\p{L}])/gu,'$1 $2');
const run=root=>{const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentNode.closest('script,style,textarea,svg')?2:1});let n;while(n=w.nextNode()){const v=fix(n.data);if(v!==n.data)n.data=v}};
window.tipo=run;run(document.body);
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(x=>{if(x.nodeType==1)run(x);else if(x.nodeType==3&&x.parentNode)run(x.parentNode)}))).observe(document.body,{childList:true,subtree:true});})();
/* il titolo della home non deve mai superare la larghezza della pagina: se una riga sborda, il corpo scende finché entra */
;(()=>{const fit=()=>{document.querySelectorAll('.h1x').forEach(h=>{h.style.fontSize='';let f=parseFloat(getComputedStyle(h).fontSize),i=0;
const over=()=>{const r=document.createRange();r.selectNodeContents(h);return h.scrollWidth>h.clientWidth+1||[...r.getClientRects()].some(x=>x.right>h.getBoundingClientRect().right+1)};
while(over()&&i++<60){f-=1;h.style.fontSize=f+'px'}})};
window.fitH1=fit;addEventListener('resize',fit);if(document.fonts)document.fonts.ready.then(fit);addEventListener('load',fit);
new MutationObserver(fit).observe(document.getElementById('main'),{childList:true});fit()})();



/* 16/12 sera: domande che si aprono e chiudono con una transizione; cursori del modulo sincronizzati; file 01-02-03 alta quanto la fila dei prezzi */
;(()=>{const rm=matchMedia('(prefers-reduced-motion: reduce)').matches,E='cubic-bezier(.77,0,.175,1)';
document.addEventListener('click',e=>{const sm=e.target.closest('summary');if(!sm||rm)return;const d=sm.parentNode,c=d.querySelector(':scope>.dc');if(!c)return;e.preventDefault();
if(d._a){d._a.cancel();d._a=null}const opening=!d.classList.contains('op');d.classList.toggle('op',opening);
if(opening)d.open=true;const h=c.scrollHeight;const from=opening?0:c.getBoundingClientRect().height;c.style.overflow='hidden';
const a=c.animate([{height:from+'px'},{height:(opening?h:0)+'px'}],{duration:300,easing:E});d._a=a;
a.onfinish=()=>{d._a=null;c.style.overflow='';if(!opening)d.open=false}});
if(!rm)setInterval(()=>document.documentElement.classList.toggle('cz'),530);
const eq=()=>document.querySelectorAll('.soft').forEach(x=>{const a=x.querySelector('.steps'),b=x.querySelector('.prices');if(!a||!b)return;a.style.minHeight=b.style.minHeight='';if(innerWidth<=900)return;const h=Math.max(a.offsetHeight,b.offsetHeight);a.style.minHeight=b.style.minHeight=h+'px'});
addEventListener('resize',eq);addEventListener('load',eq);if(document.fonts)document.fonts.ready.then(eq);
new MutationObserver(()=>requestAnimationFrame(eq)).observe(document.getElementById('main'),{childList:true});requestAnimationFrame(eq)})();
(function(){function fr(){const c=document.querySelector('#catw .cards');if(!c)return;c.style.removeProperty('--ih');
const n=getComputedStyle(c).gridTemplateColumns.split(' ').length,row=[...c.children].slice(0,n);if(!row.length)return;
const p=document.getElementById('fpan'),po=p&&!p.hidden?p.offsetHeight:0;
const top=c.getBoundingClientRect().top+scrollY-po;const img=row[0].querySelector('img');if(!img)return;
const ex=Math.max(...row.map(x=>x.offsetHeight))-img.offsetHeight;const t=Math.round(innerHeight-top-ex);
c.style.setProperty('--ih',Math.max(100,t)+'px');const k=c.children[n];if(k&&t>100){const d=k.getBoundingClientRect().top+scrollY-po-innerHeight;if(Math.abs(d)>.01)c.style.setProperty('--ih',Math.max(100,t-d)+'px')}}
window.fitRow=fr;addEventListener('resize',fr);addEventListener('load',fr);if(document.fonts)document.fonts.ready.then(fr);
new MutationObserver(()=>requestAnimationFrame(fr)).observe(document.getElementById('main'),{childList:true,subtree:true});requestAnimationFrame(fr)})();

