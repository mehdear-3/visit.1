
// VISIT — Customer management with invoice-history protection

V.CF=[
  ['name','نام و نام خانوادگی *'],
  ['shop','نام فروشگاه'],
  ['phone','موبایل','tel'],
  ['tel','تلفن ثابت','tel'],
  ['city','شهر'],
  ['addr','آدرس','area'],
  ['post','کد پستی'],
  ['eco','کد ملی / شناسه اقتصادی'],
  ['note','یادداشت','area']
];

// حذف امن: مشتری دارای سابقه فاکتور حذف نمی‌شود.
V.deleteCustomerSafely=async id=>{
  const key=String(id);
  const linked=(V.S.inv||[]).some(inv=>
    String(inv?.cust?.id??'')===key ||
    String(inv?.buyer?.id??'')===key
  );

  if(linked){
    V.toast('این مشتری سابقه فاکتور دارد و برای حفظ سوابق حذف نمی‌شود');
    return false;
  }

  if(!window.confirm('این مشتری حذف شود؟')) return false;

  try{
    await V.db.del('customers',id);
    V.S.custs=(V.S.custs||[]).filter(x=>String(x.id)!==key);

    if(String(V.S.cart?.cust??'')===key){
      V.S.cart.cust='';
      await V.saveCart();
    }

    V.toast('مشتری حذف شد');
    return true;
  }catch(error){
    console.error('Customer delete error:',error);
    V.toast('حذف مشتری انجام نشد');
    return false;
  }
};

V.custForm=(c,done)=>{
  const e=!!c;
  c=c||{};
  const f={};

  const save=async()=>{
    if(!f.name.value.trim()){
      V.toast('نام مشتری را وارد کن');
      return;
    }

    const o={...c,id:c.id||V.id()};
    V.CF.forEach(([k])=>o[k]=f[k].value.trim());

    try{
      await V.db.put('customers',o);

      const i=V.S.custs.findIndex(x=>String(x.id)===String(o.id));
      if(i<0)V.S.custs.unshift(o);
      else V.S.custs[i]=o;

      close();
      if(done)done(o);
      V.refresh();
      V.toast('اطلاعات مشتری ذخیره شد');
    }catch(error){
      console.error(error);
      V.toast('ذخیره مشتری ناموفق بود');
    }
  };

  const del=async()=>{
    const ok=await V.deleteCustomerSafely(c.id);
    if(ok){
      close();
      V.refresh();
    }
  };

  const close=V.sheet(
    e?'ویرایش مشتری':'مشتری جدید',

    V.CF.map(([k,l,t])=>
      V.h('div',{class:'fld'},
        V.h('label',{},l),
        f[k]=t==='area'
          ?V.h('textarea',{rows:2,value:c[k]||''})
          :V.h('input',{
              value:c[k]||'',
              type:t==='tel'?'tel':'text'
            })
      )
    ),

    V.h('div',{class:'acts'},
      e&&V.h('button',{
        class:'btn bad',
        onclick:del
      },'حذف'),

      V.h('button',{
        class:'btn',
        onclick:save
      },'ذخیره')
    )
  );
};

V.custList=(box,q,pick)=>{
  const s=V.norm(q);

  const list=(V.S.custs||[]).filter(c=>
    !s||V.norm(
      (c.name||'')+' '+(c.shop||'')+' '+(c.phone||'')+' '+(c.city||'')
    ).includes(s)
  );

  box.replaceChildren(
    ...(list.length
      ?list.map(c=>
        V.h('div',{
          class:'row',
          onclick:()=>pick(c)
        },
          V.h('div',{class:'inf'},
            V.h('b',{},c.name||'بدون نام'),
            V.h('div',{class:'mu'},
              [c.shop,c.phone,c.city].filter(Boolean).join('، ')
            )
          ),
          V.h('span',{},'›')
        )
      )
      :[
        V.h('div',{
          class:'empty',
          style:'grid-column:auto'
        },
          (V.S.custs||[]).length
            ?'مشتری پیدا نشد'
            :'هنوز مشتری ثبت نشده'
        )
      ]
    )
  );
};

V.pickCust=cb=>{
  const box=V.h('div',{});
  const draw=q=>V.custList(box,q,c=>{
    close();
    cb(c.id);
  });

  const close=V.sheet(
    'انتخاب مشتری',

    V.h('input',{
      placeholder:'جستجوی مشتری',
      oninput:e=>draw(e.target.value)
    }),

    V.h('button',{
      class:'btn full',
      onclick:()=>{
        close();
        V.custForm(null,c=>cb(c.id));
      }
    },'+ مشتری جدید'),

    V.h('div',{
      style:'margin-top:10px'
    },box)
  );

  draw('');
};

V.views.custs=()=>{
  const box=V.h('div',{
    class:'pg visit-customer-list',
    style:'padding-bottom:115px'
  });

  const draw=q=>V.custList(box,q,c=>V.custForm(c));
  draw('');

  const search=V.h('input',{
    placeholder:'جستجوی مشتری (نام، فروشگاه، تلفن)',
    oninput:e=>draw(e.target.value)
  });

  const fab=V.h('button',{
    class:'fab visit-floating-action visit-customer-fab',
    type:'button',
    'aria-label':'افزودن مشتری',
    style:[
      'position:fixed',
      'left:16px',
      'bottom:calc(88px + env(safe-area-inset-bottom))',
      'z-index:20',
      'width:auto',
      'min-width:170px',
      'height:54px',
      'padding:0 22px',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'gap:9px',
      'border-radius:999px',
      'font-size:15px',
      'font-weight:800',
      'white-space:nowrap'
    ].join(';'),
    onclick:()=>V.custForm()
  },
    V.h('span',{
      style:'font-size:25px;line-height:1'
    },'+'),
    V.h('span',{},'افزودن مشتری')
  );

  document.body.append(fab);

  return V.h('div',{},
    V.h('div',{class:'bar'},search),
    box
  );
};
