
/* VISIT — Lightweight scroll-reveal catalog */
(function(){
  'use strict';

  const STYLE_ID='visit-catalog-scroll-reveal-style';

  function installCatalogMotion(){
    if(document.getElementById(STYLE_ID))return;

    const style=document.createElement('style');
    style.id=STYLE_ID;
    style.textContent=`
      .catalog-grid{perspective:none!important}
      .catalog-grid .catalog-card{
        opacity:0;
        transform:translate3d(0,18px,0) scale(.985);
        transition:
          opacity 420ms cubic-bezier(.22,.75,.25,1),
          transform 480ms cubic-bezier(.22,.75,.25,1);
        transition-delay:var(--catalog-delay,0ms);
        will-change:opacity,transform;
        backface-visibility:hidden;
        -webkit-backface-visibility:hidden;
      }
      .catalog-grid .catalog-card.is-visible{
        opacity:1;
        transform:translate3d(0,0,0) scale(1);
        will-change:auto;
      }
      .catalog-grid .catalog-card:active{
        transform:scale(.975);
      }
      @media(prefers-reduced-motion:reduce){
        .catalog-grid .catalog-card,
        .catalog-grid .catalog-card.is-visible{
          opacity:1!important;
          transform:none!important;
          transition:none!important;
          will-change:auto!important;
        }
      }
    `;
    document.head.append(style);
  }

  V.views.catalog=()=>{
    installCatalogMotion();

    const root=V.h('div',{class:'catalog-page'});
    const grid=V.h('div',{
      class:'grid catalog-grid',
      style:'padding-bottom:125px'
    });
    const chips=V.h('div',{class:'chips'});

    let observer=null;

    const stopObserver=()=>{
      if(observer){
        observer.disconnect();
        observer=null;
      }
    };

    V.catalogMotionCleanup=()=>{
      stopObserver();
    };

    const makeCard=(p,index)=>{
      const q=(V.S.cart.items[p.id]||{}).q||0;
      const delay=(index%5)*32;

      return V.h('div',{
        class:'card catalog-card',
        style:'--catalog-delay:'+delay+'ms',
        onclick:()=>V.detail(p)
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
    };

    const revealCards=()=>{
      const cards=Array.from(grid.querySelectorAll('.catalog-card'));

      if(!('IntersectionObserver' in window)){
        cards.forEach(card=>card.classList.add('is-visible'));
        return;
      }

      observer=new IntersectionObserver(entries=>{
        entries.forEach(entry=>{
          if(!entry.isIntersecting)return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },{
        root:null,
        rootMargin:'0px 0px -6% 0px',
        threshold:.06
      });

      cards.forEach(card=>observer.observe(card));
    };

    const draw=()=>{
      stopObserver();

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
          V.norm(p.name+' '+(p.code||'')+' '+(p.desc||'')).includes(search)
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

      revealCards();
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
      V.h('span',{style:'font-size:25px;line-height:1'},'+'),
      V.h('span',{},'افزودن محصول')
    );

    document.body.append(fab);
    draw();

    return root;
  };
})();
