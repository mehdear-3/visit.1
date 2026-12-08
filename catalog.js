
/* VISIT — 3D Catalog + Floating Product Action */
(function(){
  'use strict';

  V.views.catalog=()=>{
    const root=V.h('div',{class:'catalog-page'});
    const grid=V.h('div',{
      class:'grid catalog-grid',
      style:'padding-bottom:125px'
    });
    const chips=V.h('div',{class:'chips'});

    let observer=null;
    let frame=0;
    const visible=new Set();

    const clamp=(n,min,max)=>
      Math.max(min,Math.min(max,n));

    const update=()=>{
      frame=0;

      const vh=window.innerHeight||
        document.documentElement.clientHeight||700;

      const start=vh*.92;
      const end=vh*.27;
      const range=Math.max(1,start-end);

      const cards=window.IntersectionObserver
        ?Array.from(visible)
        :Array.from(grid.querySelectorAll('.v3d-card'));

      cards.forEach(card=>{
        if(!card.isConnected){
          visible.delete(card);
          return;
        }

        const inner=card.querySelector('.v3d-inner');
        if(!inner)return;

        const rect=card.getBoundingClientRect();

        if(rect.bottom < -180 || rect.top > vh+180)return;

        const progress=clamp(
          (start-rect.top)/range,
          0,
          1
        );

        const sign=
          Number(card.getAttribute('data-flip-sign'))||1;

        const angle=sign*180*(1-progress);
        const depth=Math.sin(progress*Math.PI)*18;
        const scale=.965+(progress*.035);

        inner.style.transform=
          'translateZ('+depth.toFixed(1)+'px) '+
          'rotateY('+angle.toFixed(1)+'deg) '+
          'scale('+scale.toFixed(3)+')';
      });
    };

    const schedule=()=>{
      if(!frame)frame=requestAnimationFrame(update);
    };

    const disconnectObserver=()=>{
      if(observer){
        observer.disconnect();
        observer=null;
      }
      visible.clear();
    };

    V.catalogMotionCleanup=()=>{
      disconnectObserver();

      window.removeEventListener('scroll',schedule);
      window.removeEventListener('resize',schedule);

      if(frame){
        cancelAnimationFrame(frame);
        frame=0;
      }
    };

    const makeCard=(p,index)=>{
      const sign=index%2===0?1:-1;
      const q=(V.S.cart.items[p.id]||{}).q||0;

      const front=V.h('div',{
        class:'v3d-face v3d-front'
      },
        V.pic(p),

        V.h('button',{
          class:'add',
          type:'button',
          'aria-label':'افزودن '+p.name+' به سبد',
          onclick:e=>{
            e.stopPropagation();
            V.addCart(p.id,1);
            draw();
          }
        },q?V.fa(q):'+'),

        V.h('div',{class:'ci'},
          V.h('div',{class:'nm'},p.name),
          V.h('div',{class:'pr'},V.rial(p.price))
        )
      );

      const back=V.h('div',{
        class:'v3d-face v3d-back'
      },
        V.h('img',{
          src:'logo.png',
          alt:'لوگوی ویزیت',
          loading:'lazy',
          draggable:'false'
        })
      );

      const inner=V.h('div',{
        class:'v3d-inner',
        style:
          'transform:rotateY('+(sign*180)+'deg);'+
          'transition:none'
      },front,back);

      return V.h('div',{
        class:'card v3d-card',
        'data-flip-sign':String(sign),
        onclick:()=>V.detail(p)
      },inner);
    };

    const draw=()=>{
      disconnectObserver();

      chips.replaceChildren(
        ...[''].concat(V.S.cats.map(c=>c.id)).map(id=>
          V.h('button',{
            class:'chip'+(V.cat===id?' on':''),
            type:'button',
            onclick:()=>{
              V.cat=id;
              draw();
            }
          },id?V.cname(id):'همه')
        )
      );

      const search=V.norm(V.q);

      const list=V.S.products.filter(p=>
        (!V.cat||p.cat===V.cat)&&
        (
          !search||
          V.norm(
            p.name+' '+(p.code||'')+' '+(p.desc||'')
          ).includes(search)
        )
      );

      grid.replaceChildren(
        ...(list.length
          ?list.map((p,i)=>makeCard(p,i))
          :[
            V.h('div',{class:'empty'},
              V.S.products.length
                ?'کالایی پیدا نشد'
                :'هنوز کالایی ثبت نشده. با دکمه افزودن محصول، اولین کالا را اضافه کن.'
            )
          ]
        )
      );

      if(window.IntersectionObserver){
        observer=new IntersectionObserver(entries=>{
          entries.forEach(entry=>{
            const inner=
              entry.target.querySelector('.v3d-inner');

            if(entry.isIntersecting){
              visible.add(entry.target);
              if(inner)inner.style.willChange='transform';
            }else{
              visible.delete(entry.target);
              if(inner)inner.style.willChange='';
            }
          });

          schedule();
        },{
          root:null,
          rootMargin:'180px 0px 180px 0px',
          threshold:0
        });

        grid.querySelectorAll('.v3d-card').forEach(card=>
          observer.observe(card)
        );
      }

      schedule();
    };

    const search=V.h('input',{
      placeholder:'جستجوی نام یا کد کالا در همه‌ی دسته‌ها',
      value:V.q,
      oninput:e=>{
        V.q=e.target.value;
        draw();
      }
    });

    root.append(
      V.h('div',{class:'bar'},search,chips),
      grid
    );

    const fab=V.h('button',{
      class:'fab visit-floating-action visit-product-fab',
      type:'button',
      'aria-label':'افزودن محصول',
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
      onclick:()=>V.prodForm()
    },
      V.h('span',{
        style:'font-size:25px;line-height:1'
      },'+'),
      V.h('span',{},'افزودن محصول')
    );

    document.body.append(fab);

    window.addEventListener('scroll',schedule,{
      passive:true
    });

    window.addEventListener('resize',schedule,{
      passive:true
    });

    draw();

    return root;
  };
})();
