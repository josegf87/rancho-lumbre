'use strict';
// An optional second view of the film, kept north-up on the same grid as the spherical tour.
const followFilm=(()=>{
  const canvas=$('#film-atlas'),ctx=canvas.getContext('2d'),panel=$('#wayfinder');
  const name=$('#travel-place'),meta=$('#travel-facing'),switcher=$('#map-scale');
  const frames=$('.travel-plate'),deg=Math.PI/180,ratio=694/803;
  const labels=[
    [0,'Site study','Estudio del terreno'],[288,'The clearing','El claro'],[303,'The whole ranch','El rancho'],
    [324,'The entrance','La entrada'],[336,'The drive','El camino'],[353,'Motor court','La cochera'],
    [371,'The front walk','El acceso'],[413,'Oak door','Puerta de roble'],[430,'The entry','La entrada'],
    [441,'Kitchen','Cocina'],[459,'Great room','Sala'],[474,'Indoor hearth','Chimenea interior'],
    [485,'Bedroom wings','Las recámaras'],[495,'Primary suite','Recámara principal'],[510,'The house','La casa'],
    [519,'Two hearths','Dos chimeneas'],[528,'Great room','Sala'],[535,'The porch','La terraza'],
    [561,'Six steps','Seis escalones'],[570,'Pool','Piscina'],[595,'Guest path','Hacia la casita'],
    [640,'Casita porch','Porche de la casita'],[653,'Casita','Casita'],[669,'Back door','Puerta trasera'],
    [675,'The circuit','El circuito'],[694,'Trailhead','Inicio del sendero'],[714,'Running loop','El circuito'],
    [822,'Trailhead','Inicio del sendero'],[831,'Court approach','Hacia la cancha'],
    [861,'Tennis','Tenis'],[876,'Last light','Atardecer'],[889,'The porch','La terraza'],[897,'Across the pool','Desde la piscina'],[909,'Rancho Lumbre','Rancho Lumbre']
  ];
  const trails=[[332,363],[390,429],[429,483],[528,570],[615,666],[696,714],[714,822],[849,864]];
  const ranch=[401.5,347,874],house=[385,404,146],guest=[400,516,93],group=[338,413,353];
  const zooms=[
    [348,ranch],[358,group],[365,group],[370,ranch],[378,ranch],[389,group],[404,group],
    [420,house],[509,house],[513,ranch],[517,ranch],[522,house],[568,house],[584,[399,394,151]],[592,[399,394,151]],[596,ranch],
    [600,ranch],[608,[411,449,225]],[632,[411,449,225]],[646,guest],[669,guest],[673,ranch],
    [835,ranch],[845,group],[873,group],[879,ranch],[886,ranch],[893,[407,395,223]],
    [896,[405,394,160]],[904,[423,391,182]],[915,[423,391,182]]
  ];
  let full=false,data,assets,loading,raf,clock=0,lastPaint=0,dirty=true;
  const paintImage=src=>new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>resolve(image);image.onerror=reject;image.src=src;
  });
  const loc=(a,b)=>voice==='es'?b:a;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=t=>{const u=clamp(t);return u*u*(3-2*u)};
  function load(){
    if(loading)return;
    name.textContent=loc('Opening map…','Abriendo mapa…');
    loading=Promise.all([
      fetch('visit/camera.json').then(r=>r.json()),paintImage('media/north.webp'),
      paintImage('visit/loop.svg'),paintImage('visit/hall-plan.webp'),paintImage('visit/guest-plan.webp')
    ]).then(([path,base,loop,rooms,cottage])=>{
      data=path;assets={base,loop,rooms,cottage};
      panel.dataset.ready='true';dirty=true;render(clock);
    }).catch(()=>{
      loading=null;name.textContent=loc('Map unavailable','Mapa no disponible');
      meta.textContent=loc('Select Map to retry','Toca Mapa para reintentar');
    });
  }
  function frame(t){
    const u=clamp((t-data.start)/(data.end-data.start))*(data.frames.length-1);
    const n=Math.floor(u),k=u-n,p=data.frames[n],q=data.frames[n+1]||p;
    return p.map((v,i)=>(v+k*(q[i]-v))/(i===6?1:10));
  }
  function view(t){
    if(full)return ranch;
    for(let i=1;i<zooms.length;i++){
      const [end,b]=zooms[i],[at,a]=zooms[i-1];
      if(t<end){
        const v=smooth((t-at)/(end-at));
        return a.map((u,j)=>u+v*(b[j]-u));
      }
    }
    return zooms.at(-1)[1];
  }
  function line(p,c,width,fill){
    ctx.beginPath();for(const xy of p)ctx.lineTo(...xy);
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
    if(c){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke()}
  }
  function dot(x,y,r,c){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
  }
  function draw(t){
    const panelW=frames.clientWidth,panelH=frames.clientHeight;
    if(!panelW||!panelH)return;
    const W=Math.max(1,Math.floor(Math.min(panelW,panelH/ratio))),H=W*ratio;
    const scale=Math.min(3,window.devicePixelRatio||1);
    const rw=Math.round(W*scale),rh=Math.round(H*scale);
    if(canvas.width!==rw||canvas.height!==rh){
      canvas.width=rw;canvas.height=rh;
      canvas.style.width=W+'px';canvas.style.height=Math.round(H)+'px';
    }
    ctx.setTransform(rw/W,0,0,rh/H,0,0);ctx.lineJoin=ctx.lineCap='round';
    const [cx,cy,size]=view(t),r=W/size;
    const x=p=>W*.5+(p-cx)*r,y=p=>H*.5+(p-cy)*r;
    const [u,v,bearing,pitch,alt,field,station]=frame(t),X=x(u),Y=y(v);
    const inScene=t>=data.start&&t<data.end;
    ctx.fillStyle='#102621';ctx.fillRect(0,0,W,H);
    ctx.drawImage(assets.base,x(0),y(0),803*r,694*r);
    ctx.globalAlpha=smooth((size-210)/480);ctx.drawImage(assets.loop,x(0),y(0),803*r,694*r);
    function plate(image,box,strength){
      if(strength<=0)return;
      ctx.globalAlpha=strength;
      ctx.drawImage(image,x(box[0]),y(box[1]),box[2]*r,box[2]*r);
    }
    const opacity=(a,b,c,d)=>smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)));
    if(!full){
      const home=opacity(413,420,508,511)+opacity(519,522,589,594);
      plate(assets.rooms,data.home,home*smooth((196-size)/45));
      plate(assets.cottage,data.guest,opacity(640,646,668,671)*smooth((127-size)/31));
    }
    ctx.globalAlpha=1;
    const trail=trails.find(([a,b])=>t>=a&&t<=b);
    if(trail&&inScene){
      const [a,b]=trail;
      const points=[];
      for(let i=(a-data.start)*data.rate;i<=(b-data.start)*data.rate;i++){
        const [lx,ly]=data.frames[i];points.push([x(lx/10),y(ly/10)]);
      }
      line(points,'#10231cbb',3.7);line(points,'#fff4d7da',1.8);
      const done=points.slice(0,Math.floor((t-a)*data.rate)+1);
      done.push([X,Y]);line(done,'#19231cc9',4.2);line(done,'#ffad51',2.6);
    }
    const narrow=W<216,unit=narrow ? .8 : 1;
    if(inScene){
      // At altitude, intersect the four image rays with a level plane beneath the camera.
      // Near the ground, show the eye and its angle of view at a fixed screen size.
      const az=bearing*deg,theta=pitch*deg,f=Math.tan(field*.5*deg),z=Math.max(.5,alt);
      const front=[Math.sin(az),-Math.cos(az)],right=[Math.cos(az),Math.sin(az)];
      const ahead=(a,b)=>[X+a*front[0]+b*right[0],Y+a*front[1]+b*right[1]];
      const mix=smooth((pitch-42)/19)*smooth((alt-18)/32);
      if(mix>.001){
        const corners=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>{
          const h=z*r/Math.max(.05,Math.sin(theta)-b*f*Math.cos(theta));
          return ahead(h*(Math.cos(theta)+b*f*Math.sin(theta)),h*a*f*16/9);
        });
        ctx.globalAlpha=.84*mix;
        line(corners,'#fff7c3',1.4,'#ffb14040');
        ctx.globalAlpha=1;
      }
      const alpha=Math.atan(16/9*f);
      const sweep=[[X,Y]];
      for(let i=0;i<=27;i++){
        const a=alpha*(i/13.5-1),s=unit*Math.min(49,W*.18);
        sweep.push(ahead(s*Math.cos(a),s*Math.sin(a)));
      }
      ctx.globalAlpha=1-.78*mix;
      line(sweep,'#fff2bf',1.14,'#ffa5319e');ctx.globalAlpha=1;
      line([ahead(15*unit,0),ahead(3,-5),ahead(3,5)],'#133122',1.15,'#fff3bc');
      dot(X,Y,8.4*unit,'#132821');dot(X,Y,6.25*unit,'#fff8d4');dot(X,Y,4.4*unit,'#fe872d');
    }
    const paired=t>=519&&t<=549;
    const spots=[];
    const pin=(id,title,dx,dy,hot=false)=>{
      const [a,b]=data.points[id],px=x(a),py=y(b);
      const margin=Math.min(px,W-px,py,H-py);
      if(margin<2)return;
      ctx.font='650 '+(narrow?10:W>300?13:11)+'px Manrope,sans-serif';
      const hw=ctx.measureText(title).width*.5+(narrow?5:7),hh=narrow?8:10;
      const lx=Math.min(W-hw-3,Math.max(hw+3,px+unit*dx));
      const ly=Math.min(H-hh-3,Math.max(hh+3,py+unit*dy));
      if((lx+hw>W-32&&ly-hh<33)||(lx-hw<54&&ly+hh>H-27))return;
      if(spots.some(([u,v,w])=>Math.abs(lx-u)<hw+w+3&&Math.abs(ly-v)<hh*2+3))return;
      const gap=Math.max(Math.abs(lx-X)-hw,Math.abs(ly-Y)-hh);
      const alpha=smooth((margin-2)/11)*(inScene?smooth((gap-6)/11):1);
      if(alpha<.02)return;
      ctx.globalAlpha=alpha;
      spots.push([lx,ly,hw]);
      const dark='#0d251fec',pale=hot?'#ffd083':'#fff4de';
      line([[px,py],[lx,ly]],dark,2.8);line([[px,py],[lx,ly]],pale,1.15);
      if(!inScene||Math.hypot(X-px,Y-py)>10){
        dot(px,py,3.7,'#122c24');dot(px,py,2.4,pale);
      }
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(lx-hw,ly-hh,hw*2,hh*2,4);
      else ctx.rect(lx-hw,ly-hh,hw*2,hh*2);
      ctx.fillStyle=hot?pale:dark;ctx.fill();
      ctx.fillStyle=hot?dark:pale;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,lx,ly+.5);
      ctx.textBaseline='alphabetic';ctx.globalAlpha=1;
    };
    if(paired){
      pin('inside','01',-35,-10);pin('outside','02',35,-10,true);
    }else if(t<351){
      pin('gate',loc('Gate','Acceso'),34,-26);pin('casa','Casa',42,-25);pin('casita','Casita',40,24);
    }else if(t<422){
      pin('garage',loc('Garage','Cochera'),-36,-27);pin('entry',loc('Entry','Puerta'),42,24);
    }else if(t<516){
      if(t>=477)pin('suite',loc('Suite','Principal'),-38,-22);
      else pin('living',loc('Living','Sala'),-37,-25);
      pin('cooking',loc('Kitchen','Cocina'),46,24);
    }else if(t<592||t>880){
      pin('porch',loc('Porch','Terraza'),-38,-23);pin('pool',loc('Pool','Piscina'),36,24);
    }else if(t<667){
      pin('guest','Casita',-41,-23);pin('pool',loc('Pool','Piscina'),41,26);
    }else if(t<833){
      pin('head',loc('Start','Inicio'),39,17);
      if(t<705)pin('from',loc('Door','Puerta'),-43,-21);
      else pin('cross',loc('Crossing','Cruce'),39,-29);
    }else{
      pin('court',loc('Tennis','Tenis'),-27,25);pin('garage',loc('Garage','Cochera'),38,-24);
    }
    // North never moves. A fixed scale is recomputed when the follow view moves closer.
    ctx.save();ctx.translate(W-16,17);ctx.scale(unit,unit);
    dot(0,0,13,'#092016d9');
    line([[0,-9],[-5,5],[0,2],[5,5]],null,0,'#fff9e4');ctx.restore();
    const dist=[100,50,25,10].find(n=>n<size*.18)||10;
    const bar=dist*r;
    ctx.shadowColor='#000';ctx.shadowBlur=3;ctx.fillStyle='#fff9e4';
    ctx.textAlign='left';ctx.font='600 '+(narrow?10:11)+'px Manrope, sans-serif';
    ctx.fillText(dist+loc(' ft',' pies'),10,H-13);
    line([[10,H-10],[10,H-6],[10+bar,H-6],[10+bar,H-10]],'#fff9e4',1.6);
    ctx.shadowBlur=0;
    const cue=labels.findLast(p=>p[0]<=t)||labels[0],label=cue[voice==='es'?2:1];
    const d=Math.round((bearing+3600)%360)%360;
    const h=(voice==='es'?['N','NE','E','SE','S','SO','O','NO']:['N','NE','E','SE','S','SW','W','NW'])[Math.round(d/45)%8];
    const value=paired?loc('01 Inside · 02 Outside','01 Sala · 02 Terraza'):!inScene?loc('North up','Norte arriba'):t>=714&&t<822?
      h+' · '+Math.round(station/17.6)+loc('% of lap','% de vuelta'):
      (pitch>48?loc('Aerial','Vista aérea'):h+' · '+String(d).padStart(3,'0')+'°');
    const action=t<data.start?loc('Start visit','Recorrido'):full?loc('Follow','Seguir'):loc('Full map','Ver todo');
    if(name.textContent!==label)name.textContent=label;
    if(meta.textContent!==value)meta.textContent=value;
    if(switcher.textContent!==action)switcher.textContent=action;
    canvas.setAttribute('aria-label',label+' · '+value+' · '+loc('North up','Norte arriba'));
    panel.dataset.view=full||size>741?'ranch':size>200?'grounds':cy>480?'guest':'home';
    panel.dataset.second=t.toFixed(2);
  }
  function render(t){
    clock=t;
    if(panel.hidden||!film.open)return;
    if(!data){load();return}
    if(!dirty&&performance.now()-lastPaint<(reduce?220:39))return;
    dirty=false;lastPaint=performance.now();
    draw(t);
  }
  function next(){
    raf=0;
    if(panel.hidden||!film.open||movie.paused||movie.ended)return;
    if(!movie.seeking&&movie.readyState&&playingLanguage===voice)render(movie.currentTime);
    raf=requestAnimationFrame(next);
  }
  switcher.onclick=()=>{
    if(clock<(data?.start||288)){cue(303);return}
    full=!full;dirty=true;render(clock);
  };
  new ResizeObserver(()=>{dirty=true;render(clock)}).observe(frames);
  movie.addEventListener('seeked',()=>{dirty=true;render(movie.currentTime)});
  movie.addEventListener('playing',()=>{if(!raf)next()});
  return t=>{
    dirty=true;render(t);
    if(!raf&&!movie.paused)next();
  };
})();
