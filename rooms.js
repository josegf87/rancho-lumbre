'use strict';
(()=>{
 const book=$('#room-book'),status=$('#rw-status'),canvas=$('#rw-plan'),art=$('#rw-art');
 const menu=$('#rw-pick'),tray=$('.rw-content'),ink=$('#rw-pen'),seam=$('#rw-seam'),ghost=$('#rw-ghost');
 const ring=$('#rw-footprint'),dot=$('#rw-end'),origin=$('#rw-start'),outline=$('#rw-fill'),sash=$('#rw-sash'),box=$('#rw-box');
 const labels={casa:'Casa',casita:'Casita',motor:'Garage'};
 const write=(id,value)=>$('#rw-'+id).textContent=value;
 const marker=(el,p)=>{el.setAttribute('cx',p[0]);el.setAttribute('cy',p[1])};
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const choose=(data,k)=>all('#room-book [data-'+data+']').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[data]===k)));
 let data,task,plan,wing,index,prior,leg,frame,view,last,token=0,raf=0;
 const ease=t=>.5-.5*Math.cos(Math.max(0,Math.min(1,t))*Math.PI);
 const lerp=(a,b,q)=>a.map((v,i)=>v+(b[i]-v)*q);
 const ptString=a=>a.map(p=>p.join(',')).join(' ');
 function focusBox(points,pad,minWidth=0){
   let xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
   const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
   const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
   const span=Math.max(minWidth,right-left+pad*2,(bottom-top+pad*2)*aspect,1);
   const height=span/Math.max(.01,aspect);
   const x=span<=plan.w?Math.max(0,Math.min(plan.w-span,(left+right-span)/2)):(plan.w-span)/2;
   const y=height<=plan.h?Math.max(0,Math.min(plan.h-height,(top+bottom-height)/2)):(plan.h-height)/2;
   return [x,y,span,height];
 }
 function setView(v){
   view=v;
   canvas.setAttribute('viewBox',v.join(' '));
   const px=v[2]/Math.max(canvas.clientWidth,1);
   dot.setAttribute('r',5*px);origin.setAttribute('r',4*px);
   seam.style.strokeWidth=6*px;ink.style.strokeWidth=3*px;
   const unit=[1,2,5,10,20,30,50].find(q=>q*9/px>34)||50,scale=$('#rw-scale');
   scale.style.width=(unit*9/px)+'px';scale.textContent=unit+' ft';
 }
 function animate(start=true){
   if(!plan||!book.open||!canvas.clientWidth||!canvas.clientHeight||!last)return;
   cancelAnimationFrame(raf);
   const allView=focusBox([[0,0],[plan.w,plan.h]],0);
   const selected=plan.stops[index-1],cell=plan.cells[selected.id];
   const points=last[1],span=last[0];
   const pathView=focusBox(points,51,232);
   let roomTarget=cell.poly;
   if(['MR05','BR01','GR03'].includes(selected.id)&&box.hasAttribute('hidden'))roomTarget=[selected.pin];
   const roomView=focusBox(roomTarget,38,237);
   const target=frame==='all'?allView:frame==='room'?roomView:pathView;
   const scene=frame==='all'?allView:pathView;
   const from=view||allView,t0=performance.now(),dur=reduce||start===false?0:Math.min(3000,825+span*27);
   const length=ink.getTotalLength();
   for(const el of [seam,ink])el.style.strokeDasharray=length+' '+(length+2);
   const run=t=>{
    const ms=dur?t-t0:10000;
    const x=dur?ease((ms-460)/dur):1;
    const next=dur?lerp(lerp(from,scene,ease(ms/442)),target,ease((ms-460-dur)/425)):target;
    setView(next);
    const pt=ink.getPointAtLength(length*x);
    for(const el of [seam,ink])el.style.strokeDashoffset=length*(1-x);
    for(const el of [dot,ring])marker(el,[pt.x,pt.y]);
    if(dur&&ms<dur+910)raf=requestAnimationFrame(run);
   };
   run(t0);
 }
 function swapFrame(f,refresh=true){
   frame=f;choose('frame',frame);
   if(f!=='room')markBox(false);
   if(refresh)animate(false);
 }
 function markBox(on){
   box.toggleAttribute('hidden',!on);$('#rw-rect').setAttribute('aria-pressed',String(on));
   if(!plan||!index)return;
   const {rect}=plan.cells[plan.stops[index-1].id];
   const [,a,b]=rect;
   box.setAttribute('x',Math.min(a[0],b[0]));box.setAttribute('y',Math.min(a[1],b[1]));
   box.setAttribute('width',Math.abs(a[0]-b[0]));box.setAttribute('height',Math.abs(a[1]-b[1]));
   if(on)write('measure','Dashed line · largest rectangle');
   else write('measure',leg==='rescue'?'Blue square · inside window':leg==='exit'?'Bedside to hinged exit':'30 in movement test');
 }
 function retrieve(from,to){
   const reverse=from>to;
   const [a,b]=reverse?[to,from]:[from,to];
   const [feet,points,doors]=plan.paths[a][b-a-1];
   return reverse?[feet,points.slice().reverse(),doors.slice().reverse()]:[feet,points,doors];
 }
 function navigate(mode,start=true){
   const stop=plan.stops[index-1];
   if(mode==='via'&&(!prior||index===prior))mode='entry';
   if(!stop.exit&&['exit','rescue'].includes(mode))mode='entry';
   leg=mode;
   const through=leg==='via'?prior:0;
   const heading=leg==='via'?plan.stops[through-1].name:plan.entryName;
   last=stop[leg]||retrieve(through,index);
   const [feet,pts,doors]=last;
   const isRescue=leg==='rescue',isExit=leg==='exit';
   const doorList=doors.slice();
   if(leg==='entry')doorList.unshift(plan.entry);
   if(isExit)doorList.push(wing==='casa'?'MD01':'GD01');
   const description=isRescue?'Bed to '+stop.unit:isExit?'Bed to outside':'From '+heading.toLowerCase();
   write('distance',feet.toFixed(1)+' ft  ·  '+description);
   write('doors',isRescue?'Approach to a 3 × 3 ft clear square inside the room.':
     doorList.length?doorList.map(k=>k+'  '+Math.round(plan.doors[k][0]*12)+'″').join('   →   '):'No door on this stretch.');
   choose('leg',leg);
   all('[data-leg]',book).forEach(b=>b.hidden=b.dataset.leg==='via'?!prior:['exit','rescue'].includes(b.dataset.leg)&&!stop.exit);
   book.classList.toggle('rw-water',isRescue);
   sash.setAttribute('points',isRescue?ptString(stop.square):'');
   for(const p of [ink,seam,ghost])p.setAttribute('d','M'+ptString(pts));
   canvas.setAttribute('aria-label',labels[wing]+' floor plan, '+stop.name+'. '+$('#rw-distance').textContent);
   marker(origin,pts[0]);ring.setAttribute('r',11.25);
   markBox(false);animate(start);
 }
 function actions(stop){
   const box=$('.rw-related');box.replaceChildren();
   function action(text,cb){
     const b=document.createElement('button');b.type='button';b.textContent=text+' ↗';b.onclick=cb;box.append(b);
   }
   if(stop.view){const direction={garage:'motor court',great:'great room',cottage:'guest lounge',entry:'entry',suite:'suite',kitchen:'kitchen'}[stop.view];action('360° '+direction,()=>window.visitRoom(stop.view))}
   if(!window.ranchStudy)return;
   const sheet=id=>window.ranchStudy.sheet(id);
   const drawing=wing==='casa'?'A01':'A02';
   action(drawing+' plan',()=>sheet(drawing));
   if(stop.exit)action('A08 exits',()=>sheet('A08'));
   else if(/bath/i.test(stop.name))action('A09 baths',()=>sheet('A09'));
   else if(wing==='motor')action('F02 approach',()=>sheet('F02'));
 }
 function select(k,reset=false){
   if(!plan)return;
   if(k===index&&!reset){navigate(leg);return}
   prior=reset?0:index;index=k;menu.value=String(k);
   const stop=plan.stops[index-1],cell=plan.cells[stop.id];
   write('kicker',labels[wing]+'    /    '+two(index)+' of '+two(plan.stops.length));
   write('name',stop.name);
   write('area',cell.sf.toLocaleString('en-US',{maximumFractionDigits:1})+' sf');
   write('zone',stop.id==='MR05'?'Full open hall':stop.id==='GR03'?'Lounge & coffee':wing==='motor'?'Inside all bays':'Inside walls');
   write('size',cell.rect[0].map(v=>v.toFixed(2)).join(' × ')+' ft');
   write('note',stop.text);
   outline.setAttribute('points',ptString(cell.poly));tray.scrollTop=0;$('#rw-method').open=false;
   actions(stop);
   navigate(prior?'via':'entry');
 }
 function pick(k){
   if(!data||!data[k])return;
   wing=k;plan=data[k];view=null;index=0;prior=0;
   choose('wing',wing);
   menu.replaceChildren(...plan.stops.map((v,i)=>new Option(two(i+1)+'   '+v.name,i+1)));
   art.setAttribute('href','atlas/'+k+'.svg');art.setAttribute('width',plan.w);art.setAttribute('height',plan.h);
   swapFrame('all',false);
   select(1,true);
 }
 async function open(key,first=1){
   if(!book.open){book.showModal();$('#rw-plan').focus({preventScroll:true})}
   updateSpin(false);const num=++token;
   $('#rw-status').hidden=!!data;status.textContent='Opening the plans…';
   try{
     task??=fetch('atlas/walk.json').then(r=>{if(!r.ok)throw Error('bad response');return r.json()});
     data=await task;
     if(num!==token||!book.open)return;
     status.hidden=true;pick(key);
     if(first>1)select(first,true);
   }catch(err){task=null;status.hidden=false;status.textContent='The plans did not load. Close this view and try again.'}
 }
 $('#room-open').onclick=()=>open(['motor','casita'].includes(selection)?selection:'casa');
 all('[data-wing]',book).forEach(b=>b.onclick=()=>pick(b.dataset.wing));
 all('[data-leg]',book).forEach(b=>b.onclick=()=>navigate(b.dataset.leg));
 all('[data-frame]',book).forEach(b=>b.onclick=()=>swapFrame(b.dataset.frame));
 menu.onchange=()=>select(Number(menu.value));
 const next=d=>select(wrap(index-1+d,plan.stops.length)+1);
 $('#rw-next').onclick=()=>next(1);$('#rw-prev').onclick=()=>next(-1);
 $('#rw-rect').onclick=()=>{
   const turnOn=box.hasAttribute('hidden');
   swapFrame(turnOn?'room':'all',false);markBox(turnOn);animate(false);
 };
 book.addEventListener('keydown',event=>{
   if(!plan||event.target.closest('select,summary')||event.altKey||event.metaKey)return;
   if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    event.preventDefault();next(event.key==='ArrowLeft'?-1:1);
   }
 });
 canvas.onclick=e=>{
   if(!plan)return;
   const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(canvas.getScreenCTM().inverse());
   const point=[p.x,p.y];
   const active=Object.entries(plan.cells).find(([id,c])=>{
     const poly=c.poly;let hit=false;
     for(let i=1;i<poly.length;i++){
       const [ax,ay]=poly[i-1],[bx,by]=poly[i];
       if((ay>p.y)!==(by>p.y)&&p.x<(bx-ax)*(p.y-ay)/(by-ay)+ax)hit=!hit;
     }
     return hit;
   });
   const matches=plan.stops.map((s,i)=>[i+1,s.id,distance(point,s.pin)]).filter(([,id,d])=>active?active[0]===id:d<23);
   matches.sort((a,b)=>a[2]-b[2]);
   if(matches.length)select(matches[0][0]);
 };
 book.addEventListener('close',()=>{++token;cancelAnimationFrame(raf);plan=null;last=null;index=0});
 $('#rw-method').addEventListener('toggle',event=>{
   if(event.target.open)tray.scrollTo({top:tray.scrollHeight,behavior:reduce?'instant':'smooth'});
 });
 let size='';
 new ResizeObserver(([el])=>{
  const here=el.contentRect.width+':'+el.contentRect.height;
  if(here!==size){const resizing=size&&size!=='0:0';size=here;if(resizing&&book.open&&plan)animate(false)}
 }).observe(canvas);
 window.roomWalk={connect:area=>{
   if(book.open&&plan)actions(plan.stops[index-1]);
   for(const [id,key,n,title] of [['wing-view','casa',11,'Walk the bedrooms'],['guest-view','casita',1,'Walk the casita']]){
     const place=$('#'+id,area);if(!place||$('.rw-from',place))continue;
     const b=document.createElement('button');b.className='rw-from';b.textContent=title+' →';
     b.onclick=()=>open(key,n);
     place.append(b);
   }
 }};
})();
