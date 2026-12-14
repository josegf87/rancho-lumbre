'use strict';
const $ = (sel, root=document) => root.querySelector(sel);
const all = (sel, root=document) => Array.from(root.querySelectorAll(sel));
const on = (selector, event, fn) => all(selector).forEach(item => item.addEventListener(event, fn));
const pressed = (group, node) => all(group).forEach(b=>b.setAttribute('aria-pressed',String(b===node)));
const two = i => String(i).padStart(2,'0');
const wrap = (i, n) => ((i%n)+n)%n;
const svgNS = 'http://www.w3.org/2000/svg';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function appear(element){
  if (!reduce && element.animate) element.animate([{opacity:.3,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:490,easing:'ease-out'});
}
if ('IntersectionObserver' in window && !reduce) {
  document.documentElement.classList.add('js');
  const show=new IntersectionObserver(entries=>entries.forEach(e=>{
    if(e.isIntersecting){e.target.classList.add('shown');show.unobserve(e.target)}
  }),{rootMargin:'0px 0px 8% 0px'});
  all('.reveal').forEach(el=>show.observe(el));
}
const titles=['The pool at dusk','The great room','La Casita','Above the oaks'];
const scenes=all('.scene');
let slide=0;
function moveSlide(by){
  slide=wrap(slide+by,scenes.length);
  scenes.forEach((s,i)=>{
    s.classList.toggle('current',i===slide);
    s.setAttribute('aria-hidden',String(i!==slide));
  });
  $('#current').textContent=two(slide+1);
  $('.slide-title').textContent=titles[slide];
  appear($('.slide-title'));
}
on('.slides .back','click',()=>moveSlide(-1));
on('.slides .forward','click',()=>moveSlide(1));
let start;
$('.hero').addEventListener('touchstart',e=>{start=e.touches.length===1?[e.touches[0].pageX,e.touches[0].pageY]:null},{passive:true});
$('.hero').addEventListener('touchend',e=>{
  if(!start)return;
  const dx=e.changedTouches[0].pageX-start[0],dy=e.changedTouches[0].pageY-start[1];
  if(Math.abs(dx)>59&&Math.abs(dy)<Math.abs(dx)*.45)moveSlide(dx<0?1:-1);
  start=null;
},{passive:true});
scenes.slice(1).forEach(scene=>scene.setAttribute('aria-hidden','true'));
const menu=$('#menu-panel');
$('.menu').onclick=()=>{menu.showModal();$('.menu').setAttribute('aria-expanded','true')};
menu.onclose=()=>$('.menu').setAttribute('aria-expanded','false');
on('#menu-panel a','click',()=>menu.close());
on('.exit','click',e=>e.currentTarget.closest('dialog').close());

const landmarks=[
 [-34,-59,'La Casa','clearing','A long, open hall connects the kitchen, dining table and hearth. A bedroom wing at each end makes a quieter place to turn in.','The complete ranch in warm evening light'],
 [43,-15,'The pool terrace','pool','Six broad steps lead from the shaded porch to a 50-foot pool. With the pool deck three feet below the house, the view carries right over it.','The pool terrace at dusk'],
 [-18,-168,'La Casita','casita','A garden path leads to a house for guests, with three bedrooms, two baths, a vaulted lounge and a porch deep enough for two chairs.','Guest house in the shade of mature oaks'],
 [-145,-33,'The motor court','motorcourt','The drive turns before the garage comes into view. Two pairs of doors, set back two feet from one another, give four full-size bays a smaller profile.','Four timber garage doors under paired gables'],
 [-210,-80,'The tennis court','court','The optional court occupies a higher clearing beyond the garage. Its long axis runs close to north–south, with room to play doubles before sundown.','An unlit tennis court beside the garage'],
 [148,139,'The running loop','trail','A four-foot path stays above the northern draw. One lap runs 1,409 feet. Four laps add up to 1.07 miles, plus the walk from the casita.','A four-foot-wide trail under the live oaks']
];
let landmark=0;
function setLandmark(index){
  landmark=wrap(index,landmarks.length);
  const [,,name,image,description,alt]=landmarks[landmark];
  $('#keynum').textContent=two(landmark+1)+' / 06';
  $('#landpic').src='media/'+image+'.webp';
  $('#landpic').alt=alt;
  $('#keycopy h3').textContent=name;
  $('#keycopy p').textContent=description;
  pressed('.pin',all('.pin')[landmark]);
  $('#runline').classList.toggle('trace',landmark===5);
  appear($('#landpic'));appear($('#keycopy'));if(typeof updateNotes==='function')updateNotes();
}
landmarks.forEach(([x,y,name],i)=>{
  const b=document.createElement('button');
  b.className='pin';b.textContent=i+1;
  b.style.left=(x+418)/803*100+'%';
  b.style.top=(348-y)/694*100+'%';
  b.setAttribute('aria-label',(i+1)+' · '+name);
  b.setAttribute('aria-pressed',String(i===0));
  b.onclick=()=>setLandmark(i);
  $('#pins').append(b);
});
$('#keynext').onclick=()=>setLandmark(landmark+1);
$('#keyprev').onclick=()=>setLandmark(landmark-1);
fetch('atlas/run.svg').then(r=>r.text()).then(txt=>{
  const path=new DOMParser().parseFromString(txt,'image/svg+xml').querySelector('path');
  if(path)$('#runline').append(document.importNode(path,true));
}).catch(()=>{});

// The two rotating views are angle-matched sequences rendered from the same 3D model.
// Each frame is 1.25 degrees. Keep the same bearing when taking off the roof.
const holder=$('#orbit'),view=$('.view'),slider=$('.scrub input'),spin=$('.spin'),large=$('#model-large');
const tip=$('.rotate-tip'),notice=$('.load-notice');
let duration=12, savedBearing=0;
const stages=[[0,'Setting out'],[.10,'Foundations'],[.21,'Timber frame'],[.39,'Limestone walls'],[.50,'Windows and doors'],[.6,'Standing seam'],[.76,'The finished ranch']];
function stageName(at){return stages.filter(([n])=>n<=at).pop()?.[1]||'Setting out'}

let mode='exterior',angle=0,spinning=false,pointer=null,animId=0,active=null;
const pending={};
function updateAngle(value){
  angle=mode==='build'?Math.min(359,Math.max(0,value)):wrap(value,360);
  const i=Math.min(359,Math.round(angle));
  slider.value=i;slider.style.setProperty('--at',i/359*100+'%');
  const readout=mode==='build'?Math.round(i/359*100)+'%':String(i).padStart(3,'0')+'°';
  $('#degree').textContent=readout;
  if(mode==='build')$('#stage-name').textContent=stageName(i/360);
  for(const el of [view,slider])el.setAttribute('aria-valuetext',mode==='build'?stageName(i/360)+' · '+readout:readout);
  view.setAttribute('aria-valuenow',i);
}
function updateSpin(flag){
  spinning=flag;
  $('use',spin).setAttribute('href',flag?'#pause':'#play');
  spin.setAttribute('aria-label',(flag?'Pause ':'Play ')+(mode==='build'?'build sequence':'rotation'));
  if(!flag){cancelAnimationFrame(animId);all('.reel').forEach(v=>v.pause())}
}
function track(){
  if(!spinning || !active)return;
  updateAngle(active.currentTime*360/duration);
  animId=requestAnimationFrame(track);
}
function ready(reel){
  if(pending[reel.id])return pending[reel.id];
  const url=reel.getAttribute('src');
  pending[reel.id]=new Promise(async(resolve,reject)=>{
    try{
      // Local blob URLs also give deterministic scrubbing on hosts without byte ranges.
      const response=await fetch(url);
      if(!response.ok)throw new Error('Model unavailable');
      const blob=await response.blob();
      reel.addEventListener('loadeddata',()=>resolve(reel),{once:true});
      reel.addEventListener('error',()=>reject(new Error('Model unsupported')),{once:true});
      reel.muted=true;reel.preload='auto';reel.src=URL.createObjectURL(blob);reel.load();
    }catch(e){reject(e)}
  });
  return pending[reel.id];
}
function spinNow(){
  if(!active || !spinning)return;

  active.play().then(()=>{cancelAnimationFrame(animId);track()}).catch(()=>updateSpin(false));
}
let awaiting;
async function chooseReel(){
  const requested=mode;
  if(awaiting===requested)return;
  awaiting=requested;
  const reel=$('#'+requested);
  const slow=setTimeout(()=>{if(awaiting===requested){tip.classList.add('gone');notice.hidden=false}},380);
  try{
    await ready(reel);
    if(requested!==mode)return;
    active=reel;
    active.currentTime=Math.min(duration-.042,angle/360*duration);
    all('.reel').forEach(r=>{r.classList.toggle('on',r===active);if(r!==active)r.pause()});
    notice.hidden=true;
    if(spinning)spinNow();
  }catch{
    if(requested===mode){
      delete pending[requested];updateSpin(false);
      tip.classList.add('gone');notice.textContent='Select a view to retry';notice.hidden=false;
    }
  }finally{clearTimeout(slow);if(awaiting===requested)awaiting=null}
}
function seek(deg){
  if(spinning)updateSpin(false);
  tip.classList.add('gone');updateAngle(deg);
  if(!active || active.id!==mode){chooseReel();return}
  active.currentTime=Math.min(duration-.042,angle*duration/360);
}
function toggleSpin(){
  tip.classList.add('gone');
  if(spinning)return updateSpin(false);
  if(mode==='build' && angle>=357)seek(0);
  updateSpin(true);if(active && active.id===mode)spinNow();else chooseReel();
}
on('[data-view]','click',e=>{
  const change=e.currentTarget.dataset.view!==mode;
  if(mode!=='build')savedBearing=angle;
  updateSpin(false);
  mode=e.currentTarget.dataset.view;
  const buildMode=mode==='build';
  duration=buildMode?9:12;
  if(change)updateAngle(buildMode?0:savedBearing);
  $('#stage-name').hidden=!buildMode;
  $('#viewkind').textContent=buildMode?'Drag to build':'360° model study';
  view.setAttribute('aria-label',buildMode?'Step through construction':'Rotate the ranch model');
  slider.setAttribute('aria-label',buildMode?'Construction progress':'Model angle');
  all('[data-nudge]').forEach(b=>b.setAttribute('aria-label',buildMode?(+b.dataset.nudge>0?'Step forward':'Step back'):(+b.dataset.nudge>0?'Rotate right':'Rotate left')));
  if(change && buildMode && !reduce)updateSpin(true);
  else updateSpin(false);
  notice.textContent='Loading model…';
  all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===mode)));
  $('#viewdesc').textContent=buildMode?'From the first bench to the last roof panel. Drag to revisit a stage.':mode==='exterior'?'The main house, casita, garage and optional tennis court':'Through the main house, from one bedroom wing to the other';
  tip.classList.add('gone');
  if(active)active.pause();
  chooseReel();if(typeof updateNotes==='function')updateNotes();
});
$('#build').onended=()=>{if(mode==='build'){updateAngle(359);updateSpin(false)}};
on('[data-nudge]','click',e=>seek(angle+15*Number(e.currentTarget.dataset.nudge)));
spin.onclick=toggleSpin;slider.oninput=()=>seek(Number(slider.value));
view.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  pointer=[e.clientX,angle];view.setPointerCapture(e.pointerId);seek(angle);
};
view.onpointermove=e=>{
  if(pointer && e.isPrimary)seek(pointer[1]+(e.clientX-pointer[0])*(mode==='build'?390:-280)/view.clientWidth);
};
view.onlostpointercapture=view.onpointerup=view.onpointercancel=()=>{pointer=null};
view.onkeydown=e=>{
  const actions={ArrowLeft:()=>seek(angle-5),ArrowRight:()=>seek(angle+5),ArrowUp:()=>seek(angle+15),ArrowDown:()=>seek(angle-15),Home:()=>seek(0),End:()=>seek(359),' ':toggleSpin,Enter:toggleSpin};
  if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]()}
};
$('.expand-model').onclick=()=>{updateSpin(false);large.append(holder);large.showModal()};
large.onclose=()=>{updateSpin(false);$('.model-caption').before(holder);$('.expand-model').focus({preventScroll:true})};
if('IntersectionObserver'in window){
  new IntersectionObserver(([e])=>{
    if(e.isIntersecting && !navigator.connection?.saveData && !active)chooseReel();
    if(!e.isIntersecting && spinning && !large.open)updateSpin(false);
  },{rootMargin:'120px'}).observe($('#model'));
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)updateSpin(false)});

const plans={
  casa:['La Casa','4,480 sf · 5 bedrooms · 4 bathrooms','Furnished plan of the main house'],
  hall:['The timber vault','13 ft eaves · 21.1 ft ridge · 10 ft sliders','Section through the dining table and inside elevation of the two door openings'],
  casita:['La Casita','1,664 sf · 3 bedrooms · 2 bathrooms','Guest house with two family bedrooms and a separate suite'],
  motor:['The garage','1,456 sf · 4 bays · 2 rooflines','Four-car garage and motor court'],
  poolcourt:['The terrace','1,152 sf covered · 50 × 18 ft pool','Stepped terrace, stairs and in-ground pool']
};
let selection='casa';
on('[data-plan]','click',e=>{
  selection=e.currentTarget.dataset.plan;
  const [title,details,alt]=plans[selection];
  pressed('[data-plan]',e.currentTarget);
  $('#plan img').src='atlas/'+selection+'.svg';
  $('#plan img').alt=alt;$('#planinfo h3').textContent=title;
  $('#planinfo p').textContent=details;
  appear($('#plan img'));appear($('#planinfo'));if(typeof updateNotes==='function')updateNotes();
});

const viewer=$('#enlarged'),detail=$('#detail'),port=$('.viewport');
let zoom=1,pan=null,fullW,fullH;
function fitDetail(scale){
  if(!viewer.open||!detail.naturalWidth)return;
  const ratio=detail.naturalWidth/detail.naturalHeight,boxW=port.clientWidth,boxH=port.clientHeight;
  const next=Math.max(1,Math.min(6,scale));
  const x=zoom===1?.5:(port.scrollLeft+boxW/2)/Math.max(boxW,detail.offsetWidth);
  const y=zoom===1?.5:(port.scrollTop+boxH/2)/Math.max(boxH,detail.offsetHeight);
  fullW=Math.min(boxW,boxH*ratio);fullH=fullW/ratio;
  zoom=next;
  detail.style.width=fullW*zoom+'px';detail.style.height=fullH*zoom+'px';
  detail.classList.toggle('zoomed',zoom>1);
  port.scrollLeft=x*detail.offsetWidth-boxW/2;
  port.scrollTop=y*detail.offsetHeight-boxH/2;
  $('.minus').disabled=zoom<=1;$('.plus').disabled=zoom>=6;
}
function setViewerHeading(title){
  const head=$('#view-title'),end=title.indexOf(' · ');
  if(end<0){head.textContent=title;return}
  const tag=document.createElement('span');
  tag.textContent=title.slice(end);tag.className='study-caption';
  head.replaceChildren(title.slice(0,end),tag);
}
function enlarge(src,alt,title,photo,albumView=false){
  $('#gallery-pager').hidden=!albumView;
  setViewerHeading(title);port.classList.toggle('photo',photo);zoom=1;
  detail.alt=alt;detail.onload=()=>fitDetail(zoom);
  detail.src=src;if(!viewer.open)viewer.showModal();
  if(detail.complete)fitDetail(1);
}
$('.plus').onclick=()=>fitDetail(zoom*1.55);
$('.minus').onclick=()=>fitDetail(zoom/1.55);
viewer.onkeydown=e=>{
  if(e.key==='+'||e.key==='=')fitDetail(zoom*1.55);
  if(e.key==='-')fitDetail(zoom/1.55);
  if(e.key==='0')fitDetail(1);
};
detail.ondragstart=e=>e.preventDefault();
detail.onpointerdown=e=>{
  if(zoom<=1 || e.pointerType==='touch')return;
  pan=[e.clientX,e.clientY,port.scrollLeft,port.scrollTop];detail.setPointerCapture(e.pointerId);
};
detail.onpointermove=e=>{
  if(!pan)return;
  port.scrollLeft=pan[2]+pan[0]-e.clientX;port.scrollTop=pan[3]+pan[1]-e.clientY;
};
detail.onpointerup=detail.onpointercancel=()=>{pan=null};
detail.onclick=()=>{if(zoom<=1)fitDetail(innerWidth<600?2.8:1.72)};
window.addEventListener('resize',()=>fitDetail(zoom));
$('#plan').onclick=()=>enlarge($('#plan img').src,$('#plan img').alt,plans[selection][0],false);
const album=[
 ['hearth','The great room','A long dining table between the kitchen and the limestone fireplace, with the pool to the right.'],
 ['kitchen','The island','Four stools facing a broad stone island in an oak kitchen.'],
 ['threshold','At the threshold','A view past the dining table to the terrace, with the kitchen on the right.'],
 ['suite','The owner’s wing','A high strip of glass above the oak headboard and a second window beside the bed.'],
 ['twohearths','Across the glass','The indoor fireplace on the left and a second hearth at the sheltered end of the porch.'],
 ['porch','The covered porch','Outdoor dining and a fireplace sheltered by a timber ceiling.'],
 ['pool','Pool court','The two wings of the house flank the central porch.'],
 ['casita','La Casita','A small covered porch and bronze doors facing the garden path.'],
 ['guesthall','The guest lounge','A vaulted room with a linen sofa, leather chairs and a coffee bar.'],
 ['trail','Out on the loop','A limestone path winding through the oaks, proposed for the running loop.'],
 ['court','The court option','A doubles tennis court in the higher clearing behind the garage.'],
 ['flight','Over the clearing','Concept aerial of the main house, casita, garage and pool framed by live oaks.'],
 ['oakwild','From the road','The proposed cluster on the lower half of the site. The road runs down the western edge.'],
 ['clearing','The garden court','An overhead finish study of the limestone buildings around the central oak.'],
 ['drivegate','The threshold of the ranch','The drive passes through two short limestone walls under an arch of oaks.'],
 ['motorcourt','The motor court','Four timber garage doors set into paired stone gables.'],
 ['entrygarden','The garden walk','A limestone walk and native grasses lead up to the entry.'],
 ['arrival','The oak door','A flush limestone walk meets the oak pivot door between two sidelights.'],
 ['vertical','Last light','A view under a broad tree canopy, across the lawn and pool.'],
 ['dusk','Six steps','Steps and bronze rails between the water and the long lit porch.']
];
let photoIndex=0,showModel=false;
const pairedAngles={
  hearth:'View from the island, with the living room hearth behind the ten-seat table',
  kitchen:'Four counter seats underneath three pendants and the timber vault',
  suite:'The flat ceiling, clerestory and oak screen in the primary bedroom',
  guesthall:'The casita lounge, four opal pendants and the coffee bar on the right',
  threshold:'Two open slider groups split by the stone pier, with no glass above',
  twohearths:'Fireplaces across the door track, with the covered sitting area on the right',
  porch:'Room to walk beside the outdoor dining table, with the pool below'
};
const gallery=$('#renderings'),sheet=$('.big-picture'),thumbs=$('#thumbs'),pager=$('#gallery-pager');
const lensBar=$('#compare-lens');
const closeupBar=lensBar.cloneNode(true);
closeupBar.id='compare-close';
closeupBar.hidden=true;
pager.insertBefore(closeupBar,pager.lastElementChild);
function showPhotograph(i,lightbox=false,sameAngle=false){
  photoIndex=wrap(i,album.length);
  const [name,title,description]=album[photoIndex],paired=Object.hasOwn(pairedAngles,name);
  const geometry=showModel&&paired;
  const image='media/'+(geometry?'study-':'')+name+'.webp',count=two(photoIndex+1)+' / '+album.length;
  const alt=geometry?pairedAngles[name]:description;
  const modeLabel=paired?(geometry?' · 3D model':' · Finish study'):'';
  lensBar.hidden=closeupBar.hidden=!paired;
  for(const b of all('[data-focus]'))b.setAttribute('aria-pressed',String((b.dataset.focus==='geometry')===geometry));
  $('#photo-title').textContent=title;$('#photo-number').textContent=count;
  if(typeof updateNotes==='function')updateNotes();
  sheet.dataset.photo=name;sheet.setAttribute('aria-label','Enlarge rendering · '+title+modeLabel);
  const next=$('img',sheet);
  if(next.getAttribute('src')!==image){
    next.onload=()=>{next.classList.toggle('tall',next.naturalHeight>next.naturalWidth);appear(next)};
    next.src=image;next.alt=alt;
  }
  const button=thumbs.children[photoIndex];
  pressed('#thumbs button',button);
  thumbs.scrollTo({left:button.offsetLeft+button.offsetWidth/2-thumbs.clientWidth/2,behavior:reduce?'instant':'smooth'});
  if(lightbox){
    $('#gallery-pager span').textContent=count;
    if(sameAngle&&viewer.open&&!pager.hidden){
      setViewerHeading(title+modeLabel);
      detail.alt=alt;detail.onload=null;detail.src=image;
    }else enlarge(image,alt,title+modeLabel,true,true);
  }
}
on('[data-focus]','click',e=>{
  showModel=e.currentTarget.dataset.focus==='geometry';
  showPhotograph(photoIndex,viewer.open&&!pager.hidden,true);
});
album.forEach(([name,title],i)=>{
  const button=document.createElement('button'),t=new Image();
  button.setAttribute('aria-pressed',i===0?'true':'false');
  button.setAttribute('aria-label',two(i+1)+' · '+title);button.title=title;
  t.loading='lazy';t.src='media/'+name+'-small.webp';t.alt='';
  button.append(t);button.onclick=()=>showPhotograph(i);
  thumbs.append(button);
});
on('[data-photo]','click',e=>showPhotograph(album.findIndex(a=>a[0]===e.currentTarget.dataset.photo),true));
on('[data-change]','click',e=>showPhotograph(photoIndex+Number(e.currentTarget.dataset.change),viewer.open));
function swipeGallery(el){
  let touch;
  el.addEventListener('touchstart',e=>{touch=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
  el.addEventListener('touchend',e=>{
    if(!touch || (viewer.open&&(pager.hidden||zoom>1)))return;
    const dx=e.changedTouches[0].clientX-touch[0],dy=e.changedTouches[0].clientY-touch[1];
    touch=null;
    if(Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)*1.6)showPhotograph(photoIndex+(dx<0?1:-1),viewer.open);
  },{passive:true});
}
swipeGallery(sheet);swipeGallery(port);
[gallery,viewer].forEach(node=>node.addEventListener('keydown',e=>{
  if(viewer.open&&(pager.hidden||zoom>1))return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();showPhotograph(photoIndex+(e.key==='ArrowLeft'?-1:1),viewer.open);
    if(thumbs.contains(e.target))thumbs.children[photoIndex].focus({preventScroll:true});
  }
}));
const outside=[
  ['06:45 AM','Trail option','Four laps.','1.07 miles.','Follow the short link from the casita to the bronze marker. Each 1,409-foot lap climbs 29 feet and crosses the drive once. Four laps bring you back in time for coffee.','trail','A crushed-stone path catches first light beneath the live oaks'],
  ['05:30 PM','Tennis option','One last','set.','The higher clearing has room for a full doubles court. Keep it unlit, with the trees for a windbreak and the evening sky for a clock.','court','A blue-green court beyond the four-car garage at golden hour'],
  ['07:15 PM','On the porch','Dinner for','twelve.','Two long bays under an 18-foot-deep roof. At one end, a grill and a table for twelve. At the other, a fire and the last light on the pool.','porch','Outdoor dining table and fireplace beneath the timber canopy']
];
on('[data-scene]','click',e=>{
  const button=e.currentTarget;
  pressed('[data-scene]',button);
  const [time,kicker,title,italic,desc,photo,alt]=outside[Number(button.dataset.scene)];
  const em=document.createElement('em');em.textContent=italic;
  $('#outtitle').replaceChildren(title,document.createElement('br'),em);
  $('#outkicker').textContent=time+'   /   '+kicker;
  $('#outbody').textContent=desc;
  $('#scene-out').src='media/'+photo+'.webp';$('#scene-out').alt=alt;
  appear($('.outside-copy'));if(typeof updateNotes==='function')updateNotes();
  if(!reduce)$('#scene-out').animate?.([{opacity:.47},{opacity:1}],{duration:610});
});

const film=$('#film'),movie=$('#movie'),filmStatus=$('#film-status');
const lines=$('#lines'),contents=$('#contents'),saveFilm=$('#save-film'),shareFilm=$('#share-film'),startFilm=$('#start-movie');
const tracksCache=new Map();
let request=0,voice='en',playingLanguage='',startAt=0,playRequested=false,ignoreScroll=0,clearMessage;
const translate=(en,es,lang=voice)=>lang==='es'?es:en;
const stamp=t=>Math.floor(t/60)+':'+two(Math.floor(t%60));
function loading(message){
  filmStatus.textContent=message||'';filmStatus.hidden=!message;
}
function filmLink(lang){
  const url=new URL('/rancho-lumbre/#watch=full-'+lang,location.origin);
  if(!$('#wayfinder').hidden){
    const at=movie.readyState&&playingLanguage===voice?movie.currentTime:startAt;
    url.hash+='&t='+Math.min(914.9,Math.round(at*10)/10)+'&map=1';
  }
  return url.href;
}
function shareLabel(){
  const map=!$('#wayfinder').hidden;
  shareFilm.textContent=(map?translate('Share map','Enviar mapa'):translate('Share','Compartir'))+' ↗';
  shareFilm.title=map?translate('Send this moment with the map','Enviar este momento con el mapa'):translate('Share the full film','Compartir el video completo');
}
function setLabels(){
  film.lang=voice;
  pressed('[data-voice]',$('[data-voice="'+voice+'"]'));
  $('.voice').setAttribute('aria-label',translate('Film language','Idioma'));
  $('.film-top .exit').setAttribute('aria-label',translate('Close film','Cerrar película'));
  $('.show-reel span').textContent=translate('Short film','Versión corta')+' · 0:54';
  $('.show-reel').dataset.reel=voice;
  $('#toc').textContent=translate('Chapters','Capítulos');
  $('#maptab').textContent=translate('Map','Mapa');
  $('#script').textContent=translate('Transcript','Transcripción');
  $('#replay').title=translate('Back 10 seconds','Retroceder 10 segundos');
  $('#replay').setAttribute('aria-label',$('#replay').title);
  $('#film-link').setAttribute('aria-label',translate('Film link','Enlace del video'));
  $('#film-link').hidden=true;clearTimeout(clearMessage);
  $('#start-movie span').textContent=translate('Play film','Reproducir');
  RanchFilm.update(saveFilm,translate('Save MP4','Guardar MP4')+' ↓');
  shareLabel();
  contents.replaceChildren();
  filmCues.filter(c=>c.title).forEach(c=>{
    const i=voice==='es'?1:0,b=chapterButton(c.time,c.title[i],false);
    b.title=c.detail[i];b.setAttribute('aria-label',stamp(c.time)+' · '+c.title[i]+' · '+c.detail[i]);
    contents.append(b);
  });
  loadLines(voice);
}
function chapterButton(at,title,line){
  const b=document.createElement('button'),clock=document.createElement('time');
  b.dataset[line?'line':'time']=at;
  clock.textContent=stamp(at);clock.dateTime='PT'+at+'S';b.append(clock,document.createTextNode(title));
  b.onclick=()=>{ignoreScroll=0;cue(Math.max(at-(line ? .25 : 0),0))};
  return b;
}
async function loadLines(lang){
  lines.replaceChildren();
  try{
    if(!tracksCache.has(lang)){
      tracksCache.set(lang,fetch('media/words-'+lang+'.json').then(r=>{if(!r.ok)throw Error();return r.json()}));
    }
    const words=await tracksCache.get(lang);
    if(voice!==lang)return;
    lines.replaceChildren(...words.map(x=>chapterButton(x.at,x.text,true)));
    if(film.open)highlight(playingLanguage===lang?movie.currentTime:startAt,true);
  }catch{
    tracksCache.delete(lang);
    if(voice===lang)lines.textContent=translate('Select Transcript to retry.','Toca Transcripción para volver a intentar.');
  }
}
function highlight(at,force=false){
  if(typeof updateEvidence==='function')updateEvidence(at);
  if(!$('#wayfinder').hidden&&typeof followFilm==='function')followFilm(at);
  const box=lines.hidden?contents:lines,key=lines.hidden?'time':'line';
  const btns=Array.from(box.children);
  const last=btns.filter(b=>Number(b.dataset[key])<=(at+(lines.hidden?0:.26))).pop()||btns[0];
  if(!last || (!force&&last.classList.contains('here')))return;
  btns.forEach(b=>{
    const active=b===last;b.classList.toggle('here',active);
    if(active)b.setAttribute('aria-current','time');else b.removeAttribute('aria-current');
  });
  if(performance.now()<ignoreScroll&&!force)return;
  const y=last.offsetTop;
  if(y<box.scrollTop||y+last.offsetHeight>box.scrollTop+box.clientHeight)
    box.scrollTo({top:Math.max(0,y-box.clientHeight*.31),behavior:reduce||force?'instant':'smooth'});
}
for(const type of ['wheel','touchstart','pointerdown']){
  $('.film-guide').addEventListener(type,()=>ignoreScroll=performance.now()+7000,{passive:true});
}
function guide(show){
  lines.hidden=show!==true;contents.hidden=show!==false;
  $('#wayfinder').hidden=show!=='map';
  $('#film-link').hidden=true;clearTimeout(clearMessage);shareLabel();
  for(const [id,on] of [['toc',show===false],['script',show===true],['maptab',show==='map']])
    $('#'+id).setAttribute('aria-pressed',String(on));
  if(show===true&&!lines.children.length)loadLines(voice);
  ignoreScroll=0;highlight(playingLanguage===voice?movie.currentTime:startAt,true);
}
$('#script').onclick=()=>guide(true);
$('#maptab').onclick=()=>guide('map');
$('#toc').onclick=()=>guide(false);
$('#replay').onclick=()=>{ignoreScroll=0;cue(Math.max(0,(playingLanguage===voice?movie.currentTime:startAt)-10))};
function setSource(lang,at){
  const captions=all('track',movie).some(t=>t.track.mode==='showing');
  movie.replaceChildren();movie.lang=lang;
  for(const [locale,name] of (lang==='en'?[['en','film'],['es','film-translated']]:[['es','film-es']])){
    const track=document.createElement('track');
    track.kind=lang===locale?'captions':'subtitles';
    track.label=locale==='en'?'English':'Español';track.srclang=locale;track.src='media/'+name+'.vtt';
    if(captions&&lang===locale)track.default=true;
    movie.append(track);
  }
  playingLanguage=lang;
  RanchFilm.attach(movie,lang,at,()=>{
    playingLanguage='';
    if(film.open){loading(translate('Check your connection and tap Play.','Revisa la conexión y toca Reproducir.'));startFilm.hidden=false}
  });
}
saveFilm.onclick=()=>RanchFilm.save(voice,saveFilm);
$('#get-film').onclick=e=>RanchFilm.save('en',e.currentTarget);
async function cue(seconds=0,autoplay=true){
  const lang=voice,ticket=++request;
  startAt=Number.isFinite(seconds)?Math.max(0,Math.min(seconds,914.95)):0;
  playRequested=autoplay;
  startFilm.hidden=true;
  highlight(startAt,true);
  try{
    if(playingLanguage!==lang||movie.error){
      movie.pause();loading(translate('Opening film…','Abriendo video…'));
      setSource(lang,startAt);
    }
    if(ticket!==request||!film.open)return;
    if(!movie.readyState)movie.addEventListener('loadedmetadata',()=>{
      if(ticket===request&&startAt>0)movie.currentTime=startAt;
    },{once:true});
    if(autoplay)movie.currentTime=startAt;
    else{movie.pause();if(startAt||movie.currentTime)movie.currentTime=startAt}
    if(autoplay)await movie.play();
    else{loading(null);startFilm.hidden=startAt>0&&!/^#watch=full-/.test(location.hash)}
  }catch(e){
    if(ticket!==request||!film.open||e.name==='AbortError')return;
    if(e.name==='NotAllowedError'){loading(null);startFilm.hidden=false}
    else loading(translate('Save the MP4 to watch offline.','Guarda el MP4 para verlo sin conexión.'));
  }
}
function openFilm(at=0,lang=voice,autoplay=true,panel){
  $('#film-return').hidden=true;
  updateSpin(false);
  if(!film.open){film.showModal();panel??=false}
  voice=lang;startAt=at;setLabels();
  if(panel!==undefined)guide(panel);
  $('[data-voice="'+lang+'"]').focus({preventScroll:true});cue(at,autoplay);
}
on('[data-film]','click',e=>openFilm(Number(e.currentTarget.dataset.film||0)));
on('[data-voice]','click',e=>{
  const next=e.currentTarget.dataset.voice;
  if(next===voice)return;
  RanchFilm.cancel();
  const loaded=playingLanguage===voice&&movie.readyState;
  const here=loaded?movie.currentTime:startAt,play=loaded?!movie.paused:playRequested;
  movie.pause();openFilm(here,next,play);
  if(/^#watch=full-/.test(location.hash))history.replaceState(null,'',location.pathname+location.search+location.hash.replace(/^#watch=full-(en|es)/,'#watch=full-'+next));
});
startFilm.onclick=()=>cue(playingLanguage===voice&&movie.readyState&&!movie.ended?movie.currentTime:movie.ended?0:startAt);
movie.oncanplay=()=>{if(playingLanguage===voice)loading(null)};
movie.onplaying=()=>{loading(null);startFilm.hidden=true};
movie.onseeked=()=>{if(playingLanguage===voice)loading(null)};
movie.ontimeupdate=()=>{if(film.open&&playingLanguage===voice)highlight(movie.currentTime)};
movie.onerror=()=>{if(film.open&&playingLanguage===voice)loading(translate('Save the MP4 to watch on this device.','Guarda el MP4 para verlo en este dispositivo.'))};
film.onclose=()=>{
  request++;movie.pause();loading(null);startFilm.hidden=true;
  if(/^#watch=full-(en|es)(&|$)/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);
};
shareFilm.onclick=async()=>{
  const url=filmLink(voice),prepared=$('#wayfinder').hidden&&RanchFilm.file(voice);
  try{
    if(navigator.share){
      if(prepared&&navigator.canShare?.({files:[prepared]})){
        try{return await navigator.share({title:'Rancho Lumbre',files:[prepared]})}
        catch(error){if(error.name==='AbortError')return}
      }
      return await navigator.share({title:'Rancho Lumbre',url});
    }
    await navigator.clipboard.writeText(url);
    shareFilm.textContent=translate('Copied ✓','Copiado ✓');
    clearTimeout(clearMessage);clearMessage=setTimeout(shareLabel,2300);
  }catch(e){
    if(e.name==='AbortError')return;
    const field=$('#film-link');field.value=url;field.hidden=false;field.focus();field.select();
  }
};
function routeFilm(){
  const query=new URLSearchParams(location.hash.slice(1)),target=query.get('watch');
  if(target==='full-en'||target==='full-es'){
    const raw=Number(query.get('t')),at=Number.isFinite(raw)?Math.max(0,Math.min(raw,914.95)):0;
    openFilm(at,target.slice(-2),false,query.get('map')==='1'?'map':false);
  }
}
window.addEventListener('hashchange',routeFilm);
document.addEventListener('DOMContentLoaded',routeFilm,{once:true});

/* Keep links for these standalone clips independent of any private report key. */
(() => {
 const panel=$('#portrait'),v=$('#short-movie'),note=$('#cut-note'),roll=$('#roll-film');
 const down=$('#cut-save'),send=$('#cut-send'),field=$('#cut-url');
 let language='en',ticket=0,object,clip,pending,expires;
 const es=()=>language==='es',label=(a,b)=>es()?b:a;

 const link=()=>new URL('/rancho-lumbre/#watch='+language,location.origin).href;
 const message=t=>{note.textContent=t||'';note.hidden=!t};
 function unload(){
  ticket++;clearTimeout(expires);pending?.abort();pending=null;
  v.pause();v.removeAttribute('src');v.replaceChildren();v.load();
  if(object)URL.revokeObjectURL(object);
  object=null;clip=null;field.hidden=true;message(null);
 }
 async function play(){
  const id=ticket;
  try{roll.hidden=true;await v.play()}
  catch(err){if(ticket===id&&err.name!=='AbortError')roll.hidden=false}
 }
 async function start(lang,autoplay=true){
  unload();
  if(!panel.open)panel.showModal();
  if(film.open){request++;loading(null)}
  movie.pause();updateSpin(false);language=lang;
  panel.lang=lang;
  panel.setAttribute('aria-label',label('Phone film','Video vertical'));
  $('.cut-top .exit').setAttribute('aria-label',label('Close','Cerrar'));
  $('.cut-languages').setAttribute('aria-label',label('Language','Idioma'));
  field.setAttribute('aria-label',label('Film link','Enlace del video'));
  const selected=$('[data-language="'+lang+'"]');
  pressed('[data-language]',selected);selected.focus({preventScroll:true});
  const path='media/lumbre-'+lang+'.mp4',file='Rancho-Lumbre-'+lang.toUpperCase()+'.mp4';
  down.href=path;down.download=file;
  down.textContent=label('Save MP4','Guardar MP4')+' ↓';
  send.textContent=label('Share film','Compartir')+' ↗';
  $('span',roll).textContent=label('Watch','Ver video');
  roll.hidden=true;message(label('Loading film…','Cargando video…'));
  v.setAttribute('aria-label',label('Rancho Lumbre in 54 seconds','Rancho Lumbre en 54 segundos'));
  const current=ticket;
  try{
   pending=new AbortController();
   const res=await fetch(path,{signal:pending.signal});
   if(!res.ok)throw Error('Unavailable');
   const buf=await res.blob();if(ticket!==current||!panel.open)return;
   clip=new File([buf],file,{type:'video/mp4'});
   object=URL.createObjectURL(clip);
   const track=document.createElement('track');track.kind='captions';track.srclang=lang;
   track.label=label('English','Español');track.src='media/'+lang+'.vtt';
   v.append(track);v.src=object;v.load();down.href=object;message(null);
   if(autoplay)await play();else roll.hidden=false;
  }catch(e){
   if(current!==ticket||e.name==='AbortError')return;
   message(label('Save the MP4 to watch offline.','Guarda el MP4 para ver el video.'));
  }
 }
 on('[data-reel]','click',e=>{
  let k=e.currentTarget.dataset.reel;
  if(k==='auto')k=navigator.language.startsWith('es')?'es':'en';
  start(k);
 });
 on('[data-language]','click',e=>{const k=e.currentTarget.dataset.language;if(k!==language)start(k)});
 panel.addEventListener('close',()=>{
  unload();if(/^#watch=(en|es)$/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);
 });
 roll.onclick=play;
 v.onplaying=()=>{roll.hidden=true;message(null)};
 v.onended=()=>roll.hidden=false;
 v.onerror=()=>{if(panel.open&&v.hasAttribute('src'))message(label('Save the MP4 to play on this device.','Guarda el MP4 para ver el video.'))};
 send.onclick=async()=>{
  const url=link();
  try{
   if(navigator.share){
    if(clip&&navigator.canShare?.({files:[clip]}))return await navigator.share({files:[clip],title:'Rancho Lumbre'});
    return await navigator.share({url,title:'Rancho Lumbre'});
   }
   await navigator.clipboard.writeText(url);
   send.textContent=label('Link copied','Enlace copiado')+' ✓';
   clearTimeout(expires);expires=setTimeout(()=>send.textContent=label('Share film','Compartir')+' ↗',2500);
  }catch(e){
   if(e.name==='AbortError')return;
   field.value=url;field.hidden=false;field.focus();field.select();
  }
 };
 function route(){
  const watch=new URLSearchParams(location.hash.slice(1)).get('watch');
  if(watch==='en'||watch==='es')start(watch,false);
 }
 window.addEventListener('hashchange',route);route();
})();
