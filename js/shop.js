// Skylo shop website. All products, prices, texts and settings come from the database.
const ui={proof:'',cards:{},claim:'',cardWait:'',f:{size:'',color:'',sort:'new',stock:false,q:''},pick:{},co:{},coErr:{},code:'',codeDoc:null,track:null,last:null,busy:false};
const Store={data:{settings:null,products:null,cart:[]}};
const saveCart=()=>{try{localStorage.setItem('skylo-bag',JSON.stringify(Store.data.cart))}catch(e){}};

/* ---------- shop ---------- */
const SORTS=[['new','Newest'],['low','Price, low to high'],['high','Price, high to low'],['name','Name, A to Z']];
// One choice above the products: a quiet button that opens a small panel. Sizes are tiles, colours are dots, the order is a list. ui.fo is the open one.
const filt=(k,l,v,list)=>{const open=ui.fo===k,now=k==='sort'?list.find(x=>x[0]===v)?.[1]:v;return `<div class="fd fd-${k} ${now?'set':''}"><button class="fdb" id="f-${k}" data-act="fopen" data-k="${k}" aria-expanded="${open}" aria-controls="fp-${k}" aria-label="${l}${now?': '+esc(now):''}"><span>${l}</span>${now?`<b>${esc(now)}</b>`:''}${I(IC.down,16)}</button><div class="fdp" id="fp-${k}" role="group" aria-label="${l}" ${open?'':'hidden'}>${list.map(([x,t])=>`<button data-act="fset" data-k="${k}" data-v="${esc(x)}" aria-pressed="${x===v}">${k==='color'?`<i style="--c:${hexOk(t)}"></i>${esc(x)}`:esc(t)}</button>`).join('')}</div></div>`};
const fshow=k=>{ui.fo=k;$$('.fdb').forEach(b=>{const on=b.dataset.k===k;b.setAttribute('aria-expanded',on);b.nextElementSibling.hidden=!on})};
// What a search looks through. In Arabic, the Arabic names count too
const words=(p,more='')=>{const a=[p.name,p.category,...p.colors.map(c=>c.name)];return [...a,...(Lang.on?a.map(x=>Lang.tr(x)):[]),more].join(' ').toLowerCase()};
function shopHTML(k){const s=S(),cat=s.categories.find(c=>slug(c)===k),f=ui.f;let a=PR();
  const title=cat||({new:'New in',sale:'Sale'}[k])||(f.q?`Results for “${f.q}”`:'All products');
  if(cat)a=a.filter(p=>p.category===cat);if(k==='new')a=a.filter(p=>p.isNew);if(k==='sale')a=a.filter(p=>p.was>p.price);
  if(f.q){const q=f.q.toLowerCase();a=a.filter(p=>words(p,p.desc).includes(q))}
  const many=a.length>3||f.size||f.color||f.stock; // a handful of products needs no filters
  const sizes=[...new Set(a.flatMap(p=>p.sizes))],cols=[...new Map(a.flatMap(p=>p.colors).map(c=>[c.name,c.hex]))];
  if(f.size)a=a.filter(p=>p.colors.some(c=>stockOf(p,c.name,f.size)>0));if(f.color)a=a.filter(p=>p.colors.some(c=>c.name===f.color));if(f.stock)a=a.filter(totalStock);
  a=[...a].sort({new:(x,y)=>y.isNew-x.isNew||x.created-y.created,low:(x,y)=>x.price-y.price,high:(x,y)=>y.price-x.price,name:(x,y)=>x.name.localeCompare(y.name)}[f.sort]);
  const any=f.size||f.color||f.stock;
  return `<section class="shead"><div class="wrap"><h1>${esc(title)}</h1><nav class="chips" aria-label="Categories">${[['','All'],...s.categories.map(c=>[slug(c),c])].map(([v,l])=>`<a href="#shop${v?'-'+v:''}" ${v===(k||'')?'aria-current="page"':''}>${esc(l)}</a>`).join('')}</nav></div></section>
  <section class="wrap sec first"><div class="filters ${many?'':'bare'}">${many?`${filt('size','Size',f.size,sizes.map(x=>[x,x]))}${filt('color','Colour',f.color,cols)}<label class="ck"><input type="checkbox" id="f-stock" data-f="stock" ${f.stock?'checked':''}>In stock only</label>${any?'<button class="fclr" data-act="clearf">Clear</button>':''}`:''}<span class="count" role="status">${a.length} ${a.length===1?'product':'products'}</span>${many?filt('sort','Sort by',f.sort,SORTS):''}</div>
  ${a.length===1&&!many?feature(a[0]):a.length?grid(a):`<div class="none"><h2>Nothing matches yet</h2><p>Try another size or colour, or clear the filters to see everything.</p><button class="btn" data-act="clearf"><span>Clear filters</span></button></div>`}</section>`}

/* ---------- product ---------- */
function pickOf(p){const k=ui.pick[p.id]??={c:p.colors.findIndex(c=>p.sizes.some(s=>stockOf(p,c.name,s))),s:p.sizes.length===1?p.sizes[0]:'',q:1};if(!p.colors[k.c])k.c=0;return k}
const guideFor=p=>(S().sizeGuide||[]).find(g=>g.categories.includes(p.category)&&g.table.trim());
const colourHTML=p=>{const k=pickOf(p),c=p.colors[k.c];return `<div class="opt"><p>Colour <b>${esc(c?.name)}</b></p><div class="sw">${p.colors.map((x,i)=>`<button data-act="col" data-id="${esc(p.id)}" data-i="${i}" aria-pressed="${i===k.c}" aria-label="${esc(x.name)}" style="--c:${hexOk(x.hex)}"></button>`).join('')}</div></div>`};
const sizeHTML=(p,compact)=>{const k=pickOf(p),c=p.colors[k.c],left=k.s?stockOf(p,c.name,k.s):null;return `<div class="opt"><p>Size <b>${esc(k.s||'')}</b>${compact?'':canFit(p)?`<button class="tl fl" data-act="fit" data-id="${esc(p.id)}">${I(IC.ruler,18)}${esc(S().fit.link)}</button>`:p.sizes.length>1&&guideFor(p)?`<button class="tl" data-act="guide" data-id="${esc(p.id)}">Size guide</button>`:''}</p><div class="sizes">${p.sizes.map(s=>`<button data-act="size" data-id="${esc(p.id)}" data-s="${esc(s)}" aria-pressed="${s===k.s}" ${c&&stockOf(p,c.name,s)?'':'disabled title="Sold out"'}>${esc(s)}</button>`).join('')}</div>${left!==null&&left<=5&&left>0?`<p class="low">Only ${left} left in this size</p>`:''}${ui.need===p.id?'<p class="err" role="alert">Choose a size first</p>':''}</div>`};
const options=(p,compact)=>colourHTML(p)+sizeHTML(p,compact);
function productHTML(id){const p=byId(id);if(!p||!p.visible)return missing('This product is no longer available');
  const k=pickOf(p),c=p.colors[k.c]||{imgs:[]},im=shotsOf(p),out=!totalStock(p),s=S(),v=viewOf(p),pay=payOpts(),rel=PR().filter(x=>x.id!==p.id).sort((a,b)=>(b.category!==p.category)-(a.category!==p.category)||b.featured-a.featured).slice(0,4);
  return `<section class="stage"><div class="gal" data-id="${esc(p.id)}" ${im.length>1?'data-act="view" data-d="1"':''}>${im.map((x,i)=>{const g=Cut.get(x);return `<img src="${g?g.u:th(x)}" data-i="${i}" class="${i===v?'on':''} ${g?shotClass(g):'wait'}" alt="${esc(`${p.name} in ${c.name}, view ${i+1}`)}" ${i===v?'':'aria-hidden="true"'} draggable="false">`}).join('')||'<span class="noimg">No photo yet</span>'}</div>
  ${im.length>1?`<div class="views" role="group" aria-label="Photos">${im.map((x,i)=>`<button data-act="view" data-i="${i}" aria-label="Photo ${i+1} of ${im.length}" aria-pressed="${i===v}"></button>`).join('')}</div>`:''}
  <div class="pi"><a class="crumb" href="#shop-${slug(p.category)}">${esc(p.category)}</a><h1>${esc(p.name)}</h1>${price(p)}${p.desc?`<p class="lead">${esc(p.desc)}</p>`:''}${colourHTML(p)}</div>
  <div class="pb">${sizeHTML(p)}
  <div class="act"><div class="qty"><button data-act="pq" data-d="-1" data-id="${esc(p.id)}" aria-label="Fewer">−</button><output>${k.q}</output><button data-act="pq" data-d="1" data-id="${esc(p.id)}" aria-label="More">+</button></div><button class="btn wide" data-act="add" data-id="${esc(p.id)}" ${out?'disabled':''}><span>${out?'Sold out':'Add to bag'}</span></button></div>${out?'':`<button class="btn aqua wide" data-act="buy" data-id="${esc(p.id)}"><span>Buy it now</span></button>`}${perksHTML()}</div></section>
  <section class="wrap det">${p.details?`<details open><summary>Fabric and fit${I(IC.plus,18)}</summary>${paras(p.details)}</details>`:''}<details><summary>Delivery${I(IC.plus,18)}</summary><p>${freeLines().length?`${freeLines().map(esc).join('. ')}. Otherwise from ${LE(Math.min(...s.delivery.zones.map(z=>+z.fee)))}, depending on your governorate.`:'The fee depends on your governorate and shows at checkout.'}</p></details>${pay.length?`<details><summary>Payment${I(IC.plus,18)}</summary><p>${pay.map(x=>`${x[1]}${x[3]?`, <b>${esc(x[3])}</b>`:''}. ${esc(x[2])}`).join('<br>')}</p></details>`:''}${s.contact.whatsapp?`<details><summary>Questions${I(IC.plus,18)}</summary><p>Not sure about your size or your order? <a href="https://wa.me/${wa(s.contact.whatsapp)}">Ask us on WhatsApp</a></p></details>`:''}</section>
  ${closeHTML(p,c)}
  ${rel.length?`<section class="wrap sec"><h2>Goes well with it</h2>${rel.length===1?feature(rel[0]):grid(rel)}</section>`:''}`}
/* The product page opens on an empty page with only the piece in the middle. Cut (cut.js) removes each photo's background. */
const shotClass=g=>(g.raw?'raw ':'')+(g.low?'low':'');
const shotsOf=p=>Cut.sort((p.colors[pickOf(p).c]?.imgs||[]).filter(th));
const viewOf=p=>{const v=pickOf(p).v||0;return v<shotsOf(p).length?v:0};
const readyShots=p=>Promise.all(shotsOf(p).map(Cut.small));
async function showShots(){const g=$('.stage .gal'),p=g&&byId(g.dataset.id);if(!p)return;let a=shotsOf(p);const put=(m,i)=>{const c=Cut.get(m),e=$(`img[data-i="${i}"]`,g);if(!e||!c||e.src===c.u)return;const first=e.classList.contains('wait');e.src=c.u;e.className=(e.classList.contains('on')?'on ':'')+shotClass(c);if(first&&!calm.matches)e.animate([{opacity:0},{}],300)};
  if(!a.every(Cut.get)){await readyShots(p);if(!g.isConnected)return;a=shotsOf(p);a.forEach(put)}
  const v=viewOf(p);for(const i of [v,...a.keys()].filter((x,n)=>!n||x!==v)){await Cut.big(a[i]);if(!g.isConnected)return;put(a[i],i)}}
function turn(p,v){pickOf(p).v=v;$$('.gal img').forEach((e,i)=>{e.classList.toggle('on',i===v);e.toggleAttribute('aria-hidden',i!==v);if(i!==v)e.setAttribute('aria-hidden','true')});$$('.views button').forEach((e,i)=>e.setAttribute('aria-pressed',i===v))}
function step(d){const g=$('.stage .gal'),p=g&&byId(g.dataset.id),n=p?shotsOf(p).length:0;if(n>1)turn(p,(viewOf(p)+d+n)%n)}
const missing=t=>`<section class="wrap sec none"><h1>${esc(t)}</h1><p>Have a look at everything else we have in stock.</p>${btn('Go to the shop','shop')}</section>`;

/* ---------- bag ---------- */
function lines(){return Store.data.cart.map((i,n)=>{const p=byId(i.id),c=p?.colors.find(c=>c.name===i.color);return p&&c?{...i,n,p,c,max:stockOf(p,i.color,i.size)}:null}).filter(Boolean)}
// The stamp card of the phone number typed at checkout. undefined: not read yet, null: could not be read
const okPhone=p=>/^01[0125]\d{8}$/.test(p);
const cardNow=()=>{const p=normPhone(ui.co.phone);return S().card?.on&&okPhone(p)?ui.cards[p]:null};
async function loadCard(phone){if(!S().card?.on||!okPhone(phone)||ui.cards[phone]!==undefined||ui.cardWait===phone)return;ui.cardWait=phone;let k=null;
  try{const d=await FB.getDoc(FB.doc(db,'cards',phone));k=d.exists()?d.data():{}}catch(e){console.warn('stamp card',e.code)}
  ui.cards[phone]=k;if(ui.cardWait===phone)ui.cardWait='';if(location.hash==='#checkout')drawSum();else if(k&&location.hash.startsWith('#order-'))render(true)}
function drawSum(){const b=$('#sum');if(!b)return;const c=$('#co-code'),val=c?.value,foc=document.activeElement===c;b.innerHTML=sumHTML();const n=$('#co-code');if(n&&val!==undefined){n.value=val;if(foc)n.focus()}drawProof()}
const claimHTML=()=>{const c=S().card,a=cardNow()?.gifts||[];return a.length?`<div class="claims">${a.map(g=>`<label class="ck"><input type="checkbox" id="cl-${esc(g.id)}" data-claim="${esc(g.id)}" ${ui.claim===g.id?'checked':''}><span>${esc(fill(c.claim,{reward:g.name}))}<small>${esc(g.kind==='piece'?fill(c.claimPiece,{amount:LE(g.max)}):c.claimNote)}</small></span></label>`).join('')}</div>`:''};
function totals(zone){const L=lines(),d=S().delivery,sub=L.reduce((a,l)=>a+l.p.price*l.qty,0),discount=codeValue(ui.codeDoc,sub),code=discount?ui.codeDoc:null,z=d.zones.find(z=>z.name===zone),n=L.reduce((a,l)=>a+l.qty,0),f=freeOf(),free=f.over>0&&sub-discount>=f.over||f.qty>0&&n>=f.qty,card=!!z&&!free&&+z.fee>0&&cardNow()?.free>0,fee=!z?null:free||card?0:+z.fee,save=payoffOf(S(),sub,discount),payoff=ui.co.pay==='instapay'?save:0;
  return {reward:card?'delivery':'',L,n,sub,discount,code:code?.code||'',z,free,fee,save,payoff,total:sub-discount-payoff+(fee||0)}}
const lineImg=c=>{const m=c.imgs.find(th);return m?cutImg(m):'<span></span>'};
const lineHTML=l=>`<li><a href="#product-${esc(l.p.id)}">${lineImg(l.c)}</a><div><a href="#product-${esc(l.p.id)}">${esc(l.p.name)}</a><small>${esc(l.color)}, ${esc(l.size)}</small><div class="qty sm"><button data-act="cq" data-n="${l.n}" data-d="-1" aria-label="Fewer">−</button><output>${l.qty}</output><button data-act="cq" data-n="${l.n}" data-d="1" ${l.qty>=l.max?'disabled':''} aria-label="More">+</button></div></div><div class="r"><b>${LE(l.p.price*l.qty)}</b><button class="tl" data-act="rm" data-n="${l.n}">Remove</button></div></li>`;
function drawerHTML(){const t=totals();
  return `<div class="dh"><h2>Your bag</h2><button class="ib" data-act="close" aria-label="Close">${I(IC.x)}</button></div>${t.L.length?`${freeHTML(t.n,t.sub-t.discount,t.free)}<ul class="lines">${t.L.map(lineHTML).join('')}</ul><div class="df"><p><span>Subtotal</span><b>${LE(t.sub)}</b></p><small>Delivery is worked out at checkout.</small><a class="btn wide" href="#checkout" data-act="close"><span>Checkout</span></a></div>`:`<div class="empty"><p>Your bag is empty.</p><a class="btn" href="#shop" data-act="close"><span>Start shopping</span></a></div>`}`}
function openBag(){const d=$('#drawer');d.style.cssText=themeVars(S());d.className='drawer shopx btn-'+S().look.buttons;d.innerHTML=drawerHTML();if(!d.open)d.showModal();showCuts(d)}
function addToBag(p,go){const k=pickOf(p),c=p.colors[k.c];if(!k.s){ui.need=p.id;return false}
  const max=stockOf(p,c.name,k.s),e=Store.data.cart.find(i=>i.id===p.id&&i.color===c.name&&i.size===k.s);if((e?.qty||0)+k.q>max){toast(`Only ${max} of these left${e?`, and ${e.qty} already in your bag`:''}.`);return false}
  if(e)e.qty+=k.q;else Store.data.cart.push({id:p.id,color:c.name,size:k.s,qty:k.q});k.q=1;ui.need='';saveCart();return true}
const quickHTML=p=>{const k=pickOf(p),c=p.colors[k.c];return `<button class="ib xx" data-act="close" aria-label="Close">${I(IC.x)}</button><div class="quick"><figure>${c?.imgs.find(th)?cutImg(c.imgs.find(th)):''}</figure><div><h2>${esc(p.name)}</h2>${price(p)}${options(p,1)}<button class="btn wide" data-act="add" data-id="${esc(p.id)}"><span>Add to bag</span></button><a class="tl" href="#product-${esc(p.id)}" data-act="close">See full details</a></div></div>`};

/* ---------- checkout ---------- */
const F=(id,l,o={})=>{const v=ui.co[id]||'',e=ui.coErr[id];return `<div class="fld ${o.c||''}"><label for="co-${id}">${l}${o.opt?' <i>(optional)</i>':''}</label>${o.sel?`<select id="co-${id}" data-co="${id}"><option value="">Choose</option>${o.sel.map(x=>`<option value="${esc(x)}" ${x===v?'selected':''}>${esc(x)}</option>`).join('')}</select>`:o.area?`<textarea id="co-${id}" data-co="${id}" rows="2">${esc(v)}</textarea>`:`<input id="co-${id}" data-co="${id}" value="${esc(v)}" type="${o.t||'text'}" autocomplete="${o.a||'off'}" ${o.m?`inputmode="${o.m}"`:''} ${e?`aria-invalid="true" aria-describedby="e-${id}"`:''}>`}${e?`<p class="err" id="e-${id}">${e}</p>`:''}</div>`};
const payOpts=()=>{const p=S().payments;return [p.cod&&['cod','Cash on delivery','Pay the courier when your parcel arrives.'],p.instapay&&['instapay','InstaPay',p.instapayHandle?`Transfer to ${p.instapayHandle} and we confirm by phone.`:'We send you the transfer details by phone.',payoffOn(S())?fill(S().payoff.badge,{percent:+S().payoff.percent}):'']].filter(Boolean)};
// Under the total: what InstaPay would save, with a press to switch to it
const payHint=t=>{const p=S().payoff;if(!payoffOn(S())||!t.L.length)return '';if(t.discount&&!p.codes)return p.noCode?`<p class="pnote">${esc(p.noCode)}</p>`:'';return t.save&&!t.payoff&&p.hint?`<button type="button" class="phint" data-act="payinsta">${esc(fill(p.hint,{amount:LE(t.save),percent:+p.percent}))}</button>`:''};
function sumHTML(){const t=totals(ui.co.zone);return `<h2>Your order</h2><ul class="lines mini">${t.L.map(l=>`<li>${lineImg(l.c)}<div>${esc(l.p.name)}<small>${esc(l.color)}, ${esc(l.size)} × ${l.qty}</small></div><b>${LE(l.p.price*l.qty)}</b></li>`).join('')}</ul>
  <form class="code" data-form="code"><label class="vh" for="co-code">Discount code</label><input id="co-code" placeholder="Discount code" value="${esc(ui.code)}"><button class="btn line"><span>Apply</span></button></form>${ui.codeMsg?`<p class="${t.code?'ok':'err'}">${esc(ui.codeMsg)}</p>`:''}
  <dl><dt>Subtotal</dt><dd>${LE(t.sub)}</dd>${t.discount?`<dt>Discount ${esc(t.code)}</dt><dd>−${LE(t.discount)}</dd>`:''}${t.payoff?`<dt>${esc(S().payoff.line||PAYOFF.line)}</dt><dd>−${LE(t.payoff)}</dd>`:''}<dt>Delivery</dt><dd>${t.fee===null?'Choose governorate':t.fee?LE(t.fee):'Free'}</dd><dt class="tot">Total</dt><dd class="tot">${LE(t.total)}</dd></dl>${t.reward?`<p class="ok">${esc(fill(S().card.used,{reward:rewardsOf(S().card).find(r=>r.kind==='delivery')?.name||'Free delivery'}))}</p>`:''}${payHint(t)}${claimHTML()}`}
const agree=()=>{const a=['terms','privacy'].map(i=>S().pages.find(p=>p.id===i)).filter(Boolean);return a.length?`<p class="agree">By placing your order you agree to our ${a.map(p=>`<a href="#page-${p.id}">${esc(p.title.toLowerCase())}</a>`).join(' and ')}.</p>`:''};
// Payment and the order button sit in the order box, under the total. They belong to the form through form="cof".
// The transfer photo: what to send, where to, and the button to attach it. It shows only while InstaPay is chosen
const needProof=()=>proofOn(S())&&ui.co.pay==='instapay';
function proofHTML(){if(!needProof())return '';const p=S().proof,t=totals(ui.co.zone),to=S().payments.instapayHandle,e=ui.coErr.proof,pick=l=>`<label class="btn line wide"><span>${esc(l)}</span><input type="file" id="co-proof" data-proof accept="image/*" class="vh" ${e?'aria-invalid="true" aria-describedby="e-proof"':''}></label>`;
  return `<div class="proof"><h3>${esc(p.title)}</h3>${t.fee===null?`<p>${esc(p.zone)}</p>`:`<p>${esc(fill(p.text,{amount:'\u0001'})).replace('\u0001',`<b>${LE(t.total)}</b>`)}</p><p class="pto"><b>${esc(to)}</b><button type="button" class="tl" data-act="copyto">Copy</button></p><p>${esc(p.then)}</p>${ui.proof?`<div class="pshot"><img src="${imgOk(ui.proof)}" alt=""><b>${esc(p.done)}</b></div>${pick('Change photo')}`:pick(p.button)}`}${e?`<p class="err" id="e-proof" role="alert">${esc(e)}</p>`:''}</div>`}
function drawProof(){const b=$('#proof'),h=proofHTML();if(b&&b.was!==h){b.innerHTML=h;b.was=h}}
// Makes the photo small enough to send with the order, and still easy to read
async function shrink(file){const im=new Image(),u=URL.createObjectURL(file);try{im.src=u;await im.decode();let side=1600,q=.82,out;
    do{const k=Math.min(1,side/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);out=c.toDataURL('image/jpeg',q);side*=.8;q=Math.max(.5,q-.08)}while(out.length>55e4&&side>300);
    if(out.length>65e4)throw Error('too big');return out}finally{URL.revokeObjectURL(u)}}
async function attach(t){const f=t.files?.[0];if(!f)return;try{ui.proof=await shrink(f);delete ui.coErr.proof}catch(e){console.warn('photo',e.message);ui.coErr.proof='We could not open this photo. Try a screenshot, or a JPG or PNG photo.'}drawProof();$('#co-proof')?.focus({preventScroll:true})}
// What was typed survives a trip to the InstaPay app, also when the phone closes the page meanwhile. It is gone when the tab closes or the order is placed
const keepCo=()=>{try{sessionStorage.setItem('skylo-co',JSON.stringify({co:ui.co,code:ui.code,codeDoc:ui.codeDoc,codeMsg:ui.codeMsg}))}catch(e){}};
function checkoutHTML(){loadCard(normPhone(ui.co.phone));if(!lines().length)return `<section class="wrap sec none"><h1>Your bag is empty</h1><p>Add something you like and come back here to check out.</p>${btn('Go to the shop','shop')}</section>`;
  const po=payOpts();if(!po.some(x=>x[0]===ui.co.pay))ui.co.pay=po[0]?.[0];const z=S().delivery.zones.find(z=>z.name===ui.co.zone);
  return `<section class="wrap check"><form id="cof" data-form="checkout" novalidate><h1>Checkout</h1><fieldset><legend>Contact</legend>${F('name','Full name',{a:'name',c:'w2'})}${F('phone','Mobile number',{t:'tel',a:'tel',m:'tel'})}${F('email','Email',{t:'email',a:'email',opt:1})}</fieldset>
  <fieldset><legend>Delivery</legend>${F('zone','Governorate',{sel:S().delivery.zones.map(z=>z.name)})}${F('city','City or area',{a:'address-level2'})}${F('address','Street, building, floor, apartment',{a:'street-address',c:'w2'})}${F('note','Note for the courier',{area:1,opt:1,c:'w2'})}<p class="eta" id="eta">${z?.days?`Arrives in ${esc(z.days)}.`:''}</p></fieldset></form>
  <aside class="sumbox"><div id="sum">${sumHTML()}</div>
  <fieldset class="pay"><legend>Payment</legend>${po.map(([v,l,d,off])=>`<label><input type="radio" form="cof" name="pay" data-co="pay" value="${v}" ${ui.co.pay===v?'checked':''}><span><b>${l}</b><small>${esc(d)}</small></span>${off?`<em class="poff">${esc(off)}</em>`:''}</label>`).join('')||'<p>No payment method is switched on. Please contact us to order.</p>'}</fieldset>
  <div id="proof">${proofHTML()}</div>
  <button form="cof" class="btn wide big" ${po.length?'':'disabled'}><span>Place order</span></button>${agree()}</aside></section>`}
function validate(){const c=ui.co,e={};if((c.name||'').trim().length<3)e.name='Enter your full name';if(!/^01[0125]\d{8}$/.test(normPhone(c.phone)))e.phone='Enter an 11-digit Egyptian mobile number, like 0100 123 4567';if(c.email&&!/^\S+@\S+\.\S+$/.test(c.email))e.email='Check this email address';if(!c.zone)e.zone='Choose your governorate';if(!(c.city||'').trim())e.city='Enter your city or area';if((c.address||'').trim().length<5)e.address='Enter your street and building';if(needProof()&&!ui.proof)e.proof=S().proof.missing||PROOF.missing;return ui.coErr=e}
async function placeOrder(again){
  if(ui.busy)return;const seen=totals(ui.co.zone),c=ui.co,phone=normPhone(c.phone),claim=cardNow()?.gifts?.some(g=>g.id===ui.claim)?ui.claim:'';if(!seen.L.length)return;const proof=needProof()?ui.proof:'';
  // The database checks every line against the real product, and it can only look at so many in one order
  const kinds=new Set(seen.L.map(l=>l.id)).size,most=8-(seen.reward?2:0)-(seen.code?1:0)-(proof?1:0);if(seen.L.length>10||kinds>most)return toast(seen.L.length>10?'One order can have up to 10 different lines. Please split it into two orders.':`One order can have up to ${most} different products. Please split it into two orders.`,6000);
  const want={};seen.L.forEach(l=>{const w=want[l.id]??={};w[l.color+'|'+l.size]=(w[l.color+'|'+l.size]||0)+l.qty});
  ui.busy=true;const b=$('.btn.big[form=cof]');if(b){b.disabled=true;b.firstChild.textContent='Placing your order…'}
  try{
    // One transaction: read live prices and stock, take the stock, and save the order. All of it happens or none of it.
    const o=await FB.runTransaction(db,async t=>{
      const cr=FB.doc(db,'counters','orders'),cn=await t.get(cr),P={};for(const id in want){const r=FB.doc(db,'products',id),s=await t.get(r);if(!s.exists())throw {say:'Something in your bag is no longer available.'};P[id]={r,d:s.data()}}
      const kr=seen.reward&&FB.doc(db,'cards',phone),kd=kr&&await t.get(kr);if(kr&&!(kd.data()?.free>0)){delete ui.cards[phone];throw {say:'This reward was already used. Check the new total, then place your order again.'}}
      const items=seen.L.map(l=>({id:l.id,name:P[l.id].d.name,color:l.color,size:l.size,qty:l.qty,price:P[l.id].d.price}));
      for(const id in want)for(const k in want[id]){const n=+P[id].d.stock[k]||0;if(n<want[id][k])throw {say:n?`${P[id].d.name} (${k.replace('|',', ')}) has only ${n} left. Update your bag to continue.`:`${P[id].d.name} (${k.replace('|',', ')}) just sold out.`}}
      const sub=items.reduce((a,i)=>a+i.price*i.qty,0);if(sub!==seen.sub)throw {say:'A price in your bag has just changed. Check the new total, then place your order again.'};
      const no='SK'+(cn.data().n+1),tid=await trackId(no,phone),head={no,at:FB.serverTimestamp(),items,sub,discount:seen.discount,code:seen.code,...(seen.payoff?{payoff:seen.payoff}:{}),fee:seen.fee,total:seen.total,pay:c.pay,status:'new'};
      t.set(FB.doc(db,'orders',no),{...head,...(kr?{reward:'delivery'}:{}),...(claim?{claim}:{}),...(proof?{proof:true}:{}),take:want,paid:false,tid,note:(c.note||'').trim().slice(0,500),customer:{name:c.name.trim(),phone,email:(c.email||'').trim(),zone:c.zone,city:c.city.trim(),address:c.address.trim()}});
      if(proof)t.set(FB.doc(db,'proofs',no),{img:proof,at:FB.serverTimestamp()});t.set(FB.doc(db,'track',tid),head);t.update(cr,{n:cn.data().n+1});if(kr)t.update(kr,{free:kd.data().free-1,last:no});
      for(const id in want){const stock={...P[id].d.stock};for(const k in want[id])stock[k]-=want[id][k];t.update(P[id].r,{stock,lastOrder:no})}
      return {...head,...(proof?{proof:true}:{}),at:Date.now(),customer:{name:c.name.trim(),phone,zone:c.zone,city:c.city.trim(),address:c.address.trim()}};
    });
    if(seen.reward&&ui.cards[phone])ui.cards[phone]={...ui.cards[phone],free:ui.cards[phone].free-1};ui.claim='';
    ui.last=o;try{sessionStorage.setItem('skylo-last',JSON.stringify(o))}catch(e){}
    Store.data.cart=[];saveCart();ui.code='';ui.codeDoc=null;ui.codeMsg='';ui.co={...c,note:''};ui.proof='';ui.busy=false;try{sessionStorage.removeItem('skylo-co')}catch(e){}location.hash='order-'+o.no;
  }catch(e){ui.busy=false;if(e.code==='permission-denied'&&!again)return placeOrder(true); // someone else ordered in the same instant: read the stock again
    console.error(e);render(true);toast((e.say||'We could not place your order. Check your connection and try again.')+(proof?` If you already sent the money, contact us${S().contact.phone?' on '+S().contact.phone:''} and we will sort it out.`:''),proof?9000:undefined)}
}
const PAYT={cod:o=>`Cash on delivery. Have ${LE(o.total)} ready for the courier.`,instapay:o=>{const to=S().payments.instapayHandle;if(o.proof)return `InstaPay, ${LE(o.total)}. ${S().proof.thanks||PROOF.thanks}`;return to?`InstaPay. Transfer ${LE(o.total)} to ${to} and we confirm by phone.`:`InstaPay, ${LE(o.total)}. We send you the transfer details by phone.`}};
function orderHTML(no){const mine=ui.last?.no===no,o=mine?ui.last:ui.track?.no===no?ui.track:null;if(!o)return trackHTML();const c=o.customer,ph=c?.phone||o.phone,k=S().card?.on?ui.cards[ph]:null,wait=['new','packed','shipped'].includes(o.status)?piecesOf(o):0;loadCard(ph);
  return `<section class="done"><div class="wrap"><h1>${mine?`Thank you, ${esc(c.name.split(' ')[0])}`:`Order ${esc(o.no)}`}</h1><p>${mine?`Your order number is <b>${esc(o.no)}</b>. We will call <b>${esc(c.phone)}</b> to confirm it.`:`Placed on ${when(o.at)}.`}</p>${stepsHTML(o)}</div></section>${k?`<section class="wrap cardsec">${cardHTML(k,wait,S().card)}</section>`:''}<section class="wrap sec first two">${orderBox(o)}<div>${c?`<h2>Delivering to</h2><p>${esc(c.name)}<br>${esc(c.address)}<br>${esc(c.city)}, ${esc(c.zone)}</p>`:''}<h2>Payment</h2><p>${esc(PAYT[o.pay]?.(o)||'')}</p>${btn('Keep shopping','shop')}</div></section>`}
const trackHTML=()=>`<section class="wrap sec narrow"><h1>Track your order</h1><p>Enter your order number and the mobile number you used at checkout.</p><form data-form="track"><div class="fld"><label for="tr-no">Order number</label><input id="tr-no" placeholder="SK1042" required></div><div class="fld"><label for="tr-ph">Mobile number</label><input id="tr-ph" type="tel" inputmode="tel" required></div>${ui.trErr?`<p class="err" role="alert">${ui.trErr}</p>`:''}<button class="btn"><span>Find my order</span></button></form></section>`;
const pageHTML=id=>{const p=S().pages.find(p=>p.id===id);return p?`<section class="wrap sec first prose doc ${p.id==='story'?'tale':''}"><h1>${esc(p.title)}</h1>${p.id==='story'?taleHTML(p.body):paras(p.body)}</section>`:missing('This page does not exist')};
// Our story: then and now comes after the opening words, before the first heading
const taleHTML=b=>{const s=S().sections.find(x=>x.type==='story'),t=/home|none/.test(s?.at)?'':thenNow(s),h=paras(b),i=h.indexOf('<h2>');return i<0?h+t:h.slice(0,i)+t+h.slice(i)};

/* ---------- routing and actions ---------- */
function shopRoute(h){const m=(p)=>h.startsWith(p)?h.slice(p.length):null;let r;
  if(h===''||h==='home')return homeHTML();if(h==='shop')return shopHTML('');if((r=m('shop-'))!==null)return shopHTML(r);if((r=m('product-'))!==null)return productHTML(r);
  if(h==='checkout')return checkoutHTML();if((r=m('order-'))!==null)return orderHTML(r);if(h==='track')return trackHTML();if(h==='drop'&&dropOn())return dropHTML();if((r=m('page-'))!==null)return pageHTML(r);return missing('This page does not exist')}
const refreshProduct=id=>{const m=$('#modal');if(m.open&&$('.quick',m)){m.innerHTML=quickHTML(byId(id));showCuts(m)}else render(true)};
// The piece flies into the bag
async function fly(src,r){const bag=$('[data-act=bag]'),n=$('.n',bag);if(!src||!r||calm.matches||!bag?.animate)return;const t=bag.getBoundingClientRect(),i=new Image();i.src=src;i.className='fly';i.alt='';const w=Math.min(r.width,260),h=w*1.25,x=r.left+(r.width-w)/2,y=Math.max(r.top,70);i.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;document.body.append(i);
  const dx=t.left+t.width/2-x-w/2,dy=t.top+t.height/2-y-h/2;
  try{await i.animate([{transform:'none',opacity:1},{transform:`translate(${dx*.45}px,${dy*.45-50}px) scale(.6) rotate(-10deg)`,opacity:1,offset:.5},{transform:`translate(${dx}px,${dy}px) scale(.08) rotate(14deg)`,opacity:.5}],{duration:560,easing:'cubic-bezier(.45,0,.3,1)'}).finished}catch(e){}i.remove();n?.animate([{scale:1},{scale:1.7},{scale:1}],{duration:320});}
// Back returns to the page before, at the place where it was left. Someone who arrived straight on this page from a link goes one level up instead.
const Nav={at:history.state?.i||0,ys:{},top:0,
  moved(){this.ys[this.at]=scrollY;const s=history.state,i=s?.i??(this.swap?this.at:this.at+1);this.top=s?.i!=null?this.ys[i]||0:0;if(s?.i==null)history.replaceState({i,from:this.swap?'':this.here},'');this.swap=false;this.at=i;this.here=location.hash.slice(1)},
  up(){const h=decodeURIComponent(location.hash.slice(1)),p=h.startsWith('product-')&&byId(h.slice(8));return p?.category?'shop-'+slug(p.category):p||h.startsWith('order-')?'shop':'home'},
  back(){const s=history.state;if(s?.i>0&&s.from!=='checkout')return history.back();this.swap=true;location.replace('#'+this.up())}};
Nav.here=location.hash.slice(1);if(history.state?.i==null)history.replaceState({i:0,from:''},'');history.scrollRestoration='manual';addEventListener('hashchange',()=>Nav.moved());
const backHTML=h=>h===''||h==='home'?'':`<div class="wrap backbar"><button type="button" class="bk" data-act="back">${I(IC.back)}<span>Back</span></button></div>`;
// Slides a row of photos by one screenful. A new press while it is moving keeps the speed and only moves the goal, so quick presses
// never stop and start. (The browser's own smooth scrolling begins again from zero each time.) Touching or scrolling the row takes over.
const Row={go(r,d){const step=r.clientWidth+parseFloat(getComputedStyle(r).columnGap),max=r.scrollWidth-r.clientWidth,m=r.move??={v:0};
    m.to=Math.min(max,Math.max(0,(Math.round((m.raf?m.to:r.scrollLeft)/step*2)/2+d)*step));
    if(matchMedia('(prefers-reduced-motion:reduce)').matches){r.scrollLeft=m.to;return}
    if(m.raf)return;m.x=r.scrollLeft;m.v=0;r.style.scrollSnapType='none';let last=0;
    const end=()=>{cancelAnimationFrame(m.raf);m.raf=0;r.style.scrollSnapType='';['wheel','touchstart','pointerdown'].forEach(e=>r.removeEventListener(e,end))};
    ['wheel','touchstart','pointerdown'].forEach(e=>r.addEventListener(e,end,{passive:true}));
    const tick=n=>{const t=last?Math.min(.034,(n-last)/1e3):.016,w=11,x=m.x-m.to,k=m.v+w*x,e=Math.exp(-w*t);last=n; // a spring that settles without bouncing
      m.x=m.to+(x+k*t)*e;m.v=(m.v-w*k*t)*e;if(Math.abs(m.x-m.to)<.4&&Math.abs(m.v)<8){r.scrollLeft=m.to;return end()}r.scrollLeft=m.x;m.raf=requestAnimationFrame(tick)};
    m.raf=requestAnimationFrame(tick)}};
const shopAct={
  lang(){Lang.pick(Lang.on?'en':'ar');closeAll();render();scrollTo(0,0)},
  crew(b){Row.go($('.small',b.closest('.side')),+b.dataset.d)},
  totop(){scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});$('.top .home')?.focus({preventScroll:true})},
  back(){Nav.back()},
  skip(){const m=$('#main');m.focus({preventScroll:true});m.scrollIntoView()},
  menu(){const s=S();openModal(`<div class="dh">${logo('word',0)}<button class="ib" data-act="close" aria-label="Close">${I(IC.x)}</button></div><nav class="mm">${menuOf(s.menu.some(m=>m.to==='shop')?s:{menu:[...s.menu,{label:'All products',to:'shop'}]}).map(m=>`<a href="${link(m.to)}" data-act="close">${esc(m.label)}</a>`).join('')}</nav><nav class="ms"><a href="#track" data-act="close">Track your order</a>${s.pages.map(p=>`<a href="#page-${esc(p.id)}" data-act="close">${esc(p.title)}</a>`).join('')}</nav>`,'sidem')},
  search(){openModal(`<form data-form="search" class="srch"><label class="vh" for="q">Search</label><input id="q" type="search" placeholder="Search hoodies, tees, colours" autocomplete="off" autofocus><button class="ib" type="button" data-act="close" aria-label="Close">${I(IC.x)}</button></form><div id="sr" class="sr"></div>`,'topm');drawSearch('')},
  bag:openBag,close:closeAll,
  quick(b){const p=byId(b.dataset.id);if(p.sizes.length===1&&p.colors.length===1){if(addToBag(p)){render(true);openBag()}return}openModal(quickHTML(p),'qk');showCuts($('#modal'))},
  swap(b){const p=byId(b.dataset.id),c=p.colors[b.dataset.i],a=b.closest('.card');$$('.dots button',a).forEach(x=>x.setAttribute('aria-pressed',x===b));const ms=c.imgs.filter(th);$$('.pic img',a).forEach((e,i)=>{if(ms[i])e.outerHTML=cutImg(ms[i],e.classList.contains('backv')?'backv':e.classList.contains('front')?'front':'',e.dataset.big)});showCuts(a);pickOf(p).c=+b.dataset.i;pickOf(p).s=p.sizes.length===1?p.sizes[0]:''},
  col(b){const p=byId(b.dataset.id),k=pickOf(p);k.c=+b.dataset.i;if(!stockOf(p,p.colors[k.c].name,k.s))k.s=p.sizes.length===1?p.sizes[0]:'';refreshProduct(p.id);if(!calm.matches)$('.gal .on:not(.wait)')?.animate([{opacity:0},{}],300)},
  view(b){if(b.dataset.i)turn(byId($('.gal').dataset.id),+b.dataset.i);else if(!swiped)step(1)},
  size(b){pickOf(byId(b.dataset.id)).s=b.dataset.s;ui.need='';refreshProduct(b.dataset.id)},
  pq(b){const p=byId(b.dataset.id),k=pickOf(p),mx=k.s?stockOf(p,p.colors[k.c].name,k.s):10;k.q=Math.max(1,Math.min(mx,k.q+ +b.dataset.d));render(true)},
  async add(b){const p=byId(b.dataset.id),im=$('#modal').open?$('#modal figure img'):$('.gal .on'),r=im?.getBoundingClientRect(),src=im?.src;if(addToBag(p)){$('#modal').open&&$('#modal').close();render(true);await fly(src,r);openBag()}else{refreshProduct(p.id);$$('.sizes').forEach(s=>s.classList.add('nudge'))}},
  buy(b){const p=byId(b.dataset.id);if(addToBag(p))location.hash='checkout';else refreshProduct(p.id)},
  guide(b){const p=byId(b.dataset.id),g=guideFor(p);openModal(`<div class="dh"><h2>${canFit(p)?esc(S().fit.title):'Size guide'}</h2><button class="ib" data-act="close" aria-label="Close">${I(IC.x)}</button></div>${canFit(p)?fitTabs(p,'guide'):''}${guideTable(g.table)}`,'fitm')},
  fit(b){const t=ui.fit;if(t&&t.id!==b.dataset.id){delete t.res;delete t.err}drawFit(byId(b.dataset.id));if(ui.fit)ui.fit.id=b.dataset.id},
  fitpick(b){const p=byId(b.dataset.id),k=pickOf(p);if(+b.dataset.i!==k.c){k.c=+b.dataset.i;k.v=0}k.s=b.dataset.s;k.q=1;ui.need='';closeAll();render(true)},
  cq(b){const l=lines().find(l=>l.n===+b.dataset.n),i=Store.data.cart[l.n];i.qty=Math.min(l.max,i.qty+ +b.dataset.d);if(i.qty<1)Store.data.cart.splice(l.n,1);saveCart();render(true);openBag()},
  rm(b){Store.data.cart.splice(+b.dataset.n,1);saveCart();render(true);openBag()},
  fopen(b){fshow(ui.fo===b.dataset.k?'':b.dataset.k)},
  fset(b){const {k,v}=b.dataset;ui.f[k]=k!=='sort'&&ui.f[k]===v?'':v;ui.fo='';render(true);$('#f-'+k)?.focus({preventScroll:true})}, // the chosen size or colour, pressed again, is taken off
  copyto(){const v=S().payments.instapayHandle;navigator.clipboard.writeText(v).then(()=>toast('Copied'),()=>toast(v))},
  payinsta(){ui.co.pay='instapay';const r=$('.pay input[value=instapay]');if(r)r.checked=true;keepCo();drawSum();r?.focus({preventScroll:true})},
  clearf(){ui.fo='';ui.f={size:'',color:'',sort:'new',stock:false,q:''};render(true)}
};
function drawSearch(q){q=q.toLowerCase().trim();const a=PR().filter(p=>!q||words(p).includes(q)).slice(0,6);$('#sr').innerHTML=a.map(p=>`<a href="#product-${esc(p.id)}" data-act="close"><img src="${th(p.colors[0]?.imgs[0])}" alt=""><span>${esc(p.name)}</span><b>${LE(p.price)}</b></a>`).join('')||'<p>No matches. Try “hoodie” or “black”.</p>'}
// The size calculator. What people type stays in this page: it is never saved or sent.
const drawFit=p=>openModal(fitHTML(p,ui.fit??={fit:0},p.colors[pickOf(p).c],guideFor(p)),'fitm');
const numOf=v=>parseFloat(String(v).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[,٫]/g,'.'));
async function join(f,done){const v=$('input',f).value.trim();if(v.length<5)return toast('Enter your phone number or email.');try{await FB.addDoc(FB.collection(db,'subscribers'),{contact:v.slice(0,120),at:FB.serverTimestamp()});f.innerHTML=`<p class="thanks">${esc(done)}</p>`}catch(e){toast('That did not go through. Try again in a moment.')}}
const shopForm={
  rsvp:f=>join(f,S().drop.done),
  fit(f){const p=byId(f.dataset.id),t=ui.fit={id:p.id,h:$('#fit-h').value.trim(),w:$('#fit-w').value.trim(),fit:+($('[name=fit]:checked',f)?.value||0)},w=numOf(t.w);let h=numOf(t.h);if(h>=1.2&&h<=2.3)h=Math.round(h*100); // 1.75 means 175 cm
    const e={};if(!(h>=120&&h<=230))e.h='Type your height in cm, for example 175.';if(!(w>=30&&w<=250))e.w='Type your weight in kg, for example 75.';
    if(Object.keys(e).length)t.err=e;else{t.h=String(h);t.res=fitFind(p,h,w,t.fit)}
    drawFit(p);const el=t.err?$('#fit-'+Object.keys(e)[0]):$('.fbig');el?.focus({preventScroll:true});if(!t.err)$('.fr').scrollIntoView({block:'nearest',behavior:calm.matches?'auto':'smooth'})},
  search(){ui.f={size:'',color:'',sort:'new',stock:false,q:$('#q').value.trim()};closeAll();if(location.hash==='#shop')render();else location.hash='shop'},
  news:f=>join(f,'You are on the list.'),
  async code(){const v=$('#co-code').value.trim().toUpperCase().replace(/\//g,'');ui.code=v;ui.codeDoc=null;ui.codeMsg='';$('#sum').classList.add('ld');
    if(v)try{const d=await FB.getDoc(FB.doc(db,'codes',v));const c=d.exists()?d.data():null;ui.codeDoc=c&&{...c,code:v};ui.codeMsg=!c?'This code is not valid':totals().code?`${v} applied`:`This code needs an order of at least ${LE(c.min)}`}catch(e){ui.codeMsg=e.code==='permission-denied'?'This code is not valid':'We could not check this code. Try again.'}const box=$('#sum');if(box){box.classList.remove('ld');box.innerHTML=sumHTML();drawProof()}keepCo()},
  checkout(){const e=validate(),k=Object.keys(e);if(k.length){render(true);$('#co-'+k[0])?.focus();return}placeOrder()},
  async track(){const n=$('#tr-no').value.trim().toUpperCase().replace(/^#/,''),ph=normPhone($('#tr-ph').value);$('#main').innerHTML=SK.order();try{const d=await FB.getDoc(FB.doc(db,'track',await trackId(n,ph)));if(d.exists()){const o=d.data();ui.track={...o,at:toMs(o.at),phone:ph};delete ui.cards[ph];ui.last=null;ui.trErr='';if(location.hash==='#order-'+n)render();else location.hash='order-'+n;return}ui.trErr='We could not find an order with that number and phone.'}catch(e){ui.trErr='We could not check right now. Try again in a moment.'}render(true);$('#tr-no').value=n;$('#tr-ph').value=ph}
};
