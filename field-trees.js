'use strict';
function fieldTrees(tools){
  const {book,escape:e,cap,btns,sheet,action,asset,date,bar,count,USD,select,slug,matcher,viewport,json,fail,downloadRows,moveToNote}=tools;
  const root=$('#tree-board');
  const {options,price,register:trees}=book.trees;
  const names=['Retain / protect','Work around','Hold / verify','Likely clearance','Footprint hit'];
  const colors=['#4b7054','#945612','#744b85','#ab4525','#782e22'];
  const years=[2018,2020,2022,2024];
  const size=[803,694],x=t=>418+t.E_ft,y=t=>348-t.N_ft;
  const places=trees.map(t=>[x(t),y(t)]);
  const variants=Object.values(options).map(g=>[g.Variant,g.Variant+'  '+g.Plan]);
  let geo,active='D55',other='before',pick=267,mag,year=2024,slide=33,startup,record,stage;
  let matched=trees.map((t,i)=>i),target=-1,photoSerial=0;
  const val=(k,i)=>k==='before'?0:+options[k].mask[i];
  const prop=(t,k)=>price[k+' '+t.Height_class_ft+' ft'];
  const cover=t=>prop(t,'Section / fell')+prop(t,'Grind / grub')+prop(t,'Chip and haul');
  const cost=(t,k)=>k===1?prop(t,'Work around'):k>2?cover(t):0;
  const fmt=(v,m=false)=>USD(Math.round(Number(v)*100),m);
  const calc=(f,u)=>f>0?'+'+count(f)+u:count(f)+u;
  const summ=(k,t)=>'<div>'+cap(k)+'<b>'+e(t)+'</b></div>';
  const heading=(k)=>k==='before'?'Existing crowns':k+'    '+options[k].Plan;
  const path=(k,cls,more='')=>k>=0?'<path class="'+cls+'" d="'+geo.paths[k]+'" '+more+'/>':'';
  const route=(k,i)=>k==='before'?[]:geo.variants[k].reason[i+1]||[];
  const label=(k,i)=>route(k,i).map(([n,v])=>geo.variants[k].zones[n][0]+' · '+names[v]).join(' / ');
  function canopy(k,group){
    const counts=trees.map((t,i)=>val(k,i));
    let crown='',marks='';
    const c=geo.context;
    for(let i=0;i<trees.length;i++){
      const t=trees[i],v=counts[i];
      crown+=path(c.canopy[i],'canopy act'+v,'data-peak="'+i+'"');
      if(k!=='before'&&v>0){
        marks+=v>2?'<path d="M-4,-4L4,4M-4,4L4,-4" class="felled" transform="translate('+x(t)+','+y(t)+')"/>':'<circle r="'+(v===2?3.2:2.4)+'" cx="'+x(t)+'" cy="'+y(t)+'" fill="'+colors[v]+'" stroke="#faf5e9" stroke-width="1.3"/>';
      }
    }
    let design='';
    if(k!=='before'){
      const d=geo.variants[k];
      design=path(d.site,'t-area')+path(d.edge,'t-clear')+path(d.pitch,'t-field')+
        path(d.hard,'t-approach')+path(d.deck,'t-deck')+path(d.pool,'t-basin')+path(d.foundation,'t-house')+
        path(d.set,'t-rig')+path(d.bay,'t-rig')+path(d.court,'t-court')+path(d.link,'t-trail')+path(d.trail,'t-trail')+
        '<g class="t-services">'+Object.entries(d.runs).map(([id,r])=>path(r,'svc s-'+id[0])).join('')+'</g>';
    }
    return '<g class="t-layer '+group+'"><g class="t-crowns">'+crown+'</g>'+design+'<g class="t-peaks">'+marks+'</g></g>';
  }
  function base(){
    const c=geo.context;
    return path(c.nvp,'t-preserve')+path(c.watercourse,'t-swale')+path(c.lot,'t-lot')+
      '<path style="vector-effect:none" class="t-road" d="M31.604,0 51.036,694"/>';
  }
  function map(){
    const b=$('#canopy-study');
    b.innerHTML='<defs><pattern id="t-lines" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(30)"><path d="M0,0L0,6" stroke="#846297" stroke-width="2"/></pattern><clipPath id="t-swipe"><rect width="'+slide*8.03+'" height="694"/></clipPath><clipPath id="t-right"><rect x="'+slide*8.03+'" width="803" height="694"/></clipPath></defs>'+
      '<g>'+base()+'</g><g clip-path="url(#t-right)">'+canopy(active,'right-side')+'</g><g clip-path="url(#t-swipe)">'+canopy(other,'left-side')+'</g>'+
      '<path class="t-border" d="'+geo.paths[geo.context.lot]+'"/><g id="tree-zone"></g><g id="tree-pick"></g>'+
      '<line y1="0" y2="694" x1="0" x2="0" id="tree-divider"/>';
    swipe(slide);
  }
  function swipe(pc){
    slide=pc;
    positionSwipe();
    $('#tree-split').value=pc;
    $('#tree-split').setAttribute('aria-valuetext',pc===0?'Proposed only':pc===100?'Reference only':pc+' percent reference');
    $('#tree-left').textContent=heading(other);$('#tree-right').textContent=heading(active);
    $('#tree-right').classList.toggle('faint',pc===100);$('#tree-left').classList.toggle('faint',pc===0);
  }
  function positionSwipe(){
    // The range tracks the visible strip even after panning or zooming.
    if(!stage||!$('#tree-divider'))return;
    const rect=$('#tree-frame').getBoundingClientRect(),host=stage.getBoundingClientRect();
    if(!host.width)return;
    const at=(rect.left-host.left+rect.width*slide/100)*803/host.width;
    const u=Math.min(803,Math.max(0,at));
    $('#t-swipe rect').setAttribute('width',u);
    $('#t-right rect').setAttribute('x',u);
    const line=$('#tree-divider');
    line.setAttribute('x1',u);line.setAttribute('x2',u);
    line.style.display=u>0&&u<803?'':'none';
  }
  async function underlay(n){
    const serial=++photoSerial;
    year=n;
    const base=$('#tree-imagery');
    const on=Boolean(n);
    $('#tree-frame').classList.toggle('image-on',on);
    $('#tree-date').textContent=on?'Opening '+n+' imagery…':'North up    /    Crown geometry';
    base.setAttribute('aria-busy',String(on));
    delete base.dataset.year;
    all('[data-photo]',root).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.photo===n)));
    if(!on){base.removeAttribute('src');return}
    try{
      const ref=await asset('flight'+n);
      const img=new Image();img.src=ref;await img.decode();
      if(serial===photoSerial){
        base.src=ref;await base.decode();
        if(serial===photoSerial){
          base.dataset.year=n;
          base.setAttribute('aria-busy','false');
          $('#tree-date').textContent='USDA NAIP    /    '+n;
        }
      }
    }catch{
      if(serial===photoSerial){underlay(0);$('#tree-date').textContent='Image unavailable. Select a year to retry.'}
    }
  }
  function aggregate(){
    const a=options[active],b=options[other];
    const compare=b?trees.reduce((v,t,i)=>v+(val(other,i)!==val(active,i)),0):null;
    const found=a.Status==='Test'?'':' · '+e(a.Status);
    const diff=+a.trees + +a.restore-(b?+b.trees + +b.restore:0);
    $('#tree-counts').innerHTML=[
      [a.retain,'Retain'],[a.avoid,'Work around'],[a.hold,'Hold'],[a.fell,'Likely removal']
    ].map(([n,k],i)=>'<button type="button" data-color="'+i+'"><i style="background:'+colors[i]+'"></i>'+cap(k)+'<b>'+n+'</b></button>').join('');
    $('#tree-total').innerHTML='<div class="tree-totals">'+
      summ('Likely range',a.low+'–'+a.high)+summ('Inside footprint',a.direct)+summ('Work clearance',a.near)+
      summ('Crown area lost',count(Math.round(+a.lost))+' sf')+summ('Clearing area',count(Math.round(+a.clear))+' sf')+
      summ('Gross disturbance',count(Math.round(+a.disturb))+' sf')+summ('Tree work',fmt(a.trees))+summ('Restoration',fmt(a.restore))+'</div>'+
      '<p class="tree-change">'+cap(heading(active)+found)+(b?'<b>'+compare+' changed '+(compare===1?'action':'actions')+'</b><span>'+calc(+a.fell-b.fell,Math.abs(+a.fell-b.fell)===1?' likely cut':' likely cuts')+' · '+calc(Math.round(+a.lost-b.lost),' sf of crown loss')+' · '+(diff>0?'+':'')+fmt(diff,true)+' in tree work and restoration versus '+e(heading(other))+'</span>':
        '<b>'+fmt(+a.trees + +a.restore,true)+'</b><span>Includes separate restoration. Check '+a.hold+' holds before clearing. The cost to clear all holds would be '+fmt(a.hold_gross)+' gross, before credits.</span>')+'</p>';
  }
  function detail(center=false){
    const t=trees[pick],v=val(active,pick),r=val(other,pick),g=geo.variants[active];
    const history=years.map(n=>'<span>'+n+'<b>'+Math.round(100*t['N'+String(n).slice(2)])+'%</b></span>').join('');
    const need=t.Form==='Unresolved'?'Weak image match. Verify the plant and trunk before applying a work decision. ':'';
    const why=label(active,pick);
    const text=v===1?'Protect roots. Carry '+fmt(cost(t,v))+' to work around.':v===2?'Hold pending a field tag. '+fmt(cover(t))+' gross sensitivity if removal is approved.':v>2?'Allowance includes '+fmt(prop(t,'Section / fell'))+' cutting, '+fmt(prop(t,'Grind / grub'))+' stump work and '+fmt(prop(t,'Chip and haul'))+' hauling.':'Outside the tested work limits. Preserve unless a revised limit creates a conflict.';
    const near=route(active,pick).map(([z,k])=>[g.zones[z][0],k]);
    record.innerHTML='<div class="t-id">'+cap(active+'    /    '+(t.Major?'Major crown':'Crown candidate'))+'<b>'+t.ID+'</b>'+
      '<strong style="color:'+colors[v]+'">'+names[v]+'</strong></div>'+
      '<div class="t-dim">'+summ('Height',t.Height_ft+' ft')+summ('Spread',t.Spread_ft+' ft')+summ('Root test',t.Root_proxy_ft+' ft')+'</div>'+
      '<p class="t-read">'+e(need+(why||'Outside the work areas.'))+'</p>'+
      (other==='before'?'':'<p class="t-compare">'+e(other+'  '+names[r]+'   →   '+active+'  '+names[v])+'</p>')+
      '<p class="fminor">'+e(text)+'</p>'+
      '<div class="t-nav">'+action('treedirection','-1','‹ Previous')+action('treelocate',pick,mag?.size()>2?'Fit lot':'Find on map')+action('treedirection',1,'Next ›')+'</div>'+
      '<details class="t-inspect"><summary>Evidence &amp; field check</summary>'+
      '<p>'+e(t.Confidence+' confidence · '+t.Grouping+' · '+t.Form.toLowerCase()+' form. Species unknown. '+(t.Boundary_flag?'Confirm ownership.':''))+'</p>'+
      '<p>'+e(t.High_returns+' high returns · '+t.EW_ft+' × '+t.NS_ft+' ft E–W / N–S · '+count(t.In_lot_sf)+' sf in lot.')+'</p>'+
      cap('Vegetation support by flight')+'<div class="t-years">'+history+'</div>'+
      '<p>'+e(t.E_ft+' E, '+t.N_ft+' N ft · '+t.Lat+'°, '+t.Lon+'°')+'</p>'+
      btns(sheet(t.N_ft>=0?'T05':'T06','Tag map'),action('table','tree-register.csv','All observations'),sheet('T07'))+'</details>';
    const dx=x(t),dy=y(t);
    const circle=mag?.size()||1;
    $('#tree-pick').innerHTML=path(geo.context.canopy[pick],'t-focus')+
      '<circle class="t-root" cx="'+dx+'" cy="'+dy+'" r="'+t.Root_proxy_ft+'"/>'+
      '<circle class="t-dot" cx="'+dx+'" cy="'+dy+'" r="4"/>'+
      '<g class="t-point" transform="translate('+dx+' '+dy+') scale('+Math.max(.4,1.35/circle)+')">'+
      '<path d="M0 -6L0 -23"/><rect x="-31" y="-50" width="62" height="27" rx="3"/><text x="0" y="-31">'+t.ID+'</text></g>';
    if(center)mag.center(dx,dy,4.2);else mag.refresh();
    const idx=matched.indexOf(pick);
    $('#tree-matches').textContent=(matched.length?(idx<0?'':(idx+1)+' of ')+matched.length+' matches':'No matches')+' · '+trees.length+' total';
    all('[data-treedirection]',root).forEach(el=>el.disabled=matched.length<=1&&idx>=0||!matched.length);
    $('[data-treelocate]',root).textContent=mag?.size()>2?'Fit lot':'Find on map';
    const inspect=$('.t-inspect [data-table]',root);inspect.dataset.seek=t.ID;
  }


  function filter(focus=false){
    const search=matcher($('#grove-query').value),mode=$('#grove-action').value;
    const level=$('#grove-height').value;
    const zone=+$('#grove-zone').value,parts=geo.variants[active].zones;
    const area=zone>=0?parts[zone]:null;
    $('#tree-zone').innerHTML=area?path(area[1],'t-workzone')+path(area[2],'t-cutzone'):'';
    const ids=[];
    const specific=!!($('#grove-query').value.trim()||mode!=='all'||level!=='all'||area);
    for(let i=0;i<trees.length;i++){
      const t=trees[i],k=val(active,i);
      const ok=(mode==='all'||mode==='touched'&&k>0||mode==='large'&&t.Major||mode==='edge'&&t.Boundary_flag||
        mode==='change'&&val(other,i)!==k||mode==='group'&&t.Grouping!=='Distinct'||mode==='weak'&&t.Form==='Unresolved'||
        mode==='3'&&k>=3||String(k)===mode)&&
        (level==='all'||level===t.Height_class_ft)&&(!area||route(active,i).some(([n])=>n===zone))&&
        search(slug([t.ID,t.Form,t.Grouping,t.Confidence,label(active,i)].join(' ')));
      if(ok)ids.push(i);
    }
    matched=ids;
    const selected=new Set(ids);
    for(const el of all('[data-peak]',root))el.classList.toggle('filtered',specific&&!selected.has(+el.dataset.peak));
    $('#tree-frame').classList.toggle('tree-filtering',specific);
    if(focus&&ids.length&&!selected.has(pick))pick=ids[0];
    all('[data-color]',root).forEach(el=>el.setAttribute('aria-pressed',String(mode===el.dataset.color)));
    $('[data-treeexport]',root).disabled=!ids.length;
    record.hidden=!ids.length;
    if(!ids.length)$('#tree-pick').innerHTML='';
    detail(focus&&ids.length===1);
    if(!ids.length)$('#tree-pick').innerHTML='';
    else if(focus&&ids.length>1)mag.zoom(1);
  }
  function clear(){
    $('#grove-query').value='';$('#grove-zone').value='-1';
    $('#grove-action').value=$('#grove-height').value='all';
  }
  function setVariant(k,v,show){
    active=k;other=v;
    $('#grove-left').value=other;$('#grove-right').value=active;
    const groups=geo.variants[active].zones.map(([name],i)=>[i,name]);
    groups.sort((x,y)=>x[1].localeCompare(y[1],undefined,{numeric:true}));
    $('#tree-zones').innerHTML=select('Affected area','grove-zone',[[-1,'All work areas'],...groups],-1);
    $('#grove-zone').onchange=()=>filter(true);
    clear();
    if(show)slide=0;
    aggregate();map();filter(false);
    if(show)mag.zoom(1);
  }
  function downloadTags(){
    const rows=matched.map(i=>{
      const t=trees[i],v=val(active,i);
      return [t.ID,active,heading(active),names[v],v,label(active,i)||'Outside',t.Form==='Unresolved'?'Check present crown':'',t.E_ft,t.N_ft,t.Lat,t.Lon,t.Height_ft,t.Spread_ft,t.EW_ft,t.NS_ft,t.In_lot_sf,t.Root_proxy_ft,t.Major,t.Form,t.Confidence,t.Grouping,t.Boundary_flag,t.Species,cost(t,v),v===2?cover(t):0,heading(other),other==='before'?'':names[val(other,i)],'','','','',''];
    });
    downloadRows([['ID','Variant','Plan','Action','Class','Work areas and impacts','Image hold','E_ft','N_ft','Latitude','Longitude','Height_ft','Spread_ft','EW_ft','NS_ft','In_lot_sf','Root_proxy_ft','Major','Form','Confidence','Grouping','Boundary flag','Species','Individual_work_USD','If hold clears USD gross','Compare','Other action','Field trunk ID','DBH in','Field species','Arborist instruction','ARC reference'],...rows],'Rancho-Lumbre-'+active+'-field-tags');
  }
  function hit(a,b){
    const radius=Math.max(9,803*19/stage.clientWidth);
    let closest=null,distance=Infinity;
    for(const i of matched){
      const [px,py]=places[i],d=Math.hypot(a-px,b-py);
      if(d<Math.max(radius,trees[i].Spread_ft*.66)&&d<distance){closest=i;distance=d}
    }
    if(closest!==null){pick=closest;detail(false)}
    else if(matched.length)mag.center(a,b,Math.min(6,mag.size()*2.1));
  }
  function show(){
    root.innerHTML='<div class="t-intro"><div>'+cap('Crown study   /   2019')+'<h4>Which trees change the route?</h4></div>'+
      btns(action('comparetrees','R0|V35|268','Shift the rig'),action('comparetrees','V35|D55|227','Set the pump'),action('comparetrees','V05|V03|284','Clip the corner'),action('comparetrees','V07|V05|0','Reroute the loop'),action('comparetrees','V03|V04|370','Place the court'),action('comparetrees','V35|V38|0','Add the loop to 55'))+'</div>'+
      '<div class="t-choose">'+select('Left  /  Reference','grove-left',[['before','Existing crowns'],...variants],other)+
      select('Right  /  Proposed','grove-right',variants,active)+'</div><div id="tree-counts"></div>'+
      '<div class="t-fields">'+bar('grove-query','Find a crown','T268, pump, power')+select('Action','grove-action',[['all','All candidates'],['0','Retain / protect'],['1','Work around'],['2','Hold / verify'],['3','Likely removal'],['4','Footprint only'],['touched','Any conflict or hold'],['large','Major crowns'],['change','Different on left'],['edge','Boundary checks'],['group','Group or tentative'],['weak','Weak image match']],'all')+
      select('Height, ft','grove-height',[['all','All heights'],['12–19','12–19'],['20–29','20–29'],['30–39','30–39'],['40+','40+']],'all')+'<div id="tree-zones"></div></div>'+
      '<div class="t-filter-state"><span id="tree-matches" aria-live="polite"></span>'+btns(action('treeclear','1','Clear filters'),action('treeexport','1','Export tags ↓'))+'</div>'+
      '<div class="t-body"><div class="t-photo">'+
      '<div class="t-tools"><span id="tree-date"></span><div>'+action('zoomtree','down','−')+action('zoomtree','fit','Fit')+action('zoomtree','up','+')+'</div></div>'+
      '<div id="tree-frame" tabindex="0" role="group" aria-label="Crown and work overlays with north at the top. Select a candidate, or use the search and navigation buttons.">'+
      '<div id="tree-stage"><img id="tree-imagery" alt="" draggable="false"><svg id="canopy-study" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 803 694" fill-rule="evenodd" aria-hidden="true"></svg></div>'+
      '<div class="t-north" aria-hidden="true">N<i></i></div><div id="tree-bar"></div></div>'+
      '<div class="t-slide"><input type="range" min="0" max="100" id="tree-split" aria-label="Slide across to compare crown and design overlays"><div>'+action('swipeto','100','Reference')+action('swipeto','0','Proposed')+'</div></div>'+
      '<div class="t-flights">'+btns(action('photo',0,'Plan'),...years.map(n=>action('photo',n,n)))+'<label><input type="checkbox" id="tree-show-lines" checked>Services</label></div>'+
      '<p class="fminor t-tip">Move the divider or tap either layout to fill the map. Select a crown to see its work areas. The dashed ring tests potential root contact. Crosses mark modeled removals. The dated photo stays fixed on both sides.</p></div>'+
      '<aside id="tree-record"></aside></div><div id="tree-total"></div>'+
      '<details class="t-key"><summary>Layers, quantities and field limitations</summary>'+
      '<p>North is up. The muted band follows the vegetation preserve. The rust edge is the assumed clearing limit. Teal dashes mark rig travel and hatched pads show work areas. D55 adds the temporary pump bay, the booster disconnect and the outdoor sprinkler axes to V35. R0 tests the direct drill approach. The two supplemental views use the same register IDs. Blue traces show water, violet is wastewater, burnt orange is power and gold is fuel. The field hatch marks the treatment area. Select an affected area to outline its work and clearance limits.</p>'+
      '<p>Each center uses its most severe conflict on the right. Counts and costs describe the entire selected layout. Filters narrow the tags you export. Individual costs exclude shared protection, survey, brush and restoration. A held crown contributes no cutting charge until approved.</p>'+
      '<p>Four 0.6 m USDA orthophotos check vegetation in each 2019 outline. Changes of season and registration can move edges. No measured stem position, species, trunk diameter or permit is implied. Root checks use an assumed radius. Test physically before excavation.</p>'+
      btns(sheet('W15'),action('table','tree-delivery.csv','Delivery changes'),sheet('T01'),sheet('T03'),sheet('T07'),sheet('T08'),action('table','tree-summary.csv','38 layout cases'),action('table','conflicts-by-work.csv','Conflicts'))+'</details>';
    $('[data-swipeto="100"]',root).id='tree-left';$('[data-swipeto="0"]',root).id='tree-right';
    const host=$('#tree-frame');
    stage=$('#tree-stage');record=$('#tree-record');
    mag=viewport(host,stage,...size,{max:9,hit,onmove:(m,v)=>{
      positionSwipe();
      const node=$('#tree-bar'),feet=m>=5?20:m>=2?50:100;
      node.style.width=(v.w*feet*m/803)+'px';node.textContent=feet+' ft';
      const el=$('.t-point',root);
      if(el)el.setAttribute('transform','translate('+x(trees[pick])+' '+y(trees[pick])+') scale('+Math.max(.32,Math.min(2.4,1100/Math.max(1,v.w*m)))+')');
      const button=$('[data-treelocate]',root);
      if(button)button.textContent=m>2?'Fit lot':'Find on map';
    }});
    root.onclick=evt=>{
      const node=evt.target.closest('button');if(!node)return;
      const d=node.dataset;
      if(d.treedirection&&matched.length){
        let q=matched.indexOf(pick);if(q<0)q=0;
        pick=matched[(q+matched.length+Number(d.treedirection))%matched.length];detail(mag.size()>1);
      }
      if(d.treelocate){
        if(mag.size()>2)mag.zoom(1);else mag.center(x(trees[pick]),y(trees[pick]),4.4);
        if(host.getBoundingClientRect().top<10)host.scrollIntoView({block:'center',behavior:'instant'});
      }
      if(d.treeclear){clear();filter();mag.zoom(1)}
      if(d.treeexport)downloadTags();
      if(d.color){$('#grove-action').value=$('#grove-action').value===d.color?'all':d.color;filter(true)}
      if(d.photo)underlay(+d.photo);
      if(d.zoomtree){
        if(d.zoomtree==='fit')mag.zoom(1);
        else if(d.zoomtree==='up'&&mag.size()===1)mag.center(x(trees[pick]),y(trees[pick]),2.2);
        else mag.increment(d.zoomtree==='up'?1.6:.625);
      }
      if(d.swipeto)swipe(+d.swipeto);
      if(d.comparetrees){
        const [left,right,num]=d.comparetrees.split('|');
        if(+num)pick=+num-1;
        slide=50;
        setVariant(right,left,false);
        if(+num)mag.center(x(trees[pick]),y(trees[pick]),3.6);
        else{mag.zoom(1);$('#grove-action').value='change';filter(true)}
      }
    };
    $('#tree-split').oninput=ev=>swipe(+ev.target.value);
    $('#tree-show-lines').onchange=ev=>host.classList.toggle('hide-services',!ev.target.checked);
    $('#grove-query').oninput=()=>filter(true);
    $('#grove-query').onkeydown=event=>{
      if(event.key==='Enter'&&matched.length){pick=matched[0];detail(true)}
    };
    for(const k of ['grove-action','grove-height'])$('#'+k).onchange=()=>filter(true);
    for(const k of ['grove-left','grove-right'])$('#'+k).onchange=()=>setVariant($('#grove-right').value,$('#grove-left').value,false);
    setVariant(active,other,false);underlay(year);
  }
  async function start(){
    if(startup){mag?.refresh();return startup}
    root.innerHTML='<div class="floading" role="status">Opening the canopy atlas…</div>';
    startup=(async()=>{
      try{
        geo=await json('geometry');
        show();
      }catch(err){
        console.error('Canopy study',err);startup=null;mag?.disconnect();fail(root,start);
      }
    })();return startup;
  }
  async function open(k,id){
    await start();if(!geo||!options[k])return;
    if(id){const i=trees.findIndex(t=>t.ID===id);if(i>=0)pick=i}
    setVariant(k,'before',true);
    if(id)detail(true);
  }
  return {start,select:open};
}
