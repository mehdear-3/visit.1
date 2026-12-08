/* VISIT — App lifecycle and floating action cleanup */

V.view='home';
V.cm=false;

V.set=()=>V.db.put('kv',{k:'settings',v:V.S.set});

V.syncThemeMeta=()=>{
  const t=V.theme();
  const dark=t==='dark'||
    (t==='auto'&&window.matchMedia&&
    window.matchMedia('(prefers-color-scheme: dark)').matches);

  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.content=dark?'#181b1f':'#fffaf5';

  document.documentElement.style.colorScheme=dark?'dark':'light';
};

const oldCycleTheme=V.cycleTheme;
V.cycleTheme=()=>{
  oldCycleTheme();
  V.syncThemeMeta();
};

V.syncThemeMeta();

if(window.matchMedia){
  const media=window.matchMedia('(prefers-color-scheme: dark)');
  const updateThemeMeta=()=>{
    if(V.theme()==='auto')V.syncThemeMeta();
  };

  if(media.addEventListener){
    media.addEventListener('change',updateThemeMeta);
  }else if(media.addListener){
    media.addListener('change',updateThemeMeta);
  }
}

V.hdr=(t,...x)=>{
  const mode=V.theme();
  const icon=mode==='dark'?'sun':mode==='light'?'moon':'auto';
  const label={
    auto:'حالت خودکار؛ هماهنگ با گوشی',
    light:'حالت روز',
    dark:'حالت شب'
  }[mode];

  return V.h('div',{class:'hd'},
    V.h('div',{class:'hl'},
      V.mark(30),
      V.h('b',{},t)
    ),
    V.h('div',{class:'hx'},
      ...x,
      V.h('button',{
        class:'theme-toggle',
        type:'button',
        title:label,
        'aria-label':label,
        onclick:()=>V.cycleTheme()
      },V.ic(icon,19)),
      V.cm&&V.h('button',{
        class:'x',
        onclick:()=>V.exitCm()
      },V.ic('lock',18))
    )
  );
};

V.pin=(title,ok)=>{
  const i=V.h('input',{
    type:'tel',
    maxlength:4,
    inputmode:'numeric',
    placeholder:'۴ رقم'
  });

  const close=V.sheet(title,i,
    V.h('button',{
      class:'btn full',
      onclick:()=>{
        const v=V.norm(i.value).replace(/\D/g,'');
        if(v.length!==4){
          V.toast('رمز باید ۴ رقم باشد');
          return;
        }
        close();
        ok(v);
      }
    },'تأیید')
  );
};

V.enterCm=()=>{
  const go=()=>{
    V.cm=true;
    V.view='catalog';
    V.refresh();
  };

  if(V.S.set.pin)go();
  else V.pin('یک رمز ۴ رقمی برای خروج از حالت مشتری بگذار',p=>{
    V.S.set.pin=p;
    V.set();
    go();
  });
};

V.exitCm=()=>V.pin('رمز را وارد کن',p=>{
  if(p===V.S.set.pin){
    V.cm=false;
    V.view='home';
    V.refresh();
  }else{
    V.toast('رمز اشتباه است');
  }
});

V.nav=()=>{
  const L=V.cm?
    [['catalog','bag','کاتالوگ'],['cart','cart','سبد']]:
    [
      ['home','home','امروز'],
      ['catalog','bag','کاتالوگ'],
      ['cart','cart','سبد'],
      ['custs','users','مشتریان'],
      ['more','menu','بیشتر']
    ];

  V.$('#nav').replaceChildren(
    ...L.map(([k,i,l])=>
      V.h('button',{
        class:V.view===k?'on':'',
        'data-k':k,
        onclick:()=>{
          V.view=k;
          V.refresh();
        }
      },
        V.h('span',{class:'ic'},
          V.ic(i,24),
          k==='cart'&&V.cnt()?
            V.h('i',{class:'bd'},V.fa(V.cnt())):null
        ),
        l
      )
    )
  );
};

V.ord={
  home:0,
  catalog:1,
  cart:2,
  custs:3,
  more:4
};

V.cleanupPage=()=>{
  if(typeof V.catalogMotionCleanup==='function'){
    V.catalogMotionCleanup();
    V.catalogMotionCleanup=null;
  }

  document.querySelectorAll('.visit-floating-action')
    .forEach(el=>el.remove());
};

V.render=()=>{
  const m=V.$('#main');

  V.cleanupPage();

  const currentView=V.views&&V.views[V.view];

  if(typeof currentView!=='function'){
    const availableViews=V.views
      ?Object.keys(V.views).filter(key=>
        typeof V.views[key]==='function')
      :[];

    throw new Error(
      'صفحه پیدا نشد: '+V.view+
      ' | صفحات بارگذاری‌شده: '+
      (availableViews.join('، ')||'هیچ‌کدام')
    );
  }

  m.replaceChildren(currentView());

  if(V.lv!==V.view){
    const w=m.firstElementChild;

    if(V.lv!==undefined&&w){
      w.classList.add(
        V.ord[V.view]>=V.ord[V.lv]?'go-f':'go-b'
      );
    }

    window.scrollTo(0,0);
    V.lv=V.view;
  }

  if(V.view==='home'){
    document.querySelectorAll('.mt b').forEach(b=>{
      const s=b.textContent;
      V.count(
        b,
        V.num(s.replace('ریال','')),
        0,
        s.includes('ریال')?' ریال':''
      );
    });
  }

  if(V.view==='cart'){
    const b=document.querySelector('.ln.tot b');

    if(b){
      const v=V.num(b.textContent.replace('ریال',''));
      if(V.pp!==undefined&&V.pp!==v){
        V.count(b,v,V.pp,' ریال');
      }
      V.pp=v;
    }
  }
};

V.refresh=()=>{
  V.nav();
  V.render();
};

const hideSplash=t0=>setTimeout(()=>{
  const s=V.$('#splash');
  if(s){
    s.classList.add('hide');
    setTimeout(()=>s.remove(),600);
  }
},Math.max(0,3600-(performance.now()-t0)));

(async()=>{
  const t0=performance.now();

  try{
    await V.db.open();

    try{
      if(navigator.storage&&navigator.storage.persist){
        navigator.storage.persist();
      }
    }catch(e){}

    const [p,c,u,iv,k]=await Promise.all([
      V.db.all('products'),
      V.db.all('categories'),
      V.db.all('customers'),
      V.db.all('invoices'),
      V.db.all('kv')
    ]);

    const nw=(a,b)=>a.id<b.id?1:-1;
    const ck=k.find(x=>x.k==='cart');
    const sk=k.find(x=>x.k==='settings');

    V.S={
      products:p.sort(nw),
      cats:c.sort((a,b)=>a.id<b.id?-1:1),
      custs:u.sort(nw),
      inv:iv.sort((a,b)=>b.no-a.no),
      cart:ck?ck.v:{
        items:{},
        td:{t:'p',v:0},
        cust:''
      },
      set:Object.assign(
        {
          seller:{},
          tiers:[],
          no:1000,
          pin:'',
          lastBackup:0
        },
        sk?sk.v:{}
      )
    };

    V.refresh();

    if('serviceWorker' in navigator){
      navigator.serviceWorker.register('sw.js').catch(()=>{});
    }

  }catch(e){
    console.error('VISIT STARTUP ERROR:',e);
    V.$('#main').textContent='خطا در راه‌اندازی: '+e.message;
  }

  hideSplash(t0);
})();
