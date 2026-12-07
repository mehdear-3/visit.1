
/* VISIT — Interactive horizontal page gestures */
(function(){
  'use strict';

  const main=document.getElementById('main');
  if(!main)return;

  const ORDER=['home','catalog','cart','custs','more'];

  let start=null;
  let dragging=false;
  let locked=false;

  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

  function pages(){
    return V.cm?['catalog','cart']:ORDER;
  }

  function targetFor(dx){
    const list=pages();
    const i=list.indexOf(V.view);
    if(i<0)return null;

    // کشیدن به چپ: صفحه بعد
    // کشیدن به راست: صفحه قبل
    const next=dx<0?i+1:i-1;

    return list[next]||null;
  }

  function interactive(el){
    return !!el.closest(
      'button,a,input,textarea,select,label,'+
      '.chips,.hs,.stp,.ov,.sh,[contenteditable="true"]'
    );
  }

  function reset(animate=true){
    main.classList.remove('v-dragging');

    if(!animate){
      main.style.transition='none';
      main.style.transform='';
      main.style.opacity='';
      void main.offsetWidth;
      main.style.transition='';
    }else{
      main.style.transition=
        'transform 280ms cubic-bezier(.22,.75,.25,1),opacity 220ms ease';
      main.style.transform='';
      main.style.opacity='';

      setTimeout(()=>{
        main.style.transition='';
      },300);
    }

    dragging=false;
    start=null;
  }

  function begin(e){
    if(locked||!e.isPrimary||e.button!==0)return;
    if(interactive(e.target))return;
    if(!V||!V.view)return;

    start={
      x:e.clientX,
      y:e.clientY,
      time:performance.now(),
      dx:0,
      dy:0
    };

    dragging=false;
  }

  function move(e){
    if(!start||locked)return;

    const dx=e.clientX-start.x;
    const dy=e.clientY-start.y;

    start.dx=dx;
    start.dy=dy;

    if(!dragging){
      if(Math.abs(dy)>Math.abs(dx)*1.15&&Math.abs(dy)>8){
        start=null;
        return;
      }

      if(Math.abs(dx)<9)return;

      const next=targetFor(dx);
      if(!next){
        start=null;
        return;
      }

      dragging=true;
      main.classList.add('v-dragging');
    }

    if(!dragging)return;

    const width=main.clientWidth||window.innerWidth;
    const edge=dx<0?-1:1;

    // مقاومت نرم در انتهای مسیر
    const next=targetFor(dx);
    const distance=next?dx:dx*.24;
    const offset=clamp(distance,-width*.85,width*.85);

    main.style.transform='translate3d('+offset+'px,0,0)';
    main.style.opacity=String(1-Math.min(.16,Math.abs(offset)/width*.16));

    if(e.cancelable)e.preventDefault();
  }

  function finish(){
    if(!start)return;

    const dx=start.dx;
    const elapsed=Math.max(1,performance.now()-start.time);
    const velocity=Math.abs(dx)/elapsed;
    const width=main.clientWidth||window.innerWidth;

    const next=targetFor(dx);
    const commit=dragging&&next&&(
      Math.abs(dx)>width*.22||
      (Math.abs(dx)>45&&velocity>.48)
    );

    if(commit){
      locked=true;
      const destination=next;

      main.style.transition=
        'transform 230ms cubic-bezier(.4,0,.2,1),opacity 200ms ease';

      const sign=dx<0?-1:1;
      main.style.transform=
        'translate3d('+(sign*width*.32)+'px,0,0)';
      main.style.opacity='.35';

      setTimeout(()=>{
        main.classList.remove('v-dragging');
        main.style.transition='';
        main.style.transform='';
        main.style.opacity='';

        V.view=destination;
        V.refresh();

        locked=false;
        start=null;
      },210);

      return;
    }

    reset(true);
  }

  main.addEventListener('pointerdown',begin,{passive:true});
  main.addEventListener('pointermove',move,{passive:false});
  main.addEventListener('pointerup',finish,{passive:true});
  main.addEventListener('pointercancel',()=>reset(true),{passive:true});
  main.addEventListener('lostpointercapture',()=>{
    if(start)reset(true);
  },{passive:true});

  window.addEventListener('blur',()=>reset(false));

})();
