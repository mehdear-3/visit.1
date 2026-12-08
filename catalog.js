// کاتالوگ — انیمیشن نمایشی و ورود آبشاری محصولات
V.sort='new';

V.catalogRevealObserver=null;

V.usual=id=>{
  const m={};
  V.S.inv.filter(i=>(i.cust&&i.cust.id===id)||(i.buyer&&i.buyer.id===id)).forEach(i=>{
    const list=i.items||i.rows||[];
    list.forEach(r=>{
      const pid=r.productId||r.pid||r.id;
      if(pid)m[pid]=(m[pid]||0)+1;
    });
  });
  return Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([pid])=>V.S.products.find(p=>p.id===pid)).filter(Boolean).slice(0,8);
};

V.lastOrder=id=>V.S.inv.filter(i=>(i.cust&&i.cust.id===id)||(i.buyer&&i.buyer.id===id))[0];

V.repeat=id=>{
  const o=V.lastOrder(id);if(!o)return;
  let n=0;
  const list=o.items||o.rows||[];
  list.forEach(r=>{
    const pid=r.productId||r.pid||r.id;
    const qty=Number(r.qty||r.q)||1;
    if(pid&&V.S.products.find(p=>p.id===pid)){V.addCart(pid,qty);n++}
  });
  V.toast(V.fa(n)+' کالا از سفارش قبلی اضافه شد');
};

V.views.catalog=()=>{
  if(V.catalogRevealObserver){
    V.catalogRevealObserver.disconnect();
    V.catalogRevealObserver=null;
  }

  const cu=V.S.custs.find(x=>x.id===V.S.cart.cust);
  const root=V.h('div',{class:'wrap'});
  const grid=V.h('div',{class:'grid catalog-grid'});
  const chips=V.h('div',{class:'chips'});

  const SO={
    new:(a,b)=>a.id<b.id?1:-1,
    low:(a,b)=>a.price-b.price,
    high:(a,b)=>b.price-a.price,
    abc:(a,b)=>a.name.localeCompare(b.name,'fa'),
    stk:(a,b)=>(Number(b.stock)||0)-(Number(a.stock)||0)
  };

  const stockBadge=p=>{
    if(V.cm||p.stock===undefined||p.stock===null||p.stock==='')return null;
    const st=Number(p.stock);
    if(!Number.isFinite(st))return null;

    const label=st<=0?'کسری: '+V.fa(st):'موجودی: '+V.fa(st);
    const style=st<=0
      ?'font-size:11px;color:#ea580c;background:#fff7ed;border:1px solid #fdba74;padding:1px 6px;border-radius:99px;display:inline-block;margin-top:4px'
      :'font-size:11px;color:var(--mu,#6b7280);margin-top:4px';

    return V.h('div',{style},label);
  };

  const reveal=()=>{
    const cards=grid.querySelectorAll('.card.rv:not(.in)');

    if(!cards.length)return;

    if(!('IntersectionObserver' in window)){
      cards.forEach(el=>el.classList.add('in'));
      return;
    }

    if(!V.catalogRevealObserver){
      V.catalogRevealObserver=new IntersectionObserver(entries=>{
        entries.forEach(entry=>{
          if(!entry.isIntersecting)return;

          const el=entry.target;
          el.classList.add('in');
          V.catalogRevealObserver.unobserve(el);
        });
      },{
        root:null,
        rootMargin:'0px 0px 70px 0px',
        threshold:.08
      });
    }

    cards.forEach(el=>V.catalogRevealObserver.observe(el));
  };

  const card=p=>{
    const q=(V.S.cart.items[p.id]||{}).q||0;

    return V.h('div',{
      class:'card rv',
      onclick:()=>V.detail(p)
    },
      V.pic(p),

      q>0&&V.h('button',{
        class:'add',
        style:'left:auto;right:8px;background:#374151',
        onclick:e=>{
          e.stopPropagation();
          V.setQty(p.id,q-1);
          draw();
          if(typeof V.nav==='function')V.nav();
        }
      },'−'),

      V.h('button',{
        class:'add',
        onclick:e=>{
          e.stopPropagation();
          V.addCart(p.id,1);
          draw();
          if(typeof V.nav==='function')V.nav();
        }
      },q?V.fa(q):'+'),

      V.h('div',{class:'ci'},
        V.h('div',{class:'nm'},p.name),
        V.h('div',{class:'pr'},V.rial(p.price)),
        stockBadge(p)
      )
    );
  };

  const draw=()=>{
    chips.replaceChildren(
      ...[''].concat(V.S.cats.map(c=>c.id)).map(id=>
        V.h('button',{
          class:'chip'+(V.cat===id?' on':''),
          onclick:()=>{
            V.cat=id;
            draw();
          }
        },id?V.cname(id):'همه')
      )
    );

    const q=V.norm(V.q);

    const list=V.S.products
      .filter(p=>
        (!V.cat||p.cat===V.cat)&&
        (!q||V.norm(p.name+' '+(p.code||'')+' '+(p.desc||'')).includes(q))
      )
      .sort(SO[V.sort]||SO.new);

    grid.replaceChildren(
      ...(list.length
        ?list.map(card)
        :[V.h('div',{class:'empty'},
          V.S.products.length
            ?'کالایی پیدا نشد'
            :'هنوز کالایی ثبت نشده. با دکمه‌ی + اولین کالا را اضافه کن.'
        )]
      )
    );

    reveal();
  };

  const sel=V.h('select',{
    class:'srt',
    value:V.sort,
    onchange:e=>{
      V.sort=e.target.value;
      draw();
    }
  },
    [['new','جدیدترین'],['low','ارزان‌ترین'],['high','گران‌ترین'],['abc','الفبایی'],['stk','موجودی']]
      .map(([v,l])=>V.h('option',{value:v},l))
  );

  const ub=V.h('div',{class:'ub'});

  if(!V.cm){
    ub.append(
      V.h('button',{
        class:'cb',
        onclick:()=>V.pickCust(id=>{
          V.S.cart.cust=id;
          V.saveCart();
          V.refresh();
        })
      },'مشتری: '+(cu?cu.name+(cu.shop?' ('+cu.shop+')':''):'انتخاب نشده')+'  ›')
    );

    const us=cu?V.usual(cu.id):[];

    if(cu&&V.lastOrder(cu.id)){
      ub.append(
        V.h('div',{class:'chips'},
          V.h('button',{
            class:'chip on',
            onclick:()=>{
              V.repeat(cu.id);
              V.refresh();
            }
          },'↻ کپی آخرین سفارش'),

          us.map(p=>V.h('button',{
            class:'chip',
            onclick:()=>{
              V.addCart(p.id,1);
              V.toast(p.name+' اضافه شد');
              draw();
              if(typeof V.nav==='function')V.nav();
            }
          },'+ '+p.name))
        )
      );
    }
  }

  root.append(
    V.hdr('کاتالوگ'),
    ub,
    V.h('div',{class:'bar'},
      V.h('div',{class:'sr'},
        V.h('input',{
          placeholder:'جستجوی نام یا کد کالا در همه‌ی دسته‌ها',
          value:V.q,
          oninput:e=>{
            V.q=e.target.value;
            draw();
          }
        }),
        sel
      ),
      chips
    ),
    grid,
    !V.cm&&V.h('button',{
      class:'fab',
      onclick:()=>V.prodForm()
    },'+')
  );

  draw();
  return root;
};

V.detail=p=>{
  let q=(V.S.cart.items[p.id]||{}).q||1;
  const n=V.h('b',{},V.fa(q));

  const st=Number(p.stock);

  const stText=!V.cm&&p.stock!==undefined&&p.stock!==null&&p.stock!==''&&Number.isFinite(st)
    ?(st<=0?'کسری انبار: '+V.fa(st):'موجودی انبار: '+V.fa(st))
    :'';

  const close=V.sheet(p.name,
    p.imgs&&p.imgs.length
      ?V.h('div',{class:'hs'},p.imgs.map(s=>V.h('img',{src:s})))
      :V.pic(p),

    V.h('div',{},
      V.h('div',{class:'pr big'},V.rial(p.price)+(p.unit?' / '+p.unit:'')),
      V.h('div',{class:'mu'},[p.code&&'کد: '+p.code,V.cname(p.cat),stText].filter(Boolean).join('، ')),
      p.desc&&V.h('p',{},p.desc)
    ),

    V.h('div',{class:'stp big'},
      V.h('button',{onclick:()=>{
        q=Math.max(1,q-1);
        n.textContent=V.fa(q);
      }},'−'),
      n,
      V.h('button',{onclick:()=>{
        q++;
        n.textContent=V.fa(q);
      }},'+')
    ),

    V.h('div',{class:'acts'},
      !V.cm&&V.h('button',{
        class:'btn sec',
        onclick:()=>{
          close();
          V.prodForm(p);
        }
      },'ویرایش'),

      V.h('button',{
        class:'btn',
        onclick:()=>{
          V.setQty(p.id,q);
          close();
          V.refresh();
        }
      },'افزودن به سبد')
    )
  );
};
