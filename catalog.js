// کاتالوگ جدید: مرتب‌سازی، خریدهای همیشگی مشتری، کپی آخرین سفارش، ستون‌های ریسپانسیو
V.sort='new';
V.usual=id=>{const m={};V.S.inv.filter(i=>i.cust.id===id).forEach(i=>i.rows.forEach(r=>m[r.pid]=(m[r.pid]||0)+1));
  return Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([pid])=>V.S.products.find(p=>p.id===pid)).filter(Boolean).slice(0,8)};
V.lastOrder=id=>V.S.inv.filter(i=>i.cust.id===id)[0];
V.repeat=id=>{const o=V.lastOrder(id);if(!o)return;let n=0;
  o.rows.forEach(r=>{if(V.S.products.find(p=>p.id===r.pid)){V.addCart(r.pid,r.q);n++}});
  V.toast(V.fa(n)+' کالا از سفارش قبلی اضافه شد')};

V.views.catalog=()=>{
  const cu=V.S.custs.find(x=>x.id===V.S.cart.cust),root=V.h('div',{class:'wrap'}),grid=V.h('div',{class:'grid'}),chips=V.h('div',{class:'chips'});
  const SO={new:(a,b)=>a.id<b.id?1:-1,low:(a,b)=>a.price-b.price,high:(a,b)=>b.price-a.price,abc:(a,b)=>a.name.localeCompare(b.name,'fa')};
  const card=p=>{const q=(V.S.cart.items[p.id]||{}).q;
    return V.h('div',{class:'card',onclick:()=>V.detail(p)},V.pic(p),
      V.h('button',{class:'add',onclick:e=>{e.stopPropagation();V.addCart(p.id,1);draw()}},q?V.fa(q):'+'),
      V.h('div',{class:'ci'},V.h('div',{class:'nm'},p.name),V.h('div',{class:'pr'},V.rial(p.price))))};
  const draw=()=>{
    chips.replaceChildren(...[''].concat(V.S.cats.map(c=>c.id)).map(id=>
      V.h('button',{class:'chip'+(V.cat===id?' on':''),onclick:()=>{V.cat=id;draw()}},id?V.cname(id):'همه')));
    const q=V.norm(V.q);
    const list=V.S.products.filter(p=>(!V.cat||p.cat===V.cat)&&(!q||V.norm(p.name+' '+(p.code||'')+' '+(p.desc||'')).includes(q))).sort(SO[V.sort]);
    grid.replaceChildren(...(list.length?list.map(card):[V.h('div',{class:'empty'},V.S.products.length?'کالایی پیدا نشد':'هنوز کالایی ثبت نشده. با دکمه‌ی + اولین کالا را اضافه کن.')]));
  };
  const sel=V.h('select',{class:'srt',value:V.sort,onchange:e=>{V.sort=e.target.value;draw()}},
    [['new','جدیدترین'],['low','ارزان‌ترین'],['high','گران‌ترین'],['abc','الفبایی']].map(([v,l])=>V.h('option',{value:v},l)));
  const ub=V.h('div',{class:'ub'});
  if(!V.cm){
    ub.append(V.h('button',{class:'cb',onclick:()=>V.pickCust(id=>{V.S.cart.cust=id;V.saveCart();V.refresh()})},'مشتری: '+(cu?cu.name+(cu.shop?' ('+cu.shop+')':''):'انتخاب نشده')+'  ›'));
    const us=cu?V.usual(cu.id):[];
    if(cu&&V.lastOrder(cu.id))ub.append(V.h('div',{class:'chips'},V.h('button',{class:'chip on',onclick:()=>{V.repeat(cu.id);V.refresh()}},'↻ کپی آخرین سفارش'),
      us.map(p=>V.h('button',{class:'chip',onclick:()=>{V.addCart(p.id,1);V.toast(p.name+' اضافه شد');draw()}},'+ '+p.name))));
  }
  root.append(V.hdr('کاتالوگ'),ub,
    V.h('div',{class:'bar'},V.h('div',{class:'sr'},V.h('input',{placeholder:'جستجوی نام یا کد کالا در همه‌ی دسته‌ها',value:V.q,oninput:e=>{V.q=e.target.value;draw()}}),sel),chips),
    grid,!V.cm&&V.h('button',{class:'fab',onclick:()=>V.prodForm()},'+'));
  draw();return root};

V.detail=p=>{
  let q=(V.S.cart.items[p.id]||{}).q||1;const n=V.h('b',{},V.fa(q));
  const close=V.sheet(p.name,
    p.imgs&&p.imgs.length?V.h('div',{class:'hs'},p.imgs.map(s=>V.h('img',{src:s}))):V.pic(p),
    V.h('div',{},V.h('div',{class:'pr big'},V.rial(p.price)+(p.unit?' / '+p.unit:'')),
      V.h('div',{class:'mu'},[p.code&&'کد: '+p.code,V.cname(p.cat)].filter(Boolean).join('، ')),
      p.desc&&V.h('p',{},p.desc)),
    V.h('div',{class:'stp big'},V.h('button',{onclick:()=>{q=Math.max(1,q-1);n.textContent=V.fa(q)}},'−'),n,V.h('button',{onclick:()=>{q++;n.textContent=V.fa(q)}},'+')),
    V.h('div',{class:'acts'},!V.cm&&V.h('button',{class:'btn sec',onclick:()=>{close();V.prodForm(p)}},'ویرایش'),
      V.h('button',{class:'btn',onclick:()=>{V.setQty(p.id,q);close();V.refresh()}},'افزودن به سبد')))};
