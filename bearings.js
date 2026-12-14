'use strict';
// Both plans stay north up. The two plates and each eye are registered in source/bearings.py.
function walkMap(visit,select,stop){
  const mini=$('#glance'),panel=$('#where'),large=$('#eyes'),room=$('.room-stage');
  const rose=$('#orientation'),places=$('.targets',large),ink=$('.sightlines',large);
  const targets={
    floor:[
      ['garage','Garage',14,14],['suite','Suite',44,11],['pool','Pool',72,7],
      ['great','Great room',22,44],['porch','Porch',86,36],['kitchen','Kitchen',84,60],
      ['entry','Entry',62,80],['garden','Front door',25,81]
    ],
    property:[
      ['steep','Upper bend',33,10],['low','Low point',69,13],
      ['gate','Gate',13,25],['garage','Garage',38,30],['house','Casa ↗',58,38],
      ['crossing','Crossing',17,52],['overview','Aerial',85,51],
      ['tennis','Tennis',15,75],['cottage','Casita',76,77],['trail','Trailhead',33,90]
    ]
  };
  const lens='<svg viewBox="-50 -50 100 100" aria-hidden="true"><path fill="#ffc275" stroke="#fff5c6" stroke-width="1.5" fill-opacity=".62"/></svg>';
  const home=id=>targets.floor.some(row=>row[0]===id);
  const mod=a=>((a%360)+360)%360;
  const tick=t=>['N','NE','E','SE','S','SW','W','NW'][Math.round(t/45)%8];
  const chosen=[mini,large].map(p=>$('.orient',p));
  chosen.forEach(el=>el.innerHTML=lens);
  let entries,eye,area='property',heading,width;
  function mark(plate,scale){
    const spot=$('.orient',plate),[x,y]=eye[scale];
    plate.dataset.area=scale;spot.hidden=x<0||y<0||x>100||y>100;
    spot.style.left=x+'%';spot.style.top=y+'%';
  }
  function compass(yaw,horizontal,pitch){
    if(!eye)return;
    const h=mod(yaw+eye.north-eye.yaw);
    const half=Math.atan2(horizontal,Math.max(.08,Math.cos(pitch)));
    const sweep=Math.round(half*180/Math.PI);
    if(width!==sweep){
      const x=46*Math.sin(half),y=-46*Math.cos(half);
      for(const el of chosen)$('path',el).setAttribute('d','M0 0L'+(-x)+' '+y+'A46 46 0 0 1 '+x+' '+y+'Z');
      width=sweep;
    }
    if(heading!==h){
      for(const el of chosen)$('svg',el).style.transform='rotate('+h+'deg)';
      heading=h;
      const whole=Math.round(h)%360;
      rose.textContent='Facing '+tick(h)+' · '+String(whole).padStart(3,'0')+'°';
    }
  }
  function card(data,pos){
    entries=data;eye=entries[pos];
    area=home(eye.id)?'floor':'property';mark(mini,area);
    mini.hidden=false;
    mini.setAttribute('aria-label',eye.name+'. Find this view on the map');
    $('h3',panel).textContent=eye.name;
    const second=Math.floor(eye.time);
    $('#walk-film span').textContent='Watch at '+Math.floor(second/60)+':'+String(second%60).padStart(2,'0');
    compass(eye.yaw,.62,eye.pitch*Math.PI/180);
  }
  function draw(scale){
    area=scale;
    mark(large,area);pressed('[data-area].show-area',$('[data-area="'+area+'"].show-area'));
    $('.paces',large).textContent=area==='floor'?'20 ft':'100 ft';
    $('.orientation-tip',panel).textContent=$('.orient',large).hidden?
      'This viewpoint is outside the house. Choose a label to step inside.':
      'Choose a label to move there. The gold fan shows which way you’re looking.';
    ink.replaceChildren();places.replaceChildren();
    for(const [id,text,x,y] of targets[area]){
      const toHouse=id==='house';
      const active=toHouse?home(eye.id)&&eye.id!=='garage':id===eye.id;
      const item=toHouse?(active?eye:entries.find(t=>t.id==='entry')):entries.find(t=>t.id===id);
      const [a,b]=item[area];
      const svg=(name,props)=>{
        const el=document.createElementNS('http://www.w3.org/2000/svg',name);
        for(const [k,v] of Object.entries(props))el.setAttribute(k,v);
        ink.appendChild(el);
      };
      svg('path',{d:'M'+x*10+' '+y*10+'L'+a*10+' '+b*10,class:active?'selected':''});
      if(!active)svg('circle',{cx:10*a,cy:10*b,r:7});
      const btn=document.createElement('button');
      btn.textContent=text;btn.dataset.destination=id;
      btn.style.left=x+'%';btn.style.top=y+'%';
      btn.setAttribute('aria-label',toHouse?'Open the house plan':'Visit '+item.name);
      btn.setAttribute('aria-current',String(!!active));
      btn.onclick=()=>{
        if(toHouse){draw('floor');$('[data-area="floor"].show-area').focus({preventScroll:true});return}
        hide();if(id!==eye.id)select(entries.indexOf(item));
      };
      places.appendChild(btn);
    }
  }
  function hide(){
    if(panel.hidden)return;
    panel.hidden=true;room.inert=false;mini.setAttribute('aria-expanded','false');
    if(visit.open)mini.focus({preventScroll:true});
  }
  $('#walk-film').onclick=()=>{
    hide();visit.close();openFilm(eye.time,voice,true,'map');
  };
  mini.onclick=()=>{
    if(!eye)return;
    stop();panel.hidden=false;room.inert=true;mini.setAttribute('aria-expanded','true');
    draw(home(eye.id)?'floor':'property');$('.round',panel).focus({preventScroll:true});
  };
  $('.round',panel).onclick=hide;
  for(const b of all('#where [data-area]')){
    b.classList.add('show-area');b.onclick=()=>draw(b.dataset.area);
  }
  return {compass,card,hide,isOpen:()=>!panel.hidden};
}
