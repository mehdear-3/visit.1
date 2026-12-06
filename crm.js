// مشتری: یادآور ویزیت بعدی، تاریخچه‌ی خرید، تماس و واتساپ، شروع سفارش
V.wa=p=>{p=V.norm(p).replace(/\D/g,'');if(p[0]==='0')p='98'+p.slice(1);return 'https://wa.me/'+p};
V.startVisit=id=>{V.S.cart.cust=id;V.saveCart();V.view='catalog';V.refresh()};

V.custForm=(c,done)=>{
  const e=!!c;c=c||{};const f={};
  const ns=V.h('select',{},[['k',c.next?'ویزیت بعدی: '+V.jd(c.next)+' (بدون تغییر)':'بدون یادآوری'],['0','حذف یادآوری'],['1','فردا'],['3','۳ روز دیگر'],['7','هفته‌ی بعد'],['14','۲ هفته‌ی بعد'],['30','ماه بعد']].map(([v,l])=>V.h('option',{value:v},l)));
  const save=async()=>{
    if(!f.name.value.trim()){V.toast('نام مشتری را وارد کن');return}
    const o={id:c.id||V.id(),next:c.next||''};V.CF.forEach(([k])=>o[k]=f[k].value.trim());
    if(ns.value!=='k')o.next=ns.value==='0'?'':V.addDays(+ns.value);
    await V.db.put('customers',o);
    const i=V.S.custs.findIndex(x=>x.id===o.id);if(i<0)V.S.custs.unshift(o);else V.S.custs[i]=o;
    close();if(done)done(o);V.refresh()};
  const del=async()=>{
    if(!confirm('این مشتری حذف شود؟'))return;
    await V.db.del('customers',c.id);V.S.custs=V.S.custs.filter(x=>x.id!==c.id);
    if(V.S.cart.cust===c.id){V.S.cart.cust='';V.saveCart()}close();V.refresh()};
  const hs=e?V.S.inv.filter(i=>i.cust.id===c.id):[],tel=V.norm(c.phone||c.tel||'').replace(/[^\d+]/g,'');
  const close=V.sheet(e?'ویرایش مشتری':'مشتری جدید',
    e&&V.h('div',{class:'acts'},V.h('button',{class:'btn',onclick:()=>{close();V.startVisit(c.id)}},'شروع سفارش'),
      tel&&V.h('a',{class:'btn sec',href:'tel:'+tel},'تماس'),c.phone&&V.h('a',{class:'btn sec',href:V.wa(c.phone),target:'_blank'},'واتساپ')),
    V.CF.map(([k,l,t])=>V.h('div',{class:'fld',style:'margin-top:10px'},V.h('label',{},l),
      f[k]=t==='area'?V.h('textarea',{rows:2,value:c[k]||''}):V.h('input',{value:c[k]||'',type:t==='tel'?'tel':'text'}))),
    V.h('div',{class:'fld'},V.h('label',{},'یادآوری ویزیت بعدی'),ns),
    e&&V.h('div',{class:'box'},V.h('b',{},'تاریخچه‌ی خرید'+(hs.length?' — جمع: '+V.rial(hs.reduce((a,i)=>a+i.pay,0)):'')),
      ...(hs.length?hs.map(i=>V.h('div',{class:'ln',onclick:()=>V.invoice.show(i)},V.h('span',{},'فاکتور '+V.fa(i.no)+'، '+V.jd(i.date)),V.h('b',{},V.rial(i.pay)))):[V.h('div',{class:'mu'},'هنوز خریدی ثبت نشده')])),
    V.h('div',{class:'acts'},e&&V.h('button',{class:'btn bad',onclick:del},'حذف'),V.h('button',{class:'btn',onclick:save},'ذخیره')))};
