// ذخیره‌ی اطلاعات تو گوشی (IndexedDB). جدول invoices برای مرحله‌ی فاکتور آماده است.
V.db={
  open(){return new Promise((res,rej)=>{
    const r=indexedDB.open('visit',1);
    r.onupgradeneeded=()=>{const d=r.result;
      ['products','categories','customers','invoices'].forEach(s=>d.createObjectStore(s,{keyPath:'id'}));
      d.createObjectStore('kv',{keyPath:'k'})};
    r.onsuccess=()=>{V.db.d=r.result;res()};r.onerror=()=>rej(r.error)})},
  tx(s,m,f){return new Promise((res,rej)=>{
    const t=V.db.d.transaction(s,m),q=f(t.objectStore(s));
    t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)})},
  all:s=>V.db.tx(s,'readonly',o=>o.getAll()),
  put:(s,v)=>V.db.tx(s,'readwrite',o=>o.put(v)),
  del:(s,id)=>V.db.tx(s,'readwrite',o=>o.delete(id))
};
