// شروع برنامه: بارگذاری اطلاعات، منو، حالت ارائه به مشتری (با رمز) و نصب PWA
V.view='home';V.cm=false;
V.set=()=>V.db.put('kv',{k:'settings',v:V.S.set});
V.hdr=(t,...x)=>V.h('div',{class:'hd'},V.h('b',{},t),V.h('div',{},...x,V.cm&&V.h('button',{class:'x',onclick:()=>V.exitCm()},'🔒')));

V.pin=(title,ok)=>{
  const i=V.h('input',{type:'tel',maxlength:4,inputmode:'numeric',placeholder:'۴ رقم'});
  const close=V.sheet(title,i,V.h('button',{class:'btn full',onclick:()=>{
    const v=V.norm(i.value).replace(/\D/g,'');if(v.length!==4){V.toast('رمز باید ۴ رقم باشد');return}close();ok(v)}},'تأیید'))};
V.enterCm=()=>{
  const go=()=>{V.cm=true;V.view='catalog';V.refresh()};
  if(V.S.set.pin)go();else V.pin('یک رمز ۴ رقمی برای خروج از حالت مشتری بگذار',p=>{V.S.set.pin=p;V.set();go()})};
V.exitCm=()=>V.pin('رمز را وارد کن',p=>{if(p===V.S.set.pin){V.cm=false;V.view='home';V.refresh()}else V.toast('رمز اشتباه است')});

V.nav=()=>{
  const L=V.cm?[['catalog','🛍️','کاتالوگ'],['cart','🧺','سبد']]:[['home','🏠','امروز'],['catalog','🛍️','کاتالوگ'],['cart','🧺','سبد'],['custs','👥','مشتریان'],['more','☰','بیشتر']];
  V.$('#nav').replaceChildren(...L.map(([k,i,l])=>V.h('button',{class:V.view===k?'on':'',onclick:()=>{V.view=k;V.refresh()}},
    V.h('span',{class:'ic'},i,k==='cart'&&V.cnt()?V.h('i',{class:'bd'},V.fa(V.cnt())):null),l)))};
V.render=()=>{
  V.$('#main').replaceChildren(V.views[V.view]());
  if(V.lv!==V.view){window.scrollTo(0,0);V.lv=V.view}};
V.refresh=()=>{V.nav();V.render()};

(async()=>{
  try{
    await V.db.open();
    try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
    const [p,c,u,iv,k]=await Promise.all([V.db.all('products'),V.db.all('categories'),V.db.all('customers'),V.db.all('invoices'),V.db.all('kv')]);
    const nw=(a,b)=>a.id<b.id?1:-1,ck=k.find(x=>x.k==='cart'),sk=k.find(x=>x.k==='settings');
    V.S={products:p.sort(nw),cats:c.sort((a,b)=>a.id<b.id?-1:1),custs:u.sort(nw),inv:iv.sort((a,b)=>b.no-a.no),
      cart:ck?ck.v:{items:{},td:{t:'p',v:0},cust:''},
      set:Object.assign({seller:{},tiers:[],no:1000,pin:'',lastBackup:0},sk?sk.v:{})};
    V.refresh();
    if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  }catch(e){V.$('#main').textContent='خطا در راه‌اندازی: '+e.message}
})();
