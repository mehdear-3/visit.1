// مدیریت دسته‌ها (افزودن، ویرایش نام، حذف) و انتقال نرم‌تر بین صفحه‌ها
(function(){
  const st=document.createElement('style');
  st.textContent=`
    @keyframes sF{from{transform:translate3d(-28px,0,0);opacity:0}to{transform:none;opacity:1}}
    @keyframes sB{from{transform:translate3d(28px,0,0);opacity:0}to{transform:none;opacity:1}}
    .go-f{animation:sF .6s cubic-bezier(.16,1,.3,1) both}
    .go-b{animation:sB .6s cubic-bezier(.16,1,.3,1) both}
    .cadd{display:flex;gap:8px;margin-bottom:10px}
    .cadd input{flex:1}
    .cadd .btn{flex:none}
  `;
  document.head.append(st);

  V.catMgr=()=>{
    const inp=V.h('input',{placeholder:'نام دسته‌ی جدید'});
    const box=V.h('div',{});

    const draw=()=>{
      box.replaceChildren(...(V.S.cats.length?V.S.cats.map(c=>{
        const n=V.S.products.filter(p=>p.cat===c.id).length;
        return V.h('div',{class:'row cu'},
          V.h('div',{class:'inf',onclick:()=>rename(c)},V.h('b',{},c.name),V.h('div',{class:'mu'},V.fa(n)+' کالا')),
          V.h('button',{class:'x',onclick:()=>del(c)},'✕'));
      }):[V.h('div',{class:'mu'},'هنوز دسته‌ای نساختی')]));
    };

    const add=async()=>{
      const v=inp.value.trim();
      if(!v)return;
      if(V.S.cats.some(c=>V.norm(c.name)===V.norm(v))){V.toast('این دسته از قبل هست');return}
      const c={id:V.id(),name:v};
      await V.db.put('categories',c);
      V.S.cats.push(c);
      inp.value='';
      draw();
    };

    const rename=c=>{
      V.form('ویرایش نام دسته',[['name','نام دسته']],{name:c.name},async o=>{
        const nm=o.name.trim();
        if(!nm)return;
        c.name=nm;
        await V.db.put('categories',c);
        draw();V.refresh();
      });
    };

    const del=async c=>{
      const n=V.S.products.filter(p=>p.cat===c.id).length;
      if(!confirm('دسته‌ی «'+c.name+'» حذف شود؟'+(n?' '+V.fa(n)+' کالای داخلش بدون دسته می‌شن.':'')))return;
      for(const p of V.S.products.filter(p=>p.cat===c.id)){p.cat='';await V.db.put('products',p)}
      await V.db.del('categories',c.id);
      V.S.cats=V.S.cats.filter(x=>x.id!==c.id);
      if(V.cat===c.id)V.cat='';
      draw();V.refresh();
    };

    draw();
    V.sheet('مدیریت دسته‌ها',
      V.h('div',{class:'cadd'},inp,V.h('button',{class:'btn',onclick:add},'افزودن')),
      box);
  };

  const oldMore=V.views.more;
  V.views.more=()=>{
    const r=oldMore();
    const row=V.h('div',{class:'row cu',onclick:()=>V.catMgr()},
      V.h('span',{class:'rl'},V.ic('tag'),'مدیریت دسته‌ها'),V.h('span',{},'›'));
    r.querySelector('.pg').prepend(row);
    return r;
  };
})();
