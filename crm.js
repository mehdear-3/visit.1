
// VISIT — CRM, customer history and safe customer deletion

V.wa=p=>{
  p=V.norm(p).replace(/\D/g,'');
  if(p[0]==='0')p='98'+p.slice(1);
  return 'https://wa.me/'+p;
};

V.startVisit=id=>{
  V.S.cart.cust=id;
  V.saveCart();
  V.view='catalog';
  V.refresh();
};

V.reorderInvoice=(inv,custId)=>{
  if(!inv||inv.status==='cancelled'){
    V.toast('فاکتور لغوشده قابل تکرار نیست');
    return;
  }

  const items={};

  (inv.items||[]).forEach(it=>{
    const pid=it.productId||it.id;
    const prod=(V.S.products||[]).find(
      p=>String(p.id)===String(pid)
    );

    if(prod){
      items[prod.id]={
        q:Number(it.qty||it.q)||1,
        d:Number(it.discPct||it.d)||0
      };
    }
  });

  if(!Object.keys(items).length){
    V.toast('کالاهای این فاکتور در کاتالوگ پیدا نشد');
    return;
  }

  V.S.cart={
    items,
    td:{t:'p',v:0},
    cust:custId||''
  };

  V.saveCart();
  V.view='cart';
  V.refresh();
  V.toast('اقلام فاکتور به سبد خرید اضافه شد');
};

V.custForm=(c,done)=>{
  const e=!!c;
  c=c||{};
  const f={};

  const ns=V.h('select',{},
    ...[
      ['k',c.next?'ویزیت بعدی: '+V.jd(c.next)+' (بدون تغییر)':'بدون یادآوری'],
      ['0','حذف یادآوری'],
      ['1','فردا'],
      ['3','۳ روز دیگر'],
      ['7','هفته‌ی بعد'],
      ['14','۲ هفته‌ی بعد'],
      ['30','ماه بعد']
    ].map(([v,l])=>V.h('option',{value:v},l))
  );

  const save=async()=>{
    if(!f.name.value.trim()){
      V.toast('نام مشتری را وارد کن');
      return;
    }

    const o={...c,id:c.id||V.id(),next:c.next||''};
    V.CF.forEach(([k])=>o[k]=f[k].value.trim());

    if(ns.value!=='k'){
      o.next=ns.value==='0'?'':V.addDays(+ns.value);
    }

    try{
      await V.db.put('customers',o);

      const i=V.S.custs.findIndex(
        x=>String(x.id)===String(o.id)
      );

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

  const hs=e
    ?(V.S.inv||[]).filter(i=>
        String(i?.cust?.id??'')===String(c.id) ||
        String(i?.buyer?.id??'')===String(c.id)
      )
    :[];

  const activeHs=hs.filter(i=>i.status!=='cancelled');
  const tel=V.norm(c.phone||c.tel||'').replace(/[^\d+]/g,'');

  const close=V.sheet(
    e?'ویرایش مشتری':'مشتری جدید',

    e&&V.h('div',{class:'acts'},
      V.h('button',{
        class:'btn',
        onclick:()=>{
          close();
          V.startVisit(c.id);
        }
      },'شروع سفارش'),

      tel&&V.h('a',{
        class:'btn sec',
        href:'tel:'+tel
      },'تماس'),

      c.phone&&V.h('a',{
        class:'btn sec',
        href:V.wa(c.phone),
        target:'_blank'
      },'واتساپ')
    ),

    V.CF.map(([k,l,t])=>
      V.h('div',{
        class:'fld',
        style:'margin-top:10px'
      },
        V.h('label',{},l),
        f[k]=t==='area'
          ?V.h('textarea',{rows:2,value:c[k]||''})
          :V.h('input',{
              value:c[k]||'',
              type:t==='tel'?'tel':'text'
            })
      )
    ),

    V.h('div',{class:'fld'},
      V.h('label',{},'یادآوری ویزیت بعدی'),
      ns
    ),

    e&&V.h('div',{class:'box'},
      V.h('b',{},
        'تاریخچه‌ی خرید'+
        (activeHs.length
          ?' — جمع: '+V.rial(
              activeHs.reduce((a,i)=>a+(Number(i.pay)||0),0)
            )
          :'')
      ),

      ...(hs.length
        ?hs.slice().sort((a,b)=>
            String(b.date).localeCompare(String(a.date))
          ).map(i=>
            V.h('div',{class:'ln'},
              V.h('span',{
                style:'cursor:pointer',
                onclick:()=>V.invoice.show(i)
              },
                'فاکتور '+V.fa(i.no)+'، '+
                (typeof V.jd==='function'?V.jd(i.date):i.date)+
                (i.status==='cancelled'?' • لغوشده':'')
              ),

              V.h('div',{
                style:'display:flex;align-items:center;gap:8px'
              },
                V.h('b',{
                  style:'cursor:pointer',
                  onclick:()=>V.invoice.show(i)
                },V.rial(i.pay)),

                i.status!=='cancelled'&&V.h('button',{
                  class:'chip',
                  onclick:ev=>{
                    ev.stopPropagation();
                    close();
                    V.reorderInvoice(i,c.id);
                  }
                },'تکرار')
              )
            )
          )
        :[
          V.h('div',{class:'mu'},'هنوز خریدی ثبت نشده')
        ]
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
