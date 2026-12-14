'use strict';
window.initLandform=function(asset){
 const root=$('#grade-study'),canvas=$('#landform'),status=$('#terrain-state');
 const radians=Math.PI/180,clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
 const intro={turn:26,tilt:34,exag:3,tint:0,phase:1};let view={...intro},gl,pg,programReady=false,stamp=0,pointer;
 let nx,ny,x0,y0,x1,y1,z0,size,indexCount,bodyCount,caps,origin,info;
 const fields={};
 const vertex=`#version 300 es
 precision highp float;
 layout(location=0) in vec2 xy;
 layout(location=1) in vec2 naturalDesign;
 layout(location=2) in vec2 details;
 uniform vec4 limits;
 uniform vec3 rightAxis,upAxis,awayAxis;
 uniform float build,exag,datum;
 out vec3 sunpos;
 out vec2 tex;
 out float material;
 out float altitude;
 void main(){
   float ground=mix(naturalDesign.x,naturalDesign.y,build);
   float h=ground*exag+details.x;
   vec3 p=vec3(xy-.5*(limits.xy+limits.zw),h);
   gl_Position=vec4(dot(p,rightAxis),dot(p,upAxis),dot(p,awayAxis),1.);
   sunpos=vec3(xy,h);tex=(xy-limits.xy)/(limits.zw-limits.xy);tex.y=1.-tex.y;
   altitude=datum+ground;material=details.y;
 }`;
 const fragment=`#version 300 es
 precision highp float;
 uniform sampler2D naip,zones;
 uniform float photo,build,datum,exag;
 in vec3 sunpos;
 in vec2 tex;
 in float material,altitude;
 out vec4 result;
 float stripe(float x,float spacing,float weight) {
   float slope=max(.0002,fwidth(x));
   float dist=abs(mod(x+.5*spacing,spacing)-.5*spacing);
   return (1.-smoothstep(slope*weight*.46,slope*(weight*.46+.68),dist))*(1.-smoothstep(spacing*.6,spacing*2.,slope));
 }
 void main(){
   vec3 n=normalize(cross(dFdx(sunpos),dFdy(sunpos)));
   vec3 col;
   vec3 mask=floor(texture(zones,tex).rgb*255.+.5);
   float rel=altitude-datum;
   float major=stripe(altitude,10.,1.18),minor=stripe(altitude,2.,.48);
   float band=stripe(sunpos.z/exag,5.,.92);
   if(material<.5){
      if(n.z<0.)n=-n;
      float v=smoothstep(-27.,27.,rel);
      vec3 low=vec3(.45,.66,.60),mid=vec3(.885,.862,.713),hi=vec3(.89,.606,.348);
      col=mix(mix(low,mid,min(1.,v*1.85)),hi,smoothstep(.4,1.,v));
      col=mix(col,col*vec3(.58,.53,.40),minor*.55+major*.73);
      if(mask.b>100.)col*=vec3(.91,.96,.90);
      if(mask.r==90.)col=vec3(.76,.75,.69);
      if(photo>.5)col=texture(naip,tex).rgb*vec3(1.08,1.08,1.04);
      if(mask.r<1.)col=mix(vec3(.26,.31,.276),col,.37);
      if(mask.r>120.)col=photo>.5?vec3(1.,.86,.62):vec3(.22,.28,.22);
      if(build>.5){
        float a=mask.g;
        if(a==40.)col=vec3(.945,.869,.72);
        if(a==70.)col=vec3(.97,.874,.75);
        if(a==100.)col=vec3(.10,.58,.65);
        if(a==126.)col=vec3(.38,.51,.39);
        if(a==152.)col=vec3(.20,.39,.35);
        if(a==176.)col=vec3(.13,.23,.19);
        if(a==202.)col=vec3(.98,.95,.82);
        if(a==233.)col=photo>.5?vec3(1.,.67,.3):vec3(.71,.275,.126);
      }
      float l=.86+.275*dot(n,normalize(vec3(-.74,.46,.85)));
      col*=l;
   } else if(material<1.5){
      col=mix(vec3(.42,.36,.27),vec3(.74,.65,.50),clamp((sunpos.z/exag+35.)/55.,0.,1.));
      col*=1.-.26*band;
      col*=.84+.22*dot(n,vec3(-.585,-.81,0));
   } else {
      col=material<2.5?vec3(.995,.928,.79):material<3.5?vec3(.24,.285,.246):vec3(.64,.41,.23);
      col*=.75+.45*max(0.,dot(n,normalize(vec3(-.65,-.45,.85))));
   }
   result=vec4(col,1.);
 }`;
 function shader(type,src){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(pg,s);gl.deleteShader(s);
 }
 function bufferData(raw){
   const values=new Float32Array(raw);[nx,ny,x0,y0,x1,y1,z0,bodyCount]=values;origin=[(x0+x1)/2,(y0+y1)/2];size=[x1-x0,y1-y0];
   const shape=[],idx=[];
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const k=j*nx+i;
    shape.push(x0+i*size[0]/(nx-1),y0+j*size[1]/(ny-1),values[8+2*k],values[9+2*k],0,0);
    if(i<nx-1&&j<ny-1)idx.push(k,k+1,k+nx,k+1,k+nx+1,k+nx);
   }
   function side(k,h){
    const b=shape.length/6;
    for(const i of [k,h]){
      const at=i*6;shape.push(...shape.slice(at,at+4),0,1);
      shape.push(shape[at],shape[at+1],-40,-40,-7,1);
    }
    idx.push(b,b+1,b+2,b+1,b+3,b+2);
   }
   for(let i=1;i<nx;i++){side(i-1,i);side(ny*nx-i,ny*nx-i-1)}
   for(let j=1;j<ny;j++){side(j*nx,(j-1)*nx);side(j*nx-1,(j+1)*nx-1)}
   caps=shape.length/6;
   for(let k=0;k<bodyCount;k++){
    const i=8+nx*ny*2+k*5;
    shape.push(values[i],values[i+1],values[i+2],values[i+2],values[i+3],values[i+4]);
   }
   indexCount=idx.length;
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(shape),gl.STATIC_DRAW);
   for(let i=0;i<3;i++){gl.vertexAttribPointer(i,2,gl.FLOAT,false,24,i*8);gl.enableVertexAttribArray(i)}
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(idx),gl.STATIC_DRAW);
 }
 function setup(raw,base,mask){
   pg=gl.createProgram();shader(gl.VERTEX_SHADER,vertex);shader(gl.FRAGMENT_SHADER,fragment);
   gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error('Terrain shader unavailable');
   gl.useProgram(pg);
   for(const n of ['limits','rightAxis','upAxis','awayAxis','build','exag','photo','datum','naip','zones'])fields[n]=gl.getUniformLocation(pg,n);
   bufferData(raw);gl.uniform4f(fields.limits,x0,y0,x1,y1);gl.uniform1f(fields.datum,z0);
   gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
   for(const [j,img] of [base,mask].entries()){
    const t=gl.TEXTURE_2D;gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(t,gl.createTexture());
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,j===1?gl.NEAREST:gl.LINEAR);
    gl.texParameteri(t,gl.TEXTURE_MAG_FILTER,j===1?gl.NEAREST:gl.LINEAR);
    gl.texParameteri(t,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(t,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(t,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
    gl.uniform1i(fields[j?'zones':'naip'],j);
   }
   programReady=true;status.hidden=true;root.classList.add('ready');draw();
 }
 function reproject(label,at,xdir,ydir){
   const q=[at[0]-origin[0],at[1]-origin[1],(at[2]-z0)*view.exag];
   const dot=u=>u.reduce((sum,v,i)=>sum+v*q[i],0);
   label.style.left=(dot(xdir)*.5+.5)*100+'%';
   label.style.top=(.5-dot(ydir)*.5)*100+'%';
 }
 function draw(){
   stamp=0;if(!programReady||!canvas.offsetWidth)return;
   const w=canvas.clientWidth,h=canvas.clientHeight,pr=Math.min(2.5,Math.max(1.65,window.devicePixelRatio),2440/w);
   if(canvas.width!==Math.round(w*pr)||canvas.height!==Math.round(h*pr)){
    canvas.width=Math.round(w*pr);canvas.height=Math.round(h*pr);
   }
   const ar=w/h;
   const a=view.turn*radians,b=view.tilt*radians,c=Math.cos(a),s=Math.sin(a),t=Math.cos(b),z=Math.sin(b);
   const xHalf=(size[0]*Math.abs(c)+size[1]*Math.abs(s))/2;
   const yHalf=(size[1]*Math.abs(c)+size[0]*Math.abs(s))/2;
   const radius=Math.max(xHalf*1.086,ar*(yHalf*z+t*(40*view.exag+7))*1.05);
   const right=[c/radius,s/radius,0],up=[-s*z*ar/radius,c*z*ar/radius,t*ar/radius],away=[-s*t/1400,c*t/1400,-z/1400];
   gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   for(const [name,v] of [['rightAxis',right],['upAxis',up],['awayAxis',away]])gl.uniform3fv(fields[name],v);
   gl.uniform1f(fields.exag,view.exag);gl.uniform1f(fields.build,view.phase);gl.uniform1f(fields.photo,view.tint);
   gl.drawElements(gl.TRIANGLES,indexCount,gl.UNSIGNED_INT,0);
   if(view.phase)gl.drawArrays(gl.TRIANGLES,caps,bodyCount);
   reproject($('#label-high'),info.high,right,up);reproject($('#label-low'),info.low,right,up);
   $('.terrain-dial svg').style.transform='rotate('+Math.atan2(s,c*z)+'rad)';
 }
 function paint(){
   if(!stamp)stamp=requestAnimationFrame(draw);
 }
 function sync(){
   for(const id of ['phase','tint','exag'])all('[data-'+id+']',root).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset[id]===view[id])));
   $('#grade-text').textContent=(view.tint?'2024 aerial image':'Two-foot contours')+(view.phase?' over illustrative finished grades. Houses retain their modeled height. Both options shown.':' over the existing bare-earth surface. No buildings or proposed paths.')+(view.exag===1?' True vertical scale.':' Terrain height exaggerated 3×.');
   paint();
 }
 for(const id of ['phase','tint','exag'])all('[data-'+id+']',root).forEach(b=>b.onclick=()=>{view[id]=+b.dataset[id];sync()});
 $('#terrain-reset').onclick=()=>{view={...intro};sync()};
 canvas.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   root.classList.add('turned');pointer=[e.clientX,e.clientY,view.turn,view.tilt];
   canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
   if(!pointer||!e.isPrimary)return;
   view.turn=pointer[2]-(e.clientX-pointer[0])*194/canvas.clientWidth;
   view.tilt=clamp(pointer[3]+(e.clientY-pointer[1])*98/canvas.clientHeight,13,84);
   paint();
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>pointer=null;
 canvas.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
   e.preventDefault();root.classList.add('turned');
   if(e.key==='Home'){view={...intro};sync();return}
   view.turn+=e.key==='ArrowLeft'?-10:e.key==='ArrowRight'?10:0;
   view.tilt=clamp(view.tilt+(e.key==='ArrowUp'?5:e.key==='ArrowDown'?-5:0),13,84);paint();
 };
 async function picture(key){
   const image=new Image();image.src=await asset(key);await image.decode();return image;
 }
 async function load(){
   gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,depth:true,preserveDrawingBuffer:true});
   if(!gl){root.hidden=true;return}
   try{
     info=JSON.parse(root.dataset.bounds);
     const data=await Promise.all([asset('terrain').then(u=>fetch(u)).then(r=>r.arrayBuffer()),picture('surface'),picture('classes')]);
     setup(...data);sync();
   }catch(e){status.textContent='Terrain unavailable. The contour map and profile remain available above.'}
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();programReady=false});
 canvas.addEventListener('webglcontextrestored',load);
 new ResizeObserver(paint).observe(canvas);
 const nearby=new IntersectionObserver(([e])=>{if(e.isIntersecting){nearby.disconnect();load()}},{rootMargin:'440px'});
 nearby.observe(root);
};

