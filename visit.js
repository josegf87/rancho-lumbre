'use strict';
(()=>{
 const modal=$('#visit'),screen=$('#visitor'),list=$('#walklist'),jump=$('.walkplaces'),msg=$('#visit-message');
 const locationPlan=walkMap(modal,load,cancelMotion);
 const rad=Math.PI/180,clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
 let entries=null,pending,which=0,yaw=0,pitch=0,zoom=1,seq=0,raf=0,tipTimer,currentImage=null;
 let engine,visible=false,spinFrame,lastTime,restorePoint;
 const touches=new Map();
 function initEngine(){
   const gl=screen.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true});
   if(!gl)return softEngine();
   const pg=gl.createProgram();
   function shader(type,source){
    const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error('Shader unavailable');
    gl.attachShader(pg,sh);
   }
   shader(gl.VERTEX_SHADER,'attribute vec2 pos;varying vec2 uv;void main(){uv=pos;gl_Position=vec4(pos,0.,1.);}');
   shader(gl.FRAGMENT_SHADER,'precision highp float;varying vec2 uv;uniform sampler2D pic;uniform vec3 rightDir,upDir,forwardDir;void main(){ vec3 d=normalize(forwardDir+uv.x*rightDir+uv.y*upDir);vec2 point=vec2(atan(d.x,d.y)*.159154943+.5,.5-asin(clamp(d.z,-1.,1.))*.318309886); vec3 col=texture2D(pic,point).rgb;float fade=1.-dot(uv,uv)*.035;gl_FragColor=vec4(col*fade,1.);}');
   gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error('No context');
   gl.useProgram(pg);const slot=gl.getAttribLocation(pg,'pos');
   const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
   gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,2,gl.FLOAT,false,0,0);
   const image=gl.createTexture(),t=gl.TEXTURE_2D;
   gl.bindTexture(t,image);gl.texParameteri(t,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texParameteri(t,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(t,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   const names=['forwardDir','rightDir','upDir'].map(v=>gl.getUniformLocation(pg,v));
   const max=gl.getParameter(gl.MAX_TEXTURE_SIZE);
   return {
     put(pic){
       let data=pic;
       if(pic.width>max){
        const c=document.createElement('canvas');c.width=max;c.height=max/2;
        c.getContext('2d').drawImage(pic,0,0,c.width,c.height);data=c;
       }
       gl.bindTexture(t,image);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
       gl.texImage2D(t,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,data);
     },
     paint(dirs){
       gl.viewport(0,0,screen.width,screen.height);
       dirs.forEach((v,i)=>gl.uniform3fv(names[i],v));
       gl.drawArrays(gl.TRIANGLES,0,3);
     },
     clear(){gl.texImage2D(t,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array(3))}
   };
 }
 // An ordinary 2D canvas retains dragging on devices without a GPU context.
 function softEngine(){
   const ctx=screen.getContext('2d',{alpha:false});
   let source;const width=2048,height=1024;
   return {
    lite:true,
    put(pic){
     const c=document.createElement('canvas');c.width=width;c.height=height;
     const temp=c.getContext('2d');temp.drawImage(pic,0,0,width,height);
     source=new Uint32Array(temp.getImageData(0,0,width,height).data.buffer);
    },
    paint([f,r,u]){
     const w=screen.width,h=screen.height,out=ctx.createImageData(w,h),a=new Uint32Array(out.data.buffer);
     for(let j=0;j<h;j++){
       const v=1-2*(j+.5)/h;
       let x=f[0]+v*u[0]-r[0],y=f[1]+v*u[1]-r[1],z=f[2]+v*u[2];
       for(let i=0;i<w;i++,x+=r[0]*2/w,y+=r[1]*2/w){
         let s=Math.floor(width*(.5+Math.atan2(x,y)/(Math.PI*2)))%width;
         let t=clamp(Math.floor(height*(.5-Math.atan2(z,Math.sqrt(x*x+y*y))/Math.PI)),0,height-1);
         a[j*w+i]=source[t*width+s];
       }
     }
     ctx.putImageData(out,0,0);
    },
    clear(){source=null}
   };
 }
 function size(){
   if(!modal.open||!engine)return;
   const w=screen.clientWidth,h=screen.clientHeight;
   if(w*h<1)return;
   const scale=Math.min(window.devicePixelRatio||1,(engine.lite?920:2580)/Math.max(w,h));
   const width=Math.round(w*scale),height=Math.round(h*scale);
   if(screen.width!==width||screen.height!==height){screen.width=width;screen.height=height;draw()}
 }
 function fov(){
   const ar=screen.width/screen.height;
   return Math.min(1.2/ar,ar<.85?.995:ar<1.2?.784:.564)/zoom;
 }
 function paint(){
   raf=0;if(!modal.open||!currentImage||!engine||!visible)return;
   const g=fov(),s=g*screen.width/screen.height,a=yaw*rad,b=pitch*rad;
   const sa=Math.sin(a),ca=Math.cos(a),sb=Math.sin(b),cb=Math.cos(b);
   locationPlan.compass(yaw,s,b);
   engine.paint([[sa*cb,ca*cb,sb],[ca*s,-sa*s,0],[-sa*sb*g,-ca*sb*g,cb*g]]);
   screen.setAttribute('aria-valuetext',Math.round(wrap(yaw+entries[which].north-entries[which].yaw,360))+' degrees · '+Math.abs(Math.round(pitch))+' degrees '+(pitch<0?'down':'up'));
   $('.zoom-in').disabled=zoom>=2.2;$('.zoom-out').disabled=zoom<=.84;
 }
 function draw(){if(!raf)raf=requestAnimationFrame(paint)}
 function guide(on){
   clearTimeout(tipTimer);$('.walktip').classList.toggle('off',!on);
   if(on)tipTimer=setTimeout(()=>guide(false),4200);
 }
 function cancelMotion(){cancelAnimationFrame(spinFrame);guide(false)}
 function face(){
   if(!entries)return;
   cancelMotion();const t=entries[which];yaw=t.yaw;pitch=t.pitch;zoom=1;draw();
 }
 function places(show){
   list.hidden=!show;jump.setAttribute('aria-expanded',String(show));$('.room-stage').inert=show;
   if(show){cancelMotion();$('#walklist [aria-current="true"]')?.focus()}
   else if(modal.open)screen.focus({preventScroll:true});
 }
 function status(text){msg.textContent=text;msg.hidden=!text}
 function startTurn(t){
  if(!lastTime)lastTime=t;
  const dt=Math.min(1,(t-lastTime)/1460);
  yaw=entries[which].yaw-6.7*(1-dt)**3;draw();if(dt<1)spinFrame=requestAnimationFrame(startTurn);
 }
 async function load(index){
   const task=++seq;cancelMotion();which=wrap(index,entries.length);
   const item=entries[which];modal.dataset.room=item.id;
   locationPlan.card(entries,which);
   screen.classList.add('changing');
   $('#visit-name').textContent=item.name;$('#visit-num').textContent=two(which+1)+' / '+two(entries.length)+'  ·  360°';
   $('#visit-note').textContent=item.caption;
   $('.walknext span').textContent=entries[wrap(which+1,entries.length)].name;
   all('#walkcards button').forEach((b,k)=>b.setAttribute('aria-current',String(which===k)));
   status('');const slow=setTimeout(()=>{if(task===seq)status('Loading view…')},300);
   const im=new Image();im.decoding='async';im.src='visit/'+item.id+'.webp';
   try{
    await im.decode();if(task!==seq||!modal.open)return;
    if(!engine)engine=initEngine();size();
    currentImage=im;engine.put(im);visible=true;face();paint();
    screen.classList.remove('changing');status('');
    if(!reduce&&!engine.lite){lastTime=0;spinFrame=requestAnimationFrame(startTurn)}
    if(!modal.dataset.guided){guide(true);modal.dataset.guided='1'}
   }catch{
    if(task!==seq||!modal.open)return;
    screen.classList.remove('changing');status('Use All views to try another room.');
    $('.room-stage').style.backgroundImage='url(visit/'+item.id+'-thumb.webp)';
    visible=false;screen.style.opacity='0';
   }finally{
    clearTimeout(slow);if(task===seq&&visible)screen.style.removeProperty('opacity');
   }
 }
 function catalog(){
   const grid=$('#walkcards');
   entries.forEach((room,i)=>{
     const b=document.createElement('button');b.type='button';
     b.innerHTML='<img loading="lazy" src="visit/'+room.id+'-thumb.webp" alt=""><span><b>'+two(i+1)+'</b>'+room.name+'</span>';
     b.onclick=()=>{places(false);load(i)};grid.append(b);
   });
 }
 async function go(id){
   if(menu.open)menu.close();updateSpin(false);
   restorePoint=document.activeElement;
   modal.showModal();screen.focus({preventScroll:true});status('Loading…');
   try{
     if(!pending)pending=fetch('visit/scenes.json').then(r=>r.json());
     if(!entries){entries=await pending;catalog()}
     if(modal.open)load(Math.max(0,entries.findIndex(s=>s.id===id)));
   }catch{pending=null;status('Check the connection and reopen the tour.')}
 }
 window.visitRoom=go;
 on('[data-visit]','click',e=>go(e.currentTarget.dataset.visit));
 jump.onclick=()=>places(true);$('#walklist .round').onclick=()=>places(false);
 $('.walkmoves .back').onclick=()=>{if(entries)load(which-1)};
 $('.walknext').onclick=()=>{if(entries)load(which+1)};
 $('.home-eye').onclick=face;
 function magnify(factor){cancelMotion();zoom=clamp(zoom*factor,.84,2.2);draw()}
 $('.zoom-in').onclick=()=>magnify(1.24);$('.zoom-out').onclick=()=>magnify(1/1.24);
 modal.oncancel=e=>{if(locationPlan.isOpen()){e.preventDefault();locationPlan.hide()}else if(!list.hidden){e.preventDefault();places(false)}};
 modal.onclose=()=>{
  locationPlan.hide();cancelMotion();++seq;visible=false;currentImage=null;touches.clear();engine?.clear();screen.style.removeProperty('opacity');
  $('.room-stage').style.backgroundImage='';places(false);restorePoint?.focus({preventScroll:true});
 };
 screen.onkeydown=e=>{
   const keys={ArrowLeft:()=>yaw-=6/zoom,ArrowRight:()=>yaw+=6/zoom,ArrowUp:()=>pitch+=5/zoom,ArrowDown:()=>pitch-=5/zoom,
    Home:face,'+':()=>magnify(1.18),'=':()=>magnify(1.18),'-':()=>magnify(.85),PageDown:()=>entries&&load(which+1),PageUp:()=>entries&&load(which-1)};
   if(Object.hasOwn(keys,e.key)){e.preventDefault();cancelMotion();keys[e.key]();pitch=clamp(pitch,-84,84);draw()}
 };
 screen.onwheel=e=>{if(!e.ctrlKey){e.preventDefault();magnify(Math.exp(-e.deltaY*.00088))}};
 function distance(){
   const [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y);
 }
 screen.onpointerdown=e=>{
   if(e.button!==0)return;cancelMotion();touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
   screen.setPointerCapture(e.pointerId);screen.classList.add('dragging');
 };
 screen.onpointermove=e=>{
   if(!touches.has(e.pointerId))return;
   const last=touches.get(e.pointerId),prev=touches.size>1?distance():0;
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(touches.size>=2){if(prev>2)magnify(distance()/prev);return}
   const speed=2*fov()/screen.clientHeight/rad;
   yaw-=(e.clientX-last.x)*speed;pitch=clamp(pitch+(e.clientY-last.y)*speed,-84,84);draw();
 };
 screen.onpointerup=screen.onpointercancel=screen.onlostpointercapture=e=>{
   touches.delete(e.pointerId);if(!touches.size)screen.classList.remove('dragging');
 };
 screen.addEventListener('webglcontextlost',e=>{e.preventDefault();visible=false;if(modal.open)status('Recovering the view…')});
 screen.addEventListener('webglcontextrestored',()=>{engine=null;if(modal.open&&entries)load(which)});
 new ResizeObserver(size).observe(screen);
})();
