// Boot, live data, routing and events for the shop website.
let last='',shown=false;
const calm=matchMedia('(prefers-reduced-motion:reduce)');
if(Lang.want())Lang.dress(true);
function render(keep){
  if(Store.data.settings)Lang.sync(Store.data.settings);
  const {settings:s,products:p}=Store.data,app=$('#app'),h=decodeURIComponent(location.hash.slice(1));
  if(s===false||(s&&p))Splash.done();
  if(s===false)return app.innerHTML=`<div class="boot"><div class="bootlogo">${logo('word',0,{brand:{name:'Skylo'}})}</div><h1>Opening soon</h1><p>We are getting the shop ready. Come back in a little while.</p></div>`;
  if(!s||!p){if(last!==h&&$('#app>.skel')){last=h;app.innerHTML=SK.shop(h)}return}
  try{localStorage.setItem('skylo-count',PR().length);const f=s.sections.find(x=>x.on);localStorage.setItem('skylo-btn',s.look.buttons);localStorage.setItem('skylo-zone',lit(s)?'light':'dark');localStorage.setItem('skylo-pair',f?.type==='hero'&&byId(f.product)?1:0);localStorage.setItem('skylo-still',f?.type==='hero'&&(f.words||f.bigLogo===false)?1:0);localStorage.setItem('skylo-words',f?.type==='hero'&&f.words?1:0)}catch(e){}
  const y=scrollY,a=document.activeElement,fid=keep&&a?.id,sel=fid&&a.selectionStart;
  if(!keep&&last!==h){ui.need='';ui.fo='';if(h.startsWith('product-')&&ui.pick[h.slice(8)])delete ui.pick[h.slice(8)].v;ui.trErr='';if(!h.startsWith('shop'))ui.f.q='';if(h.startsWith('shop-'))ui.f={size:'',color:'',sort:ui.f.sort,stock:ui.f.stock,q:''}}
  document.title=(h.startsWith('product-')&&byId(h.slice(8))?Lang.tr(byId(h.slice(8)).name)+' | ':h==='drop'&&dropOn()?Lang.tr(s.drop.name)+' | ':'')+s.brand.name;
  app.innerHTML=frame(backHTML(h)+shopRoute(h),(h===''||h==='home'?'at-home':h.startsWith('product-')?'at-piece':'')+(keep?'':' enter'));$$('.top nav a').forEach(a=>{if(a.getAttribute('href')==='#'+(h||'home'))a.setAttribute('aria-current','page')});paint();hydrate(app);showShots();showDuo();Slides.start(app);Pins.start(app);if(!keep)reveal(app);
  if(keep){scrollTo(0,y);const e=fid&&document.getElementById(fid);if(e){e.focus({preventScroll:true});try{e.setSelectionRange(sel,sel)}catch(x){}}}else if(last!==h)scrollTo({top:Nav.top,behavior:'instant'});
  Lift.jump();
  last=h;
}
function fresh(){ // new data arrived: update the page without disturbing someone who is typing
  const t=document.activeElement;if(ui.busy)return;if(last==='checkout'&&$('#sum')&&t?.matches('input,select,textarea')){if(t.id!=='co-code')$('#sum').innerHTML=sumHTML();drawProof()}else render(shown);shown=true;
  if($('#drawer').open)$('#drawer').innerHTML=drawerHTML()}
// The hero artwork leans slightly with the pointer (no light follows it: the owner does not want hover glows)
if(matchMedia('(hover:hover)').matches&&!calm.matches)document.addEventListener('pointermove',e=>{const b=e.target.closest?.('.hero,.banner');if(!b)return;const r=b.getBoundingClientRect(),x=(e.clientX-r.x)/r.width,y=(e.clientY-r.y)/r.height;b.style.setProperty('--mx',(x-.5).toFixed(3));b.style.setProperty('--my',(y-.5).toFixed(3))},{passive:true});
// Scrolling drives the logo between the banner and the header. It eases towards the scroll position, so mouse wheel steps look smooth.
{let raf=0;const goal=()=>Lift.on?Math.min(1,Math.max(0,scrollY/Lift.d)):0;
 const step=()=>{const g=goal(),n=calm.matches?(g>.5?1:0):Lift.p+(g-Lift.p)*.2,end=calm.matches||Math.abs(g-n)<.0015;Lift.draw(end&&!calm.matches?g:n);raf=end?0:requestAnimationFrame(step)};
 const go=()=>{if(Lift.on&&!raf)raf=requestAnimationFrame(step)};
 addEventListener('scroll',go,{passive:true});Lift.jump=()=>Lift.draw(calm.matches?(goal()>.5?1:0):goal());
 const fit=()=>{Lift.size();Lift.jump()};addEventListener('resize',fit);document.fonts?.ready.then(fit);
 document.addEventListener('load',e=>{if(e.target.matches?.('.home .logo'))fit()},true)}
// Things rise into place the first time they scroll into view
let eye;function reveal(root){eye?.disconnect();if(calm.matches||!window.IntersectionObserver)return;
  eye=new IntersectionObserver(es=>{let n=0;es.forEach(e=>{if(!e.isIntersecting)return;e.target.style.setProperty('--d',Math.min(n++,7)*70+'ms');e.target.classList.add('in');eye.unobserve(e.target)})},{rootMargin:'0px 0px -8% 0px'});
  $$('.card,.feat>*,.alb>*,.cat,.prom>div,.banner,.news .wrap,.sec:not(.doc)>h2,.row',root).forEach(e=>{e.classList.add('rv');eye.observe(e)})}
// The photo you tapped grows into the product page, where the browser supports it
let tapped;document.addEventListener('click',e=>{const a=e.target.closest('.card a[href^="#product-"]');tapped=a?.closest('.card').querySelector('.pic img:not(.backv)')},true);
addEventListener('hashchange',()=>{const go=()=>{closeAll();render()};if(!document.startViewTransition||calm.matches||document.hidden){tapped=null;return go()}
  const t=tapped;tapped=null;if(t)t.style.viewTransitionName='piece';const next=location.hash.startsWith('#product-')&&byId(decodeURIComponent(location.hash.slice(9)));document.startViewTransition(async()=>{if(next)await Promise.race([readyShots(next),new Promise(r=>setTimeout(r,900))]);if(t)t.style.viewTransitionName='';go();const p=t&&$('.gal .on');if(p){p.style.viewTransitionName='piece';setTimeout(()=>p.style.viewTransitionName='',900)}}).finished.catch(()=>{})});
// Shop the room: the piece opens in the colour its card shows
document.addEventListener('click',e=>{const a=e.target.closest('.pinc [data-ci]'),p=a&&byId(a.dataset.id),i=+a?.dataset.ci;if(!p?.colors[i])return;const k=pickOf(p);if(k.c!==i){k.c=i;delete k.v;if(p.sizes.length>1)k.s=''}},true);
document.addEventListener('click',e=>{
  if(e.target.matches('dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();return}
  const b=e.target.closest('[data-act]');if(!b||b.disabled||!shopAct[b.dataset.act])return;if(b.tagName!=='A')e.preventDefault();shopAct[b.dataset.act](b,e)});
// The size, colour and sort panels close with a press outside them or with Escape
document.addEventListener('click',e=>{if(ui.fo&&e.target.isConnected&&!e.target.closest('.fd'))fshow('')});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ui.fo&&!$('dialog[open]')){const b=$('#f-'+ui.fo);fshow('');b?.focus()}});
// Product photos: swipe on a phone, arrow keys on a computer
let swiped=false,from=null;document.addEventListener('pointerdown',e=>{swiped=false;from=e.pointerType==='touch'&&e.target.closest('.stage .gal')?e:null});
document.addEventListener('pointerup',e=>{if(!from)return;const x=e.clientX-from.clientX,y=e.clientY-from.clientY;from=null;if(Math.abs(x)>36&&Math.abs(x)>Math.abs(y)){swiped=true;step(x<0?1:-1)}});
document.addEventListener('keydown',e=>{if(!/^Arrow(Left|Right)$/.test(e.key)||e.target.matches('input,select,textarea')||$('dialog[open]'))return;step(e.key==='ArrowRight'?1:-1)});
document.addEventListener('submit',e=>{e.preventDefault();shopForm[e.target.dataset.form]?.(e.target)});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset;
  if(d.co){ui.co[d.co]=t.value;delete ui.coErr[d.co];const er=$('#e-'+d.co);if(er){er.remove();t.removeAttribute('aria-invalid')}
    if(d.co==='pay')drawSum();
    if(d.co==='phone'&&S().card?.on){loadCard(normPhone(t.value));drawSum()}
    if(d.co==='zone'){const z=S().delivery.zones.find(z=>z.name===t.value);$('#eta').textContent=z?.days?`Arrives in ${z.days}.`:'';$('#sum').innerHTML=sumHTML();drawProof()}keepCo()}
  else if(t.id==='q')drawSearch(t.value)});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset;if('proof' in d)return void attach(t);if(d.claim){ui.claim=t.checked?d.claim:'';drawSum();document.getElementById(t.id)?.focus();return}if(d.f){ui.f[d.f]=t.type==='checkbox'?t.checked:t.value;render(true)}});
{
  try{const c=JSON.parse(localStorage.getItem('skylo-bag'));if(Array.isArray(c))Store.data.cart=c;ui.last=JSON.parse(sessionStorage.getItem('skylo-last'));const k=JSON.parse(sessionStorage.getItem('skylo-co'));if(k?.co)Object.assign(ui,k)}catch(e){}
  const app=connect(),fail=e=>{console.error(e);Splash.done();if(!Store.data.settings||!Store.data.products)$('#app').innerHTML='<div class="boot"><h1>We cannot reach the shop</h1><p>Check your connection and refresh the page.</p></div>'};
  // An empty answer from the browser's saved copy is not final, so wait for the server to confirm it. The confirmation
  // changes no documents, only the snapshot's metadata, so it is delivered only with includeMetadataChanges.
  const live={includeMetadataChanges:true};
  // The same data can arrive twice, from the early request and from the live connection, with its fields in another order. Only a real change redraws the page.
  const same=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a<b?-1:1)):x);
  const takeSettings=v=>{const j=same(v);if(j===fresh.was)return;fresh.was=j;Store.data.settings=fresher(v);fresh()};
  const takeProducts=a=>{const j=same(a);if(j===fresh.wasP)return;fresh.wasP=j;Store.data.products=a;fresh()};
  FB.onSnapshot(FB.doc(db,'settings','store'),live,d=>{if(!d.exists()&&d.metadata.fromCache)return;takeSettings(d.exists()?d.data():false)},fail);
  FB.onSnapshot(FB.query(FB.collection(db,'products'),FB.where('visible','==',true)),live,q=>{if(q.empty&&q.metadata.fromCache)return;if(Store.data.products?.length===q.size&&!q.docChanges().length)return;takeProducts(q.docs.map(d=>({...d.data(),id:d.id})))},fail);
  Early?.then(r=>{if(!r)return;if(!Store.data.settings&&r[0].look)takeSettings(r[0]);if(!Store.data.products&&r[1].length)takeProducts(r[1])});
  setTimeout(()=>{if($('#app>.skel,#app>p.boot'))$('#app').innerHTML='<div class="boot"><h1>Still connecting</h1><p>This is taking longer than usual. The shop will open as soon as it connects, or you can refresh the page.</p></div>'},12000);
  if(!LOCAL)FB.isSupported().then(y=>y&&FB.getAnalytics(app)).catch(()=>{});
}
