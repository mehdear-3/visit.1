// سبد خرید: تعداد، تخفیف هر ردیف (درصد)، تخفیف کل (درصد یا ریال)
V.saveCart=()=>V.db.put('kv',{k:'cart',v:V.S.cart});
V.addCart=(id,q)=>{const i=V.S.cart.items[id]||(V.S.cart.items[id]={q:0,d:0});i.q+=q;V.saveCart();V.nav()};
V.setQty=(id,q)=>{const i=V.S.cart.items[id]||(V.S.cart.items[id]={q:0,d:0});i.q=q;V.saveCart();V.nav()};
V.cnt=()=>Object.values(V.S.cart.items).reduce((a,i)=>a+i.q,0);

V.calc=()=>{
  let sub=0,rd=0;
  const rows=Object.entries(V.S.cart.items).map(([id,i])=>{
    const p=V.S.products.find(x=>x.id===id);if(!p)return null;
    const gross=p.price*i.q,d=gross*(i.d||0)/100;sub+=gross;rd+=d;
    return{p,q:i.q,d:i.d||0,gross,net:gross-d}}).filter(Boolean);
  const after=sub-rd,td=V.S.cart.td;
  const tdv=td.t==='p'?after*Math.min(100,td.v)/100:Math.min(td.v,after);
  return{rows,sub,rd,td:tdv,pay:after-tdv}};

V.views.cart=()=>{
  const c=V.calc(),cart=V.S.cart,cu=V.S.custs.find(x=>x.id===cart.cust),root=V.h('div',{class:'pg'});
  root.append(V.h('div',{class:'row cu',onclick:()=>V.pickCust(id=>{cart.cust=id;V.saveCart();V.refresh()})},
    V.h('div',{},V.h('div',{class:'mu'},'مشتری'),V.h('b',{},cu?cu.name+(cu.shop?' ('+cu.shop+')':''):'انتخاب مشتری')),V.h('span',{},'›')));
  if(!c.rows.length){root.append(V.h('div',{class:'empty'},'سبد خالی است. از کاتالوگ کالا اضافه کن.'));return root}
  c.rows.forEach(r=>{
    const id=r.p.id,it=cart.items[id];
    const dis=V.h('input',{class:'dsc',inputmode:'decimal',placeholder:'۰',value:it.d?String(it.d):'',
      onchange:()=>{it.d=Math.min(100,V.num(dis.value));V.saveCart();V.refresh()}});
    root.append(V.h('div',{class:'row'},V.pic(r.p,'pic sm'),
      V.h('div',{class:'inf'},V.h('div',{class:'nm'},r.p.name),V.h('div',{class:'mu'},V.rial(r.p.price)),V.h('div',{class:'dl'},'تخفیف ٪',dis)),
      V.h('div',{class:'rt'},
        V.h('div',{class:'stp'},
          V.h('button',{onclick:()=>{it.q++;V.saveCart();V.refresh()}},'+'),V.h('b',{},V.fa(it.q)),
          V.h('button',{onclick:()=>{if(it.q<=1)delete cart.items[id];else it.q--;V.saveCart();V.refresh()}},'−')),
        V.h('b',{},V.rial(r.net)))))});
  const line=(l,v,cl)=>V.h('div',{class:'ln '+(cl||'')},V.h('span',{},l),V.h('b',{},(v<0?'−':'')+V.rial(Math.abs(v))));
  const tv=V.h('input',{inputmode:'decimal',placeholder:'۰',value:cart.td.v?String(cart.td.v):''}),
    ts=V.h('select',{value:cart.td.t},V.h('option',{value:'p'},'درصد'),V.h('option',{value:'r'},'ریال'));
  const upd=()=>{cart.td={t:ts.value,v:V.num(tv.value)};V.saveCart();V.refresh()};
  tv.onchange=upd;ts.onchange=upd;
  root.append(V.h('div',{class:'box'},line('جمع کالاها',c.sub),c.rd?line('تخفیف ردیف‌ها',-c.rd):null,
    V.h('div',{class:'ln'},V.h('span',{},'تخفیف کل'),V.h('div',{class:'td'},tv,ts)),
    line('مبلغ قابل پرداخت',c.pay,'tot')),
    V.h('button',{class:'btn full',onclick:()=>V.invoice?V.invoice.make():V.toast('صدور فاکتور در مرحله‌ی بعد اضافه می‌شود')},'ثبت سفارش و صدور فاکتور'),
    V.h('button',{class:'btn sec full',onclick:()=>{if(confirm('سبد خالی شود؟')){V.S.cart={items:{},td:{t:'p',v:0},cust:''};V.saveCart();V.refresh()}}},'خالی کردن سبد'));
  return root};
