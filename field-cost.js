'use strict';
function fieldCosts(tools){
  const {book,escape:e,cap,date,USD,count,sheet,btns,action,bar,dataset,select,sources,json,table,moveToNote,fail,downloadRows,slug,matcher}=tools;
  const b=book.bids,root=$('#ledger'),yard=fieldYard(tools),complete=fieldOffers(tools,yard),daily=siteDays(tools,yard);
  let lib,calc,run,option=b.default,startup=null,annual=null,extra=.1,invalid=false,draw=null,confirm;
  const offers=new Map(),budgets=new Map(),termsByOffer=new Map();
  const bidKey=(id,line)=>id+'-'+line;
  const first=$('.cost-lead'),settings=$('#choices'),results=$('#outcome');
  const flow=$('#path-time'),ledger=$('#divisions'),board=$('#scope-compare'),cash=$('#cashview');
  const order=v=>v<0?'negative':'positive';
  const sign=v=>(v>0?'+':'')+USD(v);
  const fullmoney=q=>USD(q,true);
  const sum=arr=>arr.reduce((v,n)=>v+n,0);
  const fmt=n=>String(Math.round(n*10000)/100);
  const id=p=>String(p.r.ID);
  const title=i=>i+'    '+b.cases[i].Title;
  const sub=(k,v)=>'<span>'+cap(k)+'<b>'+e(v)+'</b></span>';
  const facts=(...pairs)=>'<div class="run-facts">'+pairs.map(x=>sub(...x)).join('')+'</div>';
  const concept=k=>'<div class="frule">'+e(k)+'</div>';
  const tags=k=>lib.plans.find(n=>Number(n.Method)===Number(k));
  const wettest=p=>p.r.Dispatch==='Stop';
  const partial=p=>!p.r.Route;
  const info=t=>'<p class="fminor">'+t+'</p>';
  const sought=(file,term,text)=>'<button class="fld-btn" type="button" data-table="'+e(file)+'.csv" data-seek="'+e(term)+'">'+e(text)+'</button>';
  const templates=p=>lib.detailed.includes(p.r.ID);
  function inspectLine(no){
    const row=ledger.querySelector('details[data-line="'+no+'"]');
    if(!row)return;
    $('#quote-filter').value='';$('#quote-class').value='all';filterTrades();
    row.open=true;row.parentElement.closest('details').open=true;
    requestAnimationFrame(()=>moveToNote(row));
  }
  function change(to){
    option=to;draw=null;annual=budgets.get(to)?.annual??null;extra=budgets.get(to)?.extra??.1;invalid=false;paint(true);
  }
  async function pick(d){
    await start();
    if(!calc)return;
    if(d.workday){await daily.open(d.workday);return;}
    if(d.lock||d.compareRoute){await complete.open(d);return;}
    if(d.yard){await yard.open(d.yard);return;}
    if(d.release)change(+d.release);
    if(d.scope)change(calc.resolve(option,{Case:d.scope}));
    if(d.bid)inspectLine(d.bid);
    else moveToNote(root);
  }
  function summary(p){
    const r=p.r;
    first.dataset.cents=p.budget;
    first.dataset.room=p.gap;
    first.dataset.package=r.ID;
    const isPartial=partial(p),halt=wettest(p);
    const status=isPartial?'Incomplete   /   delivery open':halt?'Stop   /   dispatch failed':p.mixed?'Trade override   /   verify':p.gap<0?'Over the construction cap':r.ARC_days<0?'Time relief needed':'Conditional on approvals';
    const msg=isPartial?'Adds field changes and price movement. Rebuild delivery before comparing with a fully priced case.':halt?'The proposed pours exceed an allowed day. Re-engineer the delivery plan.':
      r.Holds?e(r.Holds):'Verify service, title, carrier, completion and award terms before work.';
    const width=Math.min(100,p.budget/Math.max(b.cap,p.budget)*100);
    const target=100*b.cap/Math.max(b.cap,p.budget);
    const components=[['Installed',p.installed],['Field',p.current-p.installed],['Growth',p.rise],['Reserve',p.held]];
    first.innerHTML='<div class="fld-head">'+cap(r.Case+'  /  '+p.detail.Title)+'<small>'+e(status)+'</small></div>'+
      '<div class="fld-full" aria-live="polite"><span>'+e(isPartial?'Incomplete cost':halt?'Failed method':'Construction with reserve')+'</span><b>'+USD(p.budget)+'</b></div>'+
      (isPartial||halt?'<p class="failprice">'+(isPartial?'No price for the final approach':'Do not award on this total')+'</p>':'<p class="delta '+order(p.gap)+'">'+USD(Math.abs(p.gap))+' '+(p.gap<0?'over':'under')+' '+USD(b.cap)+'</p>')+
      '<div class="fsum" style="--goal:'+target+'%;--progress:'+width+'%"><div>'+components.map(([k,n],i)=>'<i class="fpart'+i+'" style="width:'+Math.max(0,n/p.budget*100)+'%"></i>').join('')+'</div></div>'+
      '<div class="fp-captions">'+components.map(([k,n],i)=>'<span><i class="fpart'+i+'"></i>'+e(k)+'<b>'+USD(n)+'</b></span>').join('')+'</div>'+
      '<div class="fstatus">'+msg+(isPartial?'':' At three yards, the first haul test allows 30 minutes per truck plus 10 for each paired load.')+'</div>';
  }
  function controls(p){
    const r=p.r;
    const sets=Object.keys(b.cases).sort();
    const opts=sets.map(x=>[x,title(x)+(lib.full.includes(x)?'':'  ·  Site only')]);
    const method=partial(p)?[[0,'Site only · delivery open']]:lib.plans.map(t=>[t.Method,t.Method+'  '+t.Name]);
    const band=b.bands.map(s=>[s,s[0].toUpperCase()+s.slice(1)]);
    settings.innerHTML='<div class="fp-pick">'+cap('Compare an option')+btns(...b.compare.slice(0,4).map((n,j)=>action('price',n,['Film','Keep glass','Trim glass','Narrow drive'][j],n===option?'chosen':'')))+'</div>'+
      '<div class="finputs">'+select('Scope','price-case',opts,r.Case,'wide')+
      select('Purchase plan','price-method',method,r.Route)+select('Rate band','price-band',band,r.Band)+
      select('Earth carrier','price-truck',partial(p)?[[0,'Unpriced']]:[[3,'3 cy loads'],[2,'2 cy loads']],r.Truck)+
      select('Power hold','price-wait',partial(p)?[[0,'Unpriced']]:[[4,'4 weeks'],[1,'1 week'],[0,'No hold']],r.Power_hold)+
      '<label class="flabel">Annual rise, %<input type="number" id="price-rise" min="0" max="50" step="any" inputmode="decimal" value="'+fmt(p.growth)+'"></label>'+
      '<label class="flabel">Reserve, %<input type="number" id="price-reserve" min="0" max="50" step="any" inputmode="decimal" value="'+fmt(p.reserve)+'"></label></div>'+
      '<p class="fo-desc">'+e(partial(p)?'This layout lacks a tested handoff for the whole job. Only a site estimate is available.':tags(r.Route).Description)+'</p>'+
      '<div class="fo-links">'+action('downloadcase','totals','Export this case ↓')+action('undobids','','Reset case')+'</div><p id="fp-error" hidden role="alert"></p>';
    if(partial(p))['method','wait','truck'].forEach(k=>$('#price-'+k).disabled=true);
    for(const [k,col]of Object.entries({case:'Case',method:'Route',band:'Band',truck:'Truck',wait:'Power_hold'})){
      $('#price-'+k).onchange=ev=>change(calc.resolve(option,{[col]:ev.target.value}));
    }
    const reset=$('[data-undobids]');
    reset.onclick=()=>{
      if(confirm&&reset.dataset.ask==='yes'){
        clearTimeout(confirm);confirm=null;offers.delete(option);budgets.delete(option);for(const item of b.items)termsByOffer.delete(bidKey(option,item.no));change(option);return;
      }
      reset.dataset.ask='yes';reset.textContent='Clear changes?';clearTimeout(confirm);
      confirm=setTimeout(()=>{reset.removeAttribute('data-ask');reset.textContent='Reset case';confirm=null},4000);
    };
    $('[data-downloadcase]').onclick=exportCase;
    for(const input of [$('#price-rise'),$('#price-reserve')])input.oninput=()=>{validate()};
  }
  function validate(){
    const rates=[$('#price-rise'),$('#price-reserve')];
    const bad=rates.some(i=>i.value===''||!i.validity.valid)||all('input[data-entry]',ledger).some(i=>!i.validity.valid);
    invalid=bad;
    $('#fp-error').hidden=!bad;
    $('#fp-error').textContent=bad?'Use 0–50% and a positive quoted price with at most two decimals. Clear the input to restore the estimate. The last valid price remains shown.':'';
    $('[data-downloadcase]').disabled=bad;
    if(!bad){
      annual=rates[0].valueAsNumber/100;extra=rates[1].valueAsNumber/100;
      const changes={};
      for(const i of all('input[data-entry]',ledger))if(i.value!=='')changes[i.dataset.entry]=Math.round(i.valueAsNumber*100);
      offers.set(option,changes);budgets.set(option,{annual,extra});paint(false);
    }
  }
  function additions(p){
    function ext(t){
      return '<div class="fprice-item"><div><b>'+e(t.no+'  ·  '+t.item)+'</b><small>'+e(t.ref?t.ref+'  /  '+t.tasks[0][0]+'  ·  '+count(t.qty)+' '+t.unit+' × '+fullmoney(t.rate):t.tasks[0][0])+'</small></div><strong>'+fullmoney(t.line)+'</strong>'+
        btns(t.sheet?sheet(t.sheet):dataset(t.trace+'.csv','Basis ↗'))+'</div>';
    }
    const names={'Delivery':'First transfer and pumping','Rock':'Rock and pool spoil','Ready-mix':'Concrete beyond the first study','Freight':'Balance of freight','Field plant':'Field, pump and treatment','Soil':'Conditional imported soil','Coordination':'Changes to crew and sequence','Time':'Field time'};
    return Object.entries(p.bucket).filter(([key,v])=>v||key!=='Delivery').map(([group,value])=>{
      const list=[...p.first,...p.misc].filter(t=>t.group===group);
      return '<details class="price-sub" data-bucket="'+e(group)+'"><summary>'+e(names[group]||group)+'<b>'+fullmoney(value)+'</b></summary>'+list.map(ext).join('')+'</details>';
    }).join('');
  }
  function priceOut(p){
    const r=p.r,u=p.detail;
    const open=all('details[open]',results).map(s=>s.dataset.bucket);
    let html='<div class="fo-plan"><div>'+cap('Package '+id(p)+'     /     '+e(r.Band))+'<h4>'+e(u.Title)+'</h4><p>'+e(u.Why)+'</p></div><div>'+
      facts(['Position',u.Pad],['Entry',partial(p)?u.Drive:(r.Crossing==='W14'?'14 ft exception':'12 ft')],['Deck',u.Deck],['Water',u.Water],['Waste',u.Waste],['Power',u.Power],['Windows',u.Openings],['Loop',u.Loop],['Court',u.Tennis])+'</div></div>'+
      '<div class="fo-result"><div>'+cap('Construction   /   USD')+
      '<button class="finst" data-seetrades><span>Installed trade lines ↘</span><b>'+fullmoney(p.installed)+'</b></button>'+additions(p)+
      '<div class="frprice">Price movement<b>'+fullmoney(p.rise)+'</b></div><div class="frprice">Direct construction<b>'+fullmoney(p.direct)+'</b></div><div class="frprice">Reserve at '+fmt(p.reserve)+'%<b>'+fullmoney(p.held)+'</b></div><div class="frprice ft-price">'+(partial(p)?'Before access':wettest(p)?'Failed dispatch':'Total construction')+'<b>'+fullmoney(p.budget)+'</b></div></div>'+
      '<div>'+cap('Time and cash')+facts(['Field start',date(r.Field_start)],['On site',r.Field+' weeks'],['To first use',r.Use+' weeks'],['ARC days left',r.ARC_days],['Contents',USD(p.owner)],['Deposits',USD(p.deposit)])+
      '<div class="funder">'+cap('With contents & deposits')+'<b>'+fullmoney(p.capital)+'</b><span>Before land, borrowing and builder profit</span></div>'+
      info('Exposed cost '+fullmoney(p.risk)+' at '+fmt(p.growth)+'% simple growth for '+r.Years.toFixed(3)+' weighted years. '+(p.mixed?'New quotes remove their original exposed sums at that blended date. Verify all terms and delivery credits.':'Date of purchase follows the selected plan.'))+
      btns(action('read','sequence','See the dates'),action('trees',u.Variant,'Check trees'),sheet('K07','Cost trace'),sheet('K10','Shortlist'))+'</div></div>';
    results.innerHTML=html;
    all('details',results).forEach(t=>t.open=open.includes(t.dataset.bucket));
    $('[data-seetrades]').onclick=()=>moveToNote(ledger);
  }


  function comparison(p){
    const rows=[...new Set([option,...b.compare,302247,342248,292248,512248,522248])];
    board.innerHTML='<div class="fcompare">'+rows.map(n=>{
      const g=n===option?p:calc.analyze(n);
      const t=g.r;
      return '<button type="button" data-price="'+n+'" class="fp-alternative'+(n===option?' active':'')+'"><span>'+cap(t.Case+' / '+(t.Route||'—'))+
        '<b>'+e(g.detail.Title)+'</b><small>'+e(t.Band+' · '+t.Crossing+' · '+(tags(t.Route)?.Name||'Delivery missing'))+'</small></span>'+
        '<span><b>'+USD(g.budget)+'</b><small>'+e(partial(g)?'Access open':wettest(g)?'Dispatch fails':t.Field+' weeks · '+t.ARC_days+' d to limit')+'</small></span>'+
        '<strong class="'+order(g.gap)+'">'+(partial(g)||wettest(g)?'Hold':sign(g.gap))+'</strong><i>↗</i></button>';
    }).join('')+'</div>'+info('Select a row to load the scope and buying plan. The active row reflects your inputs. Other rows show the original comparison. A positive balance is available only if outstanding holds are resolved.');
  }
  const terms=new Map();
  function filterTrades(){
    const val=$('#quote-filter').value,good=matcher(val),choice=$('#quote-class').value;
    let matches=0;
    for(const grouping of all('details.fdivision',ledger)){
      let amount=0;
      for(const line of all('details[data-line]',grouping)){
        const code=line.dataset.line;
        const ok=good(terms.get(code))&&(choice==='all'||(choice==='edited'?line.classList.contains('edited'):line.dataset.included===choice));
        line.hidden=!ok;
        if(ok)amount++;
      }
      grouping.hidden=amount===0;matches+=amount;
      if(val||choice==='edited')grouping.open=!!amount;
    }
    $('#quotes-found').textContent=count(matches)+' of '+b.items.length+' lines';
  }
  function assigned(p,t){
    return p.misc.filter(x=>x.line&&x.ref===t.no);
  }
  const shared={
    'Foundation stone':'05.01 08.01 08.08','Bar, mesh, tendons':'05.01 08.01 08.08',
    'Framing packs':'05.02 08.02 08.08','Stone pallets':'05.08 08.03',
    'Mortar and plaster':'05.08 05.09 08.03','Cabinets and tops':'07.07 07.09',
    'Doors, tile and appliances':'07.03 07.04 07.05 07.10 08.04 08.06 08.09',
    'MEP equipment and pipe':'04.05 04.06 04.07 04.08 04.19 04.20 04.23 04.27 04.30 04.31 06.01 06.03 06.05 06.06 06.07 06.10',
    'Rock walls and planting':'03.31 03.37 10.01 10.02 10.03',
    'Propane and utility set':'04.01 04.29','Recomputed field time':'02.01 02.02 02.03 02.04',
    'Sport materials':'12.04 12.05 12.06 12.07 12.08'
  };
  function scoped(p,t){
    return p.misc.filter(x=>x.line&&x.ref!==t.no&&shared[x.item]?.split(' ').includes(t.no));
  }
  function balanceNote(t){
    const direct=assigned(run,t),shared=scoped(run,t),total=sum(direct.map(d=>d.line));
    if(!direct.length&&!shared.length)return '';
    return '<div class="t-basis">'+cap('Already carried outside this line')+
      (direct.length?'<b>'+fullmoney(total)+' net</b>':'')+
      [...direct,...shared].map(d=>'<div><span>'+d.no+'  ·  '+e(d.item)+(shared.includes(d)?' (shared)':'')+'</span><b>'+fullmoney(d.line)+'</b></div>').join('')+
      info('Remove overlap from a supplier’s figure. Shared items are shown in full for coordination. The total includes each charge once.')+'</div>';
  }
  function offerBuilder(no){
    const t=run.items.find(t=>t.no===no);
    if(!t||!t.qty)return;
    const key=bidKey(option,no);
    const prev=termsByOffer.get(key);
    const vars=[
      ['qty','Measured quantity, '+t.unit,t.qty,'any'],
      ['rate','Quoted unit rate, USD',(t.rate/100).toFixed(2),'.01'],
      ['tax','Tax omitted',0,'.01'],
      ['freight','Access omitted',0,'.01'],
      ['extra','Other exclusions',0,'.01'],
      ['credit','Less overlap & credits',0,'.01']
    ];
    const context=run;
    const fields=vars.map(([k,label,def,step])=>'<label class="flabel">'+e(label)+'<input data-term="'+k+'" type="number" step="'+step+'" min="0" max="1000000000" inputmode="decimal" required value="'+(prev?.[k]??def)+'"></label>').join('');
    tools.panel('offer',no,t.no+'    '+t.item,'Quote comparison   /   '+option,
      '<div class="fr-scroll"><div class="fq-body"><div><p>'+e(t.basis)+'</p>'+
      '<p>Test one installed line. Keep the separately priced field work out of the input. Changing the quantity here changes this quote only. Recheck the drawing, material quantities and delivery if the geometry moves.</p>'+balanceNote(t)+
      '<p>Only carry this figure as protected if the terms cover its purchase date and scope. Keep the accepted offer, bidder, expiry and exclusions in the workbook.</p></div><div>'+
      '<div class="finputs">'+fields+'</div><div class="fq-calc" aria-live="polite"></div>'+
      '<div class="fld-actions">'+action('usequote',no,'Use this price')+action('cancelquote',no,'Cancel')+'</div></div></div></div>');
    const root=tools.dialog,apply=$('[data-usequote]',root),value=$('.fq-calc',root);
    const inputs=all('[data-term]',root);
    let detail,usd;
    function compute(){
      detail=Object.fromEntries(inputs.map(i=>[i.dataset.term,i.valueAsNumber]));
      const {qty,rate,tax,freight,extra:other,credit}=detail;
      const toCents=z=>Math.round(z*100);
      const supply=Math.round(qty*toCents(rate)+1e-7);
      usd=supply+toCents(tax)+toCents(freight)+toCents(other)-toCents(credit);
      apply.disabled=!inputs.every(i=>i.validity.valid)||!(qty>0&&rate>0&&usd>0&&usd<=1e11);
      if(apply.disabled){value.textContent='Use a positive rate, quantity and net price. Enter zero for an unused adjustment.';return}
      const updated=calc.analyze(option,{...offers.get(option),[no]:usd},annual??undefined,extra);
      value.innerHTML=cap('Installed, protected')+'<b>'+fullmoney(usd)+'</b>'+
        '<span>Quantity × rate <b>'+fullmoney(supply)+'</b></span><span>Trade change <b>'+sign(usd-t.base)+'</b></span>'+
        '<span>After price movement and reserve <b>'+sign(updated.budget-context.budget)+'</b></span>'+
        '<span>'+(partial(updated)?'Subtotal before access':wettest(updated)?'Hold for delivery':'Construction')+' <b>'+fullmoney(updated.budget)+'</b></span>';
    }
    for(const input of inputs)input.oninput=compute;
    compute();
    $('[data-cancelquote]',root).onclick=tools.leave;
    apply.onclick=()=>{
      compute();if(apply.disabled)return;
      termsByOffer.set(key,detail);
      const field=ledger.querySelector('input[data-entry="'+no+'"]');
      field.value=(usd/100).toFixed(2);tools.leave();validate();
    };
  }
  function tradeRow(t){
    const stages=t.tasks.map(([k,pc])=>k==='RUN'?action('read','sequence','All field weeks'):action('phaseid',k,k+'  ·  '+pc+'%'));
    const art=sheet(t.sheet);
    const paths=book.gates.filter(z=>z.Budget.includes(t.no)).map(z=>action('inspect',z.ID,z.ID+' '+z.Package));
    const controls=book.checks.filter(z=>z.Trade.includes(t.no)).map(z=>action('inspect',z.Hold,z.Hold+' '+z.System));
    const readonly=t.no==='02.06'&&!partial(run);
    const offer=!t.qty?info('No quantity in this case. A change in scope needs the corresponding site and delivery test.'):readonly?info('Credited to the delivery calculation on this route. Use the workbook to replace the transfer quote as a single scope.'):'<label class="flabel">Protected line total, USD<input type="number" min=".01" max="1000000000" step=".01" inputmode="decimal" data-entry="'+t.no+'" placeholder="Use estimate" value="'+(t.firm?(t.line/100).toFixed(2):'')+'"></label>';
    terms.set(t.no,slug([t.no,t.item,t.basis,t.sheet,t.Activities,t.family,t.kind].join(' ')));
    return '<details class="ftrade" data-line="'+t.no+'" data-included="'+(t.qty?'active':'unused')+'"><summary><small>'+t.no+'</small><b>'+e(t.item)+'</b><span>'+e(count(t.qty)+' '+t.unit+' × '+fullmoney(t.rate))+'</span><strong>'+fullmoney(t.line)+'</strong></summary>'+
      '<div class="ft-body"><div>'+cap(t.family+'   ·   '+t.kind)+'<p>'+e(t.basis)+'</p>'+btns(art,...stages,...paths,...controls,sought('bid-sheet',t.no,'Bid line'))+balanceNote(t)+'</div><div>'+offer+
      '<p class="fminor"><span class="quote-base"></span></p>'+(t.qty&&!readonly?action('levelquote',t.no,'Work from unit price ↗'):'')+'</div></div></details>';
  }
  function trades(p,reset){
    if(reset){
      ledger.innerHTML='<div class="trade-bar">'+bar('quote-filter','Trade search','Reference, trade, drawing, scope')+
       select('Show','quote-class',[['all','All packages'],['active','In this scope'],['unused','Inactive'],['edited','My changes']],'all')+
       '<span id="quotes-found"></span><div id="quote-live"></div></div>'+
       info('Open any trade to inspect its quantity, basis, drawing and place in the schedule. A replacement is the entire protected installed line before growth. Blank restores the allowance. Quotes stay in this tab for this exact combination. Export before leaving.')+
       Object.entries(b.groups).sort((a,c)=>a[0].localeCompare(c[0])).map(([g,t])=>{
         const parts=p.items.filter(t=>t.group===g);
         return '<details class="fdivision" data-group="'+g+'"><summary>'+cap(g)+'<b>'+e(t)+'</b><span>'+parts.length+' lines</span><strong></strong></summary>'+parts.map(tradeRow).join('')+'</details>';
       }).join('');
      $('#quote-filter').oninput=$('#quote-class').onchange=filterTrades;
      ledger.oninput=event=>{if(event.target.dataset.entry){termsByOffer.delete(bidKey(option,event.target.dataset.entry));validate()}};
    }
    $('#quote-live').textContent=(partial(p)||wettest(p)?'Hold · ':'')+USD(p.budget);
    const byCode=new Map(p.items.map(t=>[t.no,t]));
    for(const details of all('details[data-line]',ledger)){
      const t=byCode.get(details.dataset.line);
      details.classList.toggle('edited',t.firm);
      $('strong',details).textContent=fullmoney(t.line);
      $('.quote-base',details).textContent='Original '+fullmoney(t.base)+' · '+(t.firm?'Term protected. Verify scope and validity.':t.excluded?'Fixed allowance':'Price date '+date(t.day)+' · change '+fullmoney(t.growth));
    }
    all('details.fdivision',ledger).forEach(d=>{
      $('summary strong',d).textContent=fullmoney(sum(p.items.filter(t=>t.group===d.dataset.group).map(t=>t.line)));
    });
    filterTrades();
  }
  function cashPlan(p){
    const max=Math.max(...p.draws.map(a=>a.amount));const peak=p.draws.findIndex(a=>a.amount===max);
    draw=draw===null||draw>=p.draws.length?peak:draw;
    const drawButtons=p.draws.map((t,i)=>'<button type="button" aria-label="'+t.name+' '+USD(t.amount)+'" data-draw="'+i+'" style="--fill:'+Math.max(1,100*t.amount/max)+'%"><i></i><span>'+t.name+'</span></button>').join('');
    cash.innerHTML='<div class="fld-cash"><div>'+cap('Earned cost by period  /  '+p.r.ID)+'<div class="cash-bars">'+drawButtons+'</div></div><aside class="fdraw" aria-live="polite"></aside></div>'+
      info('Highest draw '+p.draws[peak].name+' · '+fullmoney(max)+'. Select a bar for dates and held cash. D covers preparation. B covers field work. The reserve and owner purchases are outside these draws. The supplier may require earlier deposits. '+(p.recorded?'Matches the issue funding sheet.':'Dates follow the selected sequence. Payments are allocated to trade activity.'))+
      (templates(p)?btns(sought('release-draws',id(p),'Open issued funding'),sought('release-price',id(p),'Check exposure')):'');
    function show(k){
      draw=k;
      all('[data-draw]',cash).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===k)));
      const t=p.draws[k];
      $('.fdraw',cash).innerHTML=cap(t.name+'   /   '+date(t.start)+' – '+date(t.until))+'<b>'+fullmoney(t.amount)+'</b>'+
       '<span>Earned to date <strong>'+USD(t.cumulative)+'</strong></span><span>Tied deposits <strong>'+USD(t.cash-t.cumulative)+'</strong></span><span>Direct and held <strong>'+fullmoney(t.cash)+'</strong></span>';
    }
    all('[data-draw]',cash).forEach((el,i)=>el.onclick=()=>show(i));show(draw);
  }
  function periodRow(t,until,full){
    const post=t.ID.startsWith('Z');
    const works=run.items.filter(v=>v.tasks.some(item=>item[0]===t.ID)&&v.line);
    const ops=run.misc.filter(v=>v.tasks[0][0]===t.ID&&v.line);
    const gates=book.gates.filter(g=>g.Activity.split(/[^A-Z0-9]+/).includes(t.ID));
    const holds=book.checks.filter(g=>g.Activity.includes(t.ID));
    const rows=btns(sheet(t.drawing),...gates.map(g=>action('inspect',g.ID,g.ID+' '+g.Package)),...holds.map(g=>action('inspect',g.Hold,g.Hold+' '+g.System)));
    const starts=100*t.begin/until;
    return '<details class="fp-row '+(!t.ready&&!post?'drives':'')+'" data-op="'+t.ID+'" data-critical="'+(!post&&!t.ready)+'"><summary>'+cap(t.ID)+'<b>'+e(t.title)+'</b><span>'+date(t.start)+'<small>'+date(t.until)+'</small></span><span>'+(t.end-t.begin?((t.end-t.begin)+' wk'):'Gate')+'<small>'+(post?'Later':t.ready?t.ready+' float':'Critical')+'</small></span>'+
      '<i class="fp-track"><i style="left:'+starts+'%;width:'+Math.max(.7,100*(t.end-t.begin)/until)+'%"></i></i></summary>'+
      '<div class="fp-detail"><div>'+cap(t.Lead)+'<p>'+e(t.Release)+'</p>'+rows+'</div><div>'+cap('After   /   '+(t.after||'Start'))+
      btns(...works.map(w=>action('bid',w.no,w.no+' '+w.item)))+
      (ops.length?info('Field changes · '+ops.map(w=>e(w.no+' '+w.item)+' '+USD(w.line)).join('  •  ')):'')+'</div></div></details>';
  }


  function sequence(p,reset=false){
    if(!reset&&flow.firstElementChild)return;
    const r=p.r,end=Math.max(...p.jobs.map(t=>t.end));
    const plan=partial(p)?'Unpriced route':wettest(p)?'Delivery fails':'Conditional program';
    const o=t=>(t<0?Math.abs(t)+' d late':t+' d left');
    const allGates=p.jobs.filter(t=>t.begin===t.end);
    const pieces=[
      ['D','Before release',r.Study+' weeks'],
      ['H','In the field',r.Field+' weeks'],
      ['Z','Closeout',r.Use-r.Study-r.Field+' weeks']
    ];
    const terms=new Map(p.jobs.map(t=>[t.ID,slug([t.ID,t.Lead,t.after,t.drawing,t.title,t.Release].join(' '))]));
    flow.innerHTML='<div class="fcalendar"><div>'+cap(plan+'    /    '+r.ID)+'<h4>'+e(r.Case+'    '+p.detail.Title)+'</h4>'+
      info(e((tags(r.Route)?.Name||'Site only')+' · '+r.Band+' · '+(partial(p)?'access duration to be added':r.Truck+' cy · '+r.Power_hold+' weeks for power')))+
      btns(action('read','cost','Change case'),sheet('K06'),sheet('K08'),templates(p)?sought('release-calendar',id(p),'Calendar data'):'')+'</div>'+
      facts(['Study start',date(r.Opening)],['Break ground',date(r.Field_start)],['Physical finish',date(r.Physical)],['Owner release',date(r.Owner)],['To site limit',o(r.ARC_days)],['If review counts',o(r.Review_days)])+'</div>'+
      '<div class="fnotice'+(wettest(p)||partial(p)||r.ARC_days<0?' bad':'')+'">'+cap('Before adopting dates')+
      '<p>'+e(partial(p)?'These dates exclude final delivery. Rebuild the carrier plan before promising dates.':wettest(p)?'Dispatch exceeds the test day. Re-plan the affected pours before relying on these dates.':r.Holds||'Keep written service dates and authority sign-offs ahead of the field start.')+' '+
      (r.Review_days<0?'Get the completion definition or written time relief before starting. ':'')+
      (r.Renew_by?'Start the renewal check by '+date(r.Renew_by)+'.':'')+'</p></div>'+
      '<div class="fp-tools">'+bar('path-search','Find an activity','Try H09, power, glazing')+
      select('Show','path-filter',[['all','All activities'],['critical','Zero float'],['gate','Milestones'],['D','Preconstruction'],['H','Site and buildings'],['Z','Closeout']],'all')+
      '<small id="path-found" class="fminor" aria-live="polite"></small></div>'+
      info('The bar runs from the opening study to owner release. Rust shows zero float to physical finish. Dates mark the start of each work period and the boundary after its final week. Open an activity for its predecessors, accountable lead, sign-offs and trade lines.')+
      pieces.map(([k,h,span])=>'<div class="fp-section" data-period="'+k+'"><div class="frule">'+e(h)+'<span>'+span+'</span></div>'+
        p.jobs.filter(t=>t.ID.startsWith(k)).map(t=>periodRow(t,end)).join('')+'</div>').join('');
    const query=$('#path-search'),mode=$('#path-filter');
    function filter(){
      const predicate=matcher(query.value);let found=0;
      for(const el of all('[data-op]',flow)){
        const test=mode.value;
        const id=el.dataset.op;
        const show=predicate(terms.get(id))&&(test==='all'||test==='critical'&&el.dataset.critical==='true'||test==='gate'&&allGates.some(t=>t.ID===id)||test===id[0]);
        el.hidden=!show;if(show)found++;
      }
      for(const el of all('[data-period]',flow))el.hidden=!el.querySelector('[data-op]:not([hidden])');
      $('#path-found').textContent=found+' of '+p.jobs.length+' steps';
    }
    query.oninput=mode.onchange=filter;
    filter();
  }
  function exportCase(){
    if(invalid||!run)return;
    const p=run,r=p.r;
    const money=v=>Number.isFinite(v)?(v/100).toFixed(2):'';
    const info=[
      ['Rancho Lumbre','Builder model','USD','Concept only · verify quantities, rights and offers'],
      ['Option',r.ID,p.detail.Title,partial(p)?'Incomplete · access open':wettest(p)?'Stop · dispatch failed':p.mixed?'Includes protected quote entries':'Conditional'],
      ['Scope',r.Case,p.detail.Variant,p.detail.Why],
      ['Band',r.Band,'Buying plan',tags(r.Route)?.Name||'Site only'],
      ['Truck cy',r.Truck,'Power hold weeks',r.Power_hold],
      ['Crossing',r.Crossing,'Paired yard',r.Pair],
      ['Holds',r.Holds],
      ['Price growth %',p.growth*100,'Years',r.Years],
      ['Reserve %',p.reserve*100,'Price date','December 2026'],
      ['Build cap',money(b.cap)],
      ['Installed',money(p.installed)],
      ...Object.entries(p.bucket).map(([k,v])=>[k,money(v)]),
      ['Current',money(p.current)],['Exposed',money(p.risk)],['Price movement',money(p.rise)],
      ['Direct',money(p.direct)],['Reserve',money(p.held)],['Construction',money(p.budget)],
      ['Construction balance',partial(p)||wettest(p)?'No release':money(p.gap)],
      ['Loose contents',money(p.owner)],['Tied deposits',money(p.deposit)],['Construction + owner + tied',money(p.capital),'Excludes acquisition, financing and builder profit'],
      ['Field weeks',r.Field,'ARC days to physical',r.ARC_days,'ARC days to final review',r.Review_days],
      ['Study',r.Opening,'Field',r.Field_start,'Physical',r.Physical,'First use',r.Owner],
      [],['Ref','Group','Description','Qty','Unit','Unit rate','Original','Protected input','Used','Price change','Sheet or table','Activities','Basis / credit'],
      ...[...p.items,...p.first,...p.misc].map(t=>[t.no,t.group,t.item,t.qty,t.unit,money(t.rate),money(t.base??t.line),t.firm?money(t.line):'',money(t.line),money(t.growth),t.sheet||t.trace,t.tasks.map(([k,q])=>k+' '+q+'%').join(' / '),t.basis||t.ref]),
      [],['Quote build-up','Qty','Unit USD','Tax omitted','Access omitted','Other exclusions','Less credits'],
      ...p.items.filter(t=>termsByOffer.has(bidKey(option,t.no))).map(t=>{const v=termsByOffer.get(bidKey(option,t.no));return [t.no,v.qty,v.rate,v.tax,v.freight,v.extra,v.credit]}),
      [],['Period','Start','Through boundary','Earned','Cumulative','With held deposits'],
      ...p.draws.map(t=>[t.name,t.start,t.until,money(t.amount),money(t.cumulative),money(t.cash)]),
      [],['ID','Activity','Start','Finish boundary','Weeks','Float weeks','After','Lead','Release','Drawing'],
      ...p.jobs.map(t=>[t.ID,t.title,t.start,t.until,t.end-t.begin,t.ready,t.after,t.Lead,t.Release,t.drawing])
    ];
    downloadRows(info,'Rancho-Lumbre-'+r.ID+(p.mixed?'-quoted':''));
  }
  function paint(reset=false){
    run=calc.analyze(option,offers.get(option)||{},annual??undefined,extra);
    if(reset)controls(run);
    summary(run);priceOut(run);trades(run,reset);cashPlan(run);comparison(run);sequence(run,reset);
  }
  async function start(){
    yard.start();complete.start();daily.start();
    if(startup)return startup;
    const placeholder='<div class="floading" role="status">Opening the trade ledger…</div>';
    first.innerHTML=flow.innerHTML=placeholder;
    startup=(async()=>{
      try{
        lib=await json('logic');calc=fieldMath(b,lib);
        paint(true);
      }catch(error){
        console.error('Cost study',error);calc=null;startup=null;
        fail(first,start);fail(flow,start);
      }
    })();
    return startup;
  }
  document.addEventListener('click',event=>{
    const el=event.target.closest('button');if(!el||!calc)return;
    if(el.dataset.levelquote)offerBuilder(el.dataset.levelquote);
    if(el.dataset.price){
      change(+el.dataset.price);
      moveToNote(root);
    }
    if(el.dataset.phaseid){
      const id=el.dataset.phaseid;
      tools.route('sequence',true);
      const field=$('#path-search');
      field.value='';$('#path-filter').value='all';field.oninput();
      moveToNote(all('[data-op]',flow).find(d=>d.dataset.op===id)||flow);
    }
  });
  return {start,select:pick};
}

// Daily commitments are loaded from the same issue as the delivery and pool tables.
function siteDays(tools,yard){
  const {escape:e,cap,select,date,count,moveToNote,downloadRows,sheet,fail}=tools;
  const box=$('#site-week'),nav=$('#sv-controls'),map=$('#sv-map'),calendar=$('#sv-calendar'),detail=$('#sv-detail');
  const fullDate=s=>new Date(s+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  let pending,days,slots,months,key='',lookup,byday,work;
  const jumps=[['2027-07-15','Rig'],['2027-09-10','Grading'],['2027-11-15','Slab'],['2028-04-12','Paving'],['2028-05-08','Swaps'],['2028-05-11','Fill'],['2028-08-04','Close']];
  const kind=t=>t.Kind;
  const operations=s=>byday.get(s)||[];
  const getColor=a=>a.some(z=>z==='Wet')?'rose':a.some(z=>z==='Hold')?'sand':a.some(z=>z==='Pool')?'blue':a.some(z=>['Early','Set','Close'].includes(z))?'clay':a.includes('Delivery')?'sage':'';
  function selectDay(s,refocus=false){
    if(!lookup.has(s))return;
    key=s;
    const item=lookup.get(s),jobs=operations(s),k=jobs.map(kind),month=s.slice(0,7),num=+s.slice(-2);
    const part=months.get(month);
    const first=new Date(month+'-01T12:00:00Z').getUTCDay();
    const offset=(first+6)%7+Number(part[0].Day.slice(-2))-1;
    const index=work.get(key);
    $('#sv-month').value=month;
    for(const [id,n]of [['prev',index-1],['next',index+1]])$('#sv-'+id).disabled=!days[n];
    for(const b of all('[data-sv-day]',nav))b.setAttribute('aria-pressed',String(key===b.dataset.svDay));
    calendar.innerHTML='<div class="sv-grid">'+['M','T','W','T','F','S','S'].map(x=>'<span>'+x+'</span>').join('')+
     part.map((r,i)=>{
      const j=operations(r.Day),w=j.map(kind),t=Number(r.Day.slice(-2));
      const text=[fullDate(r.Day),...j.map(p=>p.Job),!j.length?r.Control:''].filter(Boolean).join(' · ');
      return '<button type="button" aria-label="'+e(text)+'" title="'+e(text)+'" aria-pressed="'+(t===num)+'" class="sv-cell '+getColor(w)+(r.Crew_cap==='0'?' off':'')+(r.Crew_cap==='10'?' reduced':'')+'" '+(!i?'style="grid-column:'+((offset%7)+1)+'"':'')+' data-sc-day="'+r.Day+'">'+t+'<span aria-hidden="true">'+(w.includes('Swap')?'<i></i>':'')+(w.includes('WC')?'<b></b>':'')+'</span></button>';
     }).join('')+
     '</div><div class="sv-key">'+[['sage','Delivery'],['rose','Pour'],['sand','Cure'],['blue','Pool'],['clay','Setup'],['bin','Bins'],['wc','Sanitary'],['reduced','Crew ≤ 10']].map(([n,t])=>'<span><i class="'+n+'"></i>'+t+'</span>').join('')+'</div>';
    if(refocus)calendar.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
    const fill=item.Day>='2028-05-10'&&item.Day<='2028-05-18',sealed=/H27/.test(item.Control)||k.includes('Hold');
    const routeSet=new Set(),reasons=[];
    function mark(lines,note){if(lines)for(const line of lines.split(' '))routeSet.add(line);reasons.push(note)}
    if(k.includes('Pool')||fill){
      const water=jobs.some(z=>z.Job==='Receive water');
      if(water)mark('drive setup arrive','Water to the apron, then hose to the yard. Twelve 900-gallon arrivals.');
      else if(item.Day==='2028-05-16')mark('setup','Test both pumps, water and seals before finish.');
      else if(item.Day==='2028-05-17')mark('setup fill','Discharge to the pool in one continuous operation.');
      else mark('setup','Keep temporary water separated through setup and recovery.');
    }else if(k.includes('Wet'))mark('back','Reverse to the F09 stop. Use W08 for the actual truck and finish times.');
    else if(sealed)mark('','Check strength and emergency access before releasing traffic.');
    else{
      if(k.includes('Early'))mark('back drill','Approved rig moves only. Protect the bore and use mats.');
      if(k.includes('Delivery'))mark(jobs.some(p=>p.Task==='D15')?'entry':'drive','One controlled approach. Transfer points vary by load.');
      if(k.includes('Swap'))mark('spur',k.includes('Close')?'Load out before the final surface reset.':'The empty pair waits on the spur during the exchange.');
      if(k.includes('WC')||k.includes('Set'))mark(k.includes('Set')?'vac':'back vac',k.includes('Set')?'Walk in before the first vehicle.':'The service line skirts T293. Work under closure from the stop.');
    }
    for(const g of all('.sv-leg',map))g.style.display=[...routeSet].some(z=>g.classList.contains('sv-'+z))?'inline':'none';
    $('#sv-route').textContent=reasons.join(' ')||(item.Crew_cap==='0'?'No scheduled field shift.':'No vehicle slot set aside. Check crews, hazard controls and other trades first.');
    const rows=jobs.map(q=>'<li><time>'+e(q.Begin+'–'+q.Until)+'</time><div><strong>'+e(q.Job)+'</strong><small>'+e(q.Task+(+q.Calls?' · '+q.Calls+' '+(+q.Calls===1?'call':'moves'):'')+(q.Note==='yard-loads'?'':' · '+q.Note))+'</small></div></li>').join('');
    const limit=item.Crew_cap==='0'?'Closed':item.Crew_cap+' people';
    detail.dataset.day=key;
    detail.innerHTML='<div class="sv-when"><div>'+cap(item.Phase||'Crew hold')+'<h4>'+e(fullDate(s))+'</h4></div><div>'+cap('Service limit')+'<strong>'+limit+'</strong></div></div>'+
     (jobs.length?'<ul>'+rows+'</ul>':'<p>'+e(item.Control||'No restricted vehicle blocks scheduled.')+'</p>')+
     '<div class="sv-measure"><div class="sv-meter"><b style="width:'+Math.min(100,100*Number(item.Accum_lb)/1417.8)+'%"></b></div>'+
     cap('Estimated dry debris before pickup')+'<span>'+e(count(+item.Accum_lb))+' lb' + (Number(item.Pickup_lb)?' · emptied in this shift':'')+' · '+Number(item.Accum_cy).toFixed(2)+' yd³</span></div>'+
     '<details class="sv-notes"><summary>Active work and daily limits</summary><p>'+e(item.Work)+' · See the activity register below. Dates use Central time. Plan at 75% volume. The bar ends at 85%, with '+Number(item.To_85pct).toFixed(1)+' lb to that limit at the assumed density. Check each actual load. The daily staffing cap tests sanitation through the service holds. Personnel transfers, equipment staging and uninterrupted emergency access require separate approval.</p></details>';
  }
  function shift(by){selectDay(days[Math.max(0,Math.min(days.length-1,work.get(key)+by))].Day)}
  function build(){
    const options=Array.from(months.keys(),m=>[m,new Date(m+'-01T12:00:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'})]);
    nav.innerHTML='<div class="sv-jumps">'+jumps.map(([d,k])=>'<button type="button" data-sv-day="'+d+'">'+k+'</button>').join('')+'</div>'+
     '<div class="sv-nav"><button type="button" id="sv-prev" aria-label="Previous day">←</button>'+select('Choose month','sv-month',options,'2028-05')+'<button type="button" id="sv-next" aria-label="Next day">→</button><button type="button" class="fld-btn" id="sv-save">Month ↓</button></div>';
    nav.onclick=ev=>{
      const b=ev.target.closest('button');if(!b)return;
      if(b.dataset.svDay)selectDay(b.dataset.svDay);
      if(b.id==='sv-prev')shift(-1);
      if(b.id==='sv-next')shift(1);
      if(b.id==='sv-save'){
        const m=key.slice(0,7),chosen=slots.filter(r=>r.Day.startsWith(m));
        downloadRows([['Preliminary construction slots','C55-2x','W23–26',m],['Central time','No booking or release'],[],Object.keys(slots[0]),...chosen.map(r=>Object.values(r))],'Rancho-Lumbre-Access-'+m+'-private');
      }
    };
    $('#sv-month').onchange=ev=>{
      const a=months.get(ev.target.value);
      selectDay((a.find(p=>p.Day.slice(-2)===key.slice(-2))||a.find(q=>+q.Blocks)||a[0]).Day)
    };
    calendar.onclick=ev=>{const b=ev.target.closest('[data-sc-day]');if(b)selectDay(b.dataset.scDay,true)};
    calendar.onkeydown=ev=>{const n={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[ev.key];if(n){ev.preventDefault();shift(n);calendar.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}};
    selectDay('2028-05-08');
  }
  async function start(){
    if(!pending)pending=Promise.all(['service-days','service-slots'].map(yard.data)).then(a=>{
      [days,slots]=a;lookup=new Map();months=new Map();byday=new Map();work=new Map();
      if(days.length!==392||slots.length!==185||slots.filter(t=>t.Kind==='Swap').length!==38)throw Error('Site calendar totals');
      for(const [j,row]of days.entries()){
        const m=row.Day.slice(0,7);if(!months.has(m))months.set(m,[]);
        lookup.set(row.Day,row);work.set(row.Day,j);months.get(m).push(row);
      }
      for(const row of slots){if(!byday.has(row.Day))byday.set(row.Day,[]);byday.get(row.Day).push(row)}
      build();
    }).catch(err=>{pending=null;console.error('Lane calendar',err);fail(nav,start)});
    return pending;
  }
  return {start,async open(day){await start();if(nav.querySelector('#sv-month'))selectDay(day);moveToNote(box)}}
}

// Use the issued CSVs directly. All currency comparisons below operate in cents.
function fieldYard(tools){
  const {book,parse,readfile,escape:e,cap,date,USD,count,select,action,btns,downloadRows,moveToNote,fail}=tools;
  const host=$('#yard'),cache=new Map(),view=new Map();
  const cents=v=>Math.round(Number(v)*100),money=q=>USD(q,true),rows=new Map(),packs=new Map();
  const scope=offerScopes();
  const trips=[['2x','Two trucks   ·   60 min'],...[30,35,40,45,50,60].map(x=>[String(x),'One truck   ·   '+x+' min'])];
  const methods=[
    ['C','4 cy split   ·   early framing'],['F','4 cy split   ·   full hold'],['R','4 cy split   ·   regular hours'],
    ['T','3 cy split   ·   full hold'],['P','4 cy split   ·   paired'],['N','3 cy split   ·   paired'],['W','8 cy   ·   wider entry + paired']];
  let current='C55-2x',pending,ready=false;
  const fit=v=>v<0?'over':'under';
  const cost=v=>v<0?'negative':'positive';
  const title=(v,w)=>'<div>'+cap(v)+'<strong>'+e(w)+'</strong></div>';
  function data(id){
    if(!cache.has(id))cache.set(id,readfile(id+'.csv').then(packet=>{
      const body=parse(new TextDecoder().decode(packet)),names=body.shift();
      return body.map(row=>Object.fromEntries(names.map((key,i)=>[key,row[i]])));
    }).catch(error=>{cache.delete(id);throw error}));
    return cache.get(id);
  }
  function contents(){
    if(!view.has(current))view.set(current,{finish:true,value:{}});
    return view.get(current);
  }
  function read(v){
    const f=String(v||'').trim();
    if(!f)return 0;
    if(!/^\$?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(f))return NaN;
    const amt=cents(f.replace(/[$,]/g,''));
    return amt>0&&amt<10000000000?amt:NaN;
  }
  function math(row,items,state){
    const finish=state.finish?cents(row.Finish_add):0;
    const sum=(a,key)=>a.reduce((z,i)=>z+cents(i[key]),0);
    const other=cents(row.Other_direct)-cents(row.Finish_add)+finish;
    const offered=items.map(item=>read(state.value[item.Ref]));
    const delta=read(state.value.extra)-read(state.value.credit);
    const use=items.map((item,j)=>offered[j]||cents(item.Goal));
    const applied=use.reduce((v,n)=>v+n,0),direct=other+applied+delta;
    const funded=direct+Math.round(direct*.1);
    const unbid=other+sum(items,'Carried')+delta;
    const limit=book.bids.cap;
    const valid=Number.isFinite(direct)&&other+delta>=0&&offered.every(Number.isFinite);
    return {finish,delta,use,other,applied,direct,funded,valid,gap:limit-funded,approved:offered.filter(v=>v>0).length,
      estimate:unbid+Math.round(unbid*.1),cash:funded+cents(row.Target_cash)-cents(row.Target_funded),max:Math.round(limit/1.1)-other-delta};
  }
  function waterfall(r){
    const opts=trips.map(([run])=>rows.get(r.Type+r.Case+'-'+run));
    const vals=opts.map(t=>book.bids.cap-cents(t[contents().finish?'After_finish':'Funded']));
    const range=Math.max(100,...vals.map(Math.abs));
    return '<div class="y-chart"><div class="y-axis"><span>Truck return</span><b>Before bids</b></div>'+opts.map((d,i)=>{
      const v=vals[i],label=d.Run==='2x'?'Two × 60':d.Run+' min';
      const amt=USD(Math.abs(v)),desc=label+', '+money(Math.abs(v))+' '+fit(v)+' allowance';
      return '<button type="button" class="'+cost(v)+'" data-ycycle="'+d.Run+'" aria-label="'+e(desc)+'" aria-pressed="'+(d.Test===current)+'"><span>'+
        e(label)+'</span><i><u style="width:'+Math.max(.4,48*Math.abs(v)/range)+'%"></u></i><strong>'+(v<0?'−':'+')+e(amt)+'</strong></button>';
    }).join('')+'<small>Each bar shows room below the cap or a shortfall (−). Includes reserve and the finish setting. Select a row to load that trip.</small></div>';
  }
  function itemField(k,label,ghost,entry){
    return '<input type="text" autocomplete="off" inputmode="decimal" aria-label="'+e(label)+'" data-yfield="'+e(k)+'" placeholder="'+e(ghost)+'" value="'+e(entry||'')+'">';
  }
  function refresh(){
    const r=rows.get(current),items=packs.get(current),state=contents(),t=math(r,items,state);
    const summary=$('#y-total'),flash=$('#y-stats');
    for(const inp of all('[data-yfield]',host)){
      const x=read(inp.value);inp.setAttribute('aria-invalid',String(!Number.isFinite(x)));
      if(inp.dataset.yfield.includes('.')){
        const lab=inp.closest('.y-scope');lab.classList.toggle('has-quote',x>0);
        $('.y-bid-state',lab).textContent=!Number.isFinite(x)?'Check price':x>0?'Your bid':'Using goal';
      }
    }
    $('#y-save').disabled=!t.valid;
    summary.dataset.funded=t.valid?String(t.funded):'';
    summary.innerHTML=t.valid?
      '<div class="y-before">'+cap('Estimate before bids')+'<strong>'+money(t.estimate)+'</strong></div>'+
      cap(t.approved===items.length?'Trial using your seven bids':'If remaining targets hold')+
      '<div class="y-amount">'+money(t.funded)+'</div><div class="y-balance '+cost(t.gap)+'">'+money(Math.abs(t.gap))+' '+fit(t.gap)+' cap</div>'+
      '<div class="y-numbers">'+title('Seven-bid ceiling',money(t.max))+title('Seven used',money(t.applied))+title('Reserve',money(t.funded-t.direct))+title('With owner cash',money(t.cash))+'</div>':
      '<p>Enter positive dollar amounts to the cent, or clear a field for the default. Credits must stay within the other work.</p>';
    flash.innerHTML=t.valid?'<strong>'+t.approved+' of 7 entered</strong><span>'+money(t.applied)+' / '+money(t.max)+'</span>':'Check entered amounts';
  }
  function save(){
    const r=rows.get(current),items=packs.get(current),state=contents(),t=math(r,items,state);
    if(!t.valid)return;
    const num=v=>(v/100).toFixed(2);
    const a=[['Independent seven-bid test',current,'No approval or award','K13–16'],['Parent',r.Parent_Bid,r.Name,r.Crossing],
     ['Prices in USD','Installed quotes through delivery','Blank input uses goal'],[],
     ['Ref','Package','Quantity','Unit','Carried','Target','Bid entered','Used','Scope','Through']];
    items.forEach((d,i)=>a.push([d.Ref,d.Item,d.Quantity,d.Unit,d.Carried,d.Goal,state.value[d.Ref]?num(read(state.value[d.Ref])):'',num(t.use[i]),d.Scope,d.End]));
    a.push([],['Other direct before crew',num(t.other-t.finish)],['Finish allowance',num(t.finish)],['Extras',num(read(state.value.extra))],['Credits',num(read(state.value.credit))],
     ['Unquoted estimate including reserve',num(t.estimate)],['Seven maximum',num(t.max)],['Applied seven',num(t.applied)],['Entered',t.approved],['Direct',num(t.direct)],['Reserve',num(t.funded-t.direct)],['Construction',num(t.funded)],['Room',num(t.gap)],['Construction and owner cash',num(t.cash)],[]);
    for(const k of ['Trucks','Return_min','Cadence_min','Slots','Paired','Ready_cy','Mixers','H03_hours','H03_slack','D10','Bind_by','Field_start','Physical','Owner','ARC_days','Site_days','Review_days','Holds'])a.push([k,r[k]]);
    downloadRows(a,'Rancho-Lumbre-'+current+'-bids');
  }
  function paint(focus){
    const r=rows.get(current),items=packs.get(current),state=contents();
    const why=r.Case==='58'?'Cost exposure only. The court displaces the pool tanks. Requires a new sequence and wider entry.':r.Crossing==='W14'?'Needs a wider preserve crossing and off-lot rights.':'Retains the narrow crossing and two engineered main pours.';
    const work=r.Paired!=='0'?' Confirm '+r.Paired+' matched yard runs.':' Imports and exports run separately.';
    const hold=r.Early_frame==='Main only'?' The main frame starts '+r.Main_age_days+' days after the last main pour, only on written structural release.':' Hold framing until all slabs clear.';
    const changes=r.Extra_H08==='1'?' Allow another week to deliver steel.':'';
    const alert=+r.ARC_days<0?'Physical completion misses by '+Math.abs(r.ARC_days)+' days.':r.ARC_days+' days remain at physical completion.';
    const review=+r.Review_days<0?' If review counts, secure '+Math.abs(r.Review_days)+' extra days.':'';
    function links(file,label){
      return '<button class="fld-btn" data-table="'+e(file)+'.csv" data-matchcolumn="0" data-seek="'+e(current)+'">'+e(label)+'</button>';
    }
    host.innerHTML='<div class="y-upper"><div class="y-left"><div class="y-head">'+cap('Delivery method')+'<b>'+e(current)+'</b></div>'+
     '<div class="y-controls">'+select('Scope','y-glass',scope,r.Case)+select('Mixer and sequence','y-plant',methods.filter(([k])=>rows.has(k+r.Case+'-'+r.Run)),r.Type)+select('Round trip','y-trip',trips,r.Run)+
     select('Extra finish hours','y-tail',[['add','Add '+USD(cents(r.Finish_add))],['in','In the installed bid']],state.finish?'add':'in')+'</div>'+
     '<p>'+e(why+work+hold+changes)+'</p><p><strong>'+e(alert)+'</strong>'+e(review)+'</p></div>'+
     '<div class="y-side"><div id="y-total" aria-live="polite"></div></div></div>'+
     '<div class="y-extra"><div class="y-graph">'+cap('Which trip fits the cap?')+waterfall(r)+'</div>'+
     '<div class="y-program">'+cap('One lane on site')+'<div class="y-numbers">'+
     title('Round trip',r.Return_min+' min')+title('Interval',r.Cadence_min+' min')+title('Shuttle runs',r.Slots)+title('Mixer loads',r.Mixers)+
     title('H03 hours left',r.H03_slack+' h')+title('Field',r.Field+' weeks')+title('Physical end',date(r.Physical))+title('After review',date(r.Owner))+'</div>'+
     btns(links('yard-loads','Truck log'),links('yard-pours','Pours'),links('yard-calendar','Calendar'),links('yard-changes','Costs'),links('yard-draws','Draws'))+'</div></div>'+
     '<div class="y-form"><div class="y-row">'+cap('Through-delivery offers')+'<strong>Lock by '+date(r.Bind_by)+'</strong></div>'+
     '<p>Blank prices use the goals. Enter complete installed sums in dollars. Keep the transfer charges separate. Your entries stay with this test in this tab until reload. Export a copy to keep them.</p>'+
     '<div class="y-ledger">'+items.map(d=>'<div class="y-scope"><div class="y-name">'+cap(d.Ref)+'<b>'+e(d.Item)+'</b><small>'+e(count(d.Quantity)+' '+d.Unit)+'</small></div>'+
      '<div class="y-pair">'+title('Carried',money(cents(d.Carried)))+title('Goal',USD(cents(d.Goal)))+'</div>'+
      '<label class="flabel"><span class="y-bid-state">Using goal</span>'+itemField(d.Ref,d.Ref+' installed quote',USD(cents(d.Goal)),state.value[d.Ref])+'</label></div>').join('')+'</div>'+
     '<div class="y-adjust"><label class="flabel">Other additions'+itemField('extra','Other additions','None',state.value.extra)+'</label><label class="flabel">Verified credits'+itemField('credit','Verified credits','None',state.value.credit)+'</label></div>'+
     '<div id="y-stats"></div><div class="fld-actions"><button id="y-result" type="button" class="fld-btn">See total ↑</button>'+
     '<button id="y-save" type="button" class="fld-btn">Save this test ↓</button><button id="y-reset" type="button" class="fld-btn">Clear these bids</button>'+
     links('yard-offers','Bid scope')+'</div></div>';
    refresh();
    for(const node of all('#y-glass,#y-plant,#y-trip',host))node.onchange=()=>{
      const end=$('#y-glass').value+'-'+$('#y-trip').value,trial=$('#y-plant').value+end;
      current=rows.has(trial)?trial:'W'+end;paint(node.id);
    };
    $('#y-tail').onchange=event=>{state.finish=event.target.value==='add';paint('y-tail')};
    for(const inp of all('[data-yfield]',host))inp.oninput=()=>{state.value[inp.dataset.yfield]=inp.value;refresh()};
    for(const btn of all('[data-ycycle]',host))btn.onclick=()=>{
      current=r.Type+r.Case+'-'+btn.dataset.ycycle;paint('active');
    };
    $('#y-save').onclick=save;
    $('#y-result').onclick=()=>moveToNote($('#y-total'));
    $('#y-reset').onclick=()=>{
      if(!Object.values(state.value).some(Boolean)||window.confirm('Clear the bids and adjustments for this test?')){
        state.value={};paint('y-reset');
      }
    };
    if(focus)$(focus==='active'?'#yard [aria-pressed="true"]':'#'+focus)?.focus({preventScroll:true});
  }
  async function start(){
    if(pending)return pending;
    host.innerHTML='<p class="floading">Opening the route tests…</p>';
    pending=Promise.all([data('yard-clock'),data('yard-offers')]).then(([runs,prices])=>{
      rows.clear();packs.clear();
      for(const row of runs){rows.set(row.Test,row);packs.set(row.Test,[])}
      for(const item of prices)packs.get(item.Test).push(item);
      for(const row of rows.values()){
        const items=packs.get(row.Test),t=math(row,items,{finish:true,value:{}});
        if(items.length!==7||t.funded!==cents(row.Target_funded)||t.estimate!==cents(row.After_finish)||t.max!==cents(row.Max_7))throw new Error('Offer ledger mismatch');
      }
      paint();ready=true;
    }).catch(error=>{console.error('Yard',error);pending=null;ready=false;fail(host,start)});
    return pending;
  }
  return {start,data,trips,methods,rows,async open(code){await start();if(ready&&rows.has(code)){current=code;paint()}moveToNote(host)}};
}

// Read the issued offer and date records only after the builder has opened the private study.
function offerScopes(){
  return [['55','55 · Well and full glass'],['56','56 · Smaller windows'],['57','57 · Upper trail'],['58','58 · Trail and court'],['59','59 · Longer primary'],['60','60 · Rain and delivery'],['35','35 · Water meter'],['30','30 · Meter, less glass']];
}
function fieldOffers(tools,yard){
  const {book,escape:e,cap,date,USD,count,sheet,btns,action,select,moveToNote,fail,downloadRows}=tools;
  const root=$('#bid55'),host=$('#bid-route');
  const trades=tradeRequests(tools);
  let updateSecond,sitePrice,quickPrice;
  let pending,ready=false,base,items,fill,staged,routeId,routes,dd,last,mode='Carried';
  const modes=[['Carried','Carried'],['Seven','Seven bids'],['Nine','Nine changes'],['Both','All sixteen']];
  const cents=v=>Math.round(Number(v)*100),money=v=>USD(v,true),value=v=>(v/100).toFixed(2);
  const funded=direct=>direct+Math.floor((direct+5)/10);
  const classOf=q=>q<0?'negative':'positive';
  const metric=(name,v,c='')=>'<div class="b-stat '+c+'">'+cap(name)+'<b>'+e(v)+'</b></div>';
  const def=id=>$('#'+id).value.trim();
  const dInput=(id,label,v='')=>'<label class="flabel">'+e(label)+'<input type="date" id="'+id+'" autocomplete="off" min="'+(v?dd:'')+'" max="'+last+'" value="'+v+'"></label>';
  const input=(id,label,hint='None')=>'<label class="flabel">'+e(label)+'<input id="'+id+'" autocomplete="off" inputmode="decimal" type="text" maxlength="17" placeholder="'+e(hint)+'"></label>';
  const brief=(key,label)=>'<button type="button" class="fld-btn" data-table="'+key+'.csv" data-matchcolumn="0" data-seek="'+e(routeId)+'">'+e(label)+'</button>';
  function read(k){
    const t=def(k);
    const v=/^\$?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(t)?cents(t.replace(/[$,]/g,'')):NaN;
    return t?Number.isFinite(v)&&v<=9999999900?v:NaN:0;
  }
  function useOffer(k,through){
    const price=read('bo'+k),end=def('be'+k),present=!!(def('bo'+k)||end);
    return {price,end,present,ok:present&&price>0&&through>=dd&&end>=through&&end<=last};
  }
  // This is the read-only issue comparison. Keep private quotes and the three offer forms independent.
  function issuePlans(prices,draws,orders,losses,lines,slots){
    const page=$('#plan55'),change=$('#qp-controls'),notes=$('#qp-notes'),head=$('#qp-price');
    const time=$('#qp-periods'),jobs=$('#qp-orders');
    const designs=[['A06','As filmed'],['Walls','Change the walls'],['Combined','Walls + pool']];
    const nameFor=k=>designs.find(([p])=>p===k)[1];
    const usd=(v,j=false)=>USD(v,j),allcost=(q,list)=>list.reduce((s,v)=>s+cents(v[q]),0);
    const amount=v=>money(Math.abs(v))+(v<0?' over':v>0?' under':' at')+' the cap';
    const byKey=(arr,key)=>arr.filter(q=>q.Plan===key);
    let design='A06',draw='B6',picked='',full=false,current;
    if(prices.length!==12||draws.length!==204||orders.length!==348||losses.length!==94||lines.length!==277||slots.length!==11)throw Error('Incomplete plan basis');
    for(const p of prices){
      const d=byKey(draws,p.Plan),j=byKey(orders,p.Plan),n=cents(p.Direct);
      if(d.length!==17||j.length!==29||allcost('Direct',j)!==n||allcost('Earned',d)!==n||funded(n)!==cents(p.Funded))throw Error('Plan does not balance');
      if(d.some(q=>allcost(q.Draw,j)!==cents(q.Earned)))throw Error('Trade timing does not balance');
    }
    change.innerHTML=cap('Plan55   /   before the final power and haul adjustments')+
      '<div class="qp-choices" role="group" aria-label="Building design">'+designs.map(([k,v],i)=>'<button type="button" data-design="'+k+'"><span>0'+(i+1)+'</span>'+e(v)+'</button>').join('')+'</div>'+
      '<div class="qp-inputs">'+select('Trade prices','qp-bids',[['carry','Estimate'],['targets','Targets']],'carry')+
       select('Early coverage','qp-service',[['Working','Included'],['Extended','Add 6 weeks']],'Working')+
       '<div id="qp-loss"></div></div>';
    function line(ref,label){
      return '<button type="button" class="fld-btn" data-table="plan-lines.csv" data-seek="'+e(ref)+'" data-matchcolumn="2">'+e(label)+'</button>';
    }
    function render(reset=false){
      const target=def('qp-bids')==='targets',tier=def('qp-service'),small=design==='Combined';
      const row=prices.find(q=>q.Design===design&&q.Service===tier&&(q.Prices!=='Carry')===target);
      const id=row.Plan,misses=byKey(losses,id).sort((a,b)=>cents(b.Lost)-cents(a.Lost));
      if(reset||!misses.some(t=>t.Ref===picked))picked='';
      const one=misses.find(q=>q.Ref===picked),undo=one&&lines.find(q=>q.No==='T-'+one.Ref);
      const firm=cents(row.Direct)+(one?cents(one.Lost):0),gross=funded(firm),room=book.bids.cap-gross;
      const service=allcost('Working',byKey(orders,id))+allcost('Extended',byKey(orders,id));
      const restore=(p,field='Direct')=>undo&&(!p.Order||p.Order===undo.Order)?-cents(undo[field]):0;
      const list=byKey(orders,id).map(q=>({...q,n:cents(q.Direct)+restore(q)}));
      const calendar=byKey(draws,id).map(q=>({...q,n:cents(q.Earned)+restore({},q.Draw)}));
      const through=calendar.slice(0,4).reduce((a,d)=>a+d.n,0)+cents(calendar[3].Held);
      const peak=calendar.reduce((a,b)=>a.n>b.n?a:b);
      if(one&&room!==cents(one.Room_if_missed)||calendar.reduce((a,d)=>a+d.n,0)!==firm||list.reduce((a,r)=>a+r.n,0)!==firm)throw Error('Missed quote changed unrelated work');
      current={row,firm,gross,room,calendar,list,through,peak,restore,one,service};
      page.dataset.plan=id;page.dataset.arch=design;page.dataset.funded=gross;page.dataset.miss=picked;
      for(const b of change.querySelectorAll('[data-design]'))b.setAttribute('aria-pressed',String(b.dataset.design===design));
      if(reset||!$('#qp-single'))$('#qp-loss').innerHTML=select('Miss a target','qp-single',[['',target?'All targets met':'Choose targets first'],...misses.map(q=>[q.Ref,q.Ref+'  ·  '+q.Offer])],picked);
      $('#qp-single').disabled=!target;
      const desc=small?'50 × 14 ft pool. Shift 7 ft toward the guest walk. Keep all glazing and both fireplaces.':design==='Walls'?
       '50 × 18 ft pool. Limestone on eight wall runs and both hearths, mineral stucco elsewhere.':'50 × 18 ft pool, original stone allowance and both hearths. Court and running loop deferred.';
      head.innerHTML=cap('With a 10% construction reserve')+'<strong>'+money(gross)+'</strong><b class="'+classOf(room)+'">'+e(amount(room))+'</b>'+
        '<p>'+desc+'</p><div class="qp-pair">'+metric('Direct',money(firm))+metric('Reserve',money(gross-firm))+metric('Site change¹',money(service))+metric('With holds + loose items',money(gross+cents(base.Held)+cents(base.Loose)))+'</div>';
      const taking=target?(small?'15 trade targets. The 14 ft pool replaces the original shell allowance.':'16 targets, including nine finish changes.'):'Carried prices. No trade discounts.';
      const falls=misses.filter(q=>cents(q.Room_if_missed)<0);
      const risk=one?'Restoring '+e(one.Offer)+' to its carried scope adds <b>'+money(cents(one.Lost))+'</b> direct. The periods below include the change.':
       target&&room>=0?falls.length===0?'No single price reversal takes this test over.':(
        'A single miss on '+(falls.length<4?falls.map(q=>'<b>'+e(q.Offer)+'</b>').join(' or '):'<b>'+falls.length+' of '+misses.length+' items</b>')+' takes this plan over.') :
       target?'The target prices still leave a shortfall. Try a different scope.':'Select the targets to see which individual price can break the budget.';
      notes.innerHTML='<div class="qp-legend"><span>'+(design==='A06'?'Original wall allowances':'Orange · limestone runs')+'</span>'+
       (small?'<span>Dashes · previous waterline</span>':'')+'<span>T284 · crown plus 3 ft</span></div>'+
       '<div class="qp-alert"><p>'+taking+' '+risk+'</p><p>¹ Site service is already included. '+(tier==='Extended'?'Includes early supervision and insurance.':'Assumes early supervision and insurance are covered.')+
       ' The calendar allows '+row.Dry+' dry, '+row.Wet+' concrete and '+row.Water+' water runs. Keep the booked windows, 38 bin exchanges and 56 sanitation visits.</p></div>';
      if(one)notes.innerHTML+=btns(action('table','plan-exposure.csv','Price tests'),...one.Sheet.split(' • ').map(k=>action('plate',k,k+' ↗')));
      chart();trades();
    }
    function chart(){
      const {calendar,through,peak}=current;
      const d=calendar.find(q=>q.Draw===draw),relative=calendar.reduce((x,t)=>t.From<=d.From?x+t.n:x,0);
      const label=t=>t.Draw+' from '+date(t.From)+' to before '+date(t.Until)+' · '+money(t.n);
      time.innerHTML='<div class="qp-flow"><div>'+cap('Study through handover   /   earned cost')+'<h3>Cost by period</h3></div><div>'+metric('Through site release + holds',money(through))+metric('Peak period · '+peak.Draw,money(peak.n))+'</div></div>'+
        '<div class="qp-chart" role="group" aria-label="Select one of the 17 periods">'+calendar.map(t=>'<button type="button" data-pp="'+t.Draw+'" aria-label="'+e(label(t))+'" title="'+e(label(t))+'" aria-pressed="'+(draw===t.Draw)+'"><span style="--rise:'+Math.max(2,100*t.n/peak.n)+'%"></span><b>'+t.Draw+'</b></button>').join('')+'</div>'+
        '<div class="qp-current">'+select('Review period','qp-review',calendar.map(t=>[t.Draw,t.Draw+'   /   '+date(t.From)]),draw)+
        '<div>'+metric('Until '+date(d.Until),money(d.n))+metric('Earned to date',money(relative))+metric('Deposits held',money(cents(d.Held)))+'</div></div>'+
        '<p class="fminor">Dates show the start and the next boundary. Earned work excludes reserve and loose purchases. Payment terms, supplier deposits, retainage and final releases follow the contracts.</p>';
    }
    function trades(){
      const {calendar,list,restore}=current;
      const valueOf=r=>cents(r[draw])+restore(r,draw);
      const chosen=calendar.find(t=>t.Draw===draw);
      const sorted=list.filter(r=>full||valueOf(r)!==0).sort((a,b)=>full?a.Order.localeCompare(b.Order):valueOf(b)-valueOf(a));
      if(list.reduce((s,r)=>s+valueOf(r),0)!==chosen.n)throw Error('Selected trades do not tie to period');
      jobs.innerHTML='<div class="qp-jobnav">'+cap('Orders   /   '+draw+'   ·   '+sorted.length+' packages')+
       '<button class="fld-btn" id="qp-all" type="button" aria-pressed="'+full+'">'+(full?'This period only':'Show all 29')+'</button></div>'+
       '<div class="qp-row qp-labels"><span>Open line items</span><span>'+draw+' only</span><span>Entire job</span></div>'+
       sorted.map(r=>'<button type="button" class="qp-row" data-pp-job="'+r.Order+'" aria-expanded="false"><span><i>'+r.Order+'</i> '+e(r.Package)+'</span><span>'+money(valueOf(r))+'</span><span>'+money(r.n)+'</span></button><div class="qp-detail" hidden></div>').join('')+
       '<div class="qp-row qp-end"><span>Direct cost</span><span>'+money(chosen.n)+'</span><span>'+money(current.firm)+'</span></div>'+
       btns('<button type="button" class="fld-btn" id="qp-save">Save this comparison ↓</button>',action('table','plan-transfers.csv','Delivery changes'),action('lock','Carried','Enter trade quotes'));
    }
    function detail(b){
      const body=b.nextElementSibling,k=b.dataset.ppJob;
      body.hidden=!body.hidden;b.setAttribute('aria-expanded',String(!body.hidden));if(body.hidden)return;
      const parts=new Set(current.row.Components.split(' '));
      const seq=lines.filter(l=>l.Order===k&&parts.has(l.Part)&&(!picked||l.No!=='T-'+picked));
      const org=current.list.find(r=>r.Order===k);
      if(allcost('Direct',seq)!==org.n)throw Error('Line items do not add to order');
      body.innerHTML='<p class="fminor">Signed amounts. Add the adjustments to the original lines once. The middle column follows '+draw+'.</p>'+
       seq.map(l=>'<div class="qp-row"><span>'+e(l.No+'   ·   '+l.Scope)+'<small>'+e(l.Reference+'    /    '+l.Earn+'    /    '+l.Source)+'</small></span><span>'+money(cents(l[draw]))+'</span><span>'+money(cents(l.Direct))+'</span></div>').join('')+
       btns(line(k,'All components for '+k),'<button type="button" class="fld-btn" data-table="items55.csv" data-seek="'+k+'" data-matchcolumn="0">Original scope</button>');
    }
    function save(){
      const {row,firm,gross,room,calendar,list,restore,one,service}=current;
      const active=new Set(row.Components.split(' '));
      const cost=[['Private plan','Builder cost','Plan55',row.Plan],['Design',nameFor(design),'Prices',row.Prices],['Service',row.Service,'One lost target',one?one.Ref:'None'],
       ['Direct',value(firm),'Net site work included',value(service)],['Reserve',value(gross-firm),'Funded',value(gross)],['Room',value(room),'With holds and contents',value(gross+cents(base.Held)+cents(base.Loose))],
       ['C55-2x. Before award. No prices secured. Slots retained. No release implied.'],[],['Order','Trade','Direct',...calendar.map(q=>q.Draw)],
       ...list.map(r=>[r.Order,r.Package,value(r.n),...calendar.map(q=>value(cents(r[q.Draw])+restore(r,q.Draw)))]),[],
       ['Period','From','Until','Earned','Held'],...calendar.map(d=>[d.Draw,d.From,d.Until,value(d.n),value(cents(d.Held))]),[],
       ['Order','Item','Work','Part','Signed direct','Earn','Reference','Source','Basis',...calendar.map(q=>q.Draw)],
       ...lines.filter(l=>active.has(l.Part)).map(l=>[l.Order,l.No,l.Scope,l.Part,l.No==='T-'+picked?'0.00':l.Direct,l.Earn,l.Reference,l.Source,l.No==='T-'+picked?'Reverted to carried':l.Notes,...calendar.map(d=>l.No==='T-'+picked?'0.00':l[d.Draw])])];
      downloadRows(cost,'Rancho-Lumbre-Plan55-private');
    }
    function when(id,restoreFocus=false){
      draw=id;chart();trades();if(restoreFocus)time.querySelector('[data-pp="'+id+'"]').focus({preventScroll:true});
    }
    time.onchange=ev=>{if(ev.target.id==='qp-review'){when(ev.target.value);$('#qp-review').focus({preventScroll:true})}};
    time.onclick=ev=>{const b=ev.target.closest('[data-pp]');if(b)when(b.dataset.pp,ev.detail===0)};
    jobs.onclick=ev=>{
      const b=ev.target.closest('button');if(!b)return;
      if(b.id==='qp-all'){full=!full;trades();if(!ev.detail)$('#qp-all').focus({preventScroll:true})}
      if(b.dataset.ppJob)detail(b);
      if(b.id==='qp-save')save();
    };
    change.onchange=ev=>{
      if(ev.target.id==='qp-single')picked=ev.target.value;
      render(ev.target.id==='qp-bids');
    };
    change.onclick=ev=>{const b=ev.target.closest('[data-design]');if(!b)return;design=b.dataset.design;render(true)};
    render(true);
    return function open(which){
      design=which==='Plan14'?'Combined':which==='Plan18'?'Walls':'A06';
      $('#qp-bids').value=design==='A06'?'carry':'targets';
      $('#qp-service').value=design==='Combined'?'Extended':'Working';
      full=false;draw='B6';render(true);moveToNote(page);
    };
  }
  function serviceBid(prices){
    const section=$('#service55'),rates=new Map(prices.map(r=>[r.Item,r]));
    if(prices.length!==14||!rates.has('Y14'))throw Error('Missing site price');
    const opts=[['Included','Vendor includes all'],['Haul','Transport only'],['Working','Working allowance'],['Extended','Early staff and risk too']];
    let baseNow,later,record;
    section.innerHTML='<div class="b-head">'+cap('Service55   /   use once, after the trade bids')+
     '<h3>Make the last truck count.</h3><p>The bin area becomes a water store. Set a separate strip from day one, and move debris out in small loads. Ten trips in the estimate become 38 on the working calendar. Keep the reference above, then see what the service contract adds.</p></div>'+
     '<div class="b-terms">'+select('Construction scope','sy-scope',[['Tour','Tour · first bid'],['Lane','Second bid below']],'Tour')+
     select('Service scope','sy-mode',opts,'Working')+input('sy-runs','Collections','38')+'</div>'+
     '<div class="b-switch" role="group" aria-label="Targets in service test">'+modes.map(([k,v],i)=>'<button type="button" data-smode="'+k+'">'+['Carried','Like for like','9 changes','All eligible'][i]+'</button>').join('')+'</div>'+
     '<div id="sy-price" role="status"></div>'+
     '<div class="b-instructions"><h4>Quote the change once</h4><p>Use a net, installed change before reserve. It must include all credits, crew and handling within the chosen scope. A current quote replaces that whole adjustment. Do not put the same price into direct additions. Use Included only for binding coverage at no extra cost.</p>'+
     '<div class="b-terms">'+select('Use service offer','sy-offer',[['No','No · test the rates'],['Yes','Yes · dated price']],'No')+input('boYS','Net added price')+dInput('beYS','Valid through')+'</div></div>'+
     '<details class="ln-note"><summary>Check the credits and hourly rates</summary><div id="sy-rows"></div><p>Two time charges cover each pickup. Extend 90 minutes of truck and transfer at the shared rate, then a half hour of road time for the truck alone. Reprice if any leg changes. Growth is simple to the modeled buyout. The expired offer fallback uses the current scope setting.</p></details>'+
     '<div class="fld-actions"><button type="button" class="fld-btn" id="sy-wall">Keep the full pool</button><button type="button" class="fld-btn" id="sy-both">Change pool and walls</button><button type="button" class="fld-btn" id="sy-compare">Open second bid ↓</button><button class="fld-btn" type="button" id="sy-save">Save service test ↓</button></div>';
    $('#sy-runs').value='38';
    function update(t,other){
      baseNow=t;later=other;
      const slim=def('sy-scope')==='Lane',ref=slim?other:t;
      const scope=def('sy-mode'),countStr=def('sy-runs'),isCount=/^[1-9]\d{0,2}$/.test(countStr)&&+countStr<=180;
      const calls=isCount?+countStr:38,offer=useOffer('YS',t.through),use=def('sy-offer')==='Yes',blocked=use&&!offer.ok;
      const lines=prices.map(p=>{
        const code=p.Item,price=cents(p.Rate),movable=code==='Y03'||code==='Y04',quantity=movable?calls*(code==='Y03'?1.5:.5):+p.Qty;
        const subtotal=movable?Math.round(quantity*price):cents(p.Today);
        const both=movable?subtotal+Math.floor((subtotal*35*231*4+730500)/1461000):cents(p.Direct);
        const take=scope==='Extended'||scope==='Working'&&p.Group!=='Early'||scope==='Haul'&&p.Group==='Freight';
        return {code,quantity,price,both,take,p};
      });
      const net=lines.filter(r=>r.take).reduce((s,r)=>s+r.both,0),adjust=use&&offer.ok?offer.price:net;
      const direct=ref.direct+adjust,total=funded(direct),room=book.bids.cap-total;
      const valid=ref.valid&&isCount&&!blocked&&(!slim?!t.holds:true)&&direct>0;
      const label=slim?ref.job+' · '+ref.code+'55-2x':'Tour · C55-2x',rebook=calls!==38||(slim&&(ref.job!=='A06'||ref.code==='P'));
      const summary=!isCount?'Use a whole number from 1 through 180. Showing 38 until corrected.':blocked?'The service offer is held. This result uses the scope allowance.':!valid?'Resolve the original price or design entries above before comparing.':use?'Net price accepted in the test through '+date(offer.end)+'.':scope==='Included'?'Confirm full written coverage, including the corrected pickup schedule.':'No accepted service price. Verify actual labor, timing and coverage.';
      const msg=summary+' '+(rebook?'Rebook vehicle slots. The calendar covers the initial design and 38 exchanges.':'Use W25 for field timing.')+' No release to start.';
      for(const b of all('[data-smode]',section))b.setAttribute('aria-pressed',String(b.dataset.smode===mode));
      for(const i of [$('#boYS'),$('#beYS')]){i.disabled=!use;i.setAttribute('aria-invalid',String(blocked))}
      $('#sy-runs').setAttribute('aria-invalid',String(!isCount));
      const out=$('#sy-price');out.dataset.funded=total;out.dataset.direct=direct;out.dataset.valid=String(valid);out.dataset.adjust=adjust;
      out.innerHTML='<div class="b-main"><div>'+cap(label+'   /   '+(use&&offer.ok?'net quote':scope))+'<strong>'+money(total)+'</strong><div class="'+classOf(room)+'">'+e(room===0?'At the cap':money(Math.abs(room))+(room<0?' over':' under')+' the cap')+'</div></div>'+
        '<div class="b-limits">'+metric('Before adjustment',money(ref.total))+metric('Net added direct',money(adjust))+metric('Reserve · 10%',money(total-direct))+metric('With loose items and deposits',money(total+cents(base.Loose)+cents(base.Held)))+'</div></div>'+
        '<div class="b-foot">'+cap('Hold through '+(t.validDate?date(t.through):'date needed'))+'<span>'+e(msg)+'</span></div>';
      $('#sy-rows').innerHTML=lines.map(r=>'<div class="sy-line '+(r.take?'':'skip')+'"><b>'+r.code+'</b><div>'+e(r.p.Work)+'<small>'+e(count(r.quantity)+' '+r.p.Unit+' × '+money(r.price)+' · '+r.p.Reference)+'</small></div><strong>'+e(r.take?money(r.both):'Excluded')+'</strong></div>').join('');
      const nav=$('#sy-jump');
      if(nav)nav.innerHTML=cap('After site service   /   '+(slim?'alternate':'first bid'))+'<b>'+money(total)+' <span aria-hidden="true">↓</span></b>';
      $('#sy-save').disabled=!valid;
      record=[['Private construction test','W23–26',label,scope],['Mode',mode],['Hold through',t.through],['Exchange count',calls],['Prior direct',value(ref.direct)],['Before service with reserve',value(ref.total)],[],
       ['Line','Work','Quantity','Unit','Basis rate','Incl. growth','Included','Credit or trade'],...lines.map(r=>[r.code,r.p.Work,r.quantity,r.p.Unit,value(r.price),value(r.both),r.take?'Yes':'No',r.p.Reference]),[],
       ['Allowance adjustment',value(net)],['Use quote',use?'Yes':'No'],['Net offer',use?value(offer.price):''],['Through',use?offer.end:''],['Applied direct change',value(adjust)],['New direct',value(direct)],
       ['Reserve',value(total-direct)],['Construction',value(total)],['Room',value(room)],['Cash incl contents and holds',value(total+cents(base.Loose)+cents(base.Held))],['Status',msg]];
    }
    for(const b of all('[data-smode]',section))b.onclick=()=>{mode=b.dataset.smode;refresh()};
    section.oninput=section.onchange=()=>update(baseNow,later);
    $('#sy-save').onclick=()=>downloadRows(record,'Rancho-Lumbre-Service55-private');
    $('#sy-wall').onclick=()=>preset('Walls');$('#sy-both').onclick=()=>preset('Bundle');
    $('#sy-compare').onclick=()=>moveToNote($('#lane55'));
    function preset(test){
      if(test==='Walls'||test==='Bundle'){
        mode='Both';$('#sy-scope').value='Lane';$('#ln-work').value=test==='Walls'?'Walls':'Combined';
        $('#ln-haul').value='C';$('#ln-fixed').value='35';
        $('#sy-mode').value=test==='Walls'?'Working':'Extended';
        refresh();
      }
      moveToNote(section);
    }
    return {update,preset};
  }
  // W19 to W22. Offset tests never change the measurement basis of the priced seven-foot plan.
  function secondBid(choices,changes,offsets){
    const section=$('#lane55'),plan=offsets.find(p=>p.Result==='Test');
    const key=(code,job,level='')=>choices.find(x=>x.Route===code+'55-2x'&&x.Test===job&&x.Fixed_pct===level&&x.Offer==='Carry');
    const change=q=>changes.filter(q).reduce((n,x)=>n+cents(x.Delta),0);
    const paired=cents(key('P','A06').Direct)-cents(key('C','A06').Direct);
    const finishes=change(q=>q.Package==='Walls');
    const ground=change(q=>q.Package==='Lane'&&!['09.08','09.04','Pool connection'].includes(q.No));
    const water=cents(changes.find(q=>q.No==='09.08').Option);
    if(offsets.length!==17||choices.length!==48||plan.Offset!=='7.0'||changes.length!==20||finishes+change(q=>q.Package==='Lane')!==cents(key('C','Combined','35').Meas_change))throw Error('Second bid mismatch');
    const group=[['A06','Film design'],['Walls','Wall finish only'],['Lane','Pool only'],['Combined','Pool and walls']];
    const transport=[['C','Separate loads'],['P','87 paired loads']];
    const model=[['20','20% · less fixed'],['35','35% · working'],['50','50% · more fixed']];
    const title=t=>modes.find(([i])=>i===mode)?.[1];
    const pretty=n=>(n>0?'+':'')+Number(n).toFixed(2).replace('-','−')+' ft';
    const id='lane-slide';
    let live;
    function draw(){
      const r=offsets[Number(def(id))],d=Number(r.Offset),u=90-d,ok=r.Result==='Test';
      const key=ok?'W19 · priced':r.Result==='Tree buffer'?'Too close to T284':'Narrow end walk';
      $('#lane-pos').textContent=d+' ft';
      $('#lane-slide').setAttribute('aria-valuetext',d+' feet. '+key);
      const map=$('#lane-plan');
      map.dataset.result=r.Result;
      // A06/W19 page orientation, U left, V down. Scale 6 drawing units per foot.
      map.innerHTML='<svg viewBox="0 0 540 338" role="img" aria-label="Pool shifted '+d+' feet towards gate B. Upper gate at the porch. '+key+'.">'+
       '<defs><pattern id="lane-vein" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 0H12V12" fill="none" stroke="#b7a386" stroke-width=".6"/></pattern></defs>'+
       '<g transform="translate(270 502) scale(-6 6)">'+
       '<path d="M-37 -69H21L29 -65 31 -60 31 -45 37 -41V-35H-37Z" fill="#e2baa5" opacity=".55" stroke="#97542c" stroke-width=".22"/>'+
       '<circle cx="36.898" cy="-72.05" r="'+r.Root_radius+'" fill="#9cbea2" fill-opacity=".34" stroke="#315b46" stroke-dasharray=".8 .5" stroke-width=".23"/>'+
       '<circle cx="36.898" cy="-72.05" r="13.7898" fill="#588969" fill-opacity=".62"/><circle cx="36.898" cy="-72.05" r=".72" fill="#1a4736"/>'+
       '<g fill="#ede0c8" stroke="#62583d" stroke-width=".25"><path id="lane-wall" d="M-37 -69H-32L-28 -65H'+(u-65)+'L31 '+(31-u)+'V-45L37 -41V-35H-37Z"/></g>'+
       '<use href="#lane-wall" fill="url(#lane-vein)" stroke="none"/>'+
       '<rect x="-24" y="-35" width="48" height="3.5" fill="#ece0ca" stroke="#62583d" stroke-width=".2"/>'+
       '<path d="M-22 -40H22V-35H-22Z M-22 -39H22 M-22 -38H22 M-22 -37H22 M-22 -36H22" fill="#e4cfaf" stroke="#776444" stroke-width=".19"/>'+
       '<rect x="'+Number(r.Left)+'" y="-58" width="50" height="14" fill="#347f7b" stroke="#184a44" stroke-width=".25"/>'+
       '<rect x="-25" y="-62" width="50" height="18" fill="none" stroke="#a45229" stroke-dasharray="1 .8" stroke-width=".38"/>'+
       '<path d="M-37 -67V-63M-2 -31.5H2" stroke="#366753" stroke-width=".9"/>'+
       '<path d="M36 -33H26M36 -33.6v1.2M26 -33.6v1.2" stroke="#1f392b" stroke-width=".32"/></g>'+
       '<g fill="#17392e" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="600" font-size="17">'+
       '<text x="53" y="54">T284</text><text x="449" y="72">Gate B</text>'+
       '<text x="270" y="20">View from the porch</text><text x="270" y="336">Gate A · Porch</text>'+
       '<text x="270" y="284" stroke="#ecdfca" stroke-width="4" paint-order="stroke">44 ft stair</text><text x="84" y="284">10 ft</text>'+
       '<text x="'+(270+6*d)+'" y="202" fill="#fff7e1" style="font-family:Georgia,serif;font-size:25px">50 × 14 ft</text></g></svg>';
      $('#lane-read').innerHTML=metric('Edge to root buffer',pretty(+r.Margin),classOf(r.Margin-1.5))+
       metric('End or corner',Number(r.Clear).toFixed(2)+' ft',classOf(r.Clear-4.75))+
       metric('With 2 ft work strip',pretty(+r.Stay_clear_2ft),classOf(+r.Stay_clear_2ft))+
       metric('Location check',key,ok?'positive':'negative');
    }
    function build(){
      section.innerHTML='<div class="b-head">'+cap('Second bid   /   Lane55   /   before design review')+
       '<h3>What would you give up<br> to keep the view?</h3>'+
       '<p>Keep the glass, the two hearths and the 50 ft swim. Try a 14 ft pool and carry limestone on eight wall runs, with mineral stucco on the balance of the house and casita. Price the changes separately. The tour and the 29 trade packages keep the original design.</p></div>'+
       '<div class="ln-plate"><div class="ln-figure"><div id="lane-plan"></div><div class="ln-key"><span>18 ft original</span><span>14 ft trial</span><span>Tree buffer</span></div></div>'+
       '<div class="ln-shift"><label for="lane-slide">Shift toward gate B <output id="lane-pos" for="lane-slide"></output></label>'+
       '<input id="lane-slide" type="range" min="0" max="16" step="1" value="14"><div class="ln-ends"><span>0 ft</span><button id="lane-home" type="button">Reset to 7 ft</button><span>8 ft</span></div>'+
       '<div id="lane-read" class="b-limits" aria-live="polite"></div></div></div>'+
       '<div class="b-instructions"><p>Only 7 ft clears both study targets across 17 positions. Keep at least 4¾ ft at the ends and corners, plus 1½ ft outside the estimated tree buffer at T284. The straight run at the foot of the stair stays 4 ft. A 2 ft digging strip still crosses the buffer by about five inches. Locate roots and detail the support before choosing it.</p>'+
       '<p>The slider studies clearance only. Prices below use the 7 ft shift, with a longer header, two water tanks and 28 transfers. Allow for 23,564 gallons before steps and seats. Keep the current tree protections and the full schedule.</p>'+
       '<div class="b-terms">'+select('Second bid','ln-work',group,'Combined')+select('Delivery','ln-haul',transport,'C')+select('Fixed part of shell','ln-fixed',model,'35')+'</div></div>'+
       '<div class="b-switch" role="group" aria-label="Targets in both bid tests">'+modes.map(([k,v],i)=>'<button type="button" data-lmode="'+k+'">'+['Carried','Like for like','9 changes','All eligible'][i]+'</button>').join('')+'</div>'+
       '<div id="lane-live" role="status" aria-live="polite"></div>'+
       '<div id="lane-more" class="b-instructions"><h4>Replace the narrow pool prices</h4><p id="ln-help"></p>'+
       '<div class="ln-orders">'+
       '<div class="b-quote">'+input('boLS','Shell + 7 ft header')+dInput('beLS','Valid through')+'<div id="ls-used"></div></div>'+
       '<div class="b-quote">'+input('boLF','Staged water + startup')+dInput('beLF','Valid through')+'<div id="lf-used"></div></div></div></div>'+
       '<details class="ln-note"><summary>How the two bids connect</summary><p>Both tests use the same mode, dates, added costs, credits and applicable offers. When you select a narrower pool, the original 09.04 and 09.08 prices leave this calculation entirely. A current price above replaces its allowance. Incomplete or expired prices stay on hold. Split bundled quotes before entry. The terrace, disposal and pump premium have their own lines.</p>'+
       '<p>The fixed share keeps part of the shell price unchanged. The rest scales from 1,512 to 1,276 sq ft of wetted surface. Recheck the barrier, deck, pool structure and tree line. Confirm the wall mix with the architectural committee. Choosing 87 pairs requires a signed yard plan and matching truck times. No construction time is credited. Confirm an extension through review.</p></details>'+
       '<div class="fld-actions"><button class="fld-btn" type="button" id="ln-go">Edit original bids ↑</button><button class="fld-btn" type="button" id="ln-save">Save second bid ↓</button></div>';
      for(const b of all('[data-lmode]',section))b.onclick=()=>{mode=b.dataset.lmode;refresh()};
      section.oninput=ev=>ev.target.id===id?draw():refresh();
      section.onchange=ev=>{if(ev.target.id!==id)refresh()};
      $('#lane-home').onclick=()=>{$('#lane-slide').value='14';draw()};
      $('#ln-go').onclick=()=>moveToNote(root);
      $('#ln-save').onclick=()=>downloadRows(live,'Rancho-Lumbre-Lane55-private');
      draw();
    }
    function update(t){
      const job=def('ln-work'),code=def('ln-haul'),level=def('ln-fixed');
      const slim=job==='Combined'||job==='Lane',stone=job==='Combined'||job==='Walls';
      const shell=cents(key('C','Combined',level).Shell_plus_link);
      const defs=[['LS',shell,t.prices[6].amount],['LF',water,t.fillPrice]];
      const replacements=defs.map(([k,assume,prior])=>{
        const q=useOffer(k,t.through),held=slim&&q.present&&!q.ok;
        const amount=slim?(q.ok?q.price:assume):prior;
        const status=slim?(held?'Held · allowance':q.ok?'Offer':'Allowance'):'Unchanged';
        for(const id of ['bo','be']){
          const inp=$('#'+id+k);
          inp.disabled=!slim;inp.setAttribute('aria-invalid',String(held));
          if(id==='bo')inp.placeholder=money(assume);
        }
        $('#'+k.toLowerCase()+'-used').innerHTML=metric(status,money(amount),held?'negative':'');
        return {...q,held,amount,status};
      });
      const [s,f]=replacements,limit=book.bids.cap,truck=code==='P'?paired:0;
      const nonpool=truck+(stone?finishes:0)+(slim?ground:0);
      const direct=t.direct+nonpool+s.amount-t.prices[6].amount+f.amount-t.fillPrice;
      const total=funded(direct),room=limit-total,ceiling=Math.round(limit/1.1)-direct+s.amount;
      const delta=total-t.total,more=direct-t.direct;
      const a=t.prices.filter((_,j)=>!slim||j!==6);
      const held=a.filter(q=>q.basis==='Hold').length+replacements.filter(q=>q.held).length;
      const targets=a.filter(q=>q.basis==='Target').length,entries=a.filter(q=>q.basis==='Offer').length+replacements.filter(q=>q.status==='Offer').length;
      const valid=t.valid&&!held&&direct>0,stage=slim?(mode==='Both'?'Nine plus six':mode==='Seven'?'Six packages':title()):title();
      const exact=room===0?'At the construction cap':money(Math.abs(room))+(room<0?' over':' under')+' the cap';
      const note=!t.valid?'Check the original bid entries above. Any extra costs and credits are on hold.':direct<=0?'Check the direct cost credits.':held?held+' prices on hold. This test uses the fallback amounts.':
       (targets?targets+' unconfirmed targets. ':'')+(entries?entries+' offers with dates. ':'')+(code==='P'?'Prove all 87 matched returns before taking the credit.':'No paired return credit.');
      for(const b of all('[data-lmode]',section))b.setAttribute('aria-pressed',String(b.dataset.lmode===mode));
      $('#ln-fixed').disabled=!slim||s.ok;
      $('#lane-more').hidden=!slim;
      $('#ln-help').textContent='Hold through '+(t.validDate?date(t.through):'a valid date on the original bid')+'. Prices include installed work. Reprice all affected orders and approvals before relying on a saving.';
      const host=$('#lane-live');
      host.dataset.funded=total;host.dataset.ceiling=ceiling;host.dataset.valid=String(valid);
      host.innerHTML='<div class="b-main"><div>'+cap(code+'55-2x   /   '+job+'   /   '+stage+'   /   before W26')+'<strong>'+money(total)+'</strong><div class="'+classOf(room)+'">'+e(exact)+'</div></div>'+
       '<div class="b-limits">'+metric('Direct cost',money(direct))+metric('Reserve · 10%',money(total-direct))+
       metric('From original bid',money(delta))+metric(slim?'Shell + link ceiling':'Shell ceiling',ceiling>0?money(ceiling):'No room',classOf(ceiling))+
       '</div></div><div class="b-foot">'+cap('Film design   /   '+money(t.total))+'<span>'+e(note)+'</span></div>';
      $('#ln-save').disabled=!valid;
      live=[['Private estimate, USD',code+'55-2x',job,stage],['Through',t.through,'Proposed only','W19–22'],
       ['Original funded',value(t.total)],['Original direct',value(t.direct)],['Change in loads',value(truck)],
       ['Change in wall finishes',value(stone?finishes:0)],['Other ground, deck and freight',value(slim?ground:0)],
       ['Fixed share assumption',slim&&!s.ok?level+'%':'Replaced or inactive'],[],
       ['Package','Prior','Used','Basis','Through','Change'],
       ...replacements.map((q,k)=>[k?'Fill':'Shell + link',value(defs[k][2]),value(q.amount),q.status,slim?q.end:'',value(q.amount-defs[k][2])]),
       [],['Direct change',value(more)],['Direct',value(direct)],['10% reserve',value(total-direct)],['Construction',value(total)],['Cap room',value(room)],['Shell limit',value(ceiling)],['Including contents and deposits',value(total+cents(base.Loose)+cents(base.Held))],
       [],['Original entries used','Basis','Amount','Through'],
       ...t.prices.flatMap((q,j)=>slim&&j===6?[]:[[items[j].Ref,q.basis,value(q.amount),q.end]]),
       ['Other base excluding fill',value(t.other-t.fillPrice-t.add+t.credit)],['Additions',value(t.add)],['Verified credits',value(t.credit)],['Terms',note]];
      return {direct,total,valid,job,code,targets,entries};
    }
    build();
    return update;
  }
  function panel(t,j){
    const k=String(j),part=t.Sheet.split(' • ');
    return '<div class="b-item" data-offer="'+e(t.Ref)+'">'+
     '<div class="b-des"><span>'+cap(t.Ref)+'<b>'+e(t.Offer)+'</b></span><small>'+e(count(t.Qty)+' '+t.Unit)+' · '+money(cents(t.Carried))+' → '+money(cents(t.Target))+'</small>'+
     '<details><summary>What to include</summary><p>'+e(t.Conditions)+'</p><p>Confirm '+e(t.Confirm)+' by '+date(t.Hold_by)+'. Proposed price lock '+date(t.Sign_by)+'.</p>'+
     (t.Original!==t.Offer?'<p>Original · '+e(t.Original)+'</p>':'')+btns(...part.map(p=>sheet(p)))+'</details></div>'+
     '<div class="b-quote">'+input('bo'+k,'Installed offer',money(cents(t.Target)))+dInput('be'+k,'Valid through')+'</div><div id="bs'+k+'" class="b-state"></div></div>';
  }
  function details(rows,offset,id,label,desc){
    return '<details class="b-set" id="'+id+'"><summary><span>'+cap(desc)+'<b>'+label+'</b></span><span class="b-group-amount"></span></summary>'+
     '<div class="b-items">'+rows.map((r,i)=>panel(r,offset+i)).join('')+'</div></details>';
  }
  function addForm(){
    root.innerHTML='<div class="b-head">'+cap(base.Test+'    /    12 ft approach    /    private source')+'<h3>Can the bids carry the house?</h3>'+
    '<p>Compare the estimate with seven like-for-like prices and nine changes in finish. All sixteen are requests. No supplier has accepted them. Check W26 separately below for site service.</p></div>'+
    '<div class="b-switch" role="group" aria-label="Use target prices">'+modes.map(([id,label])=>'<button type="button" data-price-mode="'+id+'">'+label+'</button>').join('')+'</div>'+
    '<div id="b-live" role="status" aria-live="polite"></div><button type="button" id="sy-jump" data-lock="Service"></button>'+
    '<div class="b-instructions"><h4>Replace the allowances</h4><p>Enter complete installed prices and a date through which the offer holds. A current offer takes priority in any mode. An expired offer or a missing date restores the carried amount. Clear both fields to use the selected mode again.</p>'+
    '<div class="b-terms">'+dInput('b-hold','Hold offers through',dd)+input('b-extra','Direct additions')+input('b-credit','Verified credits')+'</div></div>'+
    '<div class="b-forms">'+details(items.slice(0,7),0,'b-seven','Keep the design','01    /    Seven packages')+
     details(items.slice(7),7,'b-nine','Change the finishes','02    /    Nine specifications')+
    '<details id="b-fill" class="b-set"><summary><span>'+cap('03    /    Replace 09.08 once')+'<b>Pool water and startup</b></span><span class="b-group-amount"></span></summary>'+
    '<div class="b-fill-body"><p>Original keeps the small allowance. The staged test includes water, a transfer yard, three pads with storage, hoses, checks and startup. If an offer is incomplete the staged amount stays in place.</p>'+
    '<div class="b-terms">'+select('Pool fill','b-method',[['Staged','Staged · W13'],['Original','Original allowance'],['Offer','Use a quote']],'Staged')+input('boP','Whole package',money(cents(staged.Replacement)))+dInput('beP','Valid through')+'</div><div id="b-fill-basis"></div>'+
    btns(sheet('W13','Delivery layout'),action('table','fill-prices.csv','Price the fill'))+'</div></details></div>'+
    '<div id="b-net"></div><div class="fld-actions"><button class="fld-btn" type="button" id="b-back">Review total ↑</button><button class="fld-btn" type="button" id="b-export">Save these entries ↓</button><button class="fld-btn" type="button" id="b-clear">Clear my entries</button></div>'+
    '<p class="fminor">Entries stay in this tab until reload. Save a copy for the next session. This calculation follows Bid55 in the workbook. The separate task, service and delivery comparisons keep their own inputs.</p>';
    for(const b of all('[data-price-mode]',root))b.onclick=()=>{mode=b.dataset.priceMode;refresh()};
    root.oninput=refresh;root.onchange=refresh;
    $('#b-back').onclick=()=>moveToNote(root);
    $('#b-export').onclick=save;
    $('#b-clear').onclick=()=>{
      if(!window.confirm('Clear all prices, dates and adjustments, including the second bid and site service?'))return;
      mode='Carried';addForm();for(const k of ['boLS','boLF','beLS','beLF','boYS','beYS'])$('#'+k).value='';
      for(const [k,v]of Object.entries({'sy-offer':'No','sy-mode':'Working','sy-runs':'38','sy-scope':'Tour'}))$('#'+k).value=v;refresh();moveToNote(root);
    };
  }
  function calculate(){
    const through=def('b-hold'),add=read('b-extra'),credit=read('b-credit'),method=def('b-method'),pool=useOffer('P',through);
    const validDate=through>=dd&&through<=last;
    const prices=items.map((t,j)=>{
      const q=useOffer(j,through),group=j<7?'Seven':'Nine',goal=mode===group||mode==='Both';
      const basis=q.present?(q.ok?'Offer':'Hold'):(goal?'Target':'Carried');
      return {...q,basis,amount:basis==='Offer'?q.price:cents(basis==='Target'?t.Target:t.Carried)};
    });
    const offer=method==='Offer',problem=offer&&!pool.ok;
    const valid=validDate&&Number.isFinite(add)&&Number.isFinite(credit)&&credit<=cents(base.Other)+add&&!problem;
    const fillPrice=offer&&pool.ok?pool.price:method==='Original'?cents(staged.Existing):cents(staged.Replacement);
    const sum=(from,to)=>prices.slice(from,to).reduce((s,r)=>s+r.amount,0);
    const seven=sum(0,7),nine=sum(7,16),used=seven+nine;
    const other=cents(base.Other)+fillPrice-cents(staged.Existing)+(valid?add-credit:0);
    const direct=other+used,total=funded(direct),left=book.bids.cap-total,ceiling=Math.round(book.bids.cap/1.1)-other;
    const cash=total+cents(base.Loose)+cents(base.Held);
    const n=k=>prices.filter(q=>q.basis===k).length;
    return {through,add,credit,method,pool,validDate,prices,offer,problem,valid,fillPrice,seven,nine,used,other,direct,total,left,ceiling,cash,offers:n('Offer'),holds:n('Hold'),targets:n('Target')};
  }
  function refresh(){
    const t=calculate();
    for(const b of all('[data-price-mode]',root))b.setAttribute('aria-pressed',String(b.dataset.priceMode===mode));
    const box=$('#b-live');box.dataset.funded=t.total;box.dataset.valid=String(t.valid);
    const m=money(Math.abs(t.left))+(t.left<0?' over':' under');
    const carry=cents(staged.Total);
    const title=mode==='Carried'&&!t.offers?'Carried · before W26':'This test · before W26';
    const msg=!t.valid?'Check the date, pool price or adjustments. Additions and credits are on hold.':
      t.holds?t.holds+' incomplete or expired. Those packages use the carried price.':t.method==='Original'?'Original pool allowance only. Verify a workable fill plan.':
      t.targets?'The price depends on '+t.targets+' unconfirmed targets.':t.offers?'Verify scope and written acceptance before relying on these entries.':'Before target pricing or owner purchases.';
    box.innerHTML='<div class="b-main"><div>'+cap(title)+'<strong>'+money(t.total)+'</strong><div class="'+classOf(t.left)+'">'+m+' the construction cap</div></div>'+
    '<div class="b-limits">'+metric('Direct cost',money(t.direct))+metric('Reserve · 10%',money(t.total-t.direct))+
    metric('With contents and deposits',money(t.cash))+metric('Change versus staged estimate',money(t.total-carry))+'</div></div>'+
    '<div class="b-foot">'+cap(t.offers+' entered and current    /    '+t.holds+' held')+'<span>'+e(msg)+'</span></div>';
    $('#b-hold').setAttribute('aria-invalid',String(!t.validDate));
    $('#b-extra').setAttribute('aria-invalid',String(!Number.isFinite(t.add)));
    $('#b-credit').setAttribute('aria-invalid',String(!Number.isFinite(t.credit)||t.credit>cents(base.Other)+t.add));
    for(const [id,v]of [['b-seven',t.seven],['b-nine',t.nine],['b-fill',t.fillPrice]])$('#'+id+' .b-group-amount').textContent=money(v);
    t.prices.forEach((q,i)=>{
      const n=$('#bs'+i),h=q.basis==='Hold';
      for(const id of ['bo','be'])$('#'+id+i).setAttribute('aria-invalid',String(h));
      n.classList.toggle('held',h);
      n.innerHTML=cap(h?'Hold · carried':q.basis)+'<b>'+money(q.amount)+'</b>';
    });
    for(const id of ['boP','beP']){const x=$('#'+id);x.disabled=!t.offer;x.setAttribute('aria-invalid',String(t.problem))}
    $('#b-fill-basis').textContent=t.problem?'Missing or expired quote. Reverted to staged water.':'Change to 09.08 · '+money(t.fillPrice-cents(staged.Existing));
    $('#b-net').innerHTML=metric('All sixteen',money(t.used))+metric('Maximum for sixteen',money(t.ceiling))+
      metric('Remaining direct room',money(t.ceiling-t.used),classOf(t.left))+metric('Funded total',money(t.total))+
      '<p>'+e(msg)+'</p>';
    $('#b-export').disabled=!t.valid;
    trades.refresh(t);
    sitePrice.update(t,updateSecond(t));
  }
  function save(){
    const t=calculate();
    if(!t.valid)return;
    const output=[[base.Test,'Installed offer check, USD','Mode',mode],['Assumed through',t.through,'No award or approval'],[],
      ['Ref','Item','Carried','Target','Entered','Valid through','Used','Basis','Conditions']];
    for(const [i,q]of t.prices.entries()){
      const r=items[i];
      output.push([r.Ref,r.Offer,r.Carried,r.Target,q.price>0?value(q.price):'',q.end,value(q.amount),q.basis,r.Conditions]);
    }
    output.push(['09.08','Pool water and startup',staged.Existing,staged.Replacement,t.offer&&t.pool.ok?value(t.pool.price):'',t.offer?t.pool.end:'',value(t.fillPrice),t.method],[]);
    for(const [n,v]of [['Direct additions',t.add],['Verified credits',t.credit],['Remaining other work, net including 09.08',t.other],['Applied sixteen',t.used],['Maximum sixteen',t.ceiling],['Direct',t.direct],['10% reserve',t.total-t.direct],['Funded construction',t.total],['Room to cap',t.left],['With contents and deposits',t.cash]])output.push([n,value(v)]);
    downloadRows(output,'Rancho-Lumbre-'+base.Test+'-offer-test');
  }
  function route(code,focus){
    const r=routes.get(code),j=yard.rows.get(code);
    const offer=cents(r.Both_funded),hold=cents(r.Carry_funded),room=cents(r.Both_room),ref=cents(routes.get(base.Test).Both_funded);
    routeId=code;
    const kinds=yard.methods.filter(([key])=>routes.has(key+r.Case+'-'+r.Round));
    const status=+r.ARC_days<0?Math.abs(r.ARC_days)+' days late':r.ARC_days+' days left';
    const instruction=r.Case==='58'?'Cost exposure only. The tennis slab occupies the water pads. Retime or move the court.':
      r.Case==='60'?'Requires approved rain capture, potable treatment, storage and a delivery agreement.':
      r.Case==='35'||r.Case==='30'?'Requires a confirmed meter and pressure. Rebid supply and fire protection at the approved point.':
      'Confirm the utility service-area ruling, lawful bore, water quality, recharge and disposal field.';
    host.innerHTML='<div class="b-scenery"><div>'+cap('Fixed comparison   /   '+code)+'<h3>Keep the ceiling in view.</h3>'+
      '<p>Change the work, truck and return time. All prices below use the full finishing allowance and staged pool fill. These comparisons use issued prices and ignore your entries above.</p></div>'+
      '<div class="b-terms">'+select('House and site','br-case',offerScopes(),r.Case)+select('Mixer and sequence','br-method',kinds,r.Method)+select('Round trip','br-round',yard.trips,r.Round)+'</div></div>'+
      '<div class="b-picks">'+btns(...[base.Test,'P55-2x','C56-2x','P56-2x','C57-2x','W58-2x','C59-2x','C60-2x','C35-2x'].map((k,n)=>
       action('trialroute',k,['Reference','Paired loads','Less glass','Both changes','Trail','Add court','More power line','Rain','Tap'][n],k===code?'here':'')))+'</div>'+
      '<div id="br-result" data-test="'+e(code)+'" data-funded="'+offer+'" aria-live="polite"><div class="b-sum">'+
       metric('Carried',money(hold))+metric('Seven prices',money(cents(r.Seven_funded)))+metric('All sixteen',money(offer))+
       metric('Restore original floor¹',money(cents(r.With_original_floors)))+'</div>'+
      '<div class="b-edge '+classOf(room)+'"><b>'+money(Math.abs(room))+(room<0?' over':' under')+' at all targets</b><span>'+e(code)+(code===base.Test?' · Reference':(' · '+money(Math.abs(offer-ref))+(offer<ref?' less':' more')+' than the reference at targets'))+'</span></div>'+
      '<p class="fminor">¹ Keep the other fifteen targets and substitute the carried dry floor. No written offers. '+e(instruction)+'</p>'+
      '<div class="b-sum">'+metric('Entry width',r.Throat.slice(1)+' ft')+metric('Matched runs',j.Paired)+metric('Mixers',j.Mixers+' × '+j.Ready_cy+' cy')+metric('Shift plan',j.Shift_hr+' h / wk')+
      metric('Study + field',r.Study+' + '+r.Field+' wk')+metric('Field finish',date(r.Field_end))+metric('D10 to finish',status,classOf(+r.ARC_days))+metric('After review',r.Review_days+' d',classOf(+r.Review_days))+'</div>'+
      '<p class="fminor">'+e(j.Holds||'Verify timing and equipment.')+' '+(r.Setup?'Hold storage from '+date(r.Setup)+' to '+date(r.Reset)+'.':'')+'</p>'+
      btns(brief('yard-calendar','Activity dates'),brief('yard-pours','Mixer times'),brief('decision-routes','Read this row'),action('yard',code,'Test seven bids only'))+'</div>';
    for(const sel of all('select',host))sel.onchange=()=>{
      const end=def('br-case')+'-'+def('br-round'),attempt=def('br-method')+end;
      route(routes.has(attempt)?attempt:'W'+end,sel.id);
    };
    for(const b of all('[data-trialroute]',host))b.onclick=()=>route(b.dataset.trialroute,'here');
    if(focus)$(focus==='here'?'#bid-route .here':'#'+focus)?.focus({preventScroll:true});
  }
  async function start(){
    if(pending)return pending;
    root.innerHTML='<div class="floading" role="status">Opening the offer schedules…</div>';
    pending=Promise.all([yard.start(),...['lock-totals','lock-choices','fill-change','decision-routes','decision-dates','orders55','items55','lane-scenarios','lane-deltas','lane-offsets','service-prices','plan-prices','plan-draws','plan-trades','plan-exposure','plan-lines','plan-transfers'].map(yard.data)])
    .then(([,totals,prices,fillPrices,tests,periods,packages,scope,laneTests,laneChanges,lanePositions,temporary,...plans])=>{
      base=totals[0];items=prices;fill=fillPrices.filter(row=>row.Access==='Staged');staged=fill[0];
      routes=new Map(tests.map(row=>[row.Test,row]));
      dd=periods.find(r=>r.Condition==='Working route').D17;
      last=new Date(Date.parse(dd)+3650*86400000).toISOString().slice(0,10);
      if(items.length!==16||routes.size!==yard.rows.size||funded(cents(base.Direct)+cents(staged.Delta))!==cents(staged.Total))throw Error('Offer records are inconsistent');
      addForm();
      for(const [index,[name]] of modes.entries()){
        mode=name;
        if(calculate().total!==cents(fill[index].Total))throw Error('Package does not tie to staged fill');
      }
      trades.start(packages,scope,prices);
      updateSecond=secondBid(laneTests,laneChanges,lanePositions);
      sitePrice=serviceBid(temporary);quickPrice=issuePlans(...plans);
      mode=modes[0][0];refresh();route(base.Test);ready=true;
    }).catch(err=>{ready=false;pending=null;console.error('Complete bid',err);fail(root,start)});
    return pending;
  }
  return {start,async open(d){
    await start();
    if(!ready)return;
    if(d.compareRoute&&routes.has(d.compareRoute)){route(d.compareRoute);moveToNote(host);return}
    if(['Plan14','Plan18','Plan'].includes(d.lock)){quickPrice(d.lock);return}
    if(['Service','Walls','Bundle'].includes(d.lock)){sitePrice.preset(d.lock);return}
    if(d.lock==='Lane'){moveToNote($('#lane55'));return}
    if(modes.some(([id])=>id===d.lock)){mode=d.lock;refresh()}
    moveToNote(root);
  }};
}

// Orders55 and Items55. Only explicit, unpriced scope fields may enter the external quotation.
function tradeRequests(tools){
  const {book,escape:e,cap,date,USD,count,sheet,btns,action,select,downloadRows}=tools;
  const box=$('#bid-packet'),cents=v=>Math.round(Number(v)*100),usd=v=>USD(v,true),dollars=v=>(v/100).toFixed(2);
  const sum=(lines,field)=>lines.reduce((n,l)=>n+l[field],0);
  const link=v=>v.split(' ').filter(Boolean);
  const names=new Map([...book.gates.map(x=>[x.ID,x.Package]),...book.checks.map(x=>[x.Hold,x.System])]);
  let index,rows,mods,applied,test,active='J06';
  function start(packages,scope,offers){
    index=new Map(packages.map(p=>[p.Order,p]));
    mods=new Map(offers.map((p,i)=>[p.Ref,i]));
    rows=scope;
    if(rows.length!==225||new Set(rows.map(t=>t.Ref)).size!==225||index.size!==29)throw Error('Missing trade records');
    for(const p of packages){
      const own=rows.filter(t=>t.Order===p.Order);
      if(own.length!==+p.Lines||own.reduce((n,r)=>n+cents(r.Carried),0)!==cents(p.Carried)||link(p.Checks).some(t=>!names.has(t)))throw Error('Mismatched scope '+p.Order);
    }
    box.innerHTML='<div class="b-head">'+cap('C55-2x    /    29 packages    /    225 active lines')+'<h3>What goes in the quote?</h3>'+
      '<p>Pick a trade. Compare its installed price with the entries above, trace it to the plans or prepare a blank request. One package may need several contracts.</p></div>'+
      '<div class="j-heading">'+select('Work package','j-trade',packages.map(p=>[p.Order,p.Order+'   '+p.Package]),active)+
      '<div class="j-sum" id="j-sum" role="status"></div></div>'+
      '<div id="j-brief"></div>'+
      '<div class="j-exports"><button type="button" class="fld-btn" id="j-blank">Blank quote · CSV</button><span>Only this package. No prices, budgets or site address. Review before sharing.</span>'+
      '<button type="button" class="fld-btn" id="j-all">Private costs · CSV</button><span>All 225 lines at the prices in this test. Keep this file with the builder.</span></div>'+
      '<details id="j-lines"><summary></summary><div class="j-list"></div></details>'+
      '<details id="j-checks"><summary>Approvals and field checks</summary><div></div></details>'+
      '<small id="j-total"></small>';
    $('#j-trade').onchange=()=>{active=$('#j-trade').value;render(true)};
    $('#j-blank').onclick=blank;
    $('#j-all').onclick=priced;
  }
  function refresh(t){
    test=t;
    applied=rows.map(r=>{
      const q=t.prices[mods.get(r.Ref)],pool=r.Ref==='09.08';
      const basis=pool?(t.problem?'Staged':t.method):q?q.basis:'Carried';
      const amount=pool?t.fillPrice:q?q.amount:cents(r.Carried);
      return {...r,basis,amount};
    });
    const extras=t.valid?t.add-t.credit:0;
    if(sum(applied,'amount')+extras!==t.direct)throw Error('Trade total differs from active offers');
    render(false);
  }
  function render(changed){
    const p=index.get(active),own=applied.filter(r=>r.Order===active);
    const amount=sum(own,'amount'),difference=amount-cents(p.Carried);
    const numbers=$('#j-sum');numbers.dataset.amount=amount;
    numbers.innerHTML=cap('Installed · before reserve')+'<b>'+usd(amount)+'</b><small>'+
      (difference===0?'At carried price':usd(Math.abs(difference))+(difference>0?' above':' below')+' carry')+'</small>';
    $('#j-brief').innerHTML='<p><b>'+e(p.Package)+'</b></p><p>'+e(p.Boundary)+'</p><small>'+e(date(p.From)+' – '+date(p.Until))+' · Work windows can have gaps. Confirm earlier ordering dates.</small>'+
      btns(...link(p.At).map(s=>sheet(s)));
    const list=$('#j-lines');
    list.querySelector('summary').textContent=p.Lines+(own.length>1?' included lines':' included line')+'  ·  quantities and scope';
    const expanded=changed?[]:all('#j-lines details[open]').map(x=>x.dataset.source);
    list.querySelector('.j-list').innerHTML=own.map(r=>{
      const proof=Array.from(new Set((r.Link+' '+r.Changed_sheet).match(/\b[A-Z]\d\d\b/g)||[]));
      return '<details data-source="'+e(r.Ref)+'" '+(expanded.includes(r.Ref)?'open':'')+'><summary><span>'+cap(r.Ref+'  ·  '+count(r.Qty)+' '+r.Unit)+'<b>'+e(r.Work)+'</b></span><span>'+cap(r.basis==='Hold'?'Held · carried':r.basis)+'<b>'+usd(r.amount)+'</b></span></summary>'+
        '<p>'+e(r.Scope)+'</p><p>'+e(r.At+'  ·  '+date(r.From)+' – '+date(r.Until))+'</p>'+
        '<p>'+e(r.Ref==='09.08'?'W13 allowance '+usd(cents(r.Carried))+'. Check the fill method above.':usd(cents(r.Price_date))+' at issue. Adjustment through purchase '+usd(cents(r.Growth))+'. Carried '+usd(cents(r.Carried))+'.')+'</p>'+
        (r.Change?'<p><b>'+e(r.Choice)+'</b> · '+usd(cents(r.At_targets))+' target. '+e(r.Change)+'</p><p>Confirm by '+e(date(r.Check_by))+' for the '+e(date(r.Sign_by))+' price lock.'+
          (r.If_changed!==r.At?' Revised allocation from '+date(r.Changed_from)+' · '+e(r.If_changed)+'.':'')+'</p>':'')+
        (proof.length?btns(...proof.map(s=>sheet(s))):'')+'</details>';
    }).join('');
    $('#j-checks>div').innerHTML=btns(...link(p.Checks).map(k=>action('inspect',k,k+'   '+names.get(k))));
    $('#j-blank').textContent='Blank quote · '+active;
    $('#j-all').disabled=!test.valid;
    $('#j-total').textContent='All trades '+usd(sum(applied,'amount'))+'  ·  net adjustment '+usd(test.valid?test.add-test.credit:0)+'  ·  reserve '+usd(test.total-test.direct)+'  ·  funded '+usd(test.total)+'.';
    $('#j-total').dataset.total=test.total;
  }
  function blank(){
    const p=index.get(active),own=rows.filter(r=>r.Order===active);
    const out=[
      ['Rancho Lumbre',active,p.Package,'Request for pricing only. No authority to proceed.'],
      ['Firm','','Prepared by','','Date','','Valid through',''],
      ['Work window',p.From,p.Until,'Price for the stated work schedule. Identify early orders and long lead times.'],
      ['Scope limits',p.Boundary],
      ['Review drawings',p.At,'Approval and inspection refs',p.Checks],
      ['Return installed USD including labor, material, supervision, delivery and taxes. Use signed credits. Identify exclusions and any duplication with other trades.'],
      ['Enter the primary scope first. Price any listed alternative separately as a complete replacement. Confirm drawings and quantities on site before ordering.'],
      ['Ref','Primary scope','Qty','Unit','Unit USD','Primary amount USD','From','Through boundary','Include or reconcile','Alternative','Alternate installed total USD','Alternate scope','Alternative starts','Clarifications and lead time']];
    for(const r of own)out.push(['Item '+r.Ref,r.Work,r.Qty,r.Unit,'','',r.From,r.Until,r.Scope,r.Choice,'',r.Change,r.Choice?r.Changed_from:'','']);
    out.push(['Total primary USD',''],['Freight and taxes included?',''],['Exclusions, adjustments and proposed equal products',''],['Material lead weeks','','Work days','','Crew','','Insurance and warranty','']);
    if(out.flat().some(f=>/\$|https?:|rio cordillera|@/i.test(String(f))))throw Error('Review quotation fields');
    downloadRows(out,'Rancho-Lumbre-'+active+'-request');
  }
  function priced(){
    if(!test.valid)return;
    const out=[['Private','C55-2x','Builder trade review','USD','Hold through',test.through],
     ['Package','Name','Item','Scope','Qty','Unit','Carried','All targets','Applied','Basis','From','To boundary','Activity','Source','Included','Offer scope','Checks','Alternative start','Alternative allocation']];
    for(const r of applied){
      const p=index.get(r.Order);
      out.push([r.Order,p.Package,'Item '+r.Ref,r.Work,r.Qty,r.Unit,r.Carried,r.At_targets,dollars(r.amount),r.basis,r.From,r.Until,r.At,r.Link,r.Scope,r.Change,p.Checks,r.Choice?r.Changed_from:'',r.Choice?r.If_changed:'']);
    }
    out.push(['Trade subtotal',dollars(sum(applied,'amount'))],['Separate direct addition',dollars(test.add)],['Separate credit',dollars(test.credit)],
      ['Direct',dollars(test.direct)],['Reserve',dollars(test.total-test.direct)],['Funded',dollars(test.total)],['Remaining',dollars(test.left)]);
    downloadRows(out,'Rancho-Lumbre-C55-private-costs');
  }
  return {start,refresh};
}
