
// انبارداری و مدیریت موجودی — نسخه اصلاح‌شده
(function(){
  const st=document.createElement('style');
  st.textContent=`
    input,select,textarea{font-size:16px!important}
    .stk{font-size:12px;color:var(--mu);margin-top:4px}
    .stk.neg{color:#e5484d;font-weight:700}
    .ist-f{display:flex;gap:8px;margin-bottom:10px}
    .ist-f button{flex:none;padding:8px 12px;border-radius:12px;border:1px solid var(--ln);background:var(--card);color:var(--ink)}
    .ist-f button.on{background:var(--ac);color:#fff;border-color:var(--ac)}
    .ist-r{display:flex;align-items:center;gap:10px}
    .ist-r .inf{flex:1}
    .ist-n{min-width:52px;text-align:center;font-weight:800;font-size:17px;border:0;background:none;color:var(--ink)}
    .ist-n.neg{color:#e5484d}
  `;
  document.head.append(st);

  const S=p=>Number(p.stock)||0;

  V.inv=()=>{
    let f='all';
    const box=V.h('div',{});
    const inp=V.h('input',{placeholder:'جستجوی کالا'});
    const fb=V.h('div',{class:'ist-f'});

    const setExact=p=>{
      V.form('موجودی: '+p.name,
        [['n','تعداد موجودی (منفی هم مجازه','numeric']],
        {n:S(p)},
        async o=>{
          const raw=V.num(o.n);
          p.stock=String(o.n).trim().startsWith('-')?-raw:raw;
          await V.db.put('products',p);
          draw();
          V.refresh();
        }
      );
    };

    const draw=()=>{
      fb.replaceChildren(...[['all','همه'],['neg','منفی']].map(([k,l])=>
        V.h('button',{
          class:f===k?'on':'',
          onclick:()=>{f=k;draw()}
        },l)
      ));

      const q=V.norm(inp.value);
      const list=V.S.products.filter(p=>
        (f==='all'||S(p)<0)&&
        (!q||V.norm(p.name+' '+(p.code||'')).includes(q))
      );

      box.replaceChildren(...(list.length?list.map(p=>{
        const n=V.h('button',{
          class:'ist-n'+(S(p)<0?' neg':''),
          onclick:()=>setExact(p)
        },V.fa(S(p)));

        const adj=async d=>{
          p.stock=S(p)+d;
          await V.db.put('products',p);
          n.textContent=V.fa(p.stock);
          n.className='ist-n'+(p.stock<0?' neg':'');
        };

        return V.h('div',{class:'row ist-r'},
          V.h('div',{class:'inf'},
            V.h('b',{},p.name),
            V.h('div',{class:'mu'},p.code||'')
          ),
          V.h('button',{class:'x',onclick:()=>adj(-1)},'−'),
          n,
          V.h('button',{class:'x',onclick:()=>adj(1)},'+')
        );
      }):[V.h('div',{class:'mu'},'کالایی پیدا نشد')]));
    };

    inp.oninput=draw;
    draw();

    V.sheet('انبارداری',
      inp,
      fb,
      V.h('div',{style:'margin-top:10px'},box)
    );
  };

  // افزودن انبارداری به منوی بیشتر
  const oldMore=V.views.more;
  V.views.more=()=>{
    const r=oldMore();
    r.querySelector('.pg').prepend(
      V.h('div',{
        class:'row cu',
        onclick:()=>V.inv()
      },
        V.h('span',{class:'rl'},V.ic('box'),'انبارداری'),
        V.h('span',{},'›')
      )
    );
    return r;
  };

  // موجودی هنگام صدور فاکتور در invoice.js کم می‌شود.
  // اینجا عمداً هیچ کاهشی انجام نمی‌دهیم تا دوبار کم نشود.

  // برگرداندن موجودی هنگام حذف فاکتور
  const originalDelete=V.db.del;

  V.db.del=async function(store,id){
    if(store==='invoices'){
      const inv=(V.S.inv||[]).find(x=>String(x.id)===String(id));

      if(inv){
        const items=Array.isArray(inv.items)?inv.items:
                    Array.isArray(inv.rows)?inv.rows:[];

        for(const item of items){
          const pid=item.productId||item.pid||item.id;
          const qty=Number(item.qty??item.q)||0;

          if(!pid||qty<=0)continue;

          const product=V.S.products.find(p=>String(p.id)===String(pid));
          if(!product)continue;

          product.stock=S(product)+qty;
          await V.db.put('products',product);
        }
      }
    }

    return originalDelete.call(V.db,store,id);
  };

  // نمایش موجودی روی کارت‌های کالا
  const main=document.getElementById('main');

  if(main){
    new MutationObserver(()=>{
      if(!V.S||!V.S.products)return;

      document.querySelectorAll('.card .ci').forEach(ci=>{
        if(ci.dataset.st)return;

        const nm=ci.querySelector('.nm');
        if(!nm)return;

        const p=V.S.products.find(x=>x.name===nm.textContent);
        if(!p)return;

        ci.dataset.st='1';

        ci.append(V.h('div',{
          class:'stk'+(S(p)<0?' neg':'')
        },'موجودی: '+V.fa(S(p))));
      });
    }).observe(main,{childList:true,subtree:true});
  }
})();
