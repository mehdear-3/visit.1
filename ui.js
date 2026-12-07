
// ابزارهای مشترک برنامه ویزیت
window.V={};

V.$=s=>document.querySelector(s);

V.h=(t,a,...c)=>{
  const e=document.createElement(t);a=a||{};
  for(const k in a){
    const v=a[k];
    if(k==='value')continue;
    if(k.startsWith('on'))e.addEventListener(k.slice(2),v);
    else if(k==='class')e.className=v;
    else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v)
  }
  c.flat(9).forEach(x=>{
    if(x!=null&&x!==false)e.append(x.nodeType?x:document.createTextNode(x))
  });
  if('value' in a)e.value=a.value;
  return e
};

V.fa=n=>Math.round(Number(n)||0).toLocaleString('fa-IR');
V.rial=n=>V.fa(n)+' ریال';

V.num=s=>parseFloat(String(s)
  .replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  .replace(/[٬,،\s]/g,''))||0;

V.norm=s=>String(s||'')
  .replace(/ي/g,'ی')
  .replace(/ك/g,'ک')
  .replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .toLowerCase();

V.id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);

// تاریخ امروز به فرمت میلادی برای ذخیره‌سازی
V.today=()=>{
  const d=new Date();
  const y=d.getFullYear();
  const m=String(d.getMonth()+1).padStart(2,'0');
  const day=String(d.getDate()).padStart(2,'0');
  return y+'-'+m+'-'+day;
};

// نمایش تاریخ به تقویم شمسی
V.jd=iso=>{
  if(!iso)return '';
  const d=new Date(String(iso).slice(0,10)+'T12:00:00');
  if(isNaN(d.getTime()))return '';
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian',{
    year:'numeric',
    month:'long',
    day:'numeric'
  }).format(d);
};

// دانلود فایل
V.dl=(url,name)=>{
  const a=document.createElement('a');
  a.href=url;
  a.download=name||'download';
  a.style.display='none';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
};

V.toast=m=>{
  const t=V.$('#toast');
  t.textContent=m;
  t.className='show';
  clearTimeout(V.tt);
  V.tt=setTimeout(()=>t.className='',2200)
};

V.sheet=(title,...body)=>{
  const close=()=>ov.remove();
  const ov=V.h('div',{class:'ov',onclick:e=>{
    if(e.target===ov)close()
  }},
    V.h('div',{class:'sh'},
      V.h('div',{class:'sh-h'},
        V.h('b',{},title),
        V.h('button',{class:'x',onclick:close},'✕')
      ),
      ...body
    )
  );
  document.body.append(ov);
  return close
};

// کوچک کردن عکس گالری برای کاهش مصرف حافظه
V.img=f=>new Promise(r=>{
  const fr=new FileReader();
  fr.onload=()=>{
    const i=new Image();
    i.onload=()=>{
      const k=Math.min(1,700/Math.max(i.width,i.height));
      const c=document.createElement('canvas');
      c.width=i.width*k;
      c.height=i.height*k;
      c.getContext('2d').drawImage(i,0,0,c.width,c.height);
      r(c.toDataURL('image/jpeg',.75))
    };
    i.onerror=()=>r('');
    i.src=fr.result
  };
  fr.onerror=()=>r('');
  fr.readAsDataURL(f)
});
