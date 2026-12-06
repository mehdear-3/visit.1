// فاکتور رسمی A4: تاریخ شمسی، مبلغ به حروف، چندصفحه‌ای، ذخیره و ارسال
V.today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
V.addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
V.jd=iso=>new Date(iso+'T12:00:00').toLocaleDateString('fa-IR-u-ca-persian');
V.dl=(u,f)=>{const a=V.h('a',{href:u,download:f});document.body.append(a);a.click();a.remove()};
V.words=n=>{n=Math.round(n);if(!n)return 'صفر';
  const o=['','یک','دو','سه','چهار','پنج','شش','هفت','هشت','نه','ده','یازده','دوازده','سیزده','چهارده','پانزده','شانزده','هفده','هجده','نوزده'],
  t=['','','بیست','سی','چهل','پنجاه','شصت','هفتاد','هشتاد','نود'],
  h=['','صد','دویست','سیصد','چهارصد','پانصد','ششصد','هفتصد','هشتصد','نهصد'],
  u=['','هزار','میلیون','میلیارد','تریلیون'];
  const g=x=>{const r=[];if(x>=100)r.push(h[Math.floor(x/100)]);x%=100;
    if(x>=20){r.push(t[Math.floor(x/10)]);x%=10;if(x)r.push(o[x])}else if(x)r.push(o[x]);return r.join(' و ')};
  const p=[];let i=0;while(n>0){const x=n%1000;if(x)p.unshift(g(x)+(u[i]?' '+u[i]:''));n=Math.floor(n/1000);i++}
  return p.join(' و ')};

V.invoice={
  async make(){
    const s=V.S.set.seller||{},cart=V.S.cart,cu=V.S.custs.find(x=>x.id===cart.cust),c=V.calc();
    if(!c.rows.length){V.toast('سبد خالی است');return}
    if(!cu){V.toast('اول مشتری را انتخاب کن');return}
    if(!s.name){V.toast('اول اطلاعات فروشنده را کامل کن');V.sellerForm();return}
    V.S.set.no=(V.S.set.no||1000)+1;
    const inv={id:V.id(),no:V.S.set.no,date:V.today(),ts:Date.now(),cust:{...cu},seller:{...s},
      rows:c.rows.map(r=>({pid:r.p.id,name:r.p.name,code:r.p.code||'',unit:r.p.unit||'',q:r.q,price:r.p.price,d:r.d,net:r.net})),
      sub:c.sub,rd:c.rd,td:c.td,pay:c.pay};
    await V.db.put('invoices',inv);V.S.inv.unshift(inv);V.set();
    V.S.cart={items:{},td:{t:'p',v:0},cust:''};V.saveCart();V.refresh();V.invoice.show(inv)},

  render(inv){
    const W=1240,H=1754,R=60,s=inv.seller,c=inv.cust,pages=[];let rest=inv.rows.slice(),first=1;
    while(rest.length||!pages.length){pages.push(rest.splice(0,first?17:24));first=0}
    const ls=(pages.length===1?614:174)+pages[pages.length-1].length*R;
    if(ls+560>H-60)pages.push([]);
    return pages.map((pr,pi)=>{
      const cv=document.createElement('canvas');cv.width=W;cv.height=H;
      const x=cv.getContext('2d');x.direction='rtl';x.textBaseline='middle';
      const T=(t,px,py,al,sz,w,col)=>{x.font=(w||'')+' '+sz+'px Tahoma,Vazirmatn,sans-serif';x.fillStyle=col||'#14181d';x.textAlign=al;x.fillText(t,px,py)};
      const F=(t,max,sz)=>{x.font=sz+'px Tahoma,sans-serif';let o=t;while(x.measureText(o).width>max&&o.length>4)o=o.slice(0,-2);return o===t?t:o+'…'};
      const wr=(t,max,sz)=>{x.font=sz+'px Tahoma,sans-serif';const o=[];let l='';t.split(' ').forEach(w=>{const n=l?l+' '+w:w;if(x.measureText(n).width>max&&l){o.push(l);l=w}else l=n});o.push(l);return o};
      x.fillStyle='#fff';x.fillRect(0,0,W,H);
      const top=pi?90:150;
      x.fillStyle='#222831';x.fillRect(0,0,W,top);x.fillStyle='#e8650f';x.fillRect(0,top,W,8);
      T('فاکتور فروش',W-50,top/2,'right',pi?34:52,'bold','#fff');
      T('شماره: '+V.fa(inv.no),50,pi?top/2:top/2-20,'left',pi?24:28,'','#fff');
      if(!pi)T('تاریخ: '+V.jd(inv.date),50,top/2+22,'left',26,'','#fff');
      if(!pi){
        const box=(y,t,ls)=>{x.strokeStyle='#d5d9de';x.lineWidth=2;x.strokeRect(50,y,W-100,175);x.fillStyle='#eef0f3';x.fillRect(50,y,W-100,46);
          T(t,W-70,y+23,'right',24,'bold');ls.forEach((l,i)=>T(F(l,W-140,24),W-70,y+78+i*38,'right',24))};
        box(180,'فروشنده',[s.name,'تلفن: '+(s.phone||'—')+(s.eco?'    شماره اقتصادی: '+s.eco:''),'نشانی: '+(s.addr||'—')+(s.post?'    کد پستی: '+s.post:'')]);
        box(370,'خریدار',[c.name+(c.shop?' — '+c.shop:''),'تلفن: '+([c.phone,c.tel].filter(Boolean).join('، ')||'—')+(c.eco?'    کد ملی/اقتصادی: '+c.eco:''),'نشانی: '+([c.city,c.addr].filter(Boolean).join('، ')||'—')+(c.post?'    کد پستی: '+c.post:'')]);
      }
      let y=pi?120:560;
      x.fillStyle='#222831';x.fillRect(50,y,W-100,54);
      [['ردیف',1150,'center'],['شرح کالا',1105,'right'],['واحد',690,'center'],['تعداد',610,'center'],['قیمت واحد',500,'center'],['تخفیف',390,'center'],['جمع',220,'center']].forEach(([l,px,al])=>T(l,px,y+27,al,22,'bold','#fff'));
      y+=54;
      const off=pi?17+24*(pi-1):0;
      pr.forEach((r,i)=>{
        if(i%2){x.fillStyle='#f6f7f9';x.fillRect(50,y,W-100,R)}
        const cy=y+R/2;
        T(V.fa(off+i+1),1150,cy,'center',22);
        T(F(r.name+(r.code?' ('+r.code+')':''),400,22),1105,cy,'right',22);
        T(r.unit||'—',690,cy,'center',22);T(V.fa(r.q),610,cy,'center',22);T(V.fa(r.price),500,cy,'center',22);
        T(r.d?V.fa(r.d)+'٪':'—',390,cy,'center',22);T(V.fa(r.net),220,cy,'center',22,'bold');
        x.fillStyle='#e3e6ea';x.fillRect(50,y+R-1,W-100,1);y+=R});
      if(pi===pages.length-1){
        y+=30;
        const ln=(l,v,b)=>{T(l,W-70,y+22,'right',24,b);T(v,650,y+22,'left',24,b);x.fillStyle='#e3e6ea';x.fillRect(630,y+46,560,1);y+=50};
        ln('جمع کالاها',V.fa(inv.sub)+' ریال');
        if(inv.rd)ln('تخفیف ردیف‌ها','−'+V.fa(inv.rd)+' ریال');
        if(inv.td)ln('تخفیف کل','−'+V.fa(inv.td)+' ریال');
        x.fillStyle='#e8650f';x.fillRect(630,y,560,64);
        T('مبلغ قابل پرداخت',W-70,y+32,'right',28,'bold','#fff');T(V.fa(inv.pay)+' ریال',650,y+32,'left',28,'bold','#fff');y+=88;
        T('مبلغ به حروف:',W-50,y+14,'right',24,'bold');
        const wl=wr(V.words(inv.pay)+' ریال',W-340,24);wl.forEach((l,i)=>T(l,W-250,y+14+i*36,'right',24));
        y+=wl.length*36+30;
        [[W-550,'امضا و مهر فروشنده'],[50,'امضای خریدار']].forEach(([bx,l])=>{x.strokeStyle='#d5d9de';x.strokeRect(bx,y,500,130);T(l,bx+480,y+26,'right',22,'bold','#555')});
      }
      T(F(s.note||'',W-100,22),W/2,H-95,'center',22,'','#555');
      T('صفحه '+V.fa(pi+1)+' از '+V.fa(pages.length)+'  |  مبالغ به ریال',W/2,H-50,'center',22,'','#777');
      return cv})},

  show(inv){
    const cvs=V.invoice.render(inv);
    const imgs=cvs.map((c,i)=>{const u=c.toDataURL('image/jpeg',.92);
      return V.h('div',{},V.h('img',{src:u,class:'inv'}),V.h('button',{class:'btn sec full',onclick:()=>V.dl(u,'factor-'+inv.no+'-p'+(i+1)+'.jpg')},'ذخیره صفحه '+V.fa(i+1)))});
    const share=async()=>{
      const fs=await Promise.all(cvs.map((c,i)=>new Promise(r=>c.toBlob(b=>r(new File([b],'factor-'+inv.no+'-p'+(i+1)+'.jpg',{type:'image/jpeg'})),'image/jpeg',.92))));
      try{if(navigator.canShare&&navigator.canShare({files:fs}))await navigator.share({files:fs,title:'فاکتور '+inv.no});else V.toast('ارسال پشتیبانی نمی‌شود؛ ذخیره را بزن')}catch(e){}};
    const close=V.sheet('فاکتور شماره '+V.fa(inv.no),V.h('button',{class:'btn full',onclick:share},'ارسال همه‌ی صفحه‌ها'),...imgs,
      V.h('button',{class:'btn bad full',onclick:async()=>{if(confirm('این فاکتور از آرشیو حذف شود؟')){await V.db.del('invoices',inv.id);V.S.inv=V.S.inv.filter(x=>x.id!==inv.id);close();V.refresh()}}},'حذف فاکتور'))}
};
