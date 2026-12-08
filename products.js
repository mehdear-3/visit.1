
// کالاها: کاتالوگ، جستجو، جزئیات و فرم ثبت/ویرایش
V.views={};V.q='';V.cat='';
V.cname=id=>(V.S.cats.find(c=>c.id===id)||{}).name||'';
V.pic=(p,c)=>V.h('div',{class:c||'pic'},p.imgs&&p.imgs[0]?V.h('img',{src:p.imgs[0],alt:''}):'📦');

V.views.catalog=()=>{
  const root=V.h('div',{}),grid=V.h('div',{class:'grid'}),chips=V.h('div',{class:'chips'});
  const card=p=>{const q=(V.S.cart.items[p.id]||{}).q;
    return V.h('div',{class:'card',onclick:()=>V.detail(p)},V.pic(p),
      V.h('button',{class:'add',onclick:e=>{e.stopPropagation();V.addCart(p.id,1);draw()}},q?V.fa(q):'+'),
      V.h('div',{class:'ci'},V.h('div',{class:'nm'},p.name),V.h('div',{class:'pr'},V.rial(p.price))))};
  const draw=()=>{
    chips.replaceChildren(...[''].concat(V.S.cats.map(c=>c.id)).map(id=>
      V.h('button',{class:'chip'+(V.cat===id?' on':''),onclick:()=>{V.cat=id;draw()}},id?V.cname(id):'همه')));
    const q=V.norm(V.q);
    const list=V.S.products.filter(p=>(!V.cat||p.cat===V.cat)&&(!q||V.norm(p.name+' '+(p.code||'')+' '+(p.desc||'')).includes(q)));
    grid.replaceChildren(...(list.length?list.map(card):[V.h('div',{class:'empty'},V.S.products.length?'کالایی پیدا نشد':'هنوز کالایی ثبت نشده. با دکمه‌ی + اولین کالا را اضافه کن.')]));
  };
  root.append(V.h('div',{class:'bar'},V.h('input',{placeholder:'جستجوی نام یا کد کالا در همه‌ی دسته‌ها',value:V.q,oninput:e=>{V.q=e.target.value;draw()}}),chips),grid,
    V.h('button',{class:'fab',onclick:()=>V.prodForm()},'+'));
  draw();return root};

V.detail=p=>{
  let q=(V.S.cart.items[p.id]||{}).q||1;const n=V.h('b',{},V.fa(q));
  const close=V.sheet(p.name,
    p.imgs&&p.imgs.length?V.h('div',{class:'hs'},p.imgs.map(s=>V.h('img',{src:s}))):V.pic(p),
    V.h('div',{},V.h('div',{class:'pr big'},V.rial(p.price)+(p.unit?' / '+p.unit:'')),
      V.h('div',{class:'mu'},[p.code&&'کد: '+p.code,V.cname(p.cat)].filter(Boolean).join('، ')),
      p.desc&&V.h('p',{},p.desc)),
    V.h('div',{class:'stp big'},V.h('button',{onclick:()=>{q=Math.max(1,q-1);n.textContent=V.fa(q)}},'−'),n,V.h('button',{onclick:()=>{q++;n.textContent=V.fa(q)}},'+')),
    V.h('div',{class:'acts'},V.h('button',{class:'btn sec',onclick:()=>{close();V.prodForm(p)}},'ویرایش'),
      V.h('button',{class:'btn',onclick:()=>{V.setQty(p.id,q);close();V.refresh()}},'افزودن به سبد')))};

V.prodForm=p=>{
  const e=!!p;
  p=p||{};
  let imgs=[...(p.imgs||[])];

  const L=(l,n)=>V.h('div',{class:'fld'},V.h('label',{},l),n);

  const nm=V.h('input',{value:p.name||'',placeholder:'نام کالا'});
  const cd=V.h('input',{value:p.code||''});
  const ct=V.h('input',{value:V.cname(p.cat),list:'cl',placeholder:'انتخاب یا نوشتن دسته‌ی جدید'});
  const cl=V.h('datalist',{id:'cl'},V.S.cats.map(c=>V.h('option',{value:c.name})));
  const un=V.h('input',{value:p.unit||'عدد'});
  const pr=V.h('input',{value:p.price?String(p.price):'',inputmode:'numeric',placeholder:'قیمت فروش به ریال'});
  const cp=V.h('input',{
    value:p.costPrice!==undefined&&p.costPrice!==null?String(p.costPrice):'',
    inputmode:'numeric',
    placeholder:'قیمت خرید به ریال (اختیاری)'
  });
  const ds=V.h('textarea',{rows:3,value:p.desc||''});

  const th=V.h('div',{class:'hs'});
  const di=()=>th.replaceChildren(...imgs.map((s,i)=>
    V.h('div',{class:'th'},
      V.h('img',{src:s}),
      V.h('button',{onclick:()=>{imgs.splice(i,1);di()}},'✕')
    )
  ));
  di();

  const fi=V.h('input',{
    type:'file',
    accept:'image/*',
    multiple:true,
    onchange:async()=>{
      for(const x of fi.files){
        const s=await V.img(x);
        if(s)imgs.push(s);
      }
      fi.value='';
      di();
    }
  });

  const save=async()=>{
    const name=nm.value.trim();
    const price=V.num(pr.value);
    const costText=cp.value.trim();
    const cost=costText===''?p.costPrice:V.num(costText);

    if(!name||!price){
      V.toast('نام و قیمت فروش را وارد کن');
      return;
    }

    if(costText!==''&&(!Number.isFinite(cost)||cost<0)){
      V.toast('قیمت خرید معتبر نیست');
      return;
    }

    try{
      let cat='';
      const cn=ct.value.trim();

      if(cn){
        let c=V.S.cats.find(x=>x.name===cn);
        if(!c){
          c={id:V.id(),name:cn};
          await V.db.put('categories',c);
          V.S.cats.push(c);
        }
        cat=c.id;
      }

      // تمام فیلدهای قبلی کالا حفظ می‌شوند
      const np={
        ...p,
        id:p.id||V.id(),
        name,
        code:cd.value.trim(),
        cat,
        unit:un.value.trim(),
        price,
        desc:ds.value.trim(),
        imgs
      };

      // قیمت خرید خالی، اطلاعات قبلی را پاک نمی‌کند
      if(costText!==''){
        np.costPrice=cost;
      }

      await V.db.put('products',np);

      const i=V.S.products.findIndex(x=>x.id===np.id);
      if(i<0)V.S.products.unshift(np);
      else V.S.products[i]=np;

      close();
      V.refresh();
      V.toast('اطلاعات کالا ذخیره شد');

    }catch(err){
      console.error(err);
      V.toast('ذخیره اطلاعات کالا انجام نشد');
    }
  };

  const del=async()=>{
    if(!confirm('این کالا حذف شود؟'))return;

    try{
      await V.db.del('products',p.id);
      V.S.products=V.S.products.filter(x=>x.id!==p.id);
      delete V.S.cart.items[p.id];
      V.saveCart();
      close();
      V.refresh();
    }catch(err){
      console.error(err);
      V.toast('حذف کالا انجام نشد');
    }
  };

  const close=V.sheet(
    e?'ویرایش کالا':'کالای جدید',
    L('نام کالا *',nm),
    L('کد کالا',cd),
    L('دسته',ct),
    cl,
    L('واحد',un),
    L('قیمت فروش (ریال) *',pr),
    L('قیمت خرید (ریال)',cp),
    L('توضیحات',ds),
    L('عکس‌ها (از گالری)',fi),
    th,
    V.h('div',{class:'acts'},
      e&&V.h('button',{class:'btn bad',onclick:del},'حذف'),
      V.h('button',{class:'btn',onclick:save},'ذخیره')
    )
  );
};
