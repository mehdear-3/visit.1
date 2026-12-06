// آیکون‌ها (جایگزین اموجی)، لوگو، جداکننده‌ی سه‌رقمی، روز و شب، افکت‌ها
V.IC={
 home:'<path d="M4 11l8-7 8 7v9a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z"/>',
 bag:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 016 0v2"/>',
 cart:'<path d="M3 4h2.5l2.2 11h10.3l2-8H6.4"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
 users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14c2.5 0 4.3 1.8 4.3 4.5"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h10"/>',
 lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
 box:'<path d="M12 3l8 4v10l-8 4-8-4V7z"/><path d="M4 7l8 4 8-4M12 11v10"/>',
 file:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
 tag:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
 trend:'<path d="M4 17l5-5 4 4 7-8"/><path d="M15 8h5v5"/>',
 receipt:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
 save:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
 import:'<path d="M12 15V4M7 9l5-5 5 5M5 20h14"/>',
 chart:'<path d="M5 20V10M12 20V4M19 20v-7"/>',
 eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
 moon:'<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
 auto:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 000-18z" fill="currentColor"/>'};
V.ic=(n,s)=>{s=s||22;const e=V.h('span',{class:'si'});
  e.innerHTML='<svg viewBox="0 0 24 24" width="'+s+'" height="'+s+'" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+V.IC[n]+'</svg>';return e};
V.mark=s=>{const e=V.h('span',{class:'mkw'});
  e.innerHTML='<svg class="mk" viewBox="0 0 64 64" width="'+s+'" height="'+s+'"><rect width="64" height="64" rx="16" fill="#222831"/><path d="M17 22l15 25" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M32 47l15-25" stroke="#e8650f" stroke-width="8" stroke-linecap="round" fill="none"/><circle cx="32" cy="15" r="4.5" fill="#e8650f"/></svg>';return e};
V.pic=(p,c)=>V.h('div',{class:c||'pic'},p.imgs&&p.imgs[0]?V.h('img',{src:p.imgs[0],alt:''}):V.ic('box',40));

// روز و شب
V.theme=()=>{try{return localStorage.getItem('vt')||'auto'}catch(e){return 'auto'}};
V.applyTheme=()=>{const t=V.theme();if(t==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t};
V.cycleTheme=()=>{const o=['auto','light','dark'];try{localStorage.setItem('vt',o[(o.indexOf(V.theme())+1)%3])}catch(e){}V.applyTheme();V.refresh()};
V.applyTheme();

V.views.more=()=>{
  const T={auto:'خودکار طبق گوشی',light:'روز',dark:'شب'}[V.theme()],ti=V.theme()==='dark'?'moon':V.theme()==='light'?'sun':'auto';
  return V.h('div',{class:'wrap'},V.hdr('بیشتر'),V.h('div',{class:'pg'},
    [['file','آرشیو فاکتورها',V.archive],['tag','قانون تخفیف پلکانی',V.tiersForm],['trend','تغییر قیمت دسته‌ای',V.bulkForm],['receipt','اطلاعات فروشنده',V.sellerForm],
     ['save','پشتیبان‌گیری',V.backup],['import','بازگردانی پشتیبان',V.restore],['chart','خروجی اکسل فاکتورها',V.csv],['eye','حالت ارائه به مشتری',V.enterCm],[ti,'نمایش: '+T,V.cycleTheme]]
    .map(([i,l,fn])=>V.h('div',{class:'row cu',onclick:()=>fn()},V.h('span',{class:'rl'},V.ic(i),l),V.h('span',{},'›')))))};

// جداکننده‌ی سه‌رقمی موقع تایپ مبلغ
V.form=(title,fs,vals,save)=>{
  const f={};
  const close=V.sheet(title,fs.map(([k,l,t])=>V.h('div',{class:'fld'},V.h('label',{},l),
    f[k]=V.h('input',{value:vals[k]==null?'':(t==='money'&&vals[k]?Number(vals[k]).toLocaleString('fa-IR'):vals[k]),inputmode:t==='money'?'numeric':t||null,'data-money':t==='money'?'1':null}))),
    V.h('button',{class:'btn full',onclick:()=>{const o={};fs.forEach(([k])=>o[k]=f[k].value.trim());close();save(o)}},'ذخیره'))};
V.tiersForm=()=>{
  const T=V.S.set.tiers||[],v={},fs=[];
  for(let i=0;i<3;i++){v['m'+i]=T[i]?T[i].min:'';v['p'+i]=T[i]?T[i].pct:'';fs.push(['m'+i,'پله '+V.fa(i+1)+': حداقل مبلغ خرید (ریال)','money'],['p'+i,'درصد تخفیف','decimal'])}
  V.form('قانون تخفیف پلکانی',fs,v,o=>{V.S.set.tiers=[0,1,2].map(i=>({min:V.num(o['m'+i]),pct:V.num(o['p'+i])})).filter(t=>t.min>0&&t.pct>0).sort((a,b)=>a.min-b.min);V.set();V.toast('ذخیره شد')})};
const mny=e=>{const t=e.target;if(!t.matches||!t.matches('input[data-money],input[placeholder*="ریال"]'))return;
  const d=V.norm(t.value).replace(/\D/g,'');t.value=d?Number(d).toLocaleString('fa-IR'):''};
document.addEventListener('input',mny,true);document.addEventListener('focusin',mny,true);

// اسپینر، شمارش عدد، موفقیت
V.spin=()=>{const s=V.h('div',{class:'spov'},V.h('div',{class:'spin'}));document.body.append(s);return s};
const oi=V.img;V.img=async f=>{const s=V.spin();try{return await oi(f)}finally{s.remove()}};
V.count=(el,to,from,suf)=>{const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/650),e=1-Math.pow(1-k,3);
  el.textContent=V.fa(from+(to-from)*e)+suf;if(k<1)requestAnimationFrame(f)})(t0)};
V.success=txt=>{const o=V.h('div',{class:'ok'});
  o.innerHTML='<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="23"/><path d="M15 27l8 8 15-17"/></svg>';o.append(V.h('b',{},txt));
  document.body.append(o);navigator.vibrate&&navigator.vibrate([20,40,20]);
  setTimeout(()=>{o.classList.add('out');setTimeout(()=>o.remove(),350)},1100)};
const mk=V.invoice.make;
V.invoice.make=async function(){const n=V.S.set.no;await mk.call(V.invoice);if(V.S.set.no!==n)V.success('فاکتور ثبت شد')};

// پرواز حباب به سمت سبد
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button');V.lr=b?b.getBoundingClientRect():null},true);
const ac=V.addCart,sq=V.setQty;
const fly=()=>{
  const r=V.lr,t=document.querySelector('#nav [data-k=cart]');V.lr=null;V.noRv=1;setTimeout(()=>V.noRv=0,150);
  navigator.vibrate&&navigator.vibrate(12);
  if(!r||!t||!r.width)return;
  const e=t.querySelector('.ic').getBoundingClientRect(),d=V.h('div',{class:'fly'});document.body.append(d);
  const sx=r.left+r.width/2-11,sy=r.top+r.height/2-11,ex=e.left+e.width/2-11,ey=e.top+e.height/2-11;
  d.animate([{transform:'translate('+sx+'px,'+sy+'px) scale(1)'},{transform:'translate('+(sx+ex)/2+'px,'+(Math.min(sy,ey)-90)+'px) scale(1.25)',offset:.5},{transform:'translate('+ex+'px,'+ey+'px) scale(.4)'}],
    {duration:650,easing:'cubic-bezier(.4,0,.2,1)'}).onfinish=()=>{d.remove();const b=document.querySelector('#nav .bd');if(b){b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump')}}};
V.addCart=(id,q)=>{ac(id,q);fly()};V.setQty=(id,q)=>{sq(id,q);fly()};

// ظاهر شدن کارت‌ها موقع اسکرول
const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{threshold:.06});
new MutationObserver(ms=>{if(V.noRv)return;let i=0;
  ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!==1||n.closest('.sh'))return;
    (n.matches('.card,.mt')?[n]:[...n.querySelectorAll('.card,.mt')]).forEach(e=>{e.classList.add('rv');e.style.transitionDelay=(i++%8)*40+'ms';io.observe(e)})}))
}).observe(document.body,{childList:true,subtree:true});

// کشیدن پنجره‌ی پایین‌کش به پایین برای بستن
let ds=null;
document.addEventListener('touchstart',e=>{const h=e.target.closest&&e.target.closest('.sh-h');if(h&&!e.target.closest('.x'))ds={y:e.touches[0].clientY,s:h.closest('.sh'),dy:0}},{passive:true});
document.addEventListener('touchmove',e=>{if(!ds)return;ds.dy=Math.max(0,e.touches[0].clientY-ds.y);ds.s.style.transition='none';ds.s.style.transform='translateY('+ds.dy+'px)'},{passive:true});
document.addEventListener('touchend',()=>{if(!ds)return;const s=ds.s;s.style.transition='transform .25s';
  if(ds.dy>110){s.style.transform='translateY(100%)';setTimeout(()=>s.parentNode&&s.parentNode.remove(),230)}else s.style.transform='';ds=null});
