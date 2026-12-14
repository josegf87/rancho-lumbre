'use strict';
// Public field viewer for project records, quantities, drawings and prices.
function fieldDesk(ctx){
  const {area,book,asset,readfile,save,route,copy,moveToNote}=ctx;
  const escape=v=>String(v??'').replace(/[<>&"']/g,ch=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[ch]));
  const amount=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
  const exact=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
  const USD=(v,full=false)=>(full?exact:amount).format(v/100).replace('-','−');
  const count=v=>Number(v).toLocaleString('en-US',{maximumFractionDigits:3});
  const date=(iso,year=true)=>new Date(iso).toLocaleDateString('en-US',{month:'short',day:'numeric',year:year?'numeric':undefined,timeZone:'UTC'});
  const sheets=new Map(book.sheets.map(s=>[s.id,s]));
  const evidence=new Map(book.sources.map(r=>[r.Key,r]));
  const bidNames=new Map(book.bids.items.map(t=>[t.no,t]));
  const records=Object.entries(book.files).filter(([k,f])=>/\.(csv|geojson)$/i.test(f.name));
  const cap=v=>'<span class="fk">'+escape(v)+'</span>';
  const action=(a,id,label,c='')=>'<button type="button" class="fld-btn '+c+'" data-'+a+'="'+escape(id)+'">'+escape(label)+'</button>';
  const sheet=(id,txt='')=>sheets.has(id)?action('plate',id,id+(txt?'   '+txt:'')):'';
  const dataset=(id,txt)=>book.files[id]?action('table',id,txt||id):'';
  const btns=(...l)=>'<div class="fld-actions">'+l.join('')+'</div>';
  const labels=(name,text)=>!text?'':'<div class="fld-note">'+cap(name)+'<p>'+escape(text)+'</p></div>';
  const select=(label,id,list,value,cls='')=>'<label class="flabel '+cls+'">'+escape(label)+'<select id="'+id+'">'+list.map(([v,t])=>'<option value="'+escape(v)+'"'+(String(v)===String(value)?' selected':'')+'>'+escape(t)+'</option>').join('')+'</select></label>';
  const bar=(id,label,placeholder)=>'<label class="flabel fquery">'+escape(label)+'<input id="'+id+'" type="search" autocomplete="off" spellcheck="false" placeholder="'+escape(placeholder)+'"></label>';
  const slug=t=>String(t).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{Letter}\d.]+/gu,' ').trim();
  const matcher=value=>{const parts=slug(value).split(' ').filter(Boolean);return s=>parts.every(v=>s.includes(v))};
  const unique=v=>Array.from(new Set(v));
  const listSheet=s=>unique(String(s??'').match(/\b[A-Z]\d\d\b/g)||[]).filter(x=>sheets.has(x));
  const listTrades=s=>unique(String(s??'').match(/\b\d\d\.\d\d\b/g)||[]).filter(x=>bidNames.has(x));
  const sources=keys=>'<div class="fld-sources">'+unique(typeof keys==='string'?keys.split(' '):keys).map(k=>evidence.get(k)).filter(Boolean).map(s=>'<a href="'+escape(s.Source)+'" target="_blank" rel="noreferrer noopener" title="'+escape(s.Use)+'">'+escape(s.Title)+' ↗</a>').join('')+'</div>';
  const relations=new Map();
  for(const s of book.sheets){
    for(const k of unique([s.link,...(s.refs.match(/[A-Za-z0-9._-]+\.csv\b/g)||[])])){
      if(!book.files[k])continue;
      if(!relations.has(k))relations.set(k,[]);
      relations.get(k).push(s.id);
    }
  }
  const utf=new TextDecoder();
  const json=async k=>JSON.parse(utf.decode(await readfile(k)));
  const downloadRows=(data,name)=>{
    const encode=v=>'"'+String(v??'').replaceAll('"','""')+'"';
    const str=data.map(r=>r.map(encode).join(',')).join('\r\n');
    const link=URL.createObjectURL(new Blob(['\ufeff'+str],{type:'text/csv;charset=utf-8;'}));
    save(link,name+'.csv');setTimeout(()=>URL.revokeObjectURL(link),60000);
  };
  function parse(raw){
    const rows=[];let row=[],field='',quoted=false;
    for(let i=0;i<raw.length;i++){
      const c=raw[i];
      if(c==='"'){
        if(quoted&&raw[i+1]==='"'){field+='"';i++}else quoted=!quoted;
      }else if(!quoted&&c===','){row.push(field);field=''}
      else if(!quoted&&(c==='\n'||c==='\r')){
        if(c==='\r'&&raw[i+1]==='\n')i++;
        if(row.length||field){row.push(field);rows.push(row)}
        row=[];field='';
      }else field+=c;
    }
    if(row.length||field){row.push(field);rows.push(row)}
    return rows;
  }
  function td(v){
    if(/^https:\/\//.test(v))return '<a target="_blank" rel="noreferrer noopener" href="'+escape(v)+'">Source ↗</a>';
    if(v.length>320)return '<details><summary>'+escape(v.slice(0,85))+'…</summary>'+escape(v)+'</details>';
    return escape(v);
  }
  // Dialog navigation preserves the previous page, filter and scroll position without touching the link fragment.
  const dialog=document.createElement('dialog');
  dialog.id='field-view';dialog.setAttribute('aria-labelledby','field-title');document.body.append(dialog);
  const stack=[];let current=null,generation=0,tear=null;
  dialog.addEventListener('close',()=>{if(dialog.open)return;generation++;tear?.();tear=null;stack.length=0;current=null;dialog.replaceChildren()});
  function leave(){if(dialog.open)dialog.close()}
  function panel(kind,id,title,caption,content,commands='',restore=false){
    if(current&&dialog.open&&!restore)stack.push(current);
    if(!dialog.open){current=null;stack.length=0}
    tear?.();tear=null;
    current={kind,id,open:null};
    const code=++generation;
    dialog.className='field-'+kind;
    dialog.innerHTML='<header class="fhead">'+(stack.length?'<button data-f-back aria-label="Return to previous view">← <span>Back</span></button>':'')+
      '<div>'+cap(caption)+'<h2 id="field-title">'+escape(title)+'</h2></div><div class="fcommands">'+commands+'</div><button class="fclose" data-f-close aria-label="Close panel">×</button></header><div class="fpanel">'+content+'</div>';
    if(!dialog.open)dialog.showModal();
    $('[data-f-close]',dialog).onclick=leave;
    const prev=$('[data-f-back]',dialog);
    if(prev)prev.onclick=()=>{const last=stack.pop();last?.open?.(true)};
    $('[data-f-close]',dialog).focus({preventScroll:true});
    return ()=>code===generation;
  }
  const loading='<div class="floading" role="status">Opening from the field set…</div>';
  function fail(box,retry){
    box.innerHTML='<div class="floading"><p>This part of the field set did not load.</p><button type="button" class="fld-btn">Try again</button></div>';
    $('button',box).onclick=retry;
  }
  function detailRecord(id,cols,selected,at,back=false){
    const f=book.files[id],line=selected[at],index=cols.findIndex(k=>/^(ID|Hold|Trade|No|Tree|Tag|Code|Case|Ref|Variant|Station)$/i.test(k));
    const title=(index>=0&&line[index]?cols[index]+' '+line[index]:'Row '+(at+1))+'   ·   '+f.name;
    const allLinks=new Set(),allGates=new Set(),allItems=new Set(),targets=[];
    const values=cols.map((key,i)=>{
      const v=line[i]??'';
      if(/^(sheet|plate|drawing|ref|source|art|map|index|sheets)/i.test(key))for(const k of listSheet(v))allLinks.add(k);
      if(/^(bid|trade|budget|estimate|ref|line|no|allocation)/i.test(key))for(const k of listTrades(v))allItems.add(k);
      if(/^(id|hold|gate|signoff|approval|inspect)/i.test(key)&&/^[GI]\d\d$/.test(v)&&(book.gates.some(t=>t.ID===v)||book.checks.some(t=>t.Hold===v)))allGates.add(v);
      if(/^(id|tree|tag)$/i.test(key)&&/^T\d\d\d$/.test(v))targets.push(v);
      return '<div><dt>'+escape(key.replaceAll('_',' '))+'</dt><dd>'+(v?td(v):'<span>—</span>')+'</dd></div>';
    }).join('');
    const variant=line[cols.indexOf('Variant')];
    const actionRow=btns(...Array.from(allLinks,s=>sheet(s)),...Array.from(allGates,g=>action('inspect',g,'Inspect '+g)),...Array.from(allItems,t=>action('bid',t,t+'  '+bidNames.get(t).item)),
      ...targets.map(t=>'<button class="fld-btn" data-target="'+t+'" data-trees="'+(book.trees.options[variant]?variant:'V03')+'">'+t+' on map ↗</button>'));
    panel('record',id,title,'Matching row   /   '+count(at+1)+' of '+count(selected.length),
      '<div class="fr-nav">'+action('prevrow',-1,'‹ Previous')+action('go-columns',1,'All columns')+action('nextrow',1,'Next ›')+'</div>'+
      '<div class="fr-scroll">'+actionRow+'<dl class="fr-values">'+values+'</dl></div>',action('save',id,'Table ↓'),back);
    current.open=r=>detailRecord(id,cols,selected,at,r);
    const page=delta=>detailRecord(id,cols,selected,at+delta,true);
    $('[data-prevrow]').disabled=at===0;$('[data-nextrow]').disabled=at===selected.length-1;
    $('[data-prevrow]').onclick=()=>page(-1);$('[data-nextrow]').onclick=()=>page(1);
    $('[data-go-columns]').onclick=()=>{$('[data-f-back]').click()};
  }
  function table(id,state={},back=false){
    const f=book.files[id];if(!f)return;
    const host=panel('table',id,f.name,'Field data',loading,action('save',id,'Download ↓'),back);
    current.open=(restore)=>table(id,state,restore);
    const box=$('.fpanel',dialog);
    readfile(id).then(packet=>{
      if(!host())return;
      let cols,rows;
      if(f.name.endsWith('.geojson')){
        const gis=JSON.parse(utf.decode(packet));
        const names=unique(gis.features.flatMap(x=>Object.keys(x.properties||{})));
        cols=['Geometry',...names];rows=gis.features.map(x=>[x.geometry?.type,...names.map(k=>String(x.properties?.[k]??''))]);
      }else{
        const data=parse(utf.decode(packet));cols=data.shift()||[];rows=data;
      }
      const prev=state.query||'';
      box.innerHTML='<div class="ftable-head">'+bar('field-query','Filter rows','Any value or ID')+select('Look in','field-column',[[-1,'All columns'],...cols.map((n,i)=>[i,n])],state.col??-1)+
       '<div class="ftop-actions"><b id="field-count"></b><div>'+action('fstep','-1','Previous')+action('fstep','1','Next')+'</div></div></div>'+
       '<div class="ftable-scroll" tabindex="0" aria-label="Data, scroll for more columns"><table><thead><tr>'+cols.map((n,i)=>'<th scope="col"><button data-fsort="'+i+'">'+escape(n.replaceAll('_',' '))+'<span></span></button></th>').join('')+'</tr></thead><tbody></tbody></table></div>'+
       '<div class="ftable-foot">'+btns(action('save',id,'Original file ↓'),action('fsave','rows','Export selection ↓'),...(relations.get(id)||[]).map(k=>sheet(k)))+'<span>Open the first cell for a full record. Select a heading to sort.</span></div>';
      const size=50,input=$('#field-query'),selector=$('#field-column'),sc=$('.ftable-scroll');
      input.value=prev;let selected=[],page=state.page||0;
      const index=rows.map(row=>slug(row.join(' ')));
      const fmt=new Intl.Collator('en',{sensitivity:'base',numeric:true});
      function paint(){
        const n=selected.length;
        page=Math.max(0,Math.min(page,Math.ceil(n/size)-1));
        const begin=page*size,last=Math.min(n,begin+size);
        state.page=page;
        $('#field-count').textContent=n?count(begin+1)+'–'+count(last)+' of '+count(n):'No matching rows';
        $('.ftable-scroll tbody',box).innerHTML=selected.slice(begin,last).map((row,a)=>'<tr>'+row.map((v,j)=>'<td>'+(j?td(v):'<button class="fr-open" data-openrow="'+a+'" title="See all fields">'+escape(v||'–')+' ↗</button>')+'</td>').join('')+'</tr>').join('');
        $('[data-fstep="-1"]').disabled=page===0;$('[data-fstep="1"]').disabled=last>=n;
        sc.scrollTop=0;
        all('[data-openrow]',sc).forEach(btn=>btn.onclick=()=>{
          state.scroll=[sc.scrollTop,sc.scrollLeft];
          detailRecord(id,cols,selected,begin+Number(btn.dataset.openrow));
        });
        all('[data-fsort]',box).forEach(b=>$('span',b).textContent=Number(b.dataset.fsort)===state.sort?(state.sign===1?' ↑':' ↓'):'');
      }
      function filter(first=false){
        if(!first)page=0;
        state.query=input.value;state.col=Number(selector.value);
        const good=matcher(input.value);
        selected=rows.filter((r,j)=>good(state.col===-1?index[j]:slug(r[state.col])));
        if(state.sort!==undefined){
          const k=state.sort,m=state.sign;
          selected.sort((a,b)=>m*(!isNaN(parseFloat(a[k]))&&!isNaN(parseFloat(b[k]))&&isFinite(a[k])&&isFinite(b[k])?Number(a[k])-Number(b[k]):fmt.compare(a[k],b[k])));
        }
        paint();
      }
      input.oninput=selector.onchange=()=>filter();
      all('[data-fstep]',box).forEach(b=>b.onclick=()=>{page+=Number(b.dataset.fstep);paint()});
      all('[data-fsort]',box).forEach(b=>b.onclick=()=>{const k=+b.dataset.fsort;state.sign=state.sort===k?-state.sign:1;state.sort=k;filter()});
      $('[data-fsave]',box).onclick=()=>downloadRows([cols,...selected],f.name.replace(/\.[^.]+$/,'')+'-selection');
      filter(true);
      if(state.scroll){sc.scrollTop=state.scroll[0];sc.scrollLeft=state.scroll[1]}
    }).catch(()=>{if(host())fail(box,()=>table(id,state,true))});
  }


  function viewport(root,stage,w,h,options={}){
    const points=new Map();
    let dx=0,dy=0,mag=1,dist=0,lastX=0,lastY=0,tapped=false,box={w:0,h:0};
    const bound=(v,min,max)=>Math.min(max,Math.max(min,v));
    const pos=(x,y)=>{const r=root.getBoundingClientRect();return [x-r.left-r.width/2,y-r.top-r.height/2]};
    function refresh(){
      const aw=root.clientWidth,ah=root.clientHeight;
      const ratio=Math.min(aw/w,ah/h);
      box={w:w*ratio,h:h*ratio,aw,ah};
      const ex=Math.max(0,(box.w*mag-aw)/2),ey=Math.max(0,(box.h*mag-ah)/2);
      dx=bound(dx,-ex,ex);dy=bound(dy,-ey,ey);
      stage.style.width=box.w*mag+'px';stage.style.height=box.h*mag+'px';
      stage.style.transform='translate3d('+((aw-box.w*mag)/2+dx)+'px,'+((ah-box.h*mag)/2+dy)+'px,0)';
      root.classList.toggle('magnified',mag>1);
      options.onmove?.(mag,box);
    }
    function zoom(m,x=0,y=0){
      const v=bound(m,1,options.max||9);
      dx=x-(x-dx)*v/mag;dy=y-(y-dy)*v/mag;
      mag=v;refresh();
    }
    function center(x,y,m=mag){
      mag=bound(m,1,options.max||9);
      dx=box.w*mag*(.5-x/w);dy=box.h*mag*(.5-y/h);refresh();
    }
    const metric=()=>{
      const [[x,y],[a,b]=[x,y]]=Array.from(points.values());
      return [(x+a)/2,(y+b)/2,Math.hypot(x-a,y-b)];
    };
    const reset=()=>{if(points.size)[lastX,lastY,dist]=metric()};
    root.onpointerdown=e=>{
      if(e.button>0||e.target.closest('button,a'))return;
      if(!points.size)tapped=true;
      if(points.size)tapped=false;
      points.set(e.pointerId,pos(e.clientX,e.clientY));reset();
      if(mag>1||points.size>1||options.modal)root.setPointerCapture(e.pointerId);
    };
    root.onpointermove=e=>{
      if(!points.has(e.pointerId))return;
      points.set(e.pointerId,pos(e.clientX,e.clientY));
      const [a,b,d]=metric();
      if(tapped&&Math.hypot(a-lastX,b-lastY)<5)return;
      tapped=false;dx+=a-lastX;dy+=b-lastY;
      if(points.size===2&&dist>0)zoom(mag*d/dist,a,b);else refresh();
      lastX=a;lastY=b;dist=d;
    };
    root.onpointerup=e=>{
      if(!points.delete(e.pointerId))return;
      reset();
      if(tapped&&!points.size){
        const [x,y]=pos(e.clientX,e.clientY);
        const loc=[w*(.5+(x-dx)/(box.w*mag)),h*(.5+(y-dy)/(box.h*mag))];
        if(options.hit)options.hit(...loc,e);
        else if(loc[0]>=0&&loc[0]<=w&&loc[1]>=0&&loc[1]<=h){
          if(mag<=1)center(loc[0],loc[1],Math.max(1.8,1810/box.w));
          else zoom(1);
        }
      }
    };
    root.onpointercancel=root.onlostpointercapture=e=>{points.delete(e.pointerId);reset()};
    root.onwheel=e=>{
      if(!options.modal&&!e.ctrlKey)return;
      e.preventDefault();
      const [x,y]=pos(e.clientX,e.clientY);
      zoom(mag*Math.exp(-e.deltaY*.0028),x,y);
    };
    root.onkeydown=e=>{
      if(e.target!==root)return;
      if(e.key==='+'||e.key==='=')zoom(mag*1.55);
      else if(e.key==='-')zoom(mag/1.55);
      else if(e.key==='0')zoom(1);
      else if(e.key==='Enter'&&options.keyhit)options.keyhit();
      else if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(e.key)&&mag>1){
        dx+=e.key==='ArrowRight'?-65:e.key==='ArrowLeft'?65:0;
        dy+=e.key==='ArrowDown'?-65:e.key==='ArrowUp'?65:0;refresh();
      }else return;
      e.preventDefault();e.stopPropagation();
    };
    const observer=new ResizeObserver(refresh);observer.observe(root);refresh();
    return {zoom,center,refresh,read:()=>[w*(.5-dx/(box.w*mag)),h*(.5-dy/(box.h*mag)),mag],increment:factor=>zoom(mag*factor),size:()=>mag,disconnect:()=>observer.disconnect()};
  }
  function plate(id,back=false,state={}){
    const doc=sheets.get(id);if(!doc)return;
    const page=doc.page;
    const arrows='<button id="ps-prev" aria-label="Previous sheet" '+(page===1?'disabled':'')+'>‹</button><select id="ps-num" aria-label="Go to sheet">'+book.sheets.map(t=>'<option value="'+t.id+'" '+(id===t.id?'selected':'')+'>'+t.id+' · '+escape(t.title)+'</option>').join('')+'</select><button id="ps-next" aria-label="Next sheet" '+(page===sheets.size?'disabled':'')+'>›</button>';
    const active=panel('sheet',id,doc.title,id+'     /     '+page+' of '+sheets.size,
      '<div class="ps-wrap" tabindex="0" role="group" aria-label="Drawing. Tap to enlarge, drag to move. Use plus, minus, zero and arrows on a keyboard."><div class="ps-tip">Tap a detail to enlarge it. Drag to move.</div><div class="ps-image fstage"><img draggable="false" alt="'+escape(doc.title)+'"></div></div>'+
      '<div class="ps-bar"><div class="ps-pager">'+arrows+'</div><div class="ps-zoom">'+action('mag','out','−')+action('mag','fit','Fit')+action('mag','in','+')+'</div><div class="ps-basis">'+action('psdetail','','Notes & links')+'</div></div>'+
      '<div class="ps-sheetinfo" hidden></div>',action('save',id,'SVG ↓')+action('save','set','PDF set ↓'),back);
    current.open=(restore)=>plate(id,restore,state);
    const side=$('.ps-sheetinfo'),frame=$('.ps-wrap'),mat=$('.ps-image'),img=$('img',mat);
    const notes=unique([doc.index,...listSheet(doc.refs)]).filter(k=>k!==id);
    const csvs=unique([doc.link,...(doc.refs.match(/[A-Za-z0-9._-]+\.csv\b/g)||[])]).filter(k=>book.files[k]);
    const sheetBids=book.bids.items.filter(t=>t.sheet===id);
    side.innerHTML='<button class="ps-collapse" aria-label="Close details">×</button>'+cap(doc.section)+'<h3>'+escape(id+' · '+doc.title)+'</h3><p>'+escape(doc.desc)+'</p><p>'+escape(doc.scale)+'</p>'+
      (csvs.length?cap('Field data')+btns(...csvs.map(k=>dataset(k))):'')+
      (notes.length?cap('Related sheets')+btns(...notes.map(t=>sheet(t,sheets.get(t)?.title))):'')+
      (sheetBids.length?cap('Pricing')+btns(...sheetBids.map(t=>action('bid',t.no,t.no+'  '+t.item))):'')+
      (doc.records.length?cap('Source records')+sources(doc.records):'')+'<p>'+escape(doc.refs)+'</p>'+
      btns(action('save',id,'Vector sheet ↓'),action('save','set','Indexed PDF ↓'),action('fcopysheet',id,'Copy sheet link'));
    $('[data-fcopysheet]',side).onclick=e=>copy(e.currentTarget,ctx.baseLink+'&page=records&sheet='+id);
    for(const [to,[x,y,u,v]]of doc.nav||[]){
      const b=document.createElement('button');b.dataset.plate=to;
      b.setAttribute('aria-label','Open '+to+' '+sheets.get(to).title);
      b.style.cssText='left:'+x/12.24+'%;top:'+y/7.92+'%;width:'+(u-x)/12.24+'%;height:'+(v-y)/7.92+'%';
      mat.append(b);
    }
    function adjacent(n){const el=book.sheets[page-1+n];if(el)plate(el.id,true)}
    $('#ps-prev').onclick=()=>adjacent(-1);$('#ps-next').onclick=()=>adjacent(1);
    $('#ps-num').onchange=e=>plate(e.target.value,true);
    const zoom=viewport(frame,mat,1224,792,{modal:true});
    if(state.view)zoom.center(...state.view);
    all('[data-mag]').forEach(b=>b.onclick=()=>b.dataset.mag==='fit'?zoom.zoom(1):zoom.increment(b.dataset.mag==='in'?1.65:1/1.65));
    const link=$('[data-psdetail]');
    function toggle(){side.hidden=!side.hidden;link.setAttribute('aria-expanded',String(!side.hidden))}
    link.onclick=$('.ps-collapse').onclick=toggle;
    if(state.open){toggle();side.scrollTop=state.scroll||0}
    const key=e=>{
      if(e.target.matches('input,select,textarea')||e.defaultPrevented)return;
      if(e.key==='Escape'&&!side.hidden){toggle();e.preventDefault();return}
      if(zoom.size()===1&&e.key==='ArrowLeft')adjacent(-1);
      if(zoom.size()===1&&e.key==='ArrowRight')adjacent(1);
    };
    dialog.addEventListener('keydown',key);
    tear=()=>{state.open=!side.hidden;state.scroll=side.scrollTop;state.view=zoom.read();zoom.disconnect();dialog.removeEventListener('keydown',key)};
    asset(id).then(url=>{if(active()){img.src=url;zoom.refresh()}}).catch(()=>{if(active())fail(mat,()=>plate(id,true,state))});
  }
  function library(){
    const host=$('#issued-library');
    const groups=[
      ['sheets','Drawings',book.sheets.map(s=>({type:'plate',id:s.id,label:s.id,title:s.title,note:s.desc,group:s.section,more:s.refs}))],
      ['data','Field tables',records.map(([k,f])=>({type:'table',id:k,label:f.name.split('.').at(-1).toUpperCase(),title:f.name,note:count(Math.ceil(f.size/1024))+' KB  ·  '+((relations.get(k)||[]).join(' · ')||'Supporting data'),group:relations.get(k)?.length?'Drawing links':'Supporting data',more:relations.get(k)?.map(c=>sheets.get(c).title).join(' ')}))],
      ['proof','Sources',book.sources.map(s=>({type:'url',id:s.Source,label:s.Key,title:s.Title,note:s.Use,group:s.Group,more:s.Scope}))]
    ];
    for(const [,,list]of groups)for(const t of list)t.search=slug([t.label,t.title,t.note,t.group,t.more].join(' '));
    host.innerHTML='<div class="flib-tabs">'+groups.map(([k,t,l])=>action('lib',k,t+'  ·  '+l.length)).join('')+'</div><div class="flib-ctrl">'+bar('lib-q','Find a drawing, record or subject','Try a sheet number or topic')+'<span id="lib-category"></span></div><div class="flib-pages"></div><div class="fresults"></div>';
    let tab=0,p=0;const size=16;
    function show(){
      const cat=$('#lib-group').value,good=matcher($('#lib-q').value);
      const hits=groups[tab][2].filter(t=>(!cat||cat===t.group)&&good(t.search));
      p=Math.min(Math.max(p,0),Math.max(0,Math.ceil(hits.length/size)-1));
      const first=p*size;
      $('.flib-pages').innerHTML='<span role="status">'+(hits.length?(first+1)+'–'+Math.min(first+size,hits.length)+' of '+hits.length:'No matches')+'</span>'+action('ldelta','-1','Previous')+action('ldelta','1','Next');
      all('[data-ldelta]').forEach(b=>{
        const delta=+b.dataset.ldelta;
        b.disabled=delta<0?p===0:first+size>=hits.length;
        b.onclick=()=>{p+=delta;show()};
      });
      $('.fresults',host).innerHTML=hits.slice(first,first+size).map(t=>{
        const u=t.type==='url';
        const lead=u?'<a target="_blank" rel="noreferrer noopener" href="'+escape(t.id)+'"':'<button type="button" data-'+t.type+'="'+escape(t.id)+'"';
        return lead+' class="fresult">'+cap(t.label)+'<span><b>'+escape(t.title)+'</b><small>'+escape(t.note)+'</small></span><i aria-hidden="true">↗</i>'+(u?'</a>':'</button>');
      }).join('')||'<p>Try part of a name or clear the subject filter.</p>';
    }
    const activate=idx=>{
      tab=idx;p=0;
      all('[data-lib]',host).forEach((b,j)=>b.setAttribute('aria-pressed',j===idx?'true':'false'));
      $('#lib-category').innerHTML=select('Subject','lib-group',[['','All subjects'],...unique(groups[idx][2].map(t=>t.group)).map(v=>[v,v])],'');
      $('#lib-group').onchange=()=>{p=0;show()};show();
    };
    all('[data-lib]',host).forEach((b,i)=>b.onclick=()=>activate(i));
    $('#lib-q').oninput=()=>{p=0;show()};activate(0);
  }


  function directory(root,type){
    const gate=type==='gate',values=gate?book.gates:book.checks;
    const desc=gate?'Approval':'Inspection',groupBy=gate?'Status':'Activity',id=type+'-';
    root.classList.add('field-directory');
    root.innerHTML='<div class="flib-ctrl">'+bar(id+'search',desc+' search','Work, trade, responsible party or ID')+
      select(gate?'Decision':'Activity',id+'scope',[['','All '+values.length],...unique(values.map(v=>v[groupBy])).sort().map(n=>[n,n])],'')+'</div><div class="fd-entries"></div>';
    const list=$('.fd-entries',root);
    const notes=values.map(v=>{
      const code=gate?v.ID:v.Hold,head=gate?v.Package:v.System;
      const trace=gate?v.Budget:v.Trade;
      const details=gate?[['When',v.When],['Evidence',v.Evidence],['Return required',v.Document],['Cost and timing',v.Money_and_time],['If unresolved',v.If_unresolved]]:
        [['Hold before cover or release',v.Before_release],['Retain in the file',v.Keep],['If the test fails',v.If_failed]];
      const button=btns(...listSheet(v.Sheet).map(k=>sheet(k,sheets.get(k)?.title)),...listTrades(trace).map(k=>action('bid',k,k+' '+bidNames.get(k).item)));
      const html='<details id="record-'+code+'"><summary>'+cap(code)+'<b>'+escape(head)+'</b><small>'+escape(v.Activity+'  /  '+(gate?v.Lead:v.Witness))+'</small><span>'+escape(v.Status)+'</span></summary><div class="fd-facts">'+
      labels('Lead',gate?v.Lead:v.Witness)+labels('Cost / schedule',trace+'   ·   '+v.Activity)+details.map(([k,t])=>labels(k,t)).join('')+'</div>'+button+(gate?sources(v.Sources):'')+'</details>';
      return {v,html,term:slug(Object.values(v).join(' '))};
    });
    function update(){
      const good=matcher($('#'+id+'search').value),kind=$('#'+id+'scope').value;
      const show=notes.filter(t=>(!kind||kind===t.v[groupBy])&&good(t.term));
      list.innerHTML=show.map(t=>t.html).join('')||'<p>No entries found.</p>';
    }
    $('#'+id+'search').oninput=update;$('#'+id+'scope').onchange=update;update();
    return code=>{
      $('#'+id+'search').value=$('#'+id+'scope').value='';
      update();
      const chosen=$('#record-'+code);
      if(chosen)moveToNote(chosen);
    };
  }
  library();
  const gates=directory($('#gates-list'),'gate'),checks=directory($('#acceptances'),'check');
  const tools={...ctx,parse,escape,cap,labels,date,USD,count,unique,sheet,btns,action,bar,dataset,select,sources,json,table,plate,matcher,slug,downloadRows,panel,leave,fail,dialog,viewport};
  const budget=fieldCosts(tools),grove=fieldTrees(tools),power=serviceTrial(tools),supply=waterChoice(tools);
  // The decision includes the site items that are isolated in the component worksheets below.
  function closingDesk(){
    const el=$('#close55'),rows=new Map(book.closing.map(r=>[r.Key,r]));
    const cents=v=>Math.round(Number(v)*100),cash=v=>USD(v,true);
    const titles={Bid:'Recommendation',Film:'As filmed¹',Targets:'15 targets',Supply:'Power + 60 min yard',Pair:'Paired haul'};
    const info={
      Bid:'Keep both houses, four garage bays and the long porch. Price the narrower pool, selected stone walls and all power items. Compare the mapped pit with an unconfirmed 60-minute yard.',
      Film:'¹ The larger pool and broader stone finish shown on screen. Both sports options remain outside this total.',
      Targets:'Six unchanged orders and nine finish revisions at their target prices. The smaller pool already replaces the original shell and water package.',
      Supply:'All 15 targets, a proven 60-minute yard, utility placement and temporary generation included by the trades. Retain all civil work.',
      Pair:'All 15 targets, paid power and a signed short haul with 87 matched loads. Require written gate rights, disposal acceptance, legal loads and a timed trial.'
    };
    let current;
    el.innerHTML=cap('Close55   /   Construction with reserve')+
      '<h3>Which price can you count on?</h3><div class="fld-actions" role="group" aria-label="Price basis">'+
      Object.entries(titles).map(([k,t])=>action('basis',k,t)).join('')+'</div>'+
      '<div id="close-line"></div><div class="close-form"><label class="flabel">Other net change in direct cost ($)<input id="close-change" type="number" min="-1000000" max="1000000" step=".01" inputmode="decimal" value="0"></label>'+
      '<button type="button" id="close-reset" class="fld-btn">Reset</button><p>Enter a signed price difference once. A credit is negative. Changes stay in this tab and apply only to the selection above.</p></div>'+
      '<div id="close-out" role="status" aria-live="polite"></div>';
    const adjustment=$('#close-change'),out=$('#close-out');
    const stat=(label,amount)=>'<div class="b-stat">'+cap(label)+'<b>'+escape(cash(amount))+'</b></div>';
    function calculate(){
      const r=rows.get(current),change=adjustment.valueAsNumber;
      if(!adjustment.validity.valid||!Number.isFinite(change)){
        out.innerHTML=labels('Check amount','Enter a positive or negative change up to one million dollars, with at most two decimals.');
        delete out.dataset.funded;delete out.dataset.timed;return;
      }
      const direct=cents(r.Direct)+cents(change),reserve=Math.round(direct/10),funded=direct+reserve,room=book.bids.cap-funded;
      out.dataset.funded=funded;
      const timed=direct+cents(r.Extra_direct_66),floor=timed+Math.round(timed/10);
      out.dataset.timed=floor;
      out.innerHTML='<div class="close-stats">'+stat('Direct',direct)+stat('10% reserve',reserve)+stat(r.Haul==='C'?'Build at 60 min':'Construction',funded)+
        stat(room<0?'Over target':'Room left',Math.abs(room))+'</div>'+
        (r.Haul==='C'?'<p><b>At the mapped pit, allow at least '+cash(floor)+'.</b> The price above assumes a 60-minute yard. None is secured. Each of the '+escape(r.Singles)+' singles needs 66 minutes through the short gate. This floor includes the extra truck time and reserve. Rebook the 20-call days and add any shift extension.</p>':'<p>Includes 66-minute singles and 80-minute pairs. Use this only with signed short-gate and pit access.</p>')+
        '<p>At the selected cycle, with loose items and held deposits, allow <b>'+cash(cents(r.Plus_contents_and_holds)-cents(r.Funded)+funded)+'</b>. Excludes land and financing. No sports options in any price.</p>';
    }
    function show(k){
      if(!rows.has(k))return;
      current=k;el.dataset.basis=k;
      el.querySelectorAll('button[data-basis]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.basis===k)));
      const r=rows.get(k);
      const pieces=[[r.Haul==='C'?'Well, extended service · 60 min':'Well and extended service','Carried'],['Wall change','Walls'],['Pool change','Pool'],['Unsigned bid targets','Offers'],['Civil and pad','Civil'],['Net placement','Lift'],['Temporary power','Portable'],['Paired haul','Haul_change']];
      $('#close-line').innerHTML='<p>'+escape(info[k])+'</p><dl>'+pieces.filter(([,id])=>cents(r[id])!==0).map(([t,id])=>'<div><dt>'+t+'</dt><dd>'+cash(cents(r[id]))+'</dd></div>').join('')+'</dl>';
      adjustment.value='0';calculate();
    }
    adjustment.oninput=calculate;
    $('#close-reset').onclick=()=>show('Bid');
    el.addEventListener('click',e=>{const b=e.target.closest('button[data-basis]');if(b&&b.dataset.basis!==current)show(b.dataset.basis)});
    show('Bid');
    return show;
  }
  const closeBid=closingDesk();
  if(ctx.params.has('sheet'))requestAnimationFrame(()=>plate(ctx.params.get('sheet')));
  return {
    route(name){
      if(name==='sequence'||name==='cost')budget.start();
      if(name==='trees')grove.start();
      if(name==='services'){power.start();supply.start()}
    },
    click(b){
      const d=b.dataset;
      if(d.closing){leave();route('cost');closeBid(d.closing);moveToNote($('#close55'));return true}
      if(d.plate){plate(d.plate);return true}
      if(d.table){table(d.table,{query:d.seek||'',col:d.matchcolumn===undefined?-1:Number(d.matchcolumn)});return true}
      if(d.water){leave();route('services');supply.open(d.water);return true}
      if(d.workday){leave();route("sequence");budget.select(d);return true;}
      if(d.release||d.scope||d.bid||d.yard||d.lock||d.compareRoute){
        leave();route('cost');
        budget.select(d);
        return true;
      }
      if(d.trees){
        leave();route('trees');grove.select(d.trees,d.target);moveToNote($('#tree-board'));
        return true;
      }
      if(d.inspect){
        leave();route('sequence');
        if(d.inspect[0]==='G')gates(d.inspect);else checks(d.inspect);
        return true;
      }
      return false;
    }
  };
}

// These are lookup tables from the encrypted drawing issue. Keep the wire choice
// separate from an installed price. One cannot stand in for the other.
function serviceTrial({readfile,parse,USD,date,escape:e,cap,select,sheet,btns,fail}){
  const home=$('#line-test'),offer=$('#power-offer');
  const cents=x=>Math.round(Number(x)*100),whole=x=>USD(cents(x)),pct=x=>Number(x).toFixed(3)+'%';
  const two=x=>Number(x).toFixed(2),badge=(label,x)=>'<div>'+cap(label)+'<b>'+e(x)+'</b></div>';
  const classOf=z=>z?' caution':'';
  let ready;
  async function read(k){
    const f=await readfile(k+'.csv'),rows=parse(new TextDecoder().decode(f)),labels=rows.shift();
    return rows.map(row=>Object.fromEntries(labels.map((t,j)=>[t,row[j]])));
  }
  function mount([runs,sets,materials,quotes,well]){
    const codes=[...new Set(runs.map(t=>t.Layout))],slips=[...new Set(quotes.map(t=>t.Slip_weeks))];
    const loads=[...new Set(runs.map(t=>t.Load))],base=quotes[0];
    home.innerHTML='<div class="volt-top">'+cap('Service trial   /   W14 + P15')+'<h3>What reaches the casita?</h3>'+
    '<div class="volt-controls">'+select('Supply and site', 'volt-site',[['Well','Bench · private well'],...codes.map((x,i)=>[x,i?'South 34 · original':'Bench · original'])],'Well')+
    select('Cable test', 'volt-wire',[['M','M  ·  Mixed'],['U','U  ·  Copper'],['Q','Q  ·  Smaller'],['A','A  ·  Aluminum']],'U')+
    select('Load', 'volt-load',[],'')+
    select('Power factor', 'volt-pf',[[1,'1.00'],[.95,'0.95 lag'],[.9,'0.90 lag']],.9)+'</div></div>'+
    '<div aria-live="polite" id="volt-results"></div>';
    function update(){
      const selected=$('#volt-site').value,privateTest=selected==='Well';
      const site=privateTest?codes[0]:selected,code=$('#volt-wire').value;
      const ctrl=$('#volt-load');
      if(ctrl.dataset.group!==(privateTest?'well':'base')){
        ctrl.dataset.group=privateTest?'well':'base';
        const list=privateTest?[...new Set(well.map(r=>r.Load))]:loads;
        const values=privateTest?['Domestic well','Add EV at 48 A','Fire + EV','Deep well + EV','Deep, EV off','Deep + EV + 40 gpm']:['Summer','EV at 32 A','EV at 48 A','Working','High'];
        ctrl.innerHTML=list.map((v,j)=>'<option value="'+e(v)+'">'+e(values[j])+'</option>').join('');
        ctrl.value=privateTest?'Well':'Working';
      }
      const match=t=>t.Layout===site&&t.Test===code;
      const t=(privateTest?well:runs).find(r=>match(r)&&r.Load===$('#volt-load').value&&Number(r.PF)===Number($('#volt-pf').value));
      const list=sets.filter(match),out=$('#volt-results'),cost=materials.find(match);
      const volts=Number(t.Delta_to_3_V),over=volts<0,amps=Number(t.A_to_320);
      out.dataset.drop=t.Drop_pct;
      const metric='<div class="volt-main'+classOf(over||amps<0)+'"><div>'+cap('Loss before branches')+'<strong>'+pct(t.Drop_pct)+'</strong></div><div class="volt-bar"><span style="width:'+Math.min(100,Number(t.Drop_pct)*20)+'%"></span><i></i></div><b>'+two(Math.abs(volts))+' V '+(over?'beyond':'inside')+' the 3% target</b></div>';
      const legs=list.map((r,j)=>'<div class="volt-leg">'+cap(r.Run+'   ·   '+['Meter','Main panel','Guest panel'][j])+
        '<b>−'+two(t[r.Run+'_V'])+' V</b><span>'+two(r.Path_ft)+' ft  ·  '+two(t[r.Run+'_A'])+' A</span><span>'+r.Sets+' × '+r.kcmil+' kcmil '+r.Metal+'</span></div>').join('');
      out.innerHTML='<div class="volt-stage">'+metric+'<div class="volt-legs">'+legs+'</div></div>'+
       '<div class="volt-values">'+badge('End voltage',two(t.Volts_available)+' V')+badge('Wire only',whole(cost.Wire_USD))+
       badge('One leg +20 A',pct(t.Loaded_LN_pct))+badge('Start +30 A',pct(t.Start_total_pct))+'</div>'+
       '<p class="fminor">'+two(t.P2_A)+' A at the service. '+two(Math.abs(amps))+' A '+(amps<0?'above':'below')+
       ' a 320 A rating before corrections. '+(amps<0?'Reduce or manage loads before release. ':'')+(t.Load==='Deep 40'?'The 40 gpm trial also exhausts the W06 tank early. ':'')+'Test one extra 120 V load and one motor start separately. These are operating estimates. Confirm equipment limits and utility approval.</p>'+
       '<p class="fminor">M and Q keep copper at the meter. Q reduces the last aluminum feeder. Compare P15 before switching pads. Material prices never change the installed quote below.</p>';
    }
    home.addEventListener('change',update);
    offer.innerHTML='<div class="volt-top">'+cap('Installed price   /   '+base.Test)+'<h3>How long can the equipment slip?</h3>'+
     '<p class="fminor">Hold all sixteen targets and staged fill. Replace the eight lines on W14 and include extra time once. This independent test stays on the preferred well site.</p>'+
     '<div class="volt-controls bid">'+select('H24 equipment delay','volt-time',slips.map(v=>[v,v==='0'?'On time':v+' weeks']),'0')+
     '<label class="flabel">Complete bid in dollars<input id="volt-price" type="text" inputmode="decimal" autocomplete="off" maxlength="16" placeholder="'+USD(cents(base.Existing_8),true)+'"></label>'+
     '<button type="button" class="fld-btn" id="volt-reset">Reset</button></div></div><div id="volt-cost" role="status"></div>';
    const money=n=>USD(n,true);
    function updateCost(){
      const b=quotes.find(t=>t.Slip_weeks===$('#volt-time').value);
      const fill=$('#volt-price').value.trim(),out=$('#volt-cost');
      const q=fill?cents(fill.replace(/[$,]/g,'')):cents(b.Existing_8);
      if(fill&&(!/^\$?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(fill)||!(q>0&&q<=1e10))){
        out.dataset.funded='';out.innerHTML='<p class="fminor">Use a positive price with up to two decimal places or leave the field blank.</p>';return;
      }
      const direct=cents(b.Other_direct)+q,funded=direct+Math.floor((direct+5)/10),room=cents(base.Funded)+cents(base.Room)-funded;
      const diff=q-cents(b.Existing_8)+cents(b.Added_time_USD);
      out.dataset.funded=String(funded);
      out.innerHTML='<div class="power-quote"><div class="'+classOf(room<0)+'">'+cap('Construction with reserve')+'<strong>'+money(funded)+'</strong><b>'+money(Math.abs(room))+(room<0?' over':' under')+' target</b></div><div class="'+classOf(Number(b.ARC_days)<0)+'">'+cap('Physical finish')+'<strong>'+date(b.Physical)+'</strong><b>'+Math.abs(Number(b.ARC_days))+' days '+(Number(b.ARC_days)<0?'past':'before')+' D10 anniversary</b></div></div>'+
      '<div class="volt-values">'+badge('Maximum bid',money(cents(b.Max_8)))+badge('Added time',money(cents(b.Added_time_USD)))+
      badge('Start H25',date(b.Start_H25))+badge('D17 margin',b.Site_days+' days')+'</div>'+
      '<p class="fminor">For Bid55, use '+e(b.Test)+' with both sets of targets and staged fill. '+(diff===0?'The default holds the original electrical allowance.':(diff<0?'Credit ':'Add ')+money(Math.abs(diff))+' once, including the time change.')+' This trial leaves the other calculator unchanged.</p>';
    }
    offer.addEventListener('input',updateCost);offer.addEventListener('change',updateCost);
    $('#volt-reset').onclick=()=>{$('#volt-price').value='';$('#volt-time').value='0';updateCost()};
    update();updateCost();
  }
  return {start(){
    if(!home||ready)return;
    ready=Promise.all(['meter-trial','meter-pull','meter-wire','meter55-offer','meter55-trial'].map(read)).then(mount).catch(err=>{
      ready=null;console.error('Service study',err);fail(home,()=>this.start());
    });
  }};
}

// Keep the construction alternate and operating water test separate. Both read signed study records.
function waterChoice({book,readfile,parse,USD,count,date,escape:e,cap,select,action,sheet,btns,downloadRows,moveToNote,fail}){
  const desk=$('#supply-desk'),home=$('#water-cost'),tank=$('#supply-tank');
  const cents=x=>Math.round(Number(x)*100),cash=v=>USD(cents(v),true),qty=x=>count(Math.round(x));
  const fact=(k,v)=>'<div>'+cap(k)+'<b>'+e(v)+'</b></div>';
  const note=m=>'<p class="fminor">'+m+'</p>';
  let pending,change,delivery;
  async function load(k){
    const parsed=parse(new TextDecoder().decode(await readfile(k+'.csv'))),cols=parsed.shift();
    return parsed.map(t=>Object.fromEntries(cols.map((s,j)=>[s,t[j]])));
  }
  const scoped=(name,k,title)=>'<button type="button" class="fld-btn" data-table="'+name+'.csv" data-seek="'+e(k)+'" data-matchcolumn="0">'+e(title)+'</button>';
  function headline(code,title,desc){
    return '<div class="volt-top">'+cap(code)+'<h3>'+title+'</h3>'+note(desc)+'</div>';
  }
  function compare(prices,events,amounts){
    const names={'35':'Street meter','55':'Well','59':'Well + power work','60':'Rain from day one','A8':'April refusal','D27':'Failed bore','J43':'Wait for July'};
    const designs=[['F','As filmed'],['W','8 stone runs'],['B','Walls + 14 ft']];
    const rates=[['C','As priced'],['T','At targets']];
    const lookup=new Map(prices.map(r=>[r.Key,r]));
    if(events.length!==7||lookup.size!==42||amounts.length!==480)throw Error('Source ledger incomplete');
    const columns=[['Basis','Building and site basis'],['Coverage','Site service incl. early coverage'],['Source_change','Source adjustments'],['Walls','Wall package'],['Pool','Pool and terrace'],['Lost','Prior fees and bore'],['Close_and_restart','Closure and restart'],['Reserve','Construction reserve']];
    for(const row of prices){
      const sum=columns.reduce((a,[id])=>a+cents(row[id]),0);
      if(sum!==cents(row.Funded)||sum+cents(row.Room)!==book.bids.cap)throw Error('Source balance');
    }
    home.innerHTML=headline('W27 – W33   /   Water and time','When should we switch?',
      'Tap a row to isolate a water decision. The comparison includes extended coverage, fire equipment and a 10% reserve. It precedes the final power and paired-haul adjustments in Close55.')+
     '<div class="wt-pair">'+select('Design','ws-design',designs,'B')+select('Trades','ws-rates',rates,'T')+'</div>'+
     '<div class="ws-stage"><div id="ws-nav"><div class="ws-fields">'+cap('Source or event')+cap('Site start')+cap('Build cost')+'</div>'+
      events.map(r=>'<button type="button" data-branch="'+r.Case+'" aria-controls="ws-active"><span><i>'+r.Case+'</i>'+names[r.Case]+'</span><span>'+e(date(r.H01))+'</span><b></b></button>').join('')+
     '</div><div id="ws-active" aria-live="polite"></div></div><div id="ws-punch"></div>'+
     '<details class="ws-more"><summary>Reconcile the price and dates</summary><div id="ws-trace"></div>'+
     '<button type="button" class="fld-btn" id="ws-export">Download this path ↓</button></details>';
    let active='60',row,detail,journal;
    const table=(a,b)=>'<div><span>'+e(a)+'</span><b>'+e(b)+'</b></div>';
    const nav=$('#ws-nav'),panel=$('#ws-active'),punch=$('#ws-punch'),trace=$('#ws-trace');
    const design=$('#ws-design'),trade=$('#ws-rates');
    function show(k){
      active=k;const key=design.value+trade.value;
      row=lookup.get(k+'-'+key);detail=events.find(r=>r.Case===k);
      const net=cents(row.Room),change=cents(row.Funded)-cents(lookup.get('55-'+key).Funded);
      desk.dataset.key=row.Key;desk.dataset.funded=cents(row.Funded);
      const costs=trade.value==='T'?row.Targets+' conditional targets':'No trade discounts';
      const scope=design.value==='B'?'14 × 50 ft pool, reduced stone':design.value==='W'?'18 × 50 ft pool, reduced stone':'Original wall and pool quantities';
      for(const b of nav.querySelectorAll('[data-branch]')){
        const q=lookup.get(b.dataset.branch+'-'+key);
        b.setAttribute('aria-pressed',String(q.Case===k));
        b.querySelector('b').textContent=USD(cents(q.Funded));
        b.setAttribute('aria-label',names[q.Case]+', start '+date(events.find(d=>d.Case===q.Case).H01)+', construction '+cash(q.Funded));
      }
      panel.innerHTML=cap(k+'   /   '+names[k])+'<strong>'+cash(row.Funded)+'</strong>'+
       '<div class="ws-room'+(net<0?' over':'')+'">'+USD(Math.abs(net),true)+(net<0?' over':' under')+' the limit</div>'+
       '<p>'+e(scope)+'<br>'+e(costs)+'. '+(k==='55'?'Well comparison base.':USD(Math.abs(change),true)+(change<0?' below':' above')+' the well.')+'</p>'+
       '<div class="wt-pair">'+fact('Hold prices through',date(detail.D16))+fact('Complete on site',date(detail.H37))+fact('Allow for review to',date(detail.Review30))+fact('Past anniversary',-Number(detail.Review_room)+' days')+'</div>';
      punch.innerHTML=$('#case-'+k).innerHTML;
      const yes=trade.value==='T'?'target':'carry';
      journal=amounts.filter(r=>r.Case===k&&(!r.Part.includes(' ')||((design.value==='B'||design.value==='W'&&r.Part.startsWith('Walls'))&&r.Part.endsWith(yes))));
      if(journal.reduce((a,r)=>a+cents(r.Direct),0)+cents(row.Basis)!==cents(row.Direct))throw Error('Scope mismatch');
      trace.innerHTML='<div class="wt-pair"><div>'+columns.map(([id,t])=>table(t,cash(row[id]))).join('')+
       table('Construction',cash(row.Funded))+table('With contents and deposits',cash(row.With_holds_contents))+'</div><div>'+
       [['D06','Source review'],['D10','Design notice'],['D16','Prices through'],['Service_start','First booked work¹'],['H01','General start'],['Anchor','First charge'],['Pool_fill','Pool fill'],['H37','Physical finish'],['ARC_year','Notice anniversary'],['Review30','30 working days later']].map(([id,t])=>table(t,detail[id]?date(detail[id]):'—')).join('')+
       '</div></div>'+note('¹ First service booking for this start. Prior drilling can start the clock even after a restart. The review test counts from physical completion against the design notice anniversary. Get written relief before entry. Carry the full lane reservations even where a design change reduces loads.')+
       btns(scoped('supply-prices',k,'Signed changes'),scoped('supply-schedule',k,'58 activities'),scoped('supply-lane',k,'Lane times'),scoped('supply-placements',k,'Pour windows'),scoped('supply-service',k,'Daily site needs'))+
       note('The comparison uses the same design and trade assumptions across all seven starts. It has its own coverage basis. Custom bids, single reversals and the delivery rate below stay separate.');
    }
    design.onchange=trade.onchange=()=>show(active);
    nav.onclick=evt=>{const p=evt.target.closest('[data-branch]');if(p)show(p.dataset.branch);};
    $('#ws-export').onclick=()=>{
      const list=[['PRIVATE','Construction alternate',row.Key,'Reprice at award'],Object.keys(row),Object.values(row),[],Object.keys(detail),Object.values(detail),[],
       ['Add these signed adjustments once to Basis. Apply reserve to the result.'],Object.keys(journal[0]),...journal.map(v=>Object.values(v))];
      downloadRows(list,'Water-'+row.Key+'-private');
    };
    show(active);
    return which=>{
      const link=which==='plan',match=link&&$('#plan55').dataset.plan;
      if(match&&/^[FWB][CT]/.test(match)){design.value=match[0];trade.value=match[1]}
      else{design.value='B';trade.value='T'}
      show(names[which]?which:link?'55':'60');
    };
  }
  function replay(days,bench,tests){
    if(days.length!==3653||bench.length!==168||tests.length!==52)throw Error('Water series incomplete');
    const base=tests.find(q=>q.Run==='J12'&&q.Test==='P11'&&q.Method==='Reserve'&&q.Threshold==='3600'&&q.Notice_days==='3'&&+q.Usable_load===1900);
    const allowance=Number(base.All_arrivals_USD)/Number(base.Arrivals),loadSize=Number(base.Usable_load),reserve=1280;
    const startKey='2016-07-18',sep=[['3000','3,000 / 5,200'],['3600','3,600 / 6,000'],['4100','4,100 / 7,600']];
    const h=days.map(t=>({when:t.Day,year:t.Day.slice(0,4),july:t.Day.slice(5,7)==='07',water:+t.Collect_gal,open:t.Open==='1',summer:t.Higher_trigger==='1',Weekends:+t.Weekends,July:+t.July}));
    const ref=h.findIndex(t=>t.when===startKey);
    tank.innerHTML=headline('W30   /   Delivery test','Will the water last through July?',
      'Start half full. Replay 2016–25 at 640 gallons per day for 16 guests and 15 gallons when empty. Stay three days every other week. Add July 1–28 each year. Try seven days of notice, then order earlier.')+
     '<div id="wt-controls"><div class="wt-pair">'+select('Occupancy','wt-occupy',[['July','Add July'],['Weekends','Weekends']],'July')+
     select('Notice','wt-days',Array.from({length:7},(_,i)=>[i+2,(i+2)+' days']),3)+'</div><div class="wt-pair">'+
     select('Order point · gal','wt-at',sep,3600)+select('Storage','wt-cap',[[10000,'10,000 gal'],[12000,'12,000 gal']],12000)+'</div>'+
     '<div id="wt-hint">Second order point applies June 15 – July 28 with the July stay.</div><div class="wt-quiet"><label><input type="checkbox" id="wt-dry">No rain in July</label><button type="button" id="wt-reset">Reset</button></div></div>'+
     '<div id="wt-score" aria-live="polite"></div><div class="wt-plot"><div id="wt-choice">'+
      '<div class="fld-actions"><button type="button" class="fld-btn" id="wt-summer">July 2016</button><button type="button" class="fld-btn" id="wt-worst">Lowest point</button></div>'+
      '<div class="wt-key"><span>After use</span><span>Truck</span><span>1,280 gal floor</span></div></div>'+
     '<div id="wt-ink"><div id="wt-graph"></div><input type="range" min="0" max="44" id="wt-pin" aria-label="Inspect a day on the tank chart" step="1"></div>'+
     '<div id="wt-span"></div><div id="wt-detail"></div></div><div class="wt-terms"></div>'+
     '<details class="ws-more"><summary>How the orders and costs work</summary>'+
      note('Book after the evening draw. Count usable water and all open orders. The second trigger applies June 15 through July 28 with extended stays. Book once per day at most. Use the first available working morning after the notice interval. More than one delivery can be pending. Only one can arrive per day.')+
      '<label class="flabel wt-offer">All-in rate per arrival · USD<input type="text" id="wt-rate" inputmode="decimal" placeholder="'+allowance.toFixed(2)+'" autocomplete="off" maxlength="15"></label><p id="wt-charge" role="status" class="fminor"></p>'+
      note('Allow '+qty(loadSize)+' gal usable per arrival. Charge for each trip even if new rain fills the tank. The estimate uses '+cash(allowance)+' per arrival. Operating costs stay separate from construction. Confirm response terms and quality. Check storage against a longer outage.')+
      note('Apply roof capture, spill, booked delivery, then demand. No credit for missing rain. The closing balance can hide an intraday shortage. This daily model has no treatment downtime, intake bottleneck, leak or rate escalation. Confirm simultaneous flows separately.')+
      btns(action('table','cistern-calendar.csv','Replay inputs'),action('table','cistern-calls.csv','Restrictions and losses'),
        '<button type="button" id="wt-log" class="fld-btn">Save the daily result ↓</button>')+'</details>';
    const score=$('#wt-score'),pin=$('#wt-pin'),graph=$('#wt-graph'),label=$('#wt-detail'),panel=$('#wt-controls'),terms=tank.querySelector('.wt-terms');
    let state,data,windowStart,mode='summer';
    const at=id=>document.getElementById('wt-'+id).value;
    function replayCase(r,detail=false){
      const capacity=+r.Capacity,queue=[],path=[],trips=[],yearly=new Map();
      let value=capacity/2,short=0,gap=0,below=0,low=capacity,idx=0,maxq=0,served=0,worst=0,wk=0,first=-1;
      for(let j=0;j<h.length;j++){
        const d=h[j],opening=value,rain=r.Test!=='P11'&&d.july?0:d.water;
        const raw=value+rain,full=Math.min(raw,capacity);
        const arrival=queue[0]===j,amount=arrival?Math.min(capacity-full,loadSize):0;
        if(arrival){
          queue.shift();served++;
          trips.push(j);while(trips[0]<=j-7)trips.shift();
          wk=Math.max(wk,trips.length);
          yearly.set(d.year,(yearly.get(d.year)||0)+1);worst=Math.max(worst,yearly.get(d.year));
        }
        const draw=d[r.Stay],loss=Math.max(0,draw-full-amount);
        value=Math.max(0,full+amount-draw);
        if(loss>1e-5){short++;gap+=loss;if(first<0)first=j}
        if(value<reserve-1e-5)below++;
        if(value<low){low=value;idx=j}
        const trigger=+(r.Stay==='July'&&d.summer?r.June15_July28:r.Threshold);
        const order=value+queue.length*loadSize<=trigger+1e-7;
        if(order){
          let due=Math.max(j+1+Number(r.Notice_days),queue.length?queue.at(-1)+1:0);
          while(due<h.length&&!h[due].open)due++;
          queue.push(due);maxq=Math.max(maxq,queue.length);
        }
        if(detail)path.push({when:d.when,opening,rain,spill:raw-full,arrival,amount,draw,loss,level:value,order,waiting:queue.length,trigger});
      }
      const check=[['Arrivals',served],['Most_visits',worst],['Seven_day_peak',wk],['Low',low],['Reserved_max',maxq],['Short_days',short],['Below_floor',below],['Missed',gap]];
      for(const [k,v] of check)if(Math.abs(+r[k]-v)>.0051)throw Error('Replay differs at '+k);
      return {path,idx,short,gap,wk,worst,low,below,served,maxq,first,pending:queue.length};
    }
    function reset(){
      for(const [key,v]of [['days',3],['occupy','July'],['cap',12000],['at',3600]])$('#wt-'+key).value=v;
      $('#wt-dry').checked=false;$('#wt-rate').value='';mode='summer';calc();
    }
    function calc(){
      state=bench.find(r=>r.Stay===at('occupy')&&r.Test===($('#wt-dry').checked?'No July rain':'P11')&&r.Threshold===at('at')&&r.Notice_days===at('days')&&r.Capacity===at('cap'));
      if(!state)throw Error('Missing delay case');
      data=replayCase(state,true);
      updateCharge();
      if(data.short||data.below)mode='low';
      paint();
    }
    const rate=$('#wt-rate');
    function unit(){
      const raw=rate.value.trim();
      if(!raw)return allowance;
      if(!/^\$?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(raw))return null;
      const n=Number(raw.replace(/[$,]/g,''));
      return n>0&&n<1000000?n:null;
    }
    function updateCharge(){
      const per=unit(),t=data,bad=t.short>0,passed=!t.below;
      rate.setAttribute('aria-invalid',String(!per));$('#wt-log').disabled=!per;
      $('#wt-charge').textContent=per?(rate.value.trim()?'Your rate':'Study rate')+' · '+cash(per)+' × '+t.served+' arrivals. One rate applies for all ten years.':'Enter a positive amount under one million, with up to two decimal places.';
      score.dataset.rate=per?cents(per):'';
      const memo=bad?qty(t.gap)+' gal short':passed?'Reserve held':'Reserve breached';
      score.dataset.missed=t.gap.toFixed(2);score.dataset.low=t.low.toFixed(2);score.dataset.loads=t.served;
      score.innerHTML='<div class="wt-status'+(passed?'':' breach')+'"><div>'+cap('Ten-year replay   /   2016–25')+
       '<strong>'+e(memo)+'</strong><span>'+e(bad?t.short+' days short. First on '+date(h[t.first].when):passed?qty(t.low-reserve)+' gal above the reserve at the low point.':t.below+' days below '+qty(reserve)+' gal.')+'</span></div>'+
       '<div class="wt-pair">'+fact('Low · gal',qty(t.low))+fact('10 yr arrivals',t.served)+fact('Busiest week',t.wk+' trips')+fact('Peak year cost',per?USD(cents(t.worst*per)):'Check rate')+'</div></div>';
      terms.innerHTML=note((per?'Allow '+cash(t.served*per)+' for the ten years at '+cash(per)+' per trip. ':'Check the offer below. ')+'The busiest year takes '+t.worst+' trips. Require capacity for '+t.maxq+' open '+(t.maxq===1?'booking':'bookings')+' and up to '+t.wk+' arrivals in any seven days.'+(t.pending?' At the end of the record, '+t.pending+' still pending.':''));

    }
    function paint(){
      const focus=mode==='summer'?ref:data.idx;
      windowStart=Math.min(h.length-45,Math.max(0,focus-22));
      const samples=data.path.slice(windowStart,windowStart+45);
      const x=i=>(1000*i/44).toFixed(2),y=v=>(279-260*v/Number(state.Capacity)).toFixed(2);
      const line=samples.map((a,j)=>x(j)+','+y(a.level)).join(' ');
      graph.innerHTML='<svg viewBox="0 0 1000 280" preserveAspectRatio="none" aria-hidden="true">'+
        [0,.25,.5,.75,1].map(v=>'<path d="M0 '+y(v*Number(state.Capacity))+'h1000" class="tick"/>').join('')+
        '<polygon points="0,280 '+line+' 1000,280" class="water"/><polyline points="'+line+'" class="balance"/>'+
        '<path d="M0 '+y(reserve)+'h1000" class="floor"/></svg>'+
        samples.map((q,i)=>(q.arrival?'<i class="truck" style="left:'+100*i/44+'%;top:'+y(q.level)/2.8+'%"></i>':'')+
         (q.loss>0?'<i class="loss" style="left:'+100*i/44+'%"></i>':'')).join('')+
        '<div id="wt-hair"></div><div id="wt-spot"></div><div class="wt-y"><span>'+qty(state.Capacity/1000)+'k</span><span>'+qty(state.Capacity/2000)+'k</span><span>0</span></div>';
      pin.value=focus-windowStart;pin.oninput=readout;
      $('#wt-summer').setAttribute('aria-pressed',String(mode==='summer'));
      $('#wt-worst').setAttribute('aria-pressed',String(mode==='low'));
      $('#wt-span').innerHTML='<span>'+e(date(samples[0].when))+'</span><span>Drag to inspect</span><span>'+e(date(samples[44].when))+'</span>';
      readout();
    }
    function readout(){
      const i=+pin.value,q=data.path[windowStart+i],left=i*100/44+'%';
      $('#wt-hair').style.left=left;$('#wt-spot').style.left=left;
      $('#wt-spot').style.top=(279-260*q.level/Number(state.Capacity))/2.8+'%';
      const when=date(q.when);
      pin.setAttribute('aria-valuetext',when+', '+qty(q.level)+' gallons left');
      label.dataset.date=q.when;
      label.innerHTML='<div><b>'+e(when)+'</b><span>'+e(q.loss>0?qty(q.loss)+' gal short':q.arrival?'Truck on site':q.order?'Order placed':'Closing gauge')+'</span></div>'+
       '<div class="wt-row">'+fact('Start',qty(q.opening))+fact('Rain in',qty(q.rain))+fact('Spill',qty(q.spill))+fact('Delivery',qty(q.amount))+fact('Demand',qty(q.draw))+fact('End · gal',qty(q.level))+'</div>'+
       '<div class="wt-diary">'+e((q.order?'New order. ':'')+q.waiting+' open. Call at '+qty(q.trigger)+' gal including pending deliveries. Rounded to whole gallons.')+'</div>';
    }
    $('#wt-log').onclick=()=>{
      if(!unit())return;
      const cols=['Day','Opening','Captured','Spilled','Arrival','Accepted','Draw','Unserved','Closing','Book','Pending','Call_at'];
      downloadRows([['PRIVATE','Household replay','Operating only','USD per trip',unit().toFixed(2),'All arrivals',(unit()*data.served).toFixed(2)],Object.keys(state),Object.values(state),[],cols,
       ...data.path.map(q=>Object.values(q).map(v=>typeof v==='number'&&!Number.isInteger(v)?v.toFixed(2):v))],'Tank-replay-private');
    };
    panel.onchange=calc;rate.oninput=updateCharge;
    $('#wt-reset').onclick=reset;
    $('#wt-summer').onclick=()=>{mode='summer';paint()};
    $('#wt-worst').onclick=()=>{mode='low';paint()};
    calc();
    return reset;
  }
  function start(){
    if(!pending)pending=Promise.all(['supply-comparison','supply-clocks','supply-prices','cistern-calendar','cistern-delay','cistern-calls'].map(load)).then(data=>{
      change=compare(...data.slice(0,3));delivery=replay(...data.slice(3));
      return true;
    }).catch(err=>{pending=null;console.error('Supply comparison',err);fail(home,start);fail(tank,start);return false});
    return pending;
  }
  return {start,async open(which){
    if(!await start())return;
    if(which==='tank'){delivery();moveToNote(tank)}
    else{change(which);moveToNote(desk)}
  }};
}
