'use strict';
// Native HLS on Apple devices and the local hls.js distribution in MSE browsers.
// The same six-second fragments can also be saved as one regular MP4 with chapters.
const RanchFilm=(()=>{
  const base=lang=>'film/'+lang+'/';
  let player=null,saved=null,pending;
  const objectURL=(name,file)=>{
    if(saved)URL.revokeObjectURL(saved.url);
    saved={name,file,url:URL.createObjectURL(file)};
    return saved;
  };
  async function fetchBytes(url,signal,length){
    let message;
    for(let i=0;i<3;i++){
      signal.throwIfAborted?.();
      try{
        const r=await fetch(url,{signal,referrerPolicy:'no-referrer'});
        if(!r.ok)throw Error('File unavailable');
        const data=new Uint8Array(await r.arrayBuffer());
        if(length&&data.byteLength!==length)throw Error('Incomplete transfer');
        return data;
      }catch(e){if(signal.aborted)throw e;message=e}
    }
    throw message;
  }
  async function collect(lang,progress,signal){
    const dir=base(lang);
    const [json,index]=await Promise.all(['record.json','offsets.bin'].map(p=>fetchBytes(dir+p,signal)));
    const meta=JSON.parse(new TextDecoder().decode(json));
    const rows=new DataView(index.buffer,0,meta.entries*12);
    // Read the mux order with a three-fragment window. Keep large buffers out of the JS heap.
    const recent=new Map([[-1,index.subarray(meta.entries*12)]]);
    const parts=[],bytes=meta.parts,queue=[];
    let count=0,total=0,block=new Uint8Array(2**22),used=0;
    const next=()=>{
      if(count<bytes.length){
        const n=count++;
        queue.push(fetchBytes(dir+String(n).padStart(3,'0')+'.m4s',signal,bytes[n]).then(data=>({data}),error=>({error})));
      }
    };
    for(let k=0;k<3;k++)next();
    for(let pos=0;pos<rows.byteLength;pos+=12){
      const id=rows.getInt32(pos,true),offset=rows.getUint32(pos+4,true),size=rows.getUint32(pos+8,true);
      if(!recent.has(id)){
        const chunk=await queue.shift();
        if(chunk.error)throw chunk.error;
        if(id>2)recent.delete(id-3);
        recent.set(id,chunk.data);next();
        progress(Math.round(id/bytes.length*100));
      }
      if(size+used>block.length){parts.push(new Blob([block.subarray(0,used)]));used=0}
      const range=recent.get(id).subarray(offset,offset+size);
      if(range.length!==size)throw Error('Invalid packet');
      block.set(range,used);used+=size;total+=size;
    }
    parts.push(new Blob([block.subarray(0,used)]));
    const file=new File(parts,'Rancho-Lumbre-'+lang.toUpperCase()+'.mp4',{type:'video/mp4'});
    if(total!==meta.bytes||file.size!==total)throw Error('Incomplete film');
    return file;
  }
  async function save(lang,button){
    const words=(en,es)=>lang==='es'?es:en;
    if(pending){
      if(pending.button===button){pending.abort.abort();return}
      cancel();
    }
    const before=button.textContent;
    if(!saved||saved.name!==lang){
      const abort=new AbortController();
      pending={button,abort,before};
      const show=n=>button.textContent=words('Cancel','Cancelar')+' · '+n+'%';
      show(0);
      try{
        const file=await collect(lang,show,abort.signal);
        if(abort.signal.aborted)return;
        objectURL(lang,file);
      }catch(e){
        if(!abort.signal.aborted){
          abort.abort();button.textContent=words('Retry save','Reintentar');pending=null;
          return;
        }
      }finally{
        if(pending?.abort===abort){button.textContent=pending.before;pending=null}
      }
      if(abort.signal.aborted)return;
    }
    const file=saved.file;
    if(navigator.share&&navigator.canShare?.({files:[file]})&&navigator.userActivation?.isActive){
      try{await navigator.share({files:[file],title:'Rancho Lumbre'});return}
      catch(e){if(e.name==='AbortError')return}
    }
    const a=document.createElement('a');
    a.href=saved.url;a.download=file.name;
    document.body.append(a);a.click();a.remove();
  }
  function attach(el,lang,at,fail){
    if(player){player.destroy();player=null}
    const url=base(lang)+'index.m3u8';
    const native=el.canPlayType('application/vnd.apple.mpegurl');
    el.preload='auto';
    if(saved?.name===lang){el.src=saved.url;el.load();return}
    if(native&&(/Apple/.test(navigator.vendor)||!window.Hls?.isSupported())){el.src=url;el.load();return}
    if(!window.Hls?.isSupported()){
      if(native){el.src=url;el.load();return}
      throw Error('Unsupported stream');
    }
    let recover=1;
    const h=player=new Hls({startPosition:at,enableWorker:false,maxBufferLength:24,maxMaxBufferLength:36,backBufferLength:30,maxBufferSize:15e6});
    h.on(Hls.Events.ERROR,(_,data)=>{
      if(!data.fatal||player!==h)return;
      if(data.type===Hls.ErrorTypes.MEDIA_ERROR&&recover-->0){h.recoverMediaError();return}
      fail();
    });
    h.attachMedia(el);h.loadSource(url);
  }
  function update(button,label){
    if(pending?.button===button)pending.before=label;
    else button.textContent=label;
  }
  function cancel(){
    if(!pending)return;
    pending.abort.abort();pending.button.textContent=pending.before;pending=null;
  }
  function file(lang){return saved?.name===lang?saved.file:null}
  return {attach,save,update,collect,cancel,file};
})();
