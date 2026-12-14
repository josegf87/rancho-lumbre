'use strict';
// One set of picture-clock cues connects the film, photo gallery, drawings and field edition.
const stopAt=t=>filmCues.findLast(c=>c.time<=t)||filmCues[0];
const stopById=id=>filmCues.find(c=>c.id===id);
const planLink={casa:['portal',429],hall:['cook',459],casita:['guestmap',591],motor:['frontmap',363],poolcourt:['treads',561]};
const imageNotes={
  hearth:['cook',459,'One timber vault rises from 13 feet at the eaves to 21 feet at the ridge. A five-foot gallery connects the bedroom wings behind the living room.'],
  kitchen:['cook',450,'A twelve-foot island seats four. A separate prep room gives the cook a place to work while guests gather at the island.'],
  threshold:['grid',183,'The door, table and water line up on the principal view. Moving the whole plan two feet west centers the door on the garden walk.'],
  suite:['suiteplan',483,'The timber vault stops at the bedroom wing. A flat ceiling separates the bedrooms from the shared roof space. A high window above the bed frames the trees.'],
  twohearths:['hearthmap',507,'One fire warms the great room. The second belongs to the porch, nineteen feet away across the glass. Each has its own flue.'],
  porch:['hearthmap',528,'Eighteen feet of cover gives the outdoor table room for chairs, circulation behind them and shade through the afternoon.'],
  pool:['treads',570,'A 50 × 18 ft pool holds about 30,000 gallons at a 4½ ft average depth. The first fill needs its own water plan.'],
  casita:['guestmap',591,'At 1,664 square feet, the guest house is 37% the size of the main house. The garden path takes you around the wing, out of sight of the garage.'],
  guesthall:['guestmap',651,'Three guest bedrooms share a small lounge and coffee bar. Separate morning routines, with dinner at the big house.'],
  trail:['lap',714,'The bronze marker starts a 1,409 ft lap. One crossing meets the driveway. The 77 ft link back to the guest house is extra.'],
  court:['playmap',822,'The upper path climbs 14 steps to an unlit court. Across its 60 ft width, a 0.8% fall moves water to a 120 ft side drain.'],
  flight:['west',123,'The eastern clearing is flatter, but almost 94% of its house footprint reads as brush or trees. The center trades a little slope for more open ground.'],
  oakwild:['waterlight',9,'A 20 ft grid and 24 turns per point put the full group of buildings through 23,856 placement tests. Five layouts reached the shortlist.'],
  clearing:['atlas',303,'Look for the pool in blue, the garage west of the main house and the casita below. The broad canopy in the garden helps set the curve of the front walk.'],
  drivegate:['road',336,'Count 277 ft from the asphalt edge to the car stop. The first 23 ft lie outside the mapped lot. The connection and drainage need written approval.'],
  motorcourt:['frontmap',363,'Two walks start at different points on the apron. Take the 63 ft route to the mudroom with groceries or follow the 149 ft curve through the garden.'],
  entrygarden:['frontmap',390,'The long route keeps the cars away from the front door. Stake the walk around the roots before fixing the curve in stone.'],
  arrival:['grid',183,'Two feet west adds 0.36% to the placement score and puts the center of the six-foot opening at the end of the walk.'],
  vertical:['evening',873,'The long porch faces northeast across the pool. From the water, the last light of the day catches the trees behind the roof.'],
  dusk:['contour',210,'From house to pool deck, 0.72 in goes to drainage at the porch and landing. That leaves six equal 5.88 in risers.']
};
const linkIcon='<svg><use href="#arrow"/></svg>';
const playIcon='<svg><use href="#play"/></svg>';
function tapLinks(box,id,at,publicHelp=false){
  const stop=stopById(id),note=window.ranchStudy?.tour[id];
  const watch=document.createElement('button');
  watch.type='button';watch.innerHTML=playIcon+' Watch '+stamp(at);watch.onclick=()=>openFilm(at);
  box.replaceChildren(watch);
  if(!note&&!publicHelp)return;
  const inspect=document.createElement('button');
  inspect.type='button';inspect.innerHTML=(note||stop).action[0]+linkIcon;
  inspect.onclick=()=>openEvidence(stop,at);
  box.append(inspect);
}
function updateNotes(){
  const [key,sec,copy]=imageNotes[album[photoIndex][0]];
  $('#image-note').textContent=copy;
  tapLinks($('#photo-action'),key,sec,true);
  tapLinks($('#pin-action'),...[['portal',429],['treads',570],['guestmap',591],['frontmap',363],['playmap',822],['lap',714]][landmark],landmark<4);
  tapLinks($('#plan-action'),...planLink[selection]);
  tapLinks($('#model-action'),...({build:['raise',288],interior:['suiteplan',483],exterior:['atlas',303]})[mode]);
  tapLinks($('#outside-action'),...[['lap',714],['playmap',822],['hearthmap',528]][Number($('.day [aria-pressed="true"]').dataset.scene)],true);
  tapLinks($('#screen-action'),searchStep===3?'grid':'firstpass',[78,88,99,162][searchStep]);
}
const mapTable={
  north:['media/north.webp','3D concept · north up','Model from above, with the western driveway, two houses and a swimming pool.'],
  plan:['atlas/land.svg','Concept plan · north up','Site drawing with the buildings, loop, clearing and drive.'],
  relief:['atlas/slope.svg','Ground elevations · ft','The hillside falls 52 feet from southwest to northeast. A and B mark a cut through the house.'],
  search:['media/north.webp','Placement tests','The proposed plan underneath the site search grid.']
};
let searchStep=0;
const criteria=[
  'A 20 ft grid gives 994 points. Try 24 different angles at each one, keeping the buildings, parking apron and pool court together. One dot can hold up to 24 layouts.',
  'Allow 50 ft at the front and rear and 25 ft along the sides. Keep the whole group inside those lines. The recorded plat still has to confirm where we can build.',
  'Allow up to 10% estimated woody cover under the whole group. Near-infrared imagery helps screen for trees and brush. A field walk will tell them apart.',
  'Allow up to four feet of relief under the main house. Five layouts remain at four points, all with the pool downhill. Now run a separate search of 12,586 closer placements.'
];
function chooseStep(index){
  searchStep=index;
  pressed('[data-step]',$('[data-step="'+index+'"]'));
  const field=$('#sweep-points'),n=testPoints.reduce((s,p)=>s+p[index+2],0);
  $('#screen-stat').textContent=n.toLocaleString('en-US');
  $('#screen-copy').textContent=criteria[index];
  const pts=testPoints.filter(p=>p[index+2]>0);
  const path=pts.map(p=>{
    const r=index<2?2.4+Math.sqrt(p[index+2])*.51:7.3;
    return 'M'+(p[0]-r)+' '+p[1]+'a'+r+' '+r+' 0 1 0 '+r*2+' 0a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0';
  }).join('');
  field.innerHTML='<path d="'+path+'" stroke="'+(index>1?'#fff':'#856133')+'" stroke-width="'+(index>1?2:.5)+'" fill="'+(index>1?'#ffa858':'#fbe2a4')+'"/>';
  field.setAttribute('aria-label',n.toLocaleString('en-US')+' layouts at '+pts.length+' locations');
  $('#map-help').textContent=pts.length+' points';
  appear(field);updateNotes();
}
function showBase(kind,step=searchStep){
  const isStudy=kind==='search',panel=$('.paper-map');
  const [url,label,description]=mapTable[kind],img=$('#map-base');
  pressed('[data-map]',$('[data-map="'+kind+'"]'));
  panel.dataset.backdrop=kind;
  if(img.getAttribute('src')!==url)img.src=url;
  img.alt=description;$('#map-label').textContent=label;
  $('#map-help').textContent='Tap a number to explore';
  $('#map-border').hidden=!['north','search'].includes(kind);
  $('#pins').hidden=$('#runline').hidden=$('.key-card:not(.screen-card)').hidden=isStudy;
  $('#sweep-points').toggleAttribute('hidden',!isStudy);
  $('.screen-card').hidden=!isStudy;
  if(isStudy)chooseStep(step);
  else appear(img);
}
on('[data-step]','click',e=>chooseStep(Number(e.currentTarget.dataset.step)));
on('[data-map]','click',e=>showBase(e.currentTarget.dataset.map));
$('#show-search').onclick=()=>{showBase('search',0);seeHere($('.map-bar'))};
$('#map-expand').onclick=async()=>{
  const k=$('.paper-map').dataset.backdrop;
  const [uri,title,desc]=mapTable[k];
  if(k!=='search'){enlarge(uri,desc,title,k==='north');return}
  const grid=$('#sweep-points');
  const base=await fetch('atlas/land.svg').then(r=>r.text());
  const src=base.replace('</svg>','<rect width="803" height="694" fill="#142e27" opacity=".72"/>'+grid.innerHTML+'</svg>');
  const url=URL.createObjectURL(new Blob([src],{type:'image/svg+xml'}));
  enlarge(url,grid.getAttribute('aria-label'),grid.getAttribute('aria-label'),false);
  viewer.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});
};
function seeHere(el){
  if(!el)return;
  el.classList.add('shown');
  el.setAttribute('tabindex','-1');
  el.scrollIntoView({block:'start',behavior:'instant'});el.focus({preventScroll:true});
}
function openEvidence(stop,at){
  if(window.ranchStudy){window.ranchStudy.go(stop,at);return}
  const dest=stop.topic;
  if(dest in plans){
    $('[data-plan="'+dest+'"]').click();
    seeHere($('#plans .plan-head'));
  }else if(dest==='build'){
    $('[data-view="build"]').click();
    seeHere($('#model .model-head'));
  }else if(dest==='hearth'){
    enlarge('media/fireplan.webp','Separate indoor and outdoor fireplaces with centers 19 feet apart','Two fireplaces · 19 ft on center',true);
  }else if(dest==='porch'){
    showPhotograph(album.findIndex(row=>row[0]==='porch'));
    seeHere(gallery);
  }else{
    const grid=dest==='search'||dest==='filter';
    const which=dest==='entryway'?3:dest==='trail'?5:dest==='tennis'?4:0;
    setLandmark(which);
    showBase(grid?'search':dest==='relief'?'relief':dest==='entryway'||dest==='trail'?'plan':'north',dest==='filter'?1:0);
    seeHere($('.map-bar'));
  }
}
const recovery=$('#film-return'),evidence=$('#film-evidence');
function updateEvidence(at){
  const stop=stopAt(at),target=window.ranchStudy?.tour[stop.id]||stop;
  const text=target.action[voice==='es'?1:0];
  if($('span',evidence).textContent!==text)$('span',evidence).textContent=text;
  evidence.dataset.stop=stop.id;
}
evidence.onclick=()=>{
  const at=movie.readyState&&playingLanguage===voice?movie.currentTime:startAt;
  const lang=voice,stop=stopAt(at),pane=!$('#wayfinder').hidden?'map':!lines.hidden;
  movie.pause();film.close();
  openEvidence(stop,at);
  recovery.hidden=false;
  positionReturn();
  $('#resume-film span').textContent=translate('Resume','Continuar',lang)+' '+stamp(at);
  $('#drop-film').setAttribute('aria-label',translate('Dismiss','Cerrar',lang));
  $('#resume-film').onclick=()=>openFilm(at,lang,true,pane);
};
function positionReturn(){
  if(recovery.hidden||!window.ranchStudy)return;
  const bar=$('.book-inner');
  const box=bar?.getBoundingClientRect();
  const parent=box&&box.top>=-1&&box.bottom<window.innerHeight?bar:document.body;
  if(recovery.parentElement!==parent)parent.append(recovery);
}
window.addEventListener('scroll',positionReturn,{passive:true});
window.addEventListener('resize',positionReturn,{passive:true});
$('#drop-film').onclick=()=>recovery.hidden=true;
document.addEventListener('report-ready',()=>{updateNotes();updateEvidence(movie.currentTime||startAt)});
updateNotes();
updateEvidence(startAt);
