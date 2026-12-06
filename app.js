// شروع برنامه: بارگذاری اطلاعات، منوی پایین و نمایش صفحه‌ها
V.view='catalog';
V.nav=()=>{
  V.$('#nav').replaceChildren(...[['catalog','🛍️','کاتالوگ'],['cart','🧺','سبد'],['custs','👥','مشتریان']].map(([k,i,l])=>
    V.h('button',{class:V.view===k?'on':'',onclick:()=>{V.view=k;V.refresh()}},
      V.h('span',{class:'ic'},i,k==='cart'&&V.cnt()?V.h('i',{class:'bd'},V.fa(V.cnt())):null),l)))};
V.render=()=>{
  V.$('#main').replaceChildren(V.views[V.view]());
  if(V.lv!==V.view){window.scrollTo(0,0);V.lv=V.view}};
V.refresh=()=>{V.nav();V.render()};

(async()=>{
  try{
    await V.db.open();
    try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
    const [p,c,u,k]=await Promise.all([V.db.all('products'),V.db.all('categories'),V.db.all('customers'),V.db.all('kv')]);
    const nw=(a,b)=>a.id<b.id?1:-1,ck=k.find(x=>x.k==='cart');
    V.S={products:p.sort(nw),cats:c.sort((a,b)=>a.id<b.id?-1:1),custs:u.sort(nw),
      cart:ck?ck.v:{items:{},td:{t:'p',v:0},cust:''}};
    V.refresh();
  }catch(e){V.$('#main').textContent='خطا در راه‌اندازی: '+e.message}
})();
