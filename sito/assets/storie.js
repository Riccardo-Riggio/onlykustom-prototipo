/* 17/12 grafica per le storie Instagram (1080x1920) generata dalla scheda */
(()=>{let F=null,U=null,N='';
const th=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const img=(src,x)=>new Promise((ok,ko)=>{const i=new Image();if(x)i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=ko;i.src=src});
const wrap=(c,t,w)=>{const o=[];let l='';for(const p of t.split(' ')){const x=l?l+' '+p:p;if(c.measureText(x).width>w&&l){o.push(l);l=p}else l=x}o.push(l);return o};
async function make(m){
  const W=1080,H=1920,M=64,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
  try{await document.fonts.ready}catch(e){}
  const cs=getComputedStyle(document.documentElement),cond=cs.getPropertyValue('--cond')||'sans-serif',sans=cs.getPropertyValue('--sans'),mono=cs.getPropertyValue('--mono');
  c.fillStyle='#fff';c.fillRect(0,0,W,H);c.fillStyle='#000';c.textBaseline='alphabetic';
  // testata: logotipo + numero annuncio
  const lg=document.querySelector('header .logo svg');
  if(lg){const s=lg.cloneNode(true);s.setAttribute('xmlns','http://www.w3.org/2000/svg');s.setAttribute('fill','#000');s.style.color='#000';
    const u='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.outerHTML.replace(/currentColor/g,'#000'));
    try{const i=await img(u);const h=30,w=h*i.width/i.height||h*17.5;c.drawImage(i,M,M,h*1311.97/74.86,h)}catch(e){}}
  c.font='400 28px '+mono;c.textAlign='right';c.fillText('Annuncio n. '+String(m.n).padStart(3,'0'),W-M,M+27);c.textAlign='left';
  c.fillRect(0,M*2,W,2);
  // blocco testi dal basso
  const band=168,yB=H-band;
  c.font='900 150px '+cond;try{c.fontStretch='condensed'}catch(e){}c.letterSpacing='-4px';
  const L=wrap(c,m.mod.toUpperCase(),W-2*M).slice(0,2);c.letterSpacing='0px';
  const rows=[['Categoria',m.cat||'Moto custom'],['Regione',m.reg],...(m.anno?[['Anno',String(m.anno)]]:[]),...(m.km?[['Chilometri',th(m.km)+' km']]:[])].slice(0,4);
  const rowH=112,tabH=rowH*2,nameH=L.length*123,yT=yB-M-tabH,yP=yT-M,yName=yP-88-M/2;
  const yTop=yName-nameH-44-M/2;
  // foto
  const ph=yTop-(M*2+2)-M;
  try{const i=await img('/uploads/'+m.gal[0]+'-l.webp',1);const r=Math.max((W)/i.width,ph/i.height),sw=W/r,sh=ph/r;c.drawImage(i,(i.width-sw)/2,(i.height-sh)*.75,sw,sh,0,M*2+2+M/2,W,ph)}catch(e){}
  // marca
  c.font='400 32px '+mono;c.fillText((m.mar||m.cat||'Moto custom').toUpperCase(),M,yTop+M/2+32);
  // modello
  c.font='900 150px '+cond;try{c.fontStretch='condensed'}catch(e){}c.letterSpacing='-4px';
  L.forEach((t,k)=>c.fillText(t,M,yTop+M/2+44+123*(k+1)));c.letterSpacing='0px';try{c.fontStretch='normal'}catch(e){}
  // prezzo
  c.font='400 88px '+sans;c.fillText(th(m.p)+' €',M,yP);
  // dati a filetti, due colonne
  const cw=(W-2*M-24)/2;
  rows.forEach(([a,b],k)=>{const x=M+(k%2)*(cw+24),y=yT+Math.floor(k/2)*rowH;c.fillRect(x,y,cw,2);c.font='400 26px '+mono;c.fillText(a,x,y+40);c.font='400 40px '+sans;c.fillText(b,x,y+88)});
  // fascia arancio
  c.fillStyle='#ff4800';c.fillRect(0,yB,W,band);c.fillStyle='#000';c.font='400 56px '+sans;c.fillText('onlykustom.it',M,yB+band/2+20);
  c.font='400 28px '+mono;c.textAlign='right';c.fillText('Moto custom tra privati',W-M,yB+band/2+10);c.textAlign='left';
  return new Promise(ok=>cv.toBlob(b=>ok(b),'image/png'));
}
window.igMake=async m=>{F=null;N='OnlyKustom-'+String(m.n).padStart(3,'0')+'-storia.png';const b=await make(m);if(U)URL.revokeObjectURL(U);U=URL.createObjectURL(b);F=new File([b],N,{type:'image/png'})};
window.igShare=async m=>{
  if(!F){await igMake(m)}
  if(navigator.canShare&&navigator.canShare({files:[F]})){try{await navigator.share({files:[F]});return}catch(e){if(e.name=='AbortError')return}}
  let d=document.getElementById('igp');if(d)d.remove();
  d=document.createElement('div');d.id='igp';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Grafica per le storie');
  d.innerHTML=`<div class="w g"><div class="igi"><img src="${U}" alt="Grafica per le storie di Instagram dell'annuncio"></div><div class="igt"><h2>Condividi nelle storie</h2><p>Da telefono questo pulsante apre la condivisione: scegli Instagram e poi Storia. Da computer scarica la grafica e caricala dall'app.</p><div class="iga"><a class="btn b1" href="${U}" download="${N}">Scarica la grafica</a><button type="button" class="btn b3">Chiudi</button></div></div></div>`;
  document.body.appendChild(d);const x=d.querySelector('button');x.onclick=()=>d.remove();x.focus();
  d.addEventListener('keydown',e=>{if(e.key=='Escape')d.remove()});
};
})();
