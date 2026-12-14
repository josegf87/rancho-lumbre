'use strict';
// Keep amounts in cents. Numeric IDs are keys into the issued model, never row numbers.
function fieldMath(bids,lib){
  const sum=(xs,f=x=>x)=>xs.reduce((s,t)=>s+f(t),0);
  const round=x=>Math.sign(x)*Math.floor(Math.abs(x)+.50000001);
  const ticks=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000);
  const plus=(date,w)=>new Date(Date.parse(date)+w*604800000).toISOString().slice(0,10);
  const deposit=sum(Object.values(bids.bonds)),owner=sum(bids.owner,r=>round(Number(r.Total)*100));
  const keys=new Map();
  const option=id=>{
    if(!keys.has(id)){
      const v=lib.values[id];
      if(!v)throw Error('Option is not available');
      const t={ID:Number(id)};
      lib.fields.forEach((k,i)=>t[k]=v[i]);keys.set(id,t);
    }
    return keys.get(id);
  };
  function resolve(id,updates){
    const {Case:c,Band:b,Truck:y,Power_hold:w,Route:m}={...option(id),...updates};
    const base=Number(c)*10000+(bids.bands.indexOf(b)+1)*1000;
    if(!lib.full.includes(c))return option(base).ID;
    return option(base+(+y===2?300:200)+Number(w)*10+(Number(m)||1)).ID;
  }
  function schedule(r){
    const a=lib.clocks[r.clock],work=lib.work[r.Case];
    return bids.releases.map((u,i)=>{
      const [begin,end,ready,after]=a[i],[title,drawing]=work[i];
      return {...u,begin,end,ready,after,title,drawing,start:plus(r.Opening,begin),until:plus(r.Opening,end)};
    });
  }
  function analyze(id,changes={},annual,reserve=.10){
    const r=option(id),growth=annual??r.Annual;
    const jobs=schedule(r);
    const timing=Object.fromEntries(jobs.map(t=>[t.ID,[t.begin,t.end]]));
    const lo=r.Study,hi=lo+r.Field;timing.RUN=[lo,hi];
    const unitExt=bids.sizes[r.Case][r.Band];
    const items=bids.items.map((u,i)=>{
      const [qty,unit,base]=bids.prices[unitExt[i]];
      const offer=changes[u.no];
      if(offer!==undefined && (!Number.isSafeInteger(offer)||!qty||offer<=0||offer>1e11))throw Error('Review the trade price');
      return {...u,qty,rate:unit,base,line:offer??base,firm:offer!==undefined,excluded:lib.fixed.includes(u.no)};
    });
    const first=lib.additions.map((u,j)=>({
      no:'F'+(j+1),sheet:j<2?'F08':'F10',item:u.label,tasks:u.tasks,line:r.transfers[j],group:'Delivery'
    }));
    const misc=lib.changes[r.extras].map((n,j)=>{
      const [group,task,ref,item,qty,unit,rate,line,trace]=lib.items[n];
      return {no:'RC'+String(j+1).padStart(2,'0'),item,qty,unit,rate,line,group,ref,trace,tasks:[[task,100]]};
    });
    const transfer=items.find(t=>t.no==='02.06');
    if(transfer?.firm&&r.Route){
      const dx=transfer.line-transfer.base;
      const change=round(transfer.line/4)-round(transfer.base/4);
      first[0].line-=change;first[3].line-=change;
      const credits=misc.filter(t=>t.ref===transfer.no && t.unit==='credit');
      if(credits.length!==2)throw Error('Transfer allocation');
      const unspent=transfer.line-2*round(transfer.line/4);
      credits[0].line=-round(unspent/2);
      credits[1].line=-unspent-credits[0].line;
      for(const t of credits)t.rate=t.line;
    }
    const focal=[...first,...misc];
    const lines=[...items,...focal],installed=sum(items,t=>t.line),current=sum(lines,t=>t.line);
    const locked=sum(items,t=>t.firm&&!t.excluded?t.base:0);
    const risk=Math.max(0,r.Exposed-locked),rise=round(risk*r.Years*growth);
    const direct=current+rise,held=round(direct*reserve),budget=direct+held,gap=bids.cap-budget;
    const capital=budget+owner+deposit;
    const boundaries=[0,4,lo-15,lo-7,lo];
    for(let w=lo+4;w<hi;w+=4)boundaries.push(w);
    boundaries.push(hi);
    const draws=boundaries.slice(0,-1).map((begin,i)=>{
      const end=boundaries[i+1];
      const forfeit=sum(Object.entries(bids.bonds),([k,v])=>timing[k][0]>=begin&&timing[k][0]<end?v:0);
      return {begin,end,held:forfeit,amount:0,name:i<4?'D'+(i+1):'B'+(i-3),start:plus(r.Opening,begin),until:plus(r.Opening,end)};
    });
    const offset=ticks(r.Opening,lib.basis),mixed=Object.keys(changes).length>0;
    let check=0;
    for(const line of lines){
      const mid=sum(line.tasks,([k,pc])=>(timing[k][0]+timing[k][1])*pc/200);
      const moment=r.Tender==='Lock'?Math.min(mid,timing.D16[1]):mid;
      const cost=line.firm||line.excluded?0:round(round(line.line*growth*(mixed?r.Years:(offset+7*moment)/365.25)*1000)/1000);
      line.day=plus(r.Opening,moment);
      line.growth=cost;check+=cost;
      if(!(line.line+cost))continue;
      const spans=[];
      draws.forEach((d,j)=>{
        const weight=sum(line.tasks,([k,pc])=>{
          const [a,b]=timing[k];
          return b===a?0:Math.max(0,Math.min(d.end,b)-Math.max(a,d.begin))*pc/100/(b-a);
        });
        if(weight>0)spans.push([j,weight]);
      });
      if(!spans.length)throw Error('Schedule allocation '+line.no);
      const total=line.line+cost;
      let rem=total;
      spans.forEach(([j,f],i)=>{
        const allocation=i===spans.length-1?rem:round(total*f);
        draws[j].amount+=allocation;rem-=allocation;
      });
    }
    const issued=lib.cash[id];
    const recorded=issued&&!mixed&&growth===r.Annual;
    if(recorded){
      if(draws.length!==issued.length)throw Error('Cash periods');
      draws.forEach((d,j)=>{
        if(d.name!==issued[j][0]||d.held!==issued[j][2])throw Error('Period break');
        d.amount=issued[j][1];
      });
    }else draws.at(-1).amount+=rise-check;
    let total=0,balance=0;
    for(const d of draws){
      total+=d.amount;balance+=d.held;d.cumulative=total;d.cash=total+balance;
    }
    if(total!==direct||balance!==deposit)throw Error('Unreconciled cash movement');
    const bucket={};focal.forEach(t=>bucket[t.group]=(bucket[t.group]||0)+t.line);
    return {r,detail:bids.cases[r.Case],current,installed,held,rise,direct,budget,gap,owner,deposit,capital,items,first,misc,lines,bucket,draws,jobs,growth,reserve,locked,risk,mixed,recorded:!!recorded};
  }
  return {resolve,option,analyze,schedule,plus};
}
if(typeof module!=='undefined'&&module.exports)module.exports=fieldMath;
