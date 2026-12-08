
// صفحه امروز، آرشیو فاکتورها، تنظیمات و پشتیبان‌گیری
V.jm=iso=>new Intl.DateTimeFormat('en-u-ca-persian',{year:'numeric',month:'numeric'}).formatToParts(new Date(iso+'T12:00:00'))
  .filter(p=>['year','month','relatedYear'].includes(p.type)).map(p=>p.value).join('-');

const activeInvoices=()=> (V.S.inv||[]).filter(i=>i.status!=='cancelled');

V.views.home=()=>{
  const t=V.today(),inv=activeInvoices(),tdy=inv.filter(i=>i.date===t),
    sum=a=>a.reduce((s,i)=>s+(Number(i.pay)||0),0),
    jm=V.jm(t),mon=inv.filter(i=>V.jm(i.date)===jm);
  const top={};
  mon.forEach(i=>(i.items||i.rows||[]).forEach(r=>{
    const q=Number(r.qty||r.q)||0;
    if(r.name)top[r.name]=(top[r.name]||0)+q;
  }));
  const tl=Object.entries(top).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const due=(V.S.custs||[]).filter(c=>c.next&&c.next<=t).sort((a,b)=>a.next<b.next?-1:1);
  const deficit=(V.S.products||[]).filter(p=>p.stock!==undefined&&p.stock!==null&&p.stock!==''&&Number(p.stock)<0);
  const m=(l,v)=>V.h('div',{class:'mt'},V.h('div',{class:'mu'},l),V.h('b',{},v));
  const lb=V.S.set.lastBackup,old=!lb||Date.now()-lb>7*864e5;
  const sec=(ti,...c)=>V.h('div',{class:'box'},V.h('b',{},ti),...c);
  return V.h('div',{class:'wrap'},V.hdr('ویزیت',V.h('span',{class:'mu'},V.jd(t))),V.h('div',{class:'pg'},
    V.h('div',{class:'mts'},m('فروش امروز',V.rial(sum(tdy))),m('فاکتور امروز',V.fa(tdy.length)),m('فروش این ماه',V.rial(sum(mon)))),
    old?V.h('div',{class:'hint warn',onclick:V.backup},'از اطلاعات پشتیبان نگرفتی. برای گرفتن پشتیبان همین‌جا بزن.'):null,
    V.h('button',{class:'btn full',onclick:()=>{V.view='catalog';V.refresh()}},'شروع سفارش جدید'),
    V.h('button',{class:'btn sec full',onclick:V.enterCm},'حالت ارائه به مشتری'),
    tdy.length?sec('فاکتورهای امروز',
      ...tdy.map(i=>V.h('div',{class:'ln',onclick:()=>V.invoice.show(i)},
        V.h('span',{},'فاکتور '+V.fa(i.no)+' — '+((i.cust&&i.cust.name)||'مشتری نقدی')),
        V.h('b',{},V.rial(i.pay))))):null,
    deficit.length?sec('کالاهای دارای کسری انبار ('+V.fa(deficit.length)+')',
      ...deficit.slice(0,6).map(p=>V.h('div',{class:'ln',onclick:()=>V.detail(p)},
        V.h('span',{},p.name),
        V.h('b',{style:'color:#ea580c'},V.fa(p.stock))))):null,
    sec('ویزیت‌های امروز و عقب‌افتاده',...(due.length?due.map(c=>V.h('div',{class:'ln',onclick:()=>V.startVisit(c.id)},V.h('span',{},c.name+(c.shop?' ('+c.shop+')':'')),V.h('span',{class:'mu'},V.jd(c.next)))):[V.h('div',{class:'mu'},'ویزیتی برای امروز نداری')])),
    sec('پرفروش‌های این ماه',...(tl.length?tl.map(([n,q])=>V.h('div',{class:'ln'},V.h('span',{},n),V.h('b',{},V.fa(q)))):[V.h('div',{class:'mu'},'هنوز فروشی ثبت نشده')]))))};

V.views.more=()=>V.h('div',{class:'wrap'},V.hdr('بیشتر'),V.h('div',{class:'pg'},
  [['📄','آرشیو فاکتورها',V.archive],['🏷️','قانون تخفیف پلکانی',V.tiersForm],['💲','تغییر قیمت دسته‌ای',V.bulkForm],['🧾','اطلاعات فروشنده',V.sellerForm],
   ['💾','پشتیبان‌گیری',V.backup],['📥','بازگردانی پشتیبان',V.restore],['📊','خروجی اکسل فاکتورها',V.csv],['👁️','حالت ارائه به مشتری',V.enterCm]]
  .map(([i,l,fn])=>V.h('div',{class:'row cu',onclick:()=>fn()},V.h('span',{},i+'  '+l),V.h('span',{},'›')))));

V.archive=()=>{
  const box=V.h('div',{});
  const search=V.h('input',{placeholder:'جستجو: مشتری، شماره یا تاریخ'});
  const filter=V.h('select',{},
    V.h('option',{value:'all'},'همه فاکتورها'),
    V.h('option',{value:'active'},'فاکتورهای فعال'),
    V.h('option',{value:'cancelled'},'فاکتورهای لغوشده')
  );

  const draw=()=>{
    const s=V.norm(search.value);
    const mode=filter.value;
    const rows=(V.S.inv||[]).filter(i=>{
      const cancelled=i.status==='cancelled';
      if(mode==='active'&&cancelled)return false;
      if(mode==='cancelled'&&!cancelled)return false;
      const cname=(i.cust&&i.cust.name)||'';
      const cshop=(i.cust&&i.cust.shop)||'';
      return !s||V.norm(cname+' '+cshop+' '+i.no+' '+V.jd(i.date)+' '+(i.cust&&i.cust.phone||'')).includes(s);
    }).sort((a,b)=>String(b.date).localeCompare(String(a.date))||Number(b.no)-Number(a.no));

    box.replaceChildren(...(rows.length?rows.map(i=>{
      const cancelled=i.status==='cancelled';
      const row=V.h('div',{class:'box',style:'margin-top:10px'},
        V.h('div',{class:'row',onclick:()=>V.invoice.show(i)},
          V.h('div',{class:'inf'},
            V.h('b',{},'فاکتور '+V.fa(i.no)+' — '+((i.cust&&i.cust.name)||'مشتری نقدی')),
            V.h('div',{class:'mu'},V.jd(i.date)+' • '+(cancelled?'لغوشده':i.paymentStatus==='paid'?'پرداخت‌شده':'پرداخت‌نشده'))
          ),
          V.h('b',{},V.rial(i.pay))
        )
      );

      if(cancelled){
        row.append(V.h('div',{class:'mu',style:'margin-top:8px'},
          'علت لغو: '+(i.cancellationReason||'ثبت نشده')
        ));
      }else{
        row.append(V.h('button',{
          class:'btn sec full',
          style:'margin-top:8px',
          onclick:()=>V.cancelInvoice?V.cancelInvoice(i):V.toast('امکان لغو فاکتور در دسترس نیست')
        },'لغو این فاکتور'));
      }

      return row;
    }):[V.h('div',{class:'empty'},'فاکتوری پیدا نشد')]));
  };

  search.oninput=draw;
  filter.onchange=draw;
  V.sheet('آرشیو فاکتورها',filter,search,box);
  draw();
};

V.form=(title,fs,vals,save)=>{
  const f={};
  const close=V.sheet(title,fs.map(([k,l,t])=>V.h('div',{class:'fld'},V.h('label',{},l),f[k]=V.h('input',{value:vals[k]==null?'':vals[k],inputmode:t||null}))),
    V.h('button',{class:'btn full',onclick:()=>{const o={};fs.forEach(([k])=>o[k]=f[k].value.trim());close();save(o)}},'ذخیره'))};

V.sellerForm=()=>{
  const s=V.S.set.seller||{};
  V.form('اطلاعات فروشنده (برای فاکتور)',[['name','نام فروشنده / شرکت *'],['phone','تلفن'],['addr','نشانی'],['eco','شماره اقتصادی / ثبتی'],['post','کد پستی'],['note','متن پایین فاکتور (مثلاً شماره حساب)'],['next','شماره‌ی فاکتور بعدی','numeric']],
    {...s,addr:s.addr||s.address||'',next:(V.S.set.no||1000)+1},o=>{const n=V.num(o.next);delete o.next;o.address=o.addr;V.S.set.seller=o;if(n)V.S.set.no=n-1;V.set();V.toast('ذخیره شد')})};

V.tiersForm=()=>{
  const T=V.S.set.tiers||[],v={},fs=[];
  for(let i=0;i<3;i++){v['m'+i]=T[i]?T[i].min:'';v['p'+i]=T[i]?T[i].pct:'';fs.push(['m'+i,'پله '+V.fa(i+1)+': حداقل مبلغ خرید (ریال)','numeric'],['p'+i,'درصد تخفیف','decimal'])}
  V.form('قانون تخفیف پلکانی',fs,v,o=>{V.S.set.tiers=[0,1,2].map(i=>({min:V.num(o['m'+i]),pct:V.num(o['p'+i])})).filter(t=>t.min>0&&t.pct>0).sort((a,b)=>a.min-b.min);V.set();V.toast('ذخیره شد')})};

V.bulkForm=()=>{
  const cs=V.h('select',{},V.h('option',{value:''},'همه‌ی کالاها'),V.S.cats.map(c=>V.h('option',{value:c.id},c.name))),
    dr=V.h('select',{},V.h('option',{value:'1'},'افزایش'),V.h('option',{value:'-1'},'کاهش')),
    pc=V.h('input',{inputmode:'decimal',placeholder:'درصد'}),
    rd=V.h('select',{},V.h('option',{value:'1000'},'گرد کردن به هزار ریال'),V.h('option',{value:'1'},'بدون گرد کردن'));
  const L=(l,n)=>V.h('div',{class:'fld'},V.h('label',{},l),n);
  const close=V.sheet('تغییر قیمت دسته‌ای',L('کدام کالاها',cs),L('نوع تغییر',dr),L('درصد',pc),L('گرد کردن',rd),
    V.h('button',{class:'btn full',onclick:async()=>{
      const p=V.num(pc.value),l=V.S.products.filter(x=>!cs.value||x.cat===cs.value);
      if(!p||!l.length){V.toast('درصد را وارد کن');return}
      if(!confirm('قیمت '+V.fa(l.length)+' کالا '+V.fa(p)+'٪ '+(dr.value==='1'?'بالا':'پایین')+' می‌رود. ادامه؟'))return;
      const g=+rd.value;for(const x of l){x.price=Math.max(g,Math.round(x.price*(1+dr.value*p/100)/g)*g);await V.db.put('products',x)}
      close();V.refresh();V.toast('قیمت‌ها تغییر کرد')}},'اعمال'))};

V.backup=async()=>{
  const d={v:1,at:Date.now()};for(const s of ['products','categories','customers','invoices','kv'])d[s]=await V.db.all(s);
  const b=new Blob([JSON.stringify(d)],{type:'application/json'}),n='visit-backup-'+V.today()+'.json',file=new File([b],n,{type:'application/json'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file]});else V.dl(URL.createObjectURL(b),n)}
  catch(e){if(e.name==='AbortError')return;V.dl(URL.createObjectURL(b),n)}
  V.S.set.lastBackup=Date.now();V.set();V.toast('پشتیبان گرفته شد');if(V.view==='home')V.render()};

V.restore=()=>{
  const i=V.h('input',{type:'file',accept:'.json,application/json',onchange:async()=>{
    try{const d=JSON.parse(await i.files[0].text());if(!d.products)throw 0;
      if(!confirm('اطلاعات فعلی با فایل پشتیبان جایگزین می‌شود. ادامه؟'))return;
      for(const s of ['products','categories','customers','invoices','kv']){
        for(const o of await V.db.all(s))await V.db.del(s,o.k||o.id);
        for(const o of d[s]||[])await V.db.put(s,o)}
      location.reload()}catch(e){V.toast('فایل پشتیبان معتبر نیست')}}});
  i.click()};

V.csv=()=>{
  const q=s=>'"'+String(s==null?'':s).replace(/"/g,'""')+'"',
    l=[['شماره','تاریخ','مشتری','فروشگاه','تلفن','کالا','تعداد','قیمت واحد','تخفیف درصد','جمع ردیف'].map(q).join(',')];
  activeInvoices().forEach(i=>(i.items||i.rows||[]).forEach(r=>{
    const cu=i.cust||{};
    const qty=Number(r.qty||r.q)||0;
    const disc=Number(r.discPct||r.d)||0;
    const tot=Math.round(Number(r.total||r.net)||0);
    l.push([i.no,V.jd(i.date),cu.name||'',cu.shop||'',cu.phone||'',r.name||'',qty,r.price||0,disc,tot].map(q).join(','));
  }));
  V.dl(URL.createObjectURL(new Blob(['\ufeff'+l.join('\n')],{type:'text/csv'})),'visit-invoices-'+V.today()+'.csv')};
