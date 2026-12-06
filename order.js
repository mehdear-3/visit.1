// سبد خرید جدید: پیشنهاد تخفیف پلکانی، صدور فاکتور، سازگار با حالت ارائه
V.views.cart=()=>{
  const c=V.calc(),cart=V.S.cart,cu=V.S.custs.find(x=>x.id===cart.cust),root=V.h('div',{class:'wrap'}),pg=V.h('div',{class:'pg'});
  root.append(V.hdr('سبد خرید'),pg);
  if(!V.cm)pg.append(V.h('div',{class:'row cu',onclick:()=>V.pickCust(id=>{cart.cust=id;V.saveCart();V.refresh()})},
    V.h('div',{},V.h('div',{class:'mu'},'مشتری'),V.h('b',{},cu?cu.name+(cu.shop?' ('+cu.shop+')':''):'انتخاب مشتری')),V.h('span',{},'›')));
  if(!c.rows.length){pg.append(V.h('div',{class:'empty'},'سبد خالی است. از کاتالوگ کالا اضافه کن.'));return root}
  c.rows.forEach(r=>{
    const id=r.p.id,it=cart.items[id];
    const dis=V.h('input',{class:'dsc',inputmode:'decimal',placeholder:'۰',value:it.d?String(it.d):'',
      onchange:()=>{it.d=Math.min(100,V.num(dis.value));V.saveCart();V.refresh()}});
    pg.append(V.h('div',{class:'row'},V.pic(r.p,'pic sm'),
      V.h('div',{class:'inf'},V.h('div',{class:'nm'},r.p.name),V.h('div',{class:'mu'},V.rial(r.p.price)),V.h('div',{class:'dl'},'تخفیف ٪',dis)),
      V.h('div',{class:'rt'},V.h('div',{class:'stp'},
        V.h('button',{onclick:()=>{it.q++;V.saveCart();V.refresh()}},'+'),V.h('b',{},V.fa(it.q)),
        V.h('button',{onclick:()=>{if(it.q<=1)delete cart.items[id];else it.q--;V.saveCart();V.refresh()}},'−')),
        V.h('b',{},V.rial(r.net)))))});
  const TR=(V.S.set.tiers||[]).slice().sort((a,b)=>a.min-b.min),af=c.sub-c.rd,cur=TR.filter(t=>af>=t.min).pop(),nx=TR.find(t=>t.min>af);
  if(cur&&!(cart.td.t==='p'&&cart.td.v===cur.pct))pg.append(V.h('div',{class:'hint'},'تخفیف پلکانی '+V.fa(cur.pct)+'٪ برای این سفارش مجازه',
    V.h('button',{class:'chip on',onclick:()=>{cart.td={t:'p',v:cur.pct};V.saveCart();V.refresh()}},'اعمال')));
  if(nx)pg.append(V.h('div',{class:'hint'},'با '+V.rial(nx.min-af)+' خرید بیشتر، '+V.fa(nx.pct)+'٪ تخفیف می‌گیرید'));
  const line=(l,v,cl)=>V.h('div',{class:'ln '+(cl||'')},V.h('span',{},l),V.h('b',{},(v<0?'−':'')+V.rial(Math.abs(v))));
  const tv=V.h('input',{inputmode:'decimal',placeholder:'۰',value:cart.td.v?String(cart.td.v):''}),
    ts=V.h('select',{value:cart.td.t},V.h('option',{value:'p'},'درصد'),V.h('option',{value:'r'},'ریال'));
  const upd=()=>{cart.td={t:ts.value,v:V.num(tv.value)};V.saveCart();V.refresh()};
  tv.onchange=upd;ts.onchange=upd;
  pg.append(V.h('div',{class:'box'},line('جمع کالاها',c.sub),c.rd?line('تخفیف ردیف‌ها',-c.rd):null,
    V.h('div',{class:'ln'},V.h('span',{},'تخفیف کل'),V.h('div',{class:'td'},tv,ts)),
    line('مبلغ قابل پرداخت',c.pay,'tot')));
  if(!V.cm)pg.append(V.h('button',{class:'btn full',onclick:()=>V.invoice.make()},'ثبت سفارش و صدور فاکتور'),
    V.h('button',{class:'btn sec full',onclick:()=>{if(confirm('سبد خالی شود؟')){V.S.cart={items:{},td:{t:'p',v:0},cust:cart.cust};V.saveCart();V.refresh()}}},'خالی کردن سبد'));
  return root};
