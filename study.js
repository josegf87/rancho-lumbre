'use strict';
(()=>{
  const baseLink=location.origin+location.pathname+'#builder';
  // Migrate old bookmarks without passing their former key to the host or into new links.
  function studyLocation(){
    const query=new URLSearchParams(location.hash.slice(1));
    if(query.has('r')){
      query.delete('r');
      history.replaceState(null,'',baseLink+(query.size?'&'+query:''));
      query.set('builder','');
    }
    return query;
  }
  let params=studyLocation();
  const area=$('#report'),fast=$('#fast-track'),info=$('#edition-status');
  let book,selected,desk,move=false;
  const cache=new Map();
  const icon='<svg><use href="#arrow"/></svg>';
  async function unpack(id){
    const response=await fetch('library/'+id+'.bin?v=public',{referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error('File unavailable');
    return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  function notice(line,retry=false){
    info.replaceChildren(document.createTextNode(line));
    if(retry){
      const b=document.createElement('button');b.textContent='Try again';b.onclick=()=>location.reload();
      info.append(b);
    }
    info.hidden=false;
  }
  const blocks=new Map();
  function getPacket(n){
    if(!blocks.has(n)){
      const descriptor=book.packets[n];
      blocks.set(n,unpack(descriptor.id).then(bytes=>{
        if(bytes.byteLength!==descriptor.size)throw Error('Missing bytes');
        return new Uint8Array(bytes);
      }).catch(e=>{blocks.delete(n);throw e}));
    }
    return blocks.get(n);
  }
  async function readfile(name){
    const f=book.files[name];
    if(f.id)return unpack(f.id);
    if(name==='field'){
      const out=new Uint8Array(f.size);
      let cursor=0;
      for(let i=0;i<book.packets.length;i+=3){
        const next=await Promise.all(book.packets.slice(i,i+3).map((p,k)=>getPacket(i+k)));
        for(const arr of next){out.set(arr,cursor);cursor+=arr.byteLength}
      }
      if(cursor!==out.byteLength)throw Error('Unfinished package');
      return out.buffer;
    }
    const p=await getPacket(f.part);
    const data=p.subarray(f.at,f.at+f.packed);
    if(f.method===0)return data.slice().buffer;
    if(f.method!==8)throw Error('File encoding');
    // A ZIP member contains raw DEFLATE. Add a gzip wrapper to verify CRC and size in the browser.
    const trailer=new DataView(new ArrayBuffer(8));
    trailer.setUint32(0,f.crc,true);trailer.setUint32(4,f.size,true);
    const gzip=new Blob([new Uint8Array([31,139,8,0,0,0,0,0,0,255]),data,trailer.buffer]);
    return new Response(gzip.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  const asset=nm=>{
    if(!cache.has(nm)){
      const f=book.files[nm];
      cache.set(nm,readfile(nm).then(value=>{
        if(value.byteLength!==f.size)throw Error('Incomplete');
        return URL.createObjectURL(new Blob([value],{type:f.mime}));
      }).catch(e=>{cache.delete(nm);throw e}));
    }
    return cache.get(nm);
  };
  async function loadPic(img){
    const use=img.dataset.paper||img.dataset.plate,uri=img.dataset.static;
    if(!use&&!uri)return;
    const box=img.closest('.open-sheet');
    if(uri){img.src=uri;return}
    if(img.dataset.loaded===use)return;
    img.setAttribute('aria-busy','true');box?.classList.remove('bad-image');
    try{
      const next=await asset(use);
      if((img.dataset.paper||img.dataset.plate)===use){
        img.src=next;img.dataset.loaded=use;img.removeAttribute('aria-busy');
      }
    }catch{
      if((img.dataset.paper||img.dataset.plate)===use){
        img.removeAttribute('aria-busy');box?.classList.add('bad-image');
      }
    }
  }
  const previewImages='IntersectionObserver'in window?new IntersectionObserver(changes=>{
    for(const entry of changes)if(entry.isIntersecting){loadPic(entry.target);previewImages.unobserve(entry.target)}
  },{rootMargin:'450px'}):null;
  function hydrate(root){
    all('img[data-plate],img[data-static],img[data-paper]',root).forEach(img=>{
      if('IntersectionObserver'in window&&img.dataset.paper)previewImages.observe(img);else loadPic(img);
    });
  }
  function save(url,name){
    const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  }
  function flash(btn,message){
    if(btn._original===undefined)btn._original=btn.innerHTML;
    clearTimeout(btn._timer);btn.textContent=message;
    btn._timer=setTimeout(()=>btn.innerHTML=btn._original,2200);
  }
  async function copy(btn,value){
    try{
      await navigator.clipboard.writeText(value);flash(btn,'Copied');
    }catch{
      const tmp=document.createElement('textarea');tmp.value=value;tmp.readOnly=true;
      tmp.setAttribute('aria-label','Text to copy');tmp.className='manual-copy';
      btn.after(tmp);tmp.focus();tmp.select();tmp.setSelectionRange(0,value.length);
      let ok=false;try{ok=document.execCommand('copy')}catch{}
      if(ok){tmp.remove();flash(btn,'Copied')}else{flash(btn,'Select and copy below');tmp.onblur=()=>tmp.remove()}
    }
  }
  function jump(el,instant=false){
    el.scrollIntoView({block:'start',behavior:instant||reduce?'instant':'smooth'});
  }
  function route(name,scroll=true,initial=false){
    const k=book.chapters.findIndex(x=>x.id===name);
    if(k<0)return;
    selected=k;
    const current=book.chapters[k],panel=$('#chapter-'+name);
    all('.edition-panel',area).forEach(p=>p.hidden=p!==panel);
    all('[data-open-book]',area).forEach(b=>{
      if(b.dataset.openBook===name)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
    });
    $('#go-chapter').value=name;
    $('#mobile-chapter').textContent=two(k+1)+'  /  '+current.label;
    $('#report-step').style.width=(k+1)/book.chapters.length*100+'%';
    const before=book.chapters[k-1],after=book.chapters[k+1];
    $('.previous-page').innerHTML=before?'<button data-read="'+before.id+'">'+icon+before.label+'</button>':'<a href="#top">'+icon+'The tour</a>';
    $('.next-page').innerHTML=after?'<button data-read="'+after.id+'">Next · '+after.label+icon+'</button>':'<a href="#top">The tour'+icon+'</a>';
    hydrate(panel);
    desk?.route(name);
    if(!initial)appear($('.edition-title',panel));
    if(scroll){
      document.getElementById('report').scrollIntoView({block:'start',behavior:'instant'});
      $('.edition-title h2',panel).focus({preventScroll:true});
      if(!initial)history.replaceState(null,'',baseLink+'&page='+name);
    }
  }
  function render(){
    document.documentElement.classList.add('has-report');
    const panels=book.chapters.map((c,i)=>'<article class="edition-panel" id="chapter-'+c.id+'" hidden><div class="edition-title"><div><div class="cap">Builder study &nbsp; / &nbsp; '+two(i+1)+' &nbsp; &nbsp; '+c.label+'</div><h2 tabindex="-1">'+c.title+'</h2></div><p>'+c.lead+'</p></div><div class="edition-body">'+c.body+'</div></article>');
    const menuButtons=book.chapters.map(c=>'<button data-open-book="'+c.id+'">'+c.label+'</button>').join('');
    const menuOptions=book.chapters.map((c,i)=>'<option value="'+c.id+'">'+two(i+1)+' · '+c.label+'</option>').join('');
    fast.innerHTML='<div><span class="cap">Builder edition</span><span class="fast-location">'+book.chapters[0].lead.split('<br>')[0]+'</span></div><div class="fast-links"><button data-read="decision">The brief</button><button data-read="cost">Live budget</button><button data-read="records">Drawings '+icon+'</button></div>';
    area.innerHTML='<div class="book-bar"><div class="book-inner"><a href="#top" aria-label="Back to the tour" class="back-tour"><svg class="sun"><use href="#sun"/></svg><span>Tour</span></a><nav class="toc" aria-label="Report chapters">'+menuButtons+'</nav><label class="toc-small"><span id="mobile-chapter"></span><span>⌄</span><select id="go-chapter" aria-label="Builder report chapter">'+menuOptions+'</select></label><button class="copy-short" data-copy-share aria-label="Copy full builder link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 7H4.5Q3 7 3 8.5v11Q3 21 4.5 21h11q1.5 0 1.5-1.5V16M10 14 21 3m-8 0h8v8"/></svg><span>Share</span></button></div><i id="report-step"></i></div><div class="chapters">'+panels.join('')+'<div class="turn-page"><span class="previous-page"></span><span class="next-page"></span></div></div>';
    area.hidden=fast.hidden=false;
    $('#go-chapter').onchange=e=>route(e.target.value);
    $('#ledger').setAttribute('aria-label','Interactive construction estimate');
    $('.cost-lead').id='costsummary';
    all('table.matrix',area).forEach(table=>{
      const labels=all('thead th',table).map(h=>h.textContent);
      all('tbody tr',table).forEach(row=>all('td',row).forEach((td,i)=>td.dataset.label=labels[i+1]));
    });
    renderLand();renderTrials();renderAlignment();
    desk=fieldDesk({area,book,params,readfile,asset,save,copy,route,moveToNote,baseLink});
    window.ranchStudy={tour:book.tour,go:inspectScene,sheet:id=>desk.click({dataset:{plate:id}})};
    window.roomWalk?.connect(area);
    document.dispatchEvent(new Event('report-ready'));
    const terrain=document.createElement('script');terrain.src='terrain.js';
    terrain.onload=()=>window.initLandform(asset);
    terrain.onerror=()=>$('#grade-study').hidden=true;
    document.head.append(terrain);
    const open=params.get('page');
    const direct=book.chapters.some(c=>c.id===open);
    route(direct?open:'decision',params.has('builder'),true);
    document.addEventListener('click',async event=>{
      const b=event.target.closest('a,button');
      if(!b||event.button>0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      const d=b.dataset;
      if(d.cue){openFilm(Number(d.cue));return}
      if(d.fullFilm){openFilm(0,d.fullFilm);return}
      if(desk.click(b))return;
      if(b.matches('.open-sheet')){
        const img=$('img',b);
        if(!img.getAttribute('src')||b.classList.contains('bad-image')){loadPic(img);return}
        if(!img.hasAttribute('aria-busy'))enlarge(img.src,img.alt,img.alt,!!b.closest('.photo'));
      }else if(d.read||d.openBook)route(d.read||d.openBook);
      else if(d.copyShare!==undefined)copy(b,baseLink);
      else if(d.copyNote!==undefined)copy(b,$('.letter',b.closest('details')).innerText);
      else if(d.save){
        const f=book.files[d.save];
        b.disabled=true;const first=b.innerHTML;b.textContent='Preparing…';
        try{const url=await asset(d.save);b.innerHTML=first;save(url,f.name)}
        catch{b.innerHTML=first;flash(b,'Please retry')}
        finally{b.disabled=false}
      }else if(b.matches('a[href^="#"]')){
        const dest=b.getAttribute('href'),el=document.getElementById(dest.slice(1));
        if(!el)return;
        event.preventDefault();
        if(menu.open)menu.close();
        if(dest==='#report'){route(book.chapters[selected].id);return}
        if(!area.contains(el))history.replaceState(null,'',location.pathname+location.search+dest);
        jump(el,dest==='#top' || dest==='#costsummary');
      }
    });
  }
  function renderLand(){
    let routeName='running';
    const curtain=$('#curtain');
    function compareAerial(){
      const pc=Number(curtain.value);
      $('.air-frame').style.setProperty('--split',pc+'%');
      $('.air-frame i').hidden=pc===0||pc===100;
      curtain.setAttribute('aria-valuetext',pc+'% existing aerial, '+(100-pc)+'% design');
      all('[data-curtain]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.curtain)===pc)));
    }
    curtain.oninput=compareAerial;
    all('[data-curtain]').forEach(b=>b.onclick=()=>{curtain.value=b.dataset.curtain;compareAerial()});
    compareAerial();
    const input=$('#walk'),track=$('.walk-graph svg'),surface=$('#site-surface'),mark=$('#marker');
    const fmt=(n,units='')=>Number(n).toLocaleString('en-US',{maximumFractionDigits:1})+units;
    function trace(){
      const list=book.profiles[routeName],n=Number(input.value);
      const [station,ht,grade,x,y,design,clock]=list[n],pc=station/list.at(-1)[0];
      $('#watch-station').dataset.cue=clock;
      $('#watch-station span').textContent=stamp(clock)+' →';
      all('[data-snap]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.snap)===n)));
      mark.style.left=x+'%';mark.style.top=y+'%';
      $('#at-ft').textContent=fmt(Math.round(station),' ft');$('#at-el').textContent=fmt(ht,' ft');
      $('#at-grade').textContent=(grade>.05?'+':'')+fmt(grade,'%');
      $('#walk-note').textContent=design!==null?'Trial drive at this point · '+fmt(design,' ft')+' (dashed).':'Drag to follow the route. Ground and grade are approximate.';
      input.setAttribute('aria-valuetext',fmt(Math.round(station),' feet along the route')+', '+fmt(ht,' feet above datum')+', '+fmt(grade,' percent grade'));
      input.style.setProperty('--pc',pc*100+'%');
      const cursor=$('#profile-bar');cursor.setAttribute('x1',pc*420);cursor.setAttribute('x2',pc*420);
      const circle=$('#profile-dot');circle.setAttribute('cx',pc*420);circle.setAttribute('cy',yFor(ht));
    }
    let yFor;
    function plot(){
      const list=book.profiles[routeName],values=list.map(p=>p[1]),hi=Math.max(...values),lo=Math.min(...values);
      yFor=z=>108-(z-lo)*94/(hi-lo);
      const path=col=>list.map((p,i)=>(i?'L':'M')+(p[0]*420/list.at(-1)[0]).toFixed(2)+' '+yFor(p[col]).toFixed(2)).join(' ');
      track.innerHTML='<path stroke="none" fill="#d7dfca" d="'+path(1)+' L420 120 L0 120Z"/><path stroke="#304835" stroke-width="2.3" fill="none" d="'+path(1)+'"/>'+(routeName==='approach'?'<path stroke="#af4e26" stroke-width="2.5" stroke-dasharray="6 4" fill="none" d="'+path(5)+'"/>':'')+'<line id="profile-bar" y1="0" y2="120" stroke="#a65234" stroke-width="1.7"/><circle id="profile-dot" r="5.8" stroke="white" stroke-width="2" fill="#9d492d"/>';
      input.max=list.length-1;input.value=0;
      const marks=routeName==='running'?[[0,'Marker'],[394,'First drain'],[508,'Low point'],[760,'Climb'],[981,'Drive'],[1249,'High point'],[1409,'Finish']]:[[0,'Road'],[23,'Front line'],[74,'Preserve ends'],[98,'Trail crossing'],[245,'Apron'],[277,'Stop']];
      const buttons=marks.map(([s,title])=>{
        const btn=document.createElement('button');
        btn.textContent=title;
        btn.dataset.snap=list.reduce((n,row,i)=>Math.abs(row[0]-s)<Math.abs(list[n][0]-s)?i:n,0);
        btn.onclick=()=>{input.value=btn.dataset.snap;trace()};
        return btn;
      });
      $('.station-snaps').replaceChildren(...buttons);
      trace();
    }
    input.oninput=trace;
    function setAt(e){
      const bounds=track.getBoundingClientRect();
      input.value=Math.round(Math.min(1,Math.max(0,(e.clientX-bounds.left)/bounds.width))*Number(input.max));trace();
    }
    track.onpointerdown=e=>{track.setPointerCapture(e.pointerId);move=true;setAt(e)};
    track.onpointermove=e=>{if(move)setAt(e)};
    track.onpointerup=track.onlostpointercapture=track.onpointercancel=()=>{move=false};
    all('[data-walk]').forEach(b=>b.onclick=()=>{pressed('[data-walk]',b);routeName=b.dataset.walk;plot()});
    all('[data-layer]').forEach(b=>b.onclick=()=>{
      const id=b.dataset.layer;pressed('[data-layer]',b);
      all('[data-legend]').forEach(s=>s.hidden=s.dataset.legend!==id);
      surface.alt=b.textContent+' · Site study';surface.dataset.plate=id;
      loadPic(surface);appear($('#map-story'));
    });
    plot();
  }

  function renderTrials(){
    const {trials,parts,ref,band,sport}=book.siting;
    const pads=$('#test-pads'),hits=$('#test-hits'),bandCheck=$('#test-title'),extra=$('#clearance');
    const grade=$('#max-rise'),cover=$('#max-cover'),pool=$('#pool-pref');
    const padColors={casa:'#f7b64f',porch:'#eddbb9',casita:'#fff9dd',guest_porch:'#eddbb9',
      garage:'#fff9dd',apron:'#e2cdac',terrace:'#fff3db',pool:'#4cbdc0'};
    let mode='compare',option=2,active=0,short=[],points=[],lastPose,anim;
    const paths=parts.map(([k,d])=>{
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      for(const [key,val] of Object.entries({d,fill:padColors[k],stroke:'#26372b','stroke-width':1.72,'stroke-linejoin':'round'}))path.setAttribute(key,val);
      path.id='pad-'+k;return path;
    });
    pads.replaceChildren(...paths);
    $('#test-stripe').setAttribute('d',band);
    $('#test-court').setAttribute('d',sport);
    const number=n=>n.toLocaleString('en-US');
    function place(target,animate=true){
      cancelAnimationFrame(anim);
      const origin=lastPose||target;
      const turn=((target[2]-origin[2]+540)%360)-180;
      const start=performance.now();
      pads.setAttribute('display','inline');
      function draw(t){
        const u=reduce||!animate||origin===target?1:Math.min(1,(t-start)/670);
        const s=u*u*(3-2*u);
        const [x,y]=origin.slice(0,2).map((n,i)=>n+(target[i]-n)*s);
        const deg=origin[2]+turn*s;
        pads.setAttribute('transform','translate('+x+' '+y+') rotate('+deg+')');
        lastPose=[x,y,deg];
        if(u<1)anim=requestAnimationFrame(draw);
        else $('#test-clash').setAttribute('opacity','1');
      }
      $('#test-clash').setAttribute('opacity','0');
      draw(start);
    }
    const explanation=[
      ['The western opening','The main house fits. About 41 sf of garage crosses the mapped edge, with another 1,415 sf in the assumed preserve. The house also takes the court site.'],
      ['The eastern slope','This is the flattest of the three house sites. Almost the entire footprint reads as possible brush or trees in the infrared screen.'],
      ['The center clearing','My choice. The house stays in the opening and the pool follows the natural fall to the northeast. The western clearing stays free for tennis.'],
      ['31 feet south','At the original 20 ft test band the apron clears by just 2 ft. Recheck the full compound against the wider title screen on L04–06.'],
      ['34 feet south','Three more feet gain room at the apron. The later 30 ft title test still needs a survey. Recheck the guest connection, western field and delivery route on L04–06.']
    ];
    function compare(){
      const key=option===3&&extra.checked?4:option;
      const item=ref[key],e=explanation[key];
      $('#trial-verdict').textContent=e[0];$('#trial-note').textContent=e[1];
      $('#trial-cover').textContent=item.house_woody_pct.toFixed(1)+'%';
      $('#trial-fall').textContent=item.relief_ft.toFixed(2)+' ft';
      $('#trial-drop').textContent=item.drop_ft.toFixed(2)+' ft';
      $('#test-alt').hidden=option!==3;
      $('#test-clash').setAttribute('d',bandCheck.checked?item.footprint:'');
      hits.setAttribute('d','');
      place([item.anchor_X_ft,item.anchor_Y_ft,item.ridge_ccw_from_east_deg]);
      $('#test-warning').textContent=!bandCheck.checked?'The former division and any remaining easement require a recorded plat.':
        (item.area_hit?number(item.area_hit)+' sf would overlap the orange test strip.':'Closest pad edge clears the strip by '+item.gap.toFixed(1)+' ft.')+' The strip is hypothetical.';
      $('#test-ink').setAttribute('aria-label',e[0]+'. '+e[1]);
    }
    function viewTrial(){
      const matched=short.length;
      $('#option-counter').textContent=matched?'Layout '+number(active+1)+' of '+number(matched):'No layouts';
      for(const id of ['#previous-option','#next-option'])$(id).disabled=matched<2;
      let info='Adjust a limit to see which layouts return.';
      if(matched){
        const [x,y,angle,veg,fall,drop]=short[active];
        place([x,y,angle],false);
        info=veg.toFixed(1)+'% cover · '+fall.toFixed(2)+' ft of relief · '+drop.toFixed(2)+' ft to pool. Porch bearing '+String((180-angle+360)%360).padStart(3,'0')+'°.';
      }else{cancelAnimationFrame(anim);pads.setAttribute('display','none')}
      $('#test-item').textContent=info;
      $('#test-ink').setAttribute('aria-label',$('#trial-num').textContent+' '+info);
    }
    function filter(){
      const maxCover=Number(cover.value),maxGrade=Number(grade.value);
      $('#test-clash').setAttribute('d','');
      $('#rise-out').textContent=maxGrade+' ft';$('#cover-out').textContent=maxCover+'%';
      const candidates=trials.filter(([, , ,v,h,d])=>v<=maxCover&&h<=maxGrade&&(!pool.checked||d>=2&&d<=5));
      short=candidates.filter(row=>!bandCheck.checked||!row[6]).sort((a,b)=>a[3]-b[3]||a[4]-b[4]);
      const coords=new Map(short.map(([x,y])=>[x+','+y,[x,y]]));
      points=Array.from(coords.values());
      function amount(n,label){return number(n)+' '+label+(n===1?'':'s')}
      $('#trial-num').textContent=amount(short.length,'fit')+' at '+amount(points.length,'point');
      hits.setAttribute('d',points.map(([x,y])=>'M'+(x-5.5)+' '+y+'a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0').join(' '));
      $('#test-warning').textContent=(bandCheck.checked?amount(candidates.length-short.length,'placement')+' removed by a hypothetical strip. ':'')+
       '7,205 layouts cleared the edge screen. Results start with the least estimated cover. No service or road test is included.';
      active=0;viewTrial();
    }
    function display(){
      const compareMode=mode==='compare';
      $('#compare-panel').hidden=!compareMode;$('#filter-panel').hidden=compareMode;
      $('#court-legend').hidden=!compareMode;$('#dot-legend').hidden=compareMode;
      $('#test-ink').classList.toggle('selectable',!compareMode);
      $('#test-court').setAttribute('display',compareMode?'inline':'none');
      $('#test-band').setAttribute('display',bandCheck.checked?'inline':'none');
      if(compareMode)compare();else filter();
    }
    $('#test-ink').addEventListener('click',e=>{
      if(mode!=='filter'||!short.length)return;
      const c=e.currentTarget.getBoundingClientRect(),x=(e.clientX-c.left)*803/c.width-418,y=348-(e.clientY-c.top)*694/c.height;
      let best=Infinity,idx=0;
      short.forEach((row,j)=>{const d=(row[0]-x)**2+(row[1]-y)**2;if(d<best){idx=j;best=d}});
      active=idx;viewTrial();
    });
    all('[data-trial]').forEach(b=>b.onclick=()=>{
      mode=b.dataset.trial;pressed('[data-trial]',b);display();
    });
    all('[data-test-site]').forEach(b=>{
      b.setAttribute('aria-pressed',String(Number(b.dataset.testSite)===option));
      b.onclick=()=>{option=Number(b.dataset.testSite);pressed('[data-test-site]',b);
        if(option===3){bandCheck.checked=true;extra.checked=false}
        display();
      };
    });
    $('#reset-limits').onclick=()=>{cover.value=10;grade.value=4;pool.checked=true;bandCheck.checked=false;display()};
    $('#previous-option').onclick=()=>{active=wrap(active-1,short.length);viewTrial()};
    $('#next-option').onclick=()=>{active=wrap(active+1,short.length);viewTrial()};
    for(const el of [cover,grade,pool,bandCheck,extra])el.oninput=display;
    display();
  }


  function renderAlignment(){
    // Compare every scored pose with the same path. Project local feet onto a north-up detail.
    const {cases,chosen,walk,main}=book.door,selected=cases[chosen],weight=$('#terrain-weight'),ink=$('#align-ink');
    const offset=(row,[u,v])=>{
      const a=row[2]*Math.PI/180;
      return [row[0]+u*Math.cos(a)-v*Math.sin(a),row[1]+u*Math.sin(a)+v*Math.cos(a)];
    };
    const origin=offset(selected,walk[0]),zoom=18.5;
    function project(row,local){
      const [x,y]=offset(row,local);
      return [249+(x-origin[0])*zoom,188-(y-origin[1])*zoom];
    }
    const point=p=>p.map(x=>x.toFixed(2)).join(' ');
    const path=(row,poly)=>'M'+poly.map(p=>point(project(row,p))).join('L');
    const center=project(selected,walk[0]),fixed=path(selected,walk);
    const arc=[...Array(33)].map((_,i)=>[-3-6*Math.cos(i*Math.PI/64),17-6*Math.sin(i*Math.PI/64)]);
    const green='#1a493e',rust='#af4b27';
    const shape=(row,primary)=>{
      const color=primary?green:rust;
      return '<g fill="none" stroke="'+color+'" stroke-linejoin="round" stroke-width="'+(primary?5:3)+'"'+(primary?'':' stroke-dasharray="9 6"')+'>'+
        '<path d="'+path(row,[[-32,17],[-9,17]])+path(row,[[-3,17],[0,17],[0,19],[32,19]])+'"/>'+
        '<path stroke-width="'+(primary?3.5:2)+'" d="'+path(row,[[-3,17],[-3,11]])+'"/><path stroke-width="1.2" d="'+path(row,arc)+'"/>'+
        '<path stroke-width="2" stroke-dasharray="4 4" d="'+path(row,[[-9,17],[-3,17]])+'"/></g>';
    };
    const mark=(p,color)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" stroke="#fffbed" stroke-width="2.5" fill="'+color+'" r="7.7"/>';
    function redraw(){
      const w=Number(weight.value),score=r=>(r[3]+r[4]*w+r[5])/1e7;
      const best=cases.reduce((a,b)=>score(a)<=score(b)?a:b),total=score(selected),low=score(best);
      const rank=1+cases.reduce((count,c)=>count+Number(score(c)<total),0);
      const b=project(best,walk[0]),feet=Math.hypot(b[0]-center[0],b[1]-center[1])/zoom;
      $('#weight-out').value=w.toFixed(2)+'×';
      all('[data-weight]').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.weight)===w)));
      const sign=n=>String(n).replace('-','−');
      $('#align-pos').textContent=sign(best[0])+', '+sign(best[1]);
      $('#align-deg').textContent=best[2]+'°';
      $('#align-best').textContent=low.toFixed(4);
      $('#align-score').textContent=total.toFixed(4);
      $('#align-rank').textContent=rank;
      $('#align-result').textContent='The chosen plan scores '+((total/low-1)*100).toFixed(2)+'% above the minimum. The lowest-scoring plan puts the door center '+feet.toFixed(2)+' ft from the end of the walk.';
      ink.innerHTML='<defs><pattern id="footgrid" patternUnits="userSpaceOnUse" x="249" y="188" width="18.5" height="18.5"><path d="M18.5 0H0V18.5" fill="none" stroke="#869687" opacity=".43" stroke-width="1"/></pattern></defs>'+
        '<rect width="490" height="396" fill="#e6e6d8"/><path d="'+path(selected,main)+'Z" fill="#f9f8ee"/><rect width="490" height="396" fill="url(#footgrid)"/>'+
        '<path d="'+fixed+'" stroke="#cdb182" stroke-width="111" fill="none"/><path d="'+fixed+'" stroke="#e4d3ad" stroke-width="108" fill="none"/>'+
        '<path d="'+fixed+'" stroke="#725829" fill="none" stroke-width="1.6" stroke-dasharray="7 5"/>'+
        shape(best,false)+shape(selected,true)+
        '<path stroke="#183427" stroke-width="2" d="M'+point(center)+'L'+point(b)+'"/>'+mark(b,rust)+mark(center,green)+
        '<g font-family="Manrope, sans-serif" font-weight="700" font-size="17" fill="'+green+'">'+
        '<path fill="'+green+'" d="M451 18l9 24-9-4-9 4z"/><text x="451" y="62" text-anchor="middle">N</text>'+
        '<rect x="12" y="10" width="157" height="35" fill="#fffdf2"/><text x="24" y="33" font-size="16" letter-spacing="1.6">ENTRY DETAIL</text>'+
        '<rect x="354" y="319" width="124" height="59" fill="#fffdf2"/><path d="M368 358v8h92.5v-8" fill="none" stroke-width="2" stroke="'+green+'"/><text x="414" y="350" text-anchor="middle">5 ft</text>'+
        '<rect x="17" y="329" width="134" height="46" rx="2" fill="'+green+'"/><text x="84" y="359" text-anchor="middle" font-size="22" fill="#fff7e3">'+feet.toFixed(2)+' ft</text></g>';
      ink.setAttribute('aria-label','North-up plan. Door center offset from the walk is '+feet.toFixed(2)+' feet for the best score and zero for the chosen plan.');
    }
    weight.oninput=redraw;
    all('[data-weight]').forEach(b=>b.onclick=()=>{weight.value=b.dataset.weight;redraw()});
    redraw();
  }

  function moveToNote(el){
    if(!el)return;
    if(el.matches('details'))el.open=true;
    for(let panel=el.closest('details');panel;panel=panel.parentElement.closest('details'))panel.open=true;
    el.classList.add('note-target');
    el.setAttribute('tabindex','-1');
    el.focus({preventScroll:true});
    jump(el,true);
    if(!reduce)el.animate([{opacity:.45},{opacity:1}],{duration:500});
  }

  function inspectScene(stop,at){
    const item=book.tour[stop.id];
    if(!item)return;
    route(item.page);
    if(stop.id==='firstpass'||stop.id==='waterlight')$('[data-trial="filter"]').click();
    if(stop.id==='west')$('[data-trial="compare"]').click();
    if(stop.id==='road'||stop.id==='lap'){
      $('[data-layer="master"]').click();
      const key=stop.id==='road'?'approach':'running';
      $('[data-walk="'+key+'"]').click();
      const points=book.profiles[key];
      $('#walk').value=points.reduce((a,row,i)=>Math.abs(row[6]-at)<Math.abs(points[a][6]-at)?i:a,0);
      $('#walk').oninput();
    }
    moveToNote(document.getElementById(item.id));
  }

  function prepare(src){
    return new Promise((ok,fail)=>{const tag=document.createElement('script');tag.src=src+'.js';tag.onload=ok;tag.onerror=fail;document.head.append(tag)});
  }
  let loading=false;
  async function openStudy(){
    params=studyLocation();
    if(!params.has('builder')||loading)return;
    if(book){
      if(params.has('sheet')){location.reload();return}
      route(params.get('page')||'decision',true,true);
      return;
    }
    if(!('DecompressionStream' in window)){
      notice('Open the builder study in a current browser.');jump(info,true);return;
    }
    loading=true;
    const slow=setTimeout(()=>{notice('Opening the builder study…');jump(info,true)},490);
    try{
      const [serial]=await Promise.all([unpack('edition'),...['field-math','field-ui','field-cost','field-trees'].map(prepare)]);
      book=JSON.parse(new TextDecoder().decode(serial));
      info.hidden=true;
      render();
    }catch(err){
      console.error('Builder study failed to load',err);
      notice('The study could not load. Check your connection and try again.',true);
      jump(info,true);
    }finally{clearTimeout(slow);loading=false}
  }
  window.addEventListener('hashchange',openStudy);
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href^="#builder"]');
    if(!link||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    if(link.hash===location.hash){event.preventDefault();openStudy()}
  });
  openStudy();
})();
