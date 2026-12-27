// The storefront's look. The shop website shows it, and the admin website uses it for the live preview.
let SO=null; // the admin sets this while it draws a preview of unsaved changes
const S=()=>SO||Store.data.settings,PR=()=>Store.data.products.filter(p=>p.visible),byId=id=>Store.data.products.find(p=>p.id===id);
const link=t=>'#'+esc(/^[a-z0-9-]*$/i.test(t||'')?(t||'home'):'home');

/* ---------- pieces ---------- */
// A product photo without its background (cut.js). It stays invisible until it is ready, then fades in; showCuts() fills it.
const cutCls=g=>g?(g.raw?'raw':'cut')+(g.low?' low':''):'wait';
// Any drawing that adds one asks for showCuts itself, so no part of the page can forget it.
let cutSoon;
const cutImg=(m,cls='',big=0)=>{const g=Cut.get(m);if(!g){clearTimeout(cutSoon);cutSoon=setTimeout(()=>showCuts(),0)}return `<img src="${g?g.u:th(m)}" data-cut="${esc(m.id)}" ${big?'data-big="1"':''} class="${cls} ${cutCls(g)}" alt="" draggable="false">`};
async function showCuts(root=document){const all=new Map(Store.data.products.flatMap(p=>p.colors.flatMap(c=>c.imgs)).map(m=>[String(m.id),m]));
  const put=(e,m)=>{const g=Cut.get(m);if(!g||!e.isConnected)return;if(e.src!==g.u)e.src=g.u;e.classList.remove('wait','raw','cut','low');e.classList.add(...cutCls(g).split(' '))};
  const es=$$('img[data-cut]',root).map(e=>[e,all.get(e.dataset.cut)]).filter(x=>x[1]);
  setTimeout(()=>es.forEach(([e])=>e.classList.contains('wait')&&e.classList.replace('wait','raw')),2500); // too slow: show the photo as it is until then
  for(const [e,m] of es){if(!e.isConnected)continue;await Cut.small(m);put(e,m)}
  for(const [e,m] of es)if(e.dataset.big&&e.isConnected){await Cut.big(m);put(e,m)}}
function price(p){return p.was>p.price?`<span class="price"><b>${LE(p.price)}</b> <s>${LE(p.was)}</s></span>`:`<span class="price"><b>${LE(p.price)}</b></span>`}
function card(p){
  const out=!totalStock(p),c=p.colors[0]||{imgs:[]},[f,b]=c.imgs.filter(th);
  return `<article class="card${out?' out':''}"><a class="pic" href="#product-${esc(p.id)}" aria-label="${esc(p.name)}">${f?cutImg(f,b?'front':''):'<span class="noimg">No photo yet</span>'}${b?cutImg(b,'backv'):''}
  ${out?'<span class="tag dark">Sold out</span>':p.was>p.price?`<span class="tag">Save ${LE(p.was-p.price)}</span>`:p.isNew?'<span class="tag light">New</span>':''}</a>
  ${out?'':`<button class="add" data-act="quick" data-id="${esc(p.id)}" aria-label="Add ${esc(p.name)} to bag">${I(IC.plus,20)}</button>`}
  <div class="meta"><a href="#product-${esc(p.id)}">${esc(p.name)}</a>${price(p)}<span class="dots">${p.colors.map((c,i)=>`<button data-act="swap" data-i="${i}" data-id="${esc(p.id)}" style="--c:${hexOk(c.hex)}" aria-label="Show ${esc(c.name)}" title="${esc(c.name)}" ${i?'':'aria-pressed="true"'}></button>`).join('')}</span></div></article>`}
// One product gets a wide layout of its own, so the page never looks half empty: two large photos with its name and buttons beside them
function feature(p){const c=p.colors.map(c=>c.imgs.filter(th)).filter(a=>a.length),ms=c[1]?[c[0][0],c[1][0]]:(c[0]||[]).slice(0,2),names=p.colors.map(c=>c.name).filter(Boolean),out=!totalStock(p);
  return `<div class="feat" style="--n:${ms.length||1}">${ms.map((m,i)=>`<a class="pic" href="#product-${esc(p.id)}" ${i?'tabindex="-1" aria-hidden="true"':`aria-label="${esc(p.name)}"`}>${cutImg(m,'',1)}</a>`).join('')||'<span class="pic"><span class="noimg">No photo yet</span></span>'}
  <div class="ft">${out?'<p class="eye">Sold out</p>':p.isNew?'<p class="eye">New</p>':''}<h3>${esc(p.name)}</h3>${price(p)}${p.desc?`<p class="fd">${esc(p.desc)}</p>`:''}${names.length?`<p class="fc">${names.length>1?`${names.length} colours: `:''}${esc(names.join(', '))}</p>`:''}<div class="fb"><a class="btn" href="#product-${esc(p.id)}"><span>View details</span></a>${out?'':`<button class="btn line" data-act="quick" data-id="${esc(p.id)}"><span>Quick add</span></button>`}</div></div></div>`}
const grid=a=>`<div class="grid ${a.length<4?'few':''}">${a.map(card).join('')}</div>`;
// The menu always starts with Home, unless the owner has placed it somewhere else
const menuOf=s=>s.menu.some(m=>m.to==='home')?s.menu:[{label:'Home',to:'home'},...s.menu];
const btn=(t,to,k='')=>t?`<a class="btn ${k}" href="${link(to)}"><span>${esc(t)}</span></a>`:'';
const slashes='<i class="sl"></i><i class="sl"></i>';
const pimg=(id,back,ci=0)=>{const p=byId(id),c=p?.colors[ci]||(ci?null:p?.colors[0]),m=c?.imgs[back?1:0]||(ci?c?.imgs[0]:null);return th(m)?m:null};

const pairs=t=>String(t||'').split('\n').map(x=>{const i=x.indexOf('|');return i<0?[x.trim(),'']:[x.slice(0,i).trim(),x.slice(i+1).trim()]}).filter(x=>x[0]);
let seen=new Set(); // products already on the home page, so a row can skip them
// The main banner's product: its first colour from the front and its second colour from the back, cut out, on either side of the logo
const duoSets=p=>{const c=p.colors.map(c=>c.imgs.filter(th)).filter(a=>a.length);return c.length?[c[0],c[1]||c[0]]:[]};
const duoShots=p=>{const [a,b]=duoSets(p).map(Cut.sort);return a?[a[0],b[1]||b[0]].filter((m,i,l)=>l.indexOf(m)===i):[]};
const duoHTML=p=>duoSets(p).flat().every(Cut.get)?duoShots(p).map((m,i)=>`<a href="#product-${esc(p.id)}" aria-label="${esc(p.name)}" ${i?'tabindex="-1" aria-hidden="true"':''}><img src="${Cut.get(m).u}" alt="" class="${Cut.get(m).low?'low':''}" draggable="false"></a>`).join(''):'';
// One category: a lookbook. One look stands in front of the category name, the next ones wait on either side, out of focus. Photos on a model are used when there are two or more, otherwise the pieces by themselves.
const crewSets=c=>PR().filter(p=>p.category===c).sort((a,b)=>!totalStock(a)-!totalStock(b)).flatMap(p=>p.colors.map(k=>({p,name:k.name,imgs:k.imgs.filter(th)}))).filter(g=>g.imgs.length).slice(0,4);
const crewShots=c=>{const all=crewSets(c),of=f=>all.map(g=>({...g,imgs:g.imgs.filter(m=>f(Cut.get(m)))})).filter(g=>g.imgs.length),n=g=>g.flatMap(x=>x.imgs).length;
  let g=of(x=>x.low&&!x.raw);if(n(g)<2)g=of(x=>!x.low&&!x.raw);if(!n(g))g=all;
  const at=(k,i)=>g[k]?.imgs[i]&&{p:g[k].p,name:g[k].name,m:g[k].imgs[i]};
  return (g.length>2?g.map((_,k)=>at(k,k%2)||at(k,0)):g.length===2?[at(0,0),at(1,1),at(1,0),at(0,1)]:[at(0,0),at(0,1)]).filter(Boolean)};
const ARROW='<path d="M5 12h14M13 6l6 6-6 6"/>',crewAt={};
const crewHTML=c=>crewSets(c).flatMap(g=>g.imgs).every(Cut.get)?crewShots(c).map(x=>{const g=Cut.get(x.m);return `<a href="#product-${esc(x.p.id)}" class="${g.low?'':'flat'}" aria-label="${esc(x.p.name)}, ${esc(x.name)}"><img src="${g.u}" alt="" draggable="false"></a>`}).join(''):'';
function crewTurn(e,c){const box=e.closest('.crew'),as=[...e.children],l=crewShots(c),n=as.length;let used=c in crewAt;
  const put=()=>{const k=crewAt[c]||0,x=l[k];as.forEach((a,i)=>{let d=(i-k+n)%n;if(d>n/2||(d===n-1&&n>2))d-=n;a.dataset.p=Math.abs(d)>1?'far':d;a.tabIndex=d?-1:0;d?a.setAttribute('aria-hidden','true'):a.removeAttribute('aria-hidden')});
    $('.look',box).innerHTML=`<div><b>${esc(x.p.name)}</b><span>${esc(x.name)}</span>${price(x.p)}</div>`};
  const go=d=>{used=true;crewAt[c]=((crewAt[c]||0)+d+n)%n;put()};
  put();$('.ar',box).hidden=n<2;$$('[data-turn]',box).forEach(b=>b.onclick=()=>go(+b.dataset.turn));
  as.forEach((a,i)=>a.onclick=ev=>{const p=a.dataset.p;if(p!=='0'){ev.preventDefault();ev.stopPropagation();go(+p||1)}});
  let sx=0,sy=0;e.ontouchstart=ev=>{sx=ev.touches[0].clientX;sy=ev.touches[0].clientY};
  e.ontouchend=ev=>{const dx=ev.changedTouches[0].clientX-sx,dy=ev.changedTouches[0].clientY-sy;if(n>1&&Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4){ev.preventDefault();go(dx<0?1:-1)}};
  // It turns once by itself when it first comes into view, so people see that there is more
  if(n>1&&!used&&window.IntersectionObserver&&!matchMedia('(prefers-reduced-motion:reduce)').matches){const o=new IntersectionObserver(es=>{if(!es.some(x=>x.isIntersecting))return;o.disconnect();setTimeout(()=>{if(!used&&e.isConnected)go(1)},1300)},{threshold:.55});o.observe(box)}}
async function showCrew(root){for(const e of $$('.figs',root)){const c=e.dataset.cat;
  if(!e.children.length){await Promise.all(crewSets(c).flatMap(g=>g.imgs).map(Cut.small));if(!e.isConnected)continue;e.innerHTML=crewHTML(c)}
  if(!e.children.length)continue;crewTurn(e,c);
  crewShots(c).forEach(async({m},i)=>{await Cut.big(m);const im=$$('img',e)[i];if(im&&im.src!==Cut.get(m).u)im.src=Cut.get(m).u})}}
async function showDuo(root=document){showCuts(root);showCrew(root);for(const e of $$('.twin',root)){const p=byId(e.dataset.id);if(!p)continue;
  if(!e.children.length){await Promise.all(duoSets(p).flat().map(Cut.small));if(!e.isConnected)continue;e.innerHTML=duoHTML(p)}
  duoShots(p).forEach(async(m,i)=>{await Cut.big(m);const im=$$('img',e)[i];if(im&&im.src!==Cut.get(m).u)im.src=Cut.get(m).u})}}
// The main banner's photos, in order. Older settings had one, in image.
const covers=s=>(s.images||(s.image?[s.image]:[])).filter(th);
// Slides the main banner's photos. The next photo is fetched before it is needed, so a slow connection never shows a gap.
const Slides={at:{},start(root=document,first){$$('.slides[data-every]',root).forEach(e=>this.run(e,first))},
  run(el,first){const hero=el.closest('.hero'),nav=$('.cnav',hero),all=[...el.children],n=all.length,{id,anim,speed}=el.dataset,every=el.dataset.every*1000,ms={slow:1700,fast:650}[speed]||1100,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
    let i=Math.max(0,all.findIndex(e=>e.classList.contains('on'))),t,turn=0,moving=[],held=calm;
    const bg=k=>all[k].firstElementChild,sleep=d=>new Promise(r=>setTimeout(r,d));
    const load=async k=>{const b=bg(k),f=b.dataset.lazy;if(!f)return;const u=await photo(f);if(!u)return;const m=new Image();m.src=u;await m.decode().catch(()=>{});b.style.backgroundImage=`url("${u}")`;delete b.dataset.lazy};
    const drift=k=>{if(anim==='zoom'&&!calm)bg(k).animate([{scale:1},{scale:1.1}],{duration:every+ms*2,easing:'linear',fill:'forwards'})};
    const wait=(d=every)=>{clearTimeout(t);if(!held)t=setTimeout(()=>{if(!el.isConnected)return;if(document.hidden||hero.getBoundingClientRect().bottom<0)return wait(1000);go((i+1)%n,1)},d)};
    const mark=()=>{if(!nav)return;$$('[data-k]',nav).forEach((b,k)=>b.setAttribute('aria-pressed',k===i));const h=$('.hold',nav);h.classList.toggle('off',held);h.setAttribute('aria-label',held?'Play the photos':'Pause the photos')};
    const go=async(k,dir)=>{if(k===i)return;clearTimeout(t);const my=++turn;await Promise.race([load(k),sleep(3000)]);if(my!==turn||!el.isConnected)return;
      moving.forEach(a=>a.finish());moving=[];const a=all[i],b=all[k];all.forEach(e=>e.classList.remove('on','was'));a.classList.add('was');b.classList.add('on');i=this.at[id]=k;mark();
      if(!calm){const o={duration:ms,easing:anim==='slide'?'cubic-bezier(.65,0,.15,1)':'ease-in-out'};drift(k);
        moving=anim==='slide'?[b.animate([{transform:`translateX(${100*dir}%)`},{transform:'none'}],o),a.animate([{transform:'none'},{transform:`translateX(${-32*dir}%)`}],o)]:[b.animate([{opacity:0},{opacity:1}],o)];
        await Promise.all(moving.map(x=>x.finished)).catch(()=>{});if(my!==turn)return}
      a.classList.remove('was');wait();load((k+1)%n)};
    nav?.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k)go(+b.dataset.k,+b.dataset.k>i?1:-1);else{held=!held;mark();held?clearTimeout(t):wait()}});
    let x=0,y=0;hero.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
    hero.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)go((i+(dx<0?1:n-1))%n,dx<0?1:-1)},{passive:true});
    mark();drift(i);wait(first);load((i+1)%n)}};
const SEC={
  hero(s){seen.add(s.product);const im=covers(s),n=im.length,k=(Slides.at[s.id]||0)%(n||1),p=byId(s.product),words=!!s.words;let i=0;
    const line=l=>l.split(/\s+/).filter(Boolean).map(w=>`<span class="w"><span style="--i:${i++}">${esc(w)}</span></span>`).join(' ');
    return `<section class="hero ${n?'photo':''} ${p?'pair':''} ${s.bigLogo===false||words?'still':''} ${words?'words':''}" style="--blur:${Math.min(100,Math.max(0,+s.blur||0))}">${n?`<div class="slides" ${n>1?`data-id="${esc(s.id)}" data-every="${Math.min(15,Math.max(2,+s.every||5))}" data-anim="${esc(s.anim||'slide')}" data-speed="${esc(s.speed||'normal')}"`:''}>${im.map((m,j)=>`<div class="slide ${j===k?'on':''}"><div class="bg" style="background-image:url('${th(m)}')" ${j===k?'data-fsbg':'data-lazy'}="${esc(m.id)}"></div></div>`).join('')}</div>`:'<div class="bg"></div><div class="panes"><i></i><i></i></div>'}${p?`<div class="twin" data-id="${esc(p.id)}">${duoHTML(p)}</div>`:''}
    <div class="wrap"><h1>${String(s.title||'').split('\n').map(line).filter(Boolean).join(words?'<br>':' ')}</h1>${s.text?`<p>${esc(s.text)}</p>`:''}<div class="btns">${btn(s.button,s.to)}${btn(s.button2,s.to2,'line')}</div></div>${n>1&&s.dots!==false?`<div class="cnav" role="group" aria-label="Cover photos">${im.map((m,j)=>`<button type="button" data-k="${j}" aria-label="Photo ${j+1}" aria-pressed="${j===k}"></button>`).join('')}<button type="button" class="hold" aria-label="Pause the photos"></button></div>`:''}</section>`},
  categories(s){const cs=S().categories.filter(c=>PR().some(p=>p.category===c));if(!cs.length)return '';
    if(cs.length===1){const c=cs[0];return `<section class="crew" style="--len:${Math.max(5,c.length)}" aria-label="${esc(c)}"><h2>${esc(c)}</h2><div class="figs" data-cat="${esc(c)}">${crewHTML(c)}</div><div class="wrap"><div class="look" aria-live="polite"></div><div class="turn"><span class="ar"><button type="button" data-turn="-1" aria-label="Previous look">${I(ARROW)}</button><button type="button" data-turn="1" aria-label="Next look">${I(ARROW)}</button></span>${btn('Shop '+c.toLowerCase(),'shop-'+slug(c))}</div></div></section>`}
    return `<section class="wrap sec"><h2>${esc(s.title)}</h2><div class="cats" style="--n:${cs.length}">${cs.map((c,i)=>{const p=(PR().find(p=>p.category===c&&totalStock(p))||PR().find(p=>p.category===c)),n=PR().filter(p=>p.category===c).length,m=p?.colors[i%2&&p.colors[1]?1:0]?.imgs.find(th);return `<a class="cat k${i%4}" href="#shop-${slug(c)}"><span class="shape">${m?cutImg(m):''}</span><b>${esc(c)}</b><small>${n} ${n===1?'style':'styles'}</small></a>`}).join('')}</div></section>`},
  products(s){let a=PR();const src=s.source;a=src==='new'?a.filter(p=>p.isNew):src==='featured'?a.filter(p=>p.featured):src==='sale'?a.filter(p=>p.was>p.price):src==='all'?a:a.filter(p=>p.category===src);if(s.skip)a=a.filter(p=>!seen.has(p.id));a=a.slice(0,+s.count||4);a.forEach(p=>seen.add(p.id));
    if(!a.length)return '';if(a.length===1)return `<section class="wrap sec"><h2>${esc(s.title)}</h2>${feature(a[0])}</section>`;
    return `<section class="wrap sec"><div class="row"><h2>${esc(s.title)}</h2><a class="more" href="#shop${['featured','all'].includes(src)?'':'-'+slug(src)}">View all</a></div>${grid(a)}</section>`},
  banner(s){if(!s.title)return '';seen.add(s.product);const im=th(s.image),a=pimg(s.product),b=pimg(s.product,1);
    return `<section class="banner ${im?'photo':''}">${im?pic(s.image,'full'):`<div class="art">${slashes}${b?pic(b,'b2'):''}${a?pic(a,'b1',byId(s.product)?.name):''}</div>`}<div class="wrap"><div class="txt"><h2>${esc(s.title)}</h2><p>${esc(s.text)}</p>${btn(s.button,s.to,'aqua')}</div></div></section>`},
  facts(s){const p=S().payments||{},d=S().delivery||{},fees=(d.zones||[]).map(z=>+z.fee||0),lo=Math.min(...fees),a=[],how=[p.cod&&'cash on delivery',p.card&&'card',p.instapay&&'InstaPay'].filter(Boolean);
    if(how.length)a.push([`Pay by ${how.join(', ').replace(/, ([^,]*)$/,' or $1')}`,how[1]?'Choose how at checkout.':p.cod?'Pay the courier when your order arrives.':'You get the details at checkout.']);
    if(fees.length)a.push(Math.max(...fees)?[lo===Math.max(...fees)?`Delivery for ${LE(lo)}`:lo?`Delivery from ${LE(lo)}`:'Delivery to your door',+d.freeOver?`Free on orders of ${LE(d.freeOver)} or more.`:'The exact fee shows at checkout.']:['Free delivery','On every order.']);
    a.push(...pairs(s.items));return a.length?`<section aria-label="${esc(s.title||'Buying facts')}"><ul class="wrap facts" style="--n:${Math.min(a.length,4)}">${a.slice(0,4).map(([h,t])=>`<li><b>${esc(h)}</b>${t?`<span>${esc(t)}</span>`:''}</li>`).join('')}</ul></section>`:''},
  questions(s){const a=pairs(s.items).filter(x=>x[1]),w=S().contact.whatsapp;return a.length?`<section class="wrap sec qs"><div><h2>${esc(s.title)}</h2>${w?`<p class="ask">Something else? <a href="https://wa.me/${wa(w)}">Ask us on WhatsApp</a></p>`:''}</div><div>${a.map(([q,t])=>`<details><summary>${esc(q)}${I(IC.plus,20)}</summary><p>${esc(t)}</p></details>`).join('')}</div></section>`:''},
  promises(s){return `<section class="wrap sec"><h2>${esc(s.title)}</h2><div class="prom">${String(s.items||'').split('\n').filter(x=>x.trim()).map(x=>{const[a,b]=x.split('|');return `<div><h3>${esc((a||'').trim())}</h3><p>${esc((b||'').trim())}</p></div>`}).join('')}</div></section>`},
  text(s){return `<section class="wrap sec prose"><h2>${esc(s.title)}</h2>${paras(s.text)}${btn(s.button,s.to)}</section>`},
  newsletter(s){return `<section class="news"><div class="wrap"><h2>${esc(s.title)}</h2>${s.text?`<p>${esc(s.text)}</p>`:''}<form data-form="news"><label class="vh" for="news-mail">Phone or email</label><input id="news-mail" required placeholder="Phone number or email" autocomplete="email"><button class="btn"><span>${esc(s.button||'Sign up')}</span></button></form></div></section>`}
};
const paras=t=>String(t||'').split(/\n\s*\n/).map(p=>`<p>${esc(p).replace(/\n/g,'<br>')}</p>`).join('');

// An uploaded logo has a version for light and one for dark backgrounds. The Skylo logo takes its colour from the zone it sits in.
const zoneLogo=(kind='word')=>{const s=S();return logo(kind,lit(s)&&(s.brand.logo||s.brand.logoDark)?0:1)};
function header(){const s=S(),n=(Store.data.cart||[]).reduce((a,i)=>a+i.qty,0),ann=s.announce.on?s.announce.text.split('\n').filter(x=>x.trim()):[];
  const an=s.announce,at=an.to?`a href="${link(an.to)}"`:'div',ac={dark:'a-dark',sand:'a-sand'}[an.color]||'';
  return `${ann.length?`<${at} class="ann ${ac}" style="--t:${ann.join('').length*.28+8}s">${ann.length>1?`<div class="tick">${[0,1].map(k=>`<div ${k?'aria-hidden="true"':''}>${[...ann,...ann].map((a,i)=>`<span ${i>=ann.length?'aria-hidden="true"':''}>${esc(a)}</span>${slashes}`).join('')}</div>`).join('')}</div>`:`<span>${esc(ann[0])}</span>`}</${at[0]==='a'?'a':'div'}>`:''}
  <header class="top"><div class="wrap"><button class="ib burger" data-act="menu" aria-label="Menu">${I(IC.menu)}</button><a class="home" href="#home" aria-label="${esc(s.brand.name)} home">${zoneLogo()}</a><nav aria-label="Shop">${menuOf(s).map(m=>`<a href="${link(m.to)}">${esc(m.label)}</a>`).join('')}</nav><span class="tools"><button class="ib" data-act="search" aria-label="Search">${I(IC.search)}</button><button class="ib" data-act="bag" aria-label="Bag, ${n} items">${I(IC.bag)}${n?`<b class="n">${n}</b>`:''}</button></span></div></header>`}
const wa=n=>{let d=String(n||'').replace(/\D/g,'');return d.startsWith('0')?'2'+d:d};
function footer(){const s=S(),c=s.contact,so=[['instagram','Instagram','https://instagram.com/'],['tiktok','TikTok','https://tiktok.com/@'],['facebook','Facebook','https://facebook.com/']].filter(x=>c[x[0]]);
  return `<footer class="foot"><div class="wrap cols"><div><a class="flogo" href="#home" aria-label="${esc(s.brand.name)} home">${zoneLogo('full')}</a>${s.footer.about?`<p class="about">${esc(s.footer.about)}</p>`:''}</div><div><h3>Shop</h3><a href="#shop">All products</a>${s.categories.filter(c=>PR().some(p=>p.category===c)).map(x=>`<a href="#shop-${slug(x)}">${esc(x)}</a>`).join('')}</div><div><h3>Help</h3><a href="#track">Track your order</a>${s.pages.map(p=>`<a href="#page-${esc(p.id)}">${esc(p.title)}</a>`).join('')}</div><div><h3>Contact</h3>${c.phone?`<a href="tel:${esc(c.phone.replace(/[^\d+]/g,''))}">${esc(c.phone)}</a>`:''}${c.whatsapp?`<a href="https://wa.me/${wa(c.whatsapp)}">WhatsApp</a>`:''}${c.email?`<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`:''}${so.map(x=>`<a href="${x[2]+encodeURIComponent(c[x[0]].replace(/^@/,''))}">${x[1]}</a>`).join('')}${c.address?`<span>${esc(c.address)}</span>`:''}</div></div><div class="wrap legal"><span>© ${new Date().getFullYear()} ${esc(s.brand.name)}</span></div></footer>`}
const homeHTML=()=>(seen=new Set(),S().sections).filter(s=>s.on&&SEC[s.type]).map(s=>`<div class="hs" data-sec="${esc(s.id)}">${SEC[s.type](s)}</div>`).join('');
// Puts the owner's colours on the page itself and on the browser's own bar
function paint(){document.body.style.cssText=themeVars(S());
  let m=$('meta[name=theme-color]');if(!m){m=document.createElement('meta');m.name='theme-color';document.head.append(m)}m.content=hexOk(lit(S())?S().look.page:S().look.midnight);Lift.size();Lift.draw(Lift.p)}
// The header logo starts large in the middle of the main banner. As the page scrolls it moves up with the banner while it
// shrinks, and lands in the middle of the header. p is 0 at the top of the page and 1 once it has landed.
const Lift={p:0,
  size(root=document){const h=$('.at-home .hs:first-child .hero:not(.still)',root),a=$('.home',root),l=a?.firstElementChild;this.on=!!(h&&l);if(!this.on){if(l)l.style.transform='';return}
    const W=h.clientWidth,bar=$('.top',root),pair=h.classList.contains('pair'),tall=W<=900; // with a product in the banner the logo is smaller, and on phones it sits above the product
    this.el=l;this.k=(pair?tall?W*.8:Math.min(W*.42,640):W<=700?W*.84:Math.min(W*.64,860))/(parseFloat(getComputedStyle(l).width)||116);this.d=h.clientHeight*(pair&&tall?.25:.5)-bar.clientHeight/2},
  draw(p){this.p=p;if(!this.on)return;const q=1-p;this.el.style.transform=p>=1?'':`translateY(${(this.d*q).toFixed(2)}px) scale(${(this.k**q).toFixed(4)})`;this.el.style.pointerEvents=p>=1?'':'none'}};
const frame=(b,cls='')=>`<div class="shop btn-${esc(S().look.buttons)} ${lit(S())?'lit':''} ${cls}" style="${themeVars(S())}"><button class="skip" data-act="skip">Skip to content</button>${header()}<main id="main" tabindex="-1">${b}</main>${footer()}</div>`;


/* ---------- orders, used by both websites ---------- */
const thumbOf=i=>{const p=byId(i.id);return th((p?.colors.find(c=>c.name===i.color)||p?.colors[0])?.imgs[0])};
const STEPS=[['new','Received'],['packed','Packed'],['shipped','On the way'],['delivered','Delivered']];
const stepsHTML=o=>o.status==='cancelled'?'<p class="err">This order was cancelled.</p>':`<ol class="steps">${STEPS.map(([k,l],i)=>`<li class="${i<=STEPS.findIndex(s=>s[0]===o.status)?'on':''}">${l}</li>`).join('')}</ol>`;
const orderBox=o=>`<div class="obox"><ul class="lines mini">${o.items.map(i=>`<li>${thumbOf(i)?`<img src="${thumbOf(i)}" alt="">`:'<span></span>'}<div>${esc(i.name)}<small>${esc(i.color)}, ${esc(i.size)} × ${i.qty}</small></div><b>${LE(i.price*i.qty)}</b></li>`).join('')}</ul><dl><dt>Subtotal</dt><dd>${LE(o.sub)}</dd>${o.discount?`<dt>Discount ${esc(o.code)}</dt><dd>−${LE(o.discount)}</dd>`:''}<dt>Delivery</dt><dd>${o.fee?LE(o.fee):'Free'}</dd><dt class="tot">Total</dt><dd class="tot">${LE(o.total)}</dd></dl></div>`;
const guideTable=t=>{const r=t.split('\n').filter(Boolean).map(l=>l.split('|').map(x=>esc(x.trim())));return `<table><thead><tr>${r[0].map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${r.slice(1).map(q=>`<tr>${q.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`};

/* ---------- dialogs ---------- */
function openModal(html,cls=''){const d=$('#modal');d.style.cssText=S()?themeVars(S()):'';d.className='modal shopx btn-'+(S()?.look.buttons||'slanted')+' '+cls;d.innerHTML=html;if(!d.open)d.showModal()}
const closeAll=()=>$$('dialog').forEach(d=>d.open&&d.close());
