"use strict";
(() => {
  const $=id=>document.getElementById(id);
  const {routes,art,names,draw,settle}=PostRules;
  const machine=document.querySelector(".machine"), modal=$("modal"), content=$("dialog-content");
  const state={balance:10000,denom:1,level:4,phase:"idle",fast:false,stop:false,earned:0,bonus:null,run:0};
  let batch=null,heldSpace=false,nextSpinTimer=0,soundOn=true;
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const money=n=>n.toLocaleString("en-US");
  function setNumberedText(element,title,number){
    element.textContent=title;
    if(!number)return;
    const badge=document.createElement("span");badge.className="way-number";
    badge.textContent=number;badge.setAttribute("aria-label","第 "+number+" 組");
    element.prepend(badge,document.createTextNode(" "));
  }
  function setStatus(title,detail="",number=""){
    setNumberedText($("status"),title,number);
    $("status-detail").textContent=detail;
    $("status-detail").hidden=!detail;
  }
  let activePreview=null,rushPreviewAdvance=false;
  const cabinetArt=new Image(),consoleArt=new Image(),deskArt=new Image();
  const treasureArt=new Image();
  treasureArt.src="design/postal-treasures.webp";
  const performersArt=new Image();
  performersArt.src="design/mail-performers.webp";
  const selectorArt=new Image(),hallScene=$("opening-scene");
  selectorArt.src="design/route-selector.webp";
  const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
  const cabinetContext=$("cabinet-art").getContext("2d");
  const cast=CabinetPerformance.create(machine,$("hall-window-motion"),$("dispatch-desk-motion"),
    cabinetArt,deskArt,weight=>PostAudio.cue("desk-imprint",weight));
  let freeCabinet;
  function paintCabinet(free){
    if(![cabinetArt,consoleArt,deskArt].every(img=>img.complete&&img.naturalWidth)||free===freeCabinet)return;
    PostalStage.cabinet(cabinetContext,cabinetArt,free,consoleArt,deskArt);
    if(!free)seal.syncArt();
    freeCabinet=free;
  }
  cabinetArt.onload=consoleArt.onload=deskArt.onload=()=>paintCabinet(machine.classList.contains("in-bonus"));
  deskArt.src="design/night-dispatch-table.webp";
  consoleArt.src="design/dispatch-console.webp";
  cabinetArt.src="design/sorting-desk.webp";
  const seal=(()=>{
    const canvas=$("spin-motion"),g=canvas.getContext("2d");
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    let frame=0,angle=0,started=0,previous=0,brakeTime=null,releaseTime=null,releaseAngle=0,releaseMs=88,rate=0,target=0,fast=false;
    function draw(a,light,pressure,pulse,elapsed=0,brake=0,release=0){
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);
      g.setTransform(canvas.width/360,0,0,canvas.height/360,canvas.width/2,canvas.height/2);
      if(consoleArt.complete&&consoleArt.naturalWidth)PostalStage.drawSpinKey(g,consoleArt,a,light,pressure,pulse,reduced.matches,elapsed,brake,release);
    }
    function rest(){
      cancelAnimationFrame(frame);frame=0;angle=0;rate=0;target=0;brakeTime=releaseTime=null;draw(0,0,0,0);
    }
    function paint(now){
      frame=0;
      const age=Math.max(0,now-started);
      const dt=Math.max(0,Math.min(64,now-previous));previous=now;
      const brake=brakeTime===null?0:Math.min(1,Math.max(0,now-brakeTime)/(fast?75:165));
      const release=releaseTime===null?0:Math.min(1,Math.max(0,now-releaseTime)/releaseMs);
      if(release===1){rest();return;}
      rate+=(target-rate)*(1-Math.exp(-dt/(fast?25:42)));
      if(releaseTime!==null){
        const home=Math.round(releaseAngle/Math.PI)*Math.PI;
        angle=releaseAngle+(home-releaseAngle)*(1-(1-release)**2);
      }else if(!reduced.matches)angle+=rate*dt/1000;
      const still=reduced.matches,glow=still?.42:(1-release)*.96;
      const pressure=still?0:Math.max(0,1-age/(fast?70:115));
      const pulse=still?0:Math.max(0,1-age/(fast?140:210));
      draw(still?0:angle,glow,pressure,pulse,age/1000,brake,release);frame=requestAnimationFrame(paint);
    }
    function start(quick){
      if(frame)cancelAnimationFrame(frame);
      fast=quick;brakeTime=releaseTime=null;angle=0;started=previous=performance.now();
      rate=fast?9:6;target=fast?17:10.4;paint(started);
    }
    function brake(){
      if(frame&&releaseTime===null&&brakeTime===null){brakeTime=performance.now();target=fast?8:5.2;}
    }
    function land(ms){
      if(!frame||releaseTime!==null)return;
      releaseTime=performance.now();releaseAngle=angle;releaseMs=ms;target=0;
    }
    return {start,brake,land,rest,syncArt(){if(!frame)rest();}};
  })();
  for(const file of ["route-selector.webp","award-plaque.webp","last-receipt.webp","dispatch-counter.webp"]){
    const image=new Image();image.src="design/"+file;
  }
  const stake=()=>activePreview?.bet??(25*state.denom*state.level);
  const quickShow=()=>state.fast&&Boolean(activePreview||state.bonus?.test||state.phase==="preview-win");
  const rushMultiplier=turn=>Math.min(100,turn*5);
  let pickTimer,closeCelebration,shownGrid,stopChoiceFlight;
  const drawer=$("test-drawer"),panel=$("test-panel"),playerMenu=$("player-menu");
  for(const [id,x] of Object.entries(PostalStage.controls)){
    const button=$(id),canvas=document.createElement("canvas");
    button.style.setProperty("--cx",x/10.8+"cqw");
    canvas.className="desk-glyph";canvas.width=canvas.height=144;canvas.setAttribute("aria-hidden","true");
    const g=canvas.getContext("2d");g.setTransform(1.45,0,0,1.45,72,72);PostalStage.deskKey(g,id);button.append(canvas);
  }
  function positionDialogs(){
    const rect=machine.getBoundingClientRect(),root=document.documentElement.style;
    root.setProperty("--stage-top",rect.top+"px");
    root.setProperty("--stage-left",rect.left+"px");
    root.setProperty("--stage-right",(innerWidth-rect.right)+"px");
    root.setProperty("--stage-bottom",(innerHeight-rect.bottom)+"px");
    root.setProperty("--stage-unit",(rect.width/100)+"px");
  }
  new ResizeObserver(positionDialogs).observe(machine);
  window.addEventListener("resize",positionDialogs);
  window.addEventListener("scroll",positionDialogs,{passive:true});
  function closeDrawer(){
    if(!drawer.open)return;
    drawer.close();$("menu").focus({preventScroll:true});
  }
  function openTests(){if(state.phase==="idle"&&!batch){close();playerMenu.close();positionDialogs();drawer.showModal();}}
  $("close-tests").onclick=closeDrawer;
  drawer.addEventListener("cancel",event=>{event.preventDefault();closeDrawer();});
  const nextFrame=()=>new Promise(requestAnimationFrame);
  function routeButton([id,route]){
    return '<button class="route" data-route="'+id+'"><small class="route-code">'+route.code+'</small><b>'+route.name+'</b><em>'+route.count+' 轉</em><small>'+route.effect+'</small><span class="arrow" aria-hidden="true">↗</span></button>';
  }
  $("routes").innerHTML=Object.entries(routes).map(routeButton).join("");
  function face(id){
    const i=art.indexOf(id);
    if(i<0)return '<span class="rank">'+id+'</span>';
    const tag={W:"WILD",S:"密 函",F:"+1 轉"}[id];
    return '<span class="art" style="background-position:'+((i%3)*50)+'% '+(Math.floor(i/3)*50)+'%"></span>'+(tag?'<span class="tag">'+tag+'</span>':"");
  }
  const reels=Array.from({length:5},()=>{
    const reel=document.createElement("div");reel.className="reel";$("board").append(reel);
    for(let i=0;i<3;i++){const cell=document.createElement("div");cell.className="cell";reel.append(cell);}
    return reel;
  });
  function paintColumn(c,symbols){
    symbols.forEach((id,r)=>{
      const cell=reels[c].children[r];cell.className="cell";cell.dataset.id=id;cell.innerHTML=face(id);
      cell.title=names[art.indexOf(id)]||id;
    });
  }
  function boardDescription(grid){
    $("board").setAttribute("aria-label",grid.map((col,c)=>"第"+(c+1)+"軸 "+col.map(id=>names[art.indexOf(id)]||id).join("、")).join("；"));
  }
  function paint(grid){
    shownGrid=grid.map(col=>col.slice());grid.forEach((col,c)=>paintColumn(c,col));boardDescription(grid);
  }
  function startReels(mode,previous){
    reels.forEach((reel,c)=>{
      const size=reel.children[0].getBoundingClientRect().height;
      const gap=parseFloat(getComputedStyle(reel).rowGap);
      const pool=mode==="archive"?art.slice(0,7):[...art.slice(0,8),"A","K","Q","J","10","9"];
      const strip=Array.from({length:6},()=>pool[Math.floor(Math.random()*pool.length)]);
      const tape=document.createElement("div");tape.className="tape";tape.setAttribute("aria-hidden","true");
      tape.style.setProperty("--cell-size",size+"px");tape.style.setProperty("--gap",gap+"px");
      tape.style.setProperty("--loop",(-6*(size+gap))+"px");tape.style.animationDelay=(-c*.073)+"s";
      tape.innerHTML=[...strip,...strip].map(id=>'<div class="cell" data-id="'+id+'">'+face(id)+'</div>').join("");
      for(const cell of reel.children)cell.className="cell";
      reel.className="reel spinning";reel.append(tape);
      if(mode==="travel"){
        for(const [source,row] of previous)if(source===c+1){
          const pin=document.createElement("div");pin.className="cell carried-wild";pin.innerHTML=face("W");
          pin.style.setProperty("--row",row);pin.style.setProperty("--height",size+"px");pin.style.setProperty("--gap",gap+"px");
          pin.setAttribute("aria-hidden","true");reel.append(pin);
        }
      }
    });
  }
  function parkExpressBag(column){
    const reel=reels[column],canvas=document.createElement("canvas");
    canvas.className="express-crate";canvas.setAttribute("aria-hidden","true");
    const scale=Math.min(devicePixelRatio||1,3);
    canvas.width=Math.max(1,Math.min(432,Math.round(reel.clientWidth*scale)));
    canvas.height=Math.round(canvas.width*660/200);
    reel.classList.add("express-reel");reel.append(canvas);
    const g=canvas.getContext("2d");
    g.setTransform(canvas.width/200,0,0,canvas.height/660,0,0);
    ExpressWild.drawWaiting(g,performersArt,reducedMotion.matches);
    return {column,canvas,g};
  }
  function clearExpressBags(bags){
    for(const {column,canvas} of bags){
      canvas.remove();reels[column].classList.remove("express-reel");
    }
  }
  async function openExpressBags(bags,run,fast){
    const board=$("board"),timing=ExpressWild.timing;
    const targets="第 "+bags.map(b=>b.column+1).join("、")+" 軸";
    const cues=[[timing.hit,"express-hit"],[timing.open,"express-open"],
      ...timing.rows.map((t,row)=>[t,"express-wild",row]),[timing.lock,"express-lock"]];
    board.classList.add("express-arriving");setStatus("夜班特快進站",targets+" · 郵袋待拆");
    const start=performance.now(),speed=fast?timing.speed:1;
    let nextCue=0,lastPaint=-Infinity,age=0;
    try{
      PostAudio.startExpress(fast);
      do{
        if(run!==state.run)return;
        const now=performance.now();age=(now-start)*speed/1000;
        const crossed=nextCue<cues.length&&age>=cues[nextCue][0];
        if(crossed||now-lastPaint>=30||age>=timing.end){
          const reduced=reducedMotion.matches;
          for(const {g} of bags){g.clearRect(0,0,200,660);ExpressWild.draw(g,performersArt,age,reduced);}
          lastPaint=now;
        }
        while(nextCue<cues.length&&age>=cues[nextCue][0]){
          const [at,cue,row]=cues[nextCue++];
          if(cue==="express-hit")setStatus("特快郵袋到站",targets);
          if(cue==="express-open")setStatus("郵袋開封","整軸 WILD 展開");
          if(cue==="express-lock")setStatus("整軸 WILD 就位",targets+" · 本轉按基礎獎計算");
          // A backgrounded or stalled frame should never replay missed hits together.
          if(age-at<.19){
            if(cue==="express-open")cast.play("send",2);
            PostAudio.cue(cue,row);
          }
        }
        if(age<timing.end)await nextFrame();
      }while(age<timing.end);
    }finally{
      PostAudio.endExpress();board.classList.remove("express-arriving");
      clearExpressBags(bags);
    }
  }
  const opening=[["key","K","bell"],["A","ink","9"],["bag","W","seal"],["Q","blade","J"],["bell","S","10"]];
  // Each column lists the reel symbols from top to bottom.
  const symbolBoard=[["Q","A","bell"],["A","ink","A"],["bag","A","J"],["K","seal","9"],["blade","10","Q"]];
  const wildBoard=symbolBoard.map(column=>column.slice());
  wildBoard[1][2]="W";
  const bellBoard=[["bell","Q","9"],["ink","bell","10"],["A","key","bell"],["bag","K","J"],["A","10","seal"]];
  const chaseBoard=[["S","Q","K"],["S","bag","A"],["bell","9","J"],["9","J","ink"],["ink","seal","J"]];
  const spinPreviews={
    "one-letter":{grid:[["key","A","Q"],["S","ink","J"],["ink","J","ink"],["ink","W","key"],["ink","Q","10"]]},
    symbols:{grid:symbolBoard},
    "bell-small":{bet:100,grid:bellBoard},
    "bell-big":{bet:100,grid:[...bellBoard.slice(0,3),["bag","W","J"],["A","10","bell"]]},
    wild:{grid:wildBoard},
    "rush-multiplier":{
      bet:100,rushTurn:1,
      grid:[["A","K","bell"],["A","W","seal"],["A","K","key"],["J","9","ink"],["bag","10","ink"]]
    },
    "two-letters":{grid:[["Q","bell","S"],["J","K","K"],["W","K","A"],["J","A","bag"],["Q","J","S"]]},
    letters:{grid:[["S","K","bell"],["A","ink","9"],["bag","Q","S"],["10","blade","J"],["key","S","seal"]]},
    brake:{grid:chaseBoard},
    "brake-hit":{grid:[...chaseBoard.slice(0,4),["ink","S","J"]]},
    stack:{stacks:[1],grid:[["A","Q","bell"],["W","W","W"],["A","K","J"],["9","bag","ink"],["10","seal","ink"]]}
  };
  paint(opening);
  function clearWayDetails(){
    PostIcons.clear();
    $("way-details").hidden=true;
    $("details-button").hidden=true;
    $("details-button").setAttribute("aria-expanded","false");
    $("way-ledger").replaceChildren();
    $("board").classList.remove("way-payout");
    $("win").classList.remove("stamp-fx");
    for(const cell of $("board").querySelectorAll(".wild-double"))cell.classList.remove("wild-double");
    for(const cell of $("board").querySelectorAll("[data-way-label]"))delete cell.dataset.wayLabel;
  }
  function highlightPayout(cells,label=""){
    PostIcons.clear();
    for(const [c,reel] of reels.entries())for(const [r,cell] of Array.from(reel.children).entries()){
      const hit=cells.has(c+":"+r);
      cell.classList.remove("wild-double","special");
      cell.classList.toggle("hit",hit);
      cell.classList.toggle("dim",!hit);
      if(hit&&label)cell.dataset.wayLabel=label;
      else delete cell.dataset.wayLabel;
    }
  }
  function appendPayoutLine(label,formula,number=""){
    const ledger=$("way-ledger");
    ledger.lastElementChild?.removeAttribute("aria-current");
    const row=document.createElement("div"),caption=document.createElement("span"),amount=document.createElement("b");
    row.className="way-line";row.setAttribute("aria-current","step");
    setNumberedText(caption,label,number);amount.textContent=formula;
    row.append(caption,amount);ledger.append(row);
    ledger.scrollTop=ledger.scrollHeight;
    return row;
  }
  async function playWayPayout(outcome,grid,bet,stacks,run){
    const ways=outcome.winningWays;
    state.phase="way-payout";render();
    PostAudio.setMode("counting");
    setStatus("停輪完成","從第 1 軸向右，逐組計獎");
    await pause(420,320);
    for(const [i,way] of ways.entries()){
      await nextFrame();
      if(run!==state.run)return;
      if(i===0){
        $("board").classList.add("way-payout");
      }
      $("details-button").hidden=false;
      const label=String(i+1),name=way.id==="W"?"Wild":names[art.indexOf(way.id)]||way.id;
      const hasWild=way.rows.some((r,c)=>grid[c][r]==="W");
      const description=name+" 連 "+way.rows.length+" 軸";
      $("way-title").textContent=way.id==="W"?"Wild 連線中獎":hasWild?"Wild 替代中獎":"一般符號中獎";
      $("way-rule").textContent="第 "+(i+1)+" / "+ways.length+" 組 · "+(stacks.length?"特快車整軸 Wild，本轉按基礎獎計算":description);
      const formula=money(bet)+" × "+money(way.base/bet)+" ＝ "+money(way.base)+" 點";
      const path=way.rows.length===3 && !art.includes(way.id)
        ?way.rows.map((r,c)=>grid[c][r]==="W"?"Wild":name).join(" → "):description;
      const row=appendPayoutLine(path,formula,label);
      const positions=way.rows.map((r,c)=>[c,r]);
      highlightPayout(new Set(positions.map(([c,r])=>c+":"+r)),label);
      const strong=way.rows.length===5||way.base>=bet*5;
      const arrival=PostIcons.play(reels,positions,"way",quickShow(),{trace:$("flight"),strong});
      setStatus(hasWild&&way.id!=="W"?"Wild 替代 "+name:description,formula,label);
      cast.play("way",strong?2:1);
      if(i===0)PostAudio.setMode("award");
      PostAudio.cue("way",{index:i,arrival,strong});
      if(way.id==="bell")PostAudio.cue("bell-swing");
      await pause(i<2?1250:980,i<2?850:670);
      if(way.wildFactor===2){
        await nextFrame();
        if(run!==state.run)return;
        for(const [c,r] of way.rows.entries()){
          if(grid[c][r]==="W")reels[c].children[r].classList.add("wild-double");
        }
        PostIcons.play(reels,positions.filter(([c,r])=>grid[c][r]==="W"),"double",quickShow());
        row.classList.add("doubled");
        const formula=money(way.base)+" × "+way.wildFactor+" ＝ "+money(way.amount)+" 點";
        row.querySelector("b").textContent=formula;
        setStatus("Wild 加倍",formula,label);
        cast.play("double");
        PostAudio.cue("way-double");
        await pause(i<2?1190:950,i<2?800:670);
      }
    }
    await nextFrame();
    if(run!==state.run)return;
    if(outcome.scatterWin){
      const caption=outcome.scatters.length+" 封密函獎";
      const formula=money(bet)+" × "+money(outcome.scatterWin/bet)+" ＝ "+money(outcome.scatterWin)+" 點";
      $("way-title").textContent=caption;$("way-rule").textContent="密函按封數獨立計獎";
      appendPayoutLine(caption,formula);
      highlightPayout(new Set(outcome.scatters.map(([c,r])=>c+":"+r)));
      PostIcons.play(reels,outcome.scatters,"scatter",quickShow());
      setStatus(caption,formula);PostAudio.cue("scatter",outcome.scatters.length-1);
      await pause(1550,1000);
      await nextFrame();
      if(run!==state.run)return;
    }
    $("way-ledger").lastElementChild.removeAttribute("aria-current");
    highlightPayout(outcome.lit);
    if(ways.length<=2){
      ways.forEach((way,i)=>way.rows.forEach((r,c)=>{
        const cell=reels[c].children[r];
        cell.dataset.wayLabel=[cell.dataset.wayLabel,String(i+1)].filter(Boolean).join("·");
      }));
    }
  }
  function wayBreakdown(outcome){
    const ways=outcome.winningWays;
    const symbolTotal=outcome.subtotal-outcome.scatterWin;
    let parts=ways.map(way=>money(way.amount));
    if(ways.length>3){
      const counts=new Map();
      for(const {amount} of ways)counts.set(amount,(counts.get(amount)||0)+1);
      parts=counts.size<=3
        ?Array.from(counts,([amount,count])=>count===1?money(amount):count+" 組 × "+money(amount))
        :[money(symbolTotal)];
    }
    if(outcome.scatterWin)parts.push(money(outcome.scatterWin));
    const breakdown=parts.join(" ＋ ")+" ＝ "+money(outcome.subtotal)+" 點";
    const showFormula=parts.length>1||parts[0].includes("×");
    return showFormula?breakdown:"小計 "+money(outcome.subtotal)+" 點";
  }
  function showWayTotal(outcome,multiplier){
    cast.play("total",outcome.win>=20*stake()?3:multiplier>1?2:1);
    if(multiplier>1){
      const formula=money(outcome.subtotal)+" × "+multiplier+" ＝ "+money(outcome.win)+" 點";
      $("way-title").textContent="午夜急件 · 整轉 ×"+multiplier;
      appendPayoutLine("整轉獎金",formula).classList.add("turn-factor");
      const context=activePreview?.rushTurn?"試播投注 "+money(stake())+" 點 · ":"";
      setStatus("整轉倍率 · "+formula,context+"逐組小計完成，本轉合計 "+money(outcome.win)+" 點");
      PostAudio.cue("turn-multiplier");
    }else{
      $("way-title").textContent="本轉合計";
      setStatus("本轉合計 · "+money(outcome.win)+" 點",wayBreakdown(outcome));
      PostAudio.cue("way-total");
    }
    stamp(multiplier>1?$("prop"):$("win"));
  }
  function drum(left,label){
    const window=$("turn-window"),value=String(left).padStart(2,"0");
    $("turn-label").textContent=label;
    if(window.dataset.value===value)return;
    const old=window.dataset.value;
    window.replaceChildren();window.dataset.value=value;window.setAttribute("aria-label",left+" 轉");
    if(old!==undefined){
      const previous=document.createElement("span");previous.className="drum-out";previous.textContent=old;
      previous.setAttribute("aria-hidden","true");window.append(previous);
      previous.addEventListener("animationend",()=>previous.remove(),{once:true});
    }
    const digit=document.createElement("span");digit.textContent=value;
    if(old!==undefined)digit.className="drum-in";window.append(digit);
  }
  function render(){
    const b=state.bonus,idle=state.phase==="idle",rolling=state.phase==="rolling";
    machine.dataset.phase=state.phase;
    $("balance").textContent=money(state.balance);$("bet").textContent=money(stake());
    $("win-label").textContent=b?(b.test?"試玩累計":"本輪累計"):"本次獲得";
    $("win").textContent=state.phase==="way-payout"&&!b?"—":money(b?b.total:state.earned);
    const available=idle&&!batch;
    $("minus").disabled=!available||stake()===PostalControls.amounts[0];
    $("plus").disabled=!available||stake()===PostalControls.amounts.at(-1);
    for(const id of ["wallet-menu","bet-menu","history-meter","menu","auto","speed"])$(id).disabled=!available;
    panel.querySelectorAll("[data-route],[data-preview]").forEach(el=>el.disabled=!idle);
    $("spin").disabled=!(idle||rolling||batch);
    machine.toggleAttribute("data-auto",!!batch);
    $("spin-label").textContent=batch?String(batch.left):"";
    $("spin").setAttribute("aria-label",batch?"停止自動旋轉，剩餘 "+batch.left+" 次":rolling?"停輪":idle&&state.balance<stake()?"補充試玩點數":"投遞");
    $("speed").setAttribute("aria-pressed",String(state.fast));
    $("exit").hidden=!b?.test||["printing","receipt","returning"].includes(state.phase);
    const route=b?.id||(activePreview?.rushTurn?"rush":"");
    machine.classList.toggle("in-bonus",!!route);machine.dataset.route=route;paintCabinet(!!route);cast.route(route);
    $("game-insignia").hidden=!!route;
    $("route-name").hidden=$("route-code").hidden=!route;
    $("route-name").textContent=route?routes[route].name:"";
    $("route-code").textContent=route?routes[route].code:"";
    $("turn-meter").hidden=!route;
    if(route){
      const left=b?.left??(rushPreviewAdvance?4:5);
      drum(left,left===0?"本輪結束":left===1?"最後一轉":"剩餘免費轉數");
    }else delete $("turn-window").dataset.value;
    $("prop").textContent=route==="rush"?"×"+rushMultiplier(Math.max(1,b?.played||(rushPreviewAdvance?2:1))):route?routes[route].prop:"";
  }
  function show(html,style=""){
    stopChoiceFlight?.();stopChoiceFlight=null;
    modal.className=style;content.innerHTML=html;if(!modal.open){positionDialogs();modal.showModal();}
  }
  function close(){
    stopChoiceFlight?.();stopChoiceFlight=null;
    clearInterval(pickTimer);if(modal.open)modal.close();modal.className="";
  }
  function flyAtDial(){
    stopChoiceFlight?.();
    stopChoiceFlight=PostOpening.animateHall(content.querySelector(".dial-flight"),selectorArt,true);
  }
  function stamp(el){el.classList.remove("stamp-fx");void el.offsetWidth;el.classList.add("stamp-fx");}
  function light(cells,css){cells.forEach(([c,r])=>reels[c].children[r].classList.add(css));}
  function pause(ms,fastMs){return sleep(quickShow()?fastMs:ms);}
  async function rollWait(ms,run,stopSpacing=0,progress){
    const start=performance.now();
    let now;
    do{now=await nextFrame();if(progress&&run===state.run)progress(Math.min(1,(now-start)/ms));}while(run===state.run && now-start<(state.stop?stopSpacing:ms));
  }
  async function fly(previous){
    const jobs=[],box=$("board").parentElement;
    const origin=box.getBoundingClientRect();
    for(const [c,r] of previous){
      if(c===0)continue;
      const a=reels[c].children[r].getBoundingClientRect(),b=reels[c-1].children[r].getBoundingClientRect();
      reels[c].children[r].classList.add("feather");
      const node=document.createElement("i");node.className="flyer";
      const size=Math.min(a.width,a.height)*.8;
      Object.assign(node.style,{width:size+"px",height:size+"px",left:(a.left-origin.left+(a.width-size)/2)+"px",top:(a.top-origin.top+(a.height-size)/2)+"px"});
      $("flight").append(node);
      const frames=reducedMotion.matches?[{opacity:0},{opacity:0}]:
        [{transform:"translate(0,0)"},{transform:"translate("+((b.left-a.left)/2)+"px,-10px)"},{transform:"translate("+(b.left-a.left)+"px,0)"}];
      const animation=node.animate(frames,{duration:reducedMotion.matches?0:quickShow()?110:420,easing:"ease-in-out",fill:"forwards"});
      const run=state.run;
      jobs.push(animation.finished.catch(()=>{}).then(()=>{
        node.remove();
        if(run!==state.run)return;
        const cell=reels[c-1].children[r];cell.dataset.id="W";cell.innerHTML=face("W");cell.classList.remove("feather");cell.classList.add("special");
      }));
    }
    if(jobs.length)PostAudio.cue("travel");
    await Promise.all(jobs);
    if(jobs.length&&state.bonus?.id==="travel"){PostAudio.cue("land",1);await pause(260,65);}
  }
  function flyTickets(cells){
    if(reducedMotion.matches)return Promise.resolve();
    const flights=[];
    const box=$("flight").getBoundingClientRect(),target=$("turn-window").getBoundingClientRect();
    for(const [c,r] of cells){
      const from=reels[c].children[r].getBoundingClientRect(),ticket=document.createElement("i");
      ticket.className="ticket-fx";ticket.innerHTML=face("F");
      ticket.style.width=Math.round(from.width*.78)+"px";
      const x=from.left+from.width/2,y=from.top+from.height/2;
      ticket.style.left=(x-box.left)+"px";ticket.style.top=(y-box.top)+"px";$("flight").append(ticket);
      const dx=target.left+target.width/2-x,dy=target.top+target.height/2-y;
      const center="translate(-50%,-50%) ";
      const animation=ticket.animate([{transform:center+"rotate(-8deg)"},{transform:center+"translate("+dx*.55+"px,"+(dy*.28-15)+"px) rotate(7deg)",offset:.5},{transform:center+"translate("+dx+"px,"+dy+"px) scale(.55)",opacity:.3}],{duration:quickShow()?140:550,easing:"ease-in",fill:"forwards"});
      flights.push(animation.finished.catch(()=>{}).finally(()=>ticket.remove()));
    }
    return Promise.all(flights);
  }
  async function openChoices(previewOrigin,outcome){
    const run=state.run;
    state.phase="choice-intro";render();PostAudio.setMode("choose");
    const choices=Object.entries(routes).map(([id,r])=>'<button disabled class="dial-choice sealed" data-route="'+id+'" aria-label="'+r.name+'，'+r.count+' 轉，'+r.effect+'"><b>'+r.name+'</b><em>'+r.count+' 轉</em></button>').join("");
    show('<div class="dial-scene" hidden><canvas class="dial-flight" aria-hidden="true"></canvas><h2>選擇特殊投遞</h2>'+choices+'<canvas class="dial-lock" width="720" height="1280" aria-hidden="true"></canvas><p id="countdown"></p></div>',"stage-modal choice-stage paper-sweep");
    modal.style.setProperty("--wipe",quickShow()?".22s":"1.45s");
    PostAudio.cue("paper");
    await pause(720,110);
    if(run!==state.run)return;
    content.firstElementChild.hidden=false;flyAtDial();
    await pause(730,110);
    if(run!==state.run)return;
    modal.classList.remove("paper-sweep");PostAudio.cue("open");
    const cards=[...content.querySelectorAll("[data-route]")];
    await pause(380,110);
    for(const [i,card] of cards.entries()){
      if(run!==state.run)return;
      card.classList.replace("sealed","lit");PostAudio.cue("letter",i);
      await pause(i===2?370:290,i===2?115:75);
    }
    state.phase="choice";
    const choose=id=>startBonus(id,Boolean(previewOrigin),previewOrigin);
    for(const card of cards){card.disabled=false;card.onclick=()=>choose(card.dataset.route);}
    cards[0].focus({preventScroll:true});
    $("countdown").textContent="30 秒後自動選擇";
    const deadline=Date.now()+30000;
    pickTimer=setInterval(()=>{const left=Math.ceil((deadline-Date.now())/1000);if(left<=0)choose(Object.keys(routes)[Math.floor(Math.random()*3)]);else $("countdown").textContent=left+" 秒後自動選擇";},250);
  }
  function snapshot(){return {prior:state.earned,priorGrid:shownGrid.map(col=>col.slice())};}
  function bonusState(id,test,origin){
    return {id,test,left:routes[id].count,played:0,total:0,previous:[],trigger:test?0:state.earned,...(origin||snapshot())};
  }
  async function revealRoute(id,fromDial,run){
    const route=routes[id],timing=RouteReveal.timing;
    show('<canvas class="dial-flight" aria-hidden="true"></canvas><canvas class="route-engraving" aria-hidden="true"></canvas>'+
      '<div class="cover-copy"><h2>'+route.name+'</h2><p class="cover-allotment">免費投遞 <b>'+route.count+'</b> 轉</p>'+
      '<p class="cover-effect">'+route.effect+'</p></div>',"stage-modal route-cover route-"+id+(fromDial?" paper-sweep":""));
    stopChoiceFlight=PostOpening.animateHall(content.querySelector(".dial-flight"),hallScene,true);
    const canvas=content.querySelector(".route-engraving"),g=canvas.getContext("2d");
    const rows=Array.from(content.querySelector(".cover-copy").children);
    const starts=[timing.title,timing.turns,timing.rule];
    const speed=quickShow()?1.45:1,start=performance.now();
    let struck=false,lastPaint=-Infinity;
    PostAudio.setMode(id);
    let age=0;
    do{
      if(run!==state.run||!modal.open)return;
      const now=performance.now(),still=reducedMotion.matches;
      age=(now-start)*speed/1000;
      if(now-lastPaint>=30||age>=timing.duration){
        const width=Math.min(1080,Math.max(1,Math.round(canvas.clientWidth*devicePixelRatio)));
        if(width!==canvas.width||canvas.height!==Math.round(width*1920/1080)){
          canvas.width=width;canvas.height=Math.round(width*1920/1080);
        }
        if(g){
          g.setTransform(canvas.width/1080,0,0,canvas.height/1920,0,0);
          g.clearRect(0,0,1080,1920);RouteReveal.draw(g,id,age,still);
        }
        rows.forEach((row,i)=>row.style.setProperty("--reveal",still?1:RouteReveal.progress(age,starts[i])));
        if(!struck&&(still||age>=timing.impact)){PostAudio.cue(id);struck=true;}
        lastPaint=now;
      }
      if(age<timing.duration)await nextFrame();
    }while(age<timing.duration);
  }
  async function startBonus(id,test,origin){
    if(state.phase!==(test&&!origin?"idle":"choice"))return;
    const fromDial=state.phase==="choice",route=routes[id],run=++state.run;
    clearInterval(pickTimer);clearWayDetails();PostAudio.unlock();PostAudio.stopEffects();
    state.phase="intro";
    if(fromDial){
      for(const card of content.querySelectorAll("[data-route]")){
        card.disabled=true;card.classList.toggle("selected",card.dataset.route===id);
      }
      modal.classList.add("picked");content.querySelector("h2").textContent="已選定"+route.name;
      flyAtDial();
      $("countdown").textContent=route.count+" 次免費投遞　·　"+route.effect;
      const canvas=content.querySelector(".dial-lock"),g=canvas.getContext("2d");
      const start=performance.now(),speed=quickShow()?1.75:1;
      let sounded=false,age=0;
      PostAudio.cue("pick-press");
      do{
        if(run!==state.run)return;
        age=(performance.now()-start)*speed/1000;
        if(g&&selectorArt.complete&&selectorArt.naturalWidth){
          modal.classList.add("lock-painted");
          g.setTransform(canvas.width/1080,0,0,canvas.height/1920,0,0);
          g.clearRect(0,0,1080,1920);
          PostalStage.drawRouteLock(g,selectorArt,id,route.name,route.count,age,reducedMotion.matches);
        }
        if(!sounded&&age>=.17){PostAudio.cue("route-lock",Object.keys(routes).indexOf(id));sounded=true;}
        if(age<1.20)await nextFrame();
      }while(age<1.20);
      modal.style.setProperty("--wipe",quickShow()?".32s":".62s");
      modal.classList.add("paper-sweep");PostAudio.cue("paper");
      await pause(310,160);
      if(run!==state.run)return;
    }
    state.bonus=bonusState(id,test,origin);
    render();setStatus("拆開密函 · "+route.name);
    await revealRoute(id,fromDial,run);
    if(run!==state.run)return;
    if(id==="archive")paint([["key","seal","bell"],["blade","ink","bag"],["W","seal","ink"],["bag","blade","key"],["ink","bell","seal"]]);
    close();cast.play("double",2);stamp($("mode-name"));PostAudio.cue("open");setStatus(route.name+" · "+route.count+" 次免費投遞",route.effect);
    await pause(780,180);
    if(run!==state.run)return;
    stamp($("turn-meter"));PostAudio.cue("stamp");
    await pause(620,160);
    if(run===state.run)await spin();
  }
  // Reference clips at 1:22 and 2:53 show continuous counting across tiers.
  // Each frame owns both the printed value and its counting sound.
  async function countAmount(element,from,to,duration,interrupted,onTick,curve,startTime,endTime,onValue){
    const start=await nextFrame();
    let lastTick=-Infinity,lastSoundValue=from;
    const low=PostalStage.readCurve(curve,startTime),high=PostalStage.readCurve(curve,endTime);
    while(!interrupted()){
      const now=await nextFrame();
      if(interrupted())return;
      const progress=Math.min(1,(now-start)/duration);
      const sample=PostalStage.readCurve(curve,startTime+(endTime-startTime)*progress);
      const value=progress===1?to:Math.floor(from+(to-from)*(sample-low)/(high-low));
      element.textContent=money(value);
      onValue?.(now,value,(1-progress)*duration/1000);
      if(now-lastTick>=140 && value>lastSoundValue && value<to){
        onTick();lastTick=now;lastSoundValue=value;
      }
      if(progress===1)return;
    }
  }
  async function bigWin(win,run,reason,lit){
    const bands=[
      {label:"BIG WIN",limit:35*stake(),start:.70,end:9.15},
      {label:"MEGA WIN",limit:50*stake(),start:9.15,end:17.40},
      {label:"SUPER MEGA WIN",limit:Infinity,start:17.40,end:26.09}
    ];
    const last=win>=50*stake()?2:win>=35*stake()?1:0;
    highlightPayout(lit);
    PostIcons.play(reels,Array.from(lit,key=>key.split(":").map(Number)),"salute",quickShow());
    PostIcons.gather($("flight"),quickShow());
    setStatus("本轉大獎 · "+money(win/stake())+" 倍",reason);PostAudio.stopEffects();PostAudio.setMode("prize");PostAudio.cue("prize-call");
    await pause(700,370);
    if(run!==state.run)return;
    PostIcons.clear();
    show('<canvas class="prize-shower" width="720" height="1280" aria-hidden="true"></canvas><div class="prize-stack"><div class="prize-plaque"><strong id="prize-level"></strong><output id="counter">0</output></div><div class="prize-caption">'+reason+'<p id="tier-progress"></p></div><button class="action" id="skip">快速收件</button></div>',"stage-modal prize-stage");
    content.style.setProperty("--award-top",PrizeShower.plaqueTop/1920*100+"%");
    content.style.setProperty("--prize-veil",PrizeShower.veilCSS);
    const canvas=content.querySelector(".prize-shower"),g=canvas.getContext("2d");
    const plaque=content.querySelector(".prize-plaque"),counter=$("counter");
    const fast=quickShow(),motionRate=fast?2.4:1;
    const opened=performance.now(),wager=stake();
    const tierStarts=[];
    let tier=1,tierStart=opened,settled=null,lastPaint=-Infinity,staticShower=false;
    function paintAward(now,value,secondsLeft=Infinity,force=false){
      const reduced=reducedMotion.matches;
      const age=(now-tierStart)/1000;
      const pose=PostalStage.awardPlaquePose(tier,age*motionRate,
        tier<=last?secondsLeft*motionRate:Infinity,reduced||skipped);
      plaque.style.transform="scale("+pose.scale+")";
      plaque.style.opacity=pose.opacity;
      plaque.style.setProperty("--crest-glint",pose.glint);
      if(!g||(!force&&(now-lastPaint<30||(reduced&&staticShower))))return;
      lastPaint=now;staticShower=reduced;
      g.setTransform(canvas.width/1080,0,0,canvas.height/1920,0,0);
      g.clearRect(0,0,1080,1920);
      PrizeShower.draw(g,treasureArt,(now-opened)/1000,tier,value/wager,age,
        settled===null?-1:(now-settled)/1000,reduced,tierStarts,motionRate);
    }
    function displayTier(index){
      tier=index+1;tierStart=performance.now();modal.dataset.tier=tier;
      while(tierStarts.length<tier)tierStarts.push((tierStart-opened)/1000);
      $("prize-level").textContent=bands[index].label;
      if(!skipped)cast.play("prize",tier);
      $("tier-progress").textContent=index<last
        ?"獎金計數中 · 到 "+money(bands[index].limit)+" 點升至 "+bands[index+1].label
        :"獎金計數中";
      paintAward(tierStart,from,Infinity,true);
    }
    let skipped=false,from=0;
    closeCelebration=()=>{skipped=true;};
    $("skip").onclick=closeCelebration;
    const interrupted=()=>skipped||run!==state.run;
    for(let i=0;i<=last&&!interrupted();i++){
      displayTier(i);PostAudio.cue("big",i+1,motionRate);
      const to=Math.min(bands[i].limit,win);
      const {start,end}=bands[i];
      if(to>from){
        await countAmount(counter,from,to,fast?480:(end-start)*1000,interrupted,
          ()=>PostAudio.cue("coin-count",i+1),PostalStage.awardCurve,start,end,paintAward);
      }else{
        // An exact-threshold payout still earns the full reveal before the final chord.
        while(!interrupted()&&!reducedMotion.matches&&(performance.now()-tierStart)*motionRate<620){
          const now=await nextFrame();
          if(!interrupted())paintAward(now,to);
        }
      }
      from=to;
    }
    if(run!==state.run)return;
    if(skipped&&tier!==last+1)displayTier(last);
    counter.textContent=money(win);stamp(counter);
    $("tier-progress").textContent="計數完成 · 共 "+money(win)+" 點";
    $("skip").textContent="收下郵件";PostAudio.stopEffects();PostAudio.finishWin(last+1);PostAudio.cue("coin-land",last+1);
    settled=performance.now();
    paintAward(settled,win,Infinity,true);
    const hold=skipped?160:quickShow()?350:8510;
    const alreadySkipped=skipped;
    while(run===state.run && performance.now()-settled<hold && (alreadySkipped||!skipped)){
      const now=await nextFrame();
      if(run===state.run)paintAward(now,win);
    }
    if(run!==state.run)return;
    closeCelebration=null;cast.play("idle");close();PostAudio.stopEffects();PostAudio.setMode(state.bonus?.id||"");
    setStatus("本轉大獎 · "+money(win)+" 點",reason);PostAudio.cue("paper");
  }
  async function receipt(){
    const b=state.bonus,run=state.run;
    state.phase="printing";render();PostAudio.stopEffects();PostAudio.setMode("receipt");
    show("","stage-modal receipt-flash");PostAudio.cue("open");
    await pause(350,110);
    if(run!==state.run)return;
    const account=b.test?"":'<p class="receipt-account">免費投遞所得 · 已入帳</p>';
    show('<div class="receipt-scene"><h2>夜班投遞回執</h2><p class="receipt-route">'+routes[b.id].name+'　／　實玩 '+b.played+' 轉</p><p class="receipt-label">總獎金</p><output id="receipt-total">0</output><b class="receipt-seal" hidden>已核</b>'+account+'<button class="action" id="collect" hidden disabled>收取回執</button></div>',"stage-modal receipt-stage");
    PostAudio.cue("receipt");
    await countAmount($("receipt-total"),0,b.total,quickShow()?450:3200,()=>state.run!==run,()=>PostAudio.cue("coin-count",1),PostalStage.receiptCurve,.35,3.55);
    if(run!==state.run)return;
    $("receipt-total").textContent=money(b.total);const seal=content.querySelector(".receipt-seal");
    seal.hidden=false;stamp(seal);PostAudio.stopEffects();PostAudio.cue("heavy");
    await pause(900,150);
    if(run!==state.run)return;
    state.phase="receipt";render();$("collect").hidden=false;$("collect").disabled=false;$("collect").focus();PostAudio.cue("letter",2);
    $("collect").onclick=collectReceipt;
  }
  async function collectReceipt(){
    if(state.phase!=="receipt")return;
    state.phase="returning";$("collect").disabled=true;modal.classList.add("returning");
    PostAudio.stopEffects();PostAudio.cue("letter",0);
    await pause(340,100);leaveBonus();
  }
  function leaveBonus(){
    const b=state.bonus;if(!b)return;
    ++state.run;closeCelebration?.();closeCelebration=null;close();cast.play("idle");PostAudio.stopEffects();PostAudio.setMode("");
    clearWayDetails();
    state.earned=b.test?b.prior:b.trigger+b.total;state.bonus=null;state.phase="idle";
    reels.forEach(el=>{el.querySelectorAll(".tape,.carried-wild").forEach(node=>node.remove());el.className="reel";});$("flight").replaceChildren();paint(b.priorGrid);
    setStatus(b.test?"試投遞結束，郵務點數保持原額":"特殊投遞完成 · 本輪共得 "+money(state.earned));render();$("spin").focus();
    if(!b.test)advanceSequence(state.earned);
  }
  async function spin(previewGrid=null){
    const b=state.bonus,run=state.run;
    if(!b && state.phase!=="idle")return;
    const previewOrigin=previewGrid?snapshot():null;
    if(!b && !previewOrigin && state.balance<stake()){
      if(batch||heldSpace){stopSequence();setStatus("郵務點數不足 · 已停止連續投遞");}
      else{state.balance+=10000;setStatus("已補充 10,000 測試點數");}render();return;
    }
    clearWayDetails();state.stop=false;state.phase="prepare";PostAudio.unlock();
    const previous=b?.previous||[];
    if(b){b.played++;}else{if(!previewOrigin){state.balance-=stake();if(batch)batch.left--;}state.earned=0;}
    const quickReels=state.fast&&(!b||b.test);
    render();reels.forEach(el=>el.className="reel");
    cast.play("send");
    const playsSeal=!machine.classList.contains("in-bonus");
    if(playsSeal){seal.start(quickReels);PostAudio.cue("key-strike");}
    if(b?.id==="travel"&&previous.length){setStatus("燕子郵差向左投遞");await fly(previous);if(run!==state.run)return;}
    const rushTurn=b?.id==="rush"?b.played:activePreview?.rushTurn;
    const multiplier=rushTurn?rushMultiplier(rushTurn):1;
    if(b?.id==="rush"){stamp($("prop"));PostAudio.cue("rush");}
    const {grid,stacks}=previewGrid
      ? {grid:previewGrid,stacks:activePreview?.stacks||[]}
      : draw(b?.id||"",previous,b?.test,b?.played||0);
    const outcome=settle(grid,stake(),stacks,multiplier);
    if(!b){await pause(75,25);if(run!==state.run)return;}
    state.phase="rolling";render();setStatus(b?(b.left===1?"最後一轉":"第 "+b.played+" 次投遞")+" · "+routes[b.id].effect:"分信櫃轉動中…");
    startReels(b?.id,previous);
    PostAudio.cue("spin",Number(quickReels));await rollWait(quickReels?90:b?760:665,run);
    const landedLetters=[],expressBags=[];
    let chase=null;
    try{
      for(let c=0;c<5;c++){
        if(run!==state.run)return;
        reels[c].querySelectorAll(".tape,.carried-wild").forEach(node=>node.remove());
        paintColumn(c,grid[c]);reels[c].className="reel";
        if(stacks.includes(c)){
          expressBags.push(parkExpressBag(c));
          setStatus("特快郵袋抵達第 "+(c+1)+" 軸","停輪後拆封");
        }
        const settleMs=state.stop||quickReels?28:b?105:88;
        const movement=matchMedia("(prefers-reduced-motion: reduce)").matches?0:1;
        const landing=reels[c].animate([
          {transform:"translateY("+(-10*movement)+"px)"},
          {transform:"translateY("+(2*movement)+"px)",offset:.76},
          {transform:"translateY(0)"}
        ],{duration:settleMs,easing:"ease-out"});
        if(playsSeal&&c===3)seal.brake();
        if(c===4){
          if(playsSeal)seal.land(settleMs);
        }
        PostAudio.reelLanded(c);PostAudio.cue("land",c);
        await landing.finished;
        if(run!==state.run)return;
        if(c===4){if(playsSeal)seal.rest();state.phase="locked";render();}
        if(grid[c].includes("S")){
          const row=grid[c].indexOf("S");
          landedLetters.push([c,row]);
          const cell=reels[c].children[row],count=landedLetters.length;
          cell.classList.add("waiting-seal");
          const apex=PostIcons.landLetter(cell,count,quickReels||state.stop);
          PostAudio.cue("seal-contact",{count,apex,pan:(c-2)*.22,chaseHit:!!chase&&c===4});
          if(c<4)setStatus("已停出 "+landedLetters.length+" 封密函",landedLetters.length>=3?"已取得免費遊戲資格 · 等待停輪結算":"任意 2 封有獎，3 封開啟免費遊戲");
        }
        if(c<4){
          const waiting=c===3 && landedLetters.length===2 && !state.stop;
          if(waiting){
            const next=reels[c+1];next.classList.add("awaiting-letter");
            chase=LetterChase.mount($("board"),landedLetters.slice(),reducedMotion.matches);
            setStatus("兩封密函已停妥","第五軸追信中 · 再一封開啟免費遊戲");
            cast.play("chase");
            PostAudio.cue("brake",quickReels);
            const tape=next.querySelector(".tape").getAnimations()[0];let lastNotch=0;
            await rollWait(quickReels?670:3660,run,24,p=>{
              const speed=.18+.82*(1-p)**2;
              if(tape)tape.updatePlaybackRate(speed);
              chase.frame(p);
              const notch=Math.floor(10*(1-(1-p)**2));
              if(notch!==lastNotch){
                PostAudio.brakeReel(p);
                if(!quickReels||notch%3===0)PostAudio.cue("chase-tick",notch);
                lastNotch=notch;
              }
            });
          }else await rollWait(quickReels?32:b?115:96,run,24);
        }
      }
      if(chase&&run===state.run){
        const row=grid[4].indexOf("S"),hit=row>=0;
        setStatus(hit?"第三封密函已抵達":"兩封密函 · 退回投注",hit?"獲得免費遊戲":"密函獎 "+money(outcome.scatterWin)+" 點");
        cast.play(hit?"double":"idle",hit?2:1);
        PostAudio.cue(hit?"chase-hit":"chase-return");
        const duration=state.stop||quickReels?175:hit?560:410,start=performance.now();
        let p=0;do{
          p=Math.min(1,Math.max(0,(await nextFrame()-start)/duration));
          if(run!==state.run)return;chase.frame(1,row,p);
        }while(p<1);
      }
    }finally{
      chase?.remove();
      if(run!==state.run)clearExpressBags(expressBags);
    }
    for(const [c,r] of landedLetters)reels[c].children[r].classList.remove("waiting-seal");
    shownGrid=grid;boardDescription(grid);
    if(expressBags.length){
      await openExpressBags(expressBags,run,quickReels);
      if(run!==state.run)return;
    }
    const wayCount=outcome.winningWays.length;
    if(!wayCount&&!outcome.scatterWin&&!outcome.extra.length){await pause(190,45);if(run!==state.run)return;}
    let award="";
    if(wayCount){
      await playWayPayout(outcome,grid,stake(),stacks,run);
      if(run!==state.run)return;
      award=wayCount+" 組符號獎"+(outcome.scatterWin?" ＋ "+outcome.scatters.length+" 封密函獎":"");
      $("way-rule").textContent=award+" · "+wayBreakdown(outcome);
      if(multiplier>1){
        $("way-title").textContent="逐組獎金小計";
        setStatus(wayBreakdown(outcome),"逐組小計 · 接著套用整轉倍率");
        PostAudio.cue("stamp");
        await pause(1550,1000);
        await nextFrame();
        if(run!==state.run)return;
      }
    }
    const refundOnly=!wayCount&&outcome.scatters.length===2;
    state.phase="settling";
    if(!wayCount && outcome.scatterWin){
      highlightPayout(outcome.lit);
      setStatus(outcome.scatters.length+" 封密函",refundOnly?"退回本次投注":"三枚蠟封已集齊");
      await pause(refundOnly?180:490,refundOnly?95:170);if(run!==state.run)return;
    }
    if(b){b.total+=outcome.win;b.previous=outcome.wilds;if(!b.test)state.balance+=outcome.win;}
    else{state.earned=outcome.win;if(!previewOrigin)state.balance+=outcome.win;}
    if(!previewOrigin&&!b?.test)desk.record(grid,outcome,stake(),b,state.balance,multiplier);
    if(refundOnly)state.phase="refund";
    render();
    const bigAward=outcome.win>=20*stake();
    if(wayCount){
      showWayTotal(outcome,multiplier);
      if(!bigAward&&outcome.scatters.length<3)PostAudio.finishWin();
      await pause(multiplier>1?1700:1050,640);
      if(run!==state.run)return;
      if(!bigAward&&outcome.scatters.length<3)PostAudio.setMode(b?.id||(activePreview?.rushTurn?"rush":""));
    }else if(outcome.scatterWin){
      highlightPayout(outcome.lit);
      PostIcons.play(reels,outcome.scatters,refundOnly?"refund":"scatter",quickShow());
      const count=outcome.scatters.length;
      award=count+" 封密函獎";
      let detail="任意位置付 "+money(outcome.scatterWin/stake())+" 倍";
      if(count>=3)detail+=" · 獲得免費遊戲";
      else if(previewGrid)detail="拿回投注 "+money(stake())+" 點 · 淨增減 0 點 · 本轉結束";
      else detail+=" · 本轉淨增減 "+money(outcome.win-stake())+" 點 · 3 封開免費遊戲";
      if(refundOnly){light(outcome.scatters,"refund-mark");stamp($("win"));}
      setStatus((count===2?"兩封密函 · 退回投注 ":award+" · ")+money(outcome.win)+" 點",detail);
      cast.play(refundOnly?"refund":"total",refundOnly?1:2);
      if(!refundOnly)PostAudio.setMode("award");
      PostAudio.cue(refundOnly?"refund":"way-total");
    }else setStatus(outcome.extra.length?"收到加轉券":"本轉未中獎",
      !outcome.extra.length&&landedLetters.length===1?"收到 1 封密函 · 2 封退回投注，3 封開啟免費遊戲":"");
    if(b){b.left--;render();PostAudio.cue("register");}
    else if(activePreview?.rushTurn){
      rushPreviewAdvance=true;render();stamp($("prop"));PostAudio.cue("register");
      const paid=money(outcome.subtotal)+" × "+multiplier+" ＝ "+money(outcome.win)+" 點";
      setStatus("下一轉倍率 ×"+rushMultiplier(rushTurn+1),"本轉已結清　"+paid);await pause(1100,400);
      setStatus("整轉倍率 · "+paid,"試播投注 "+money(stake())+" 點 · 已結算");
    }
    if(outcome.extra.length){
      light(outcome.extra,"special");for(const [c,r] of outcome.extra)reels[c].children[r].classList.remove("dim");
      PostIcons.play(reels,outcome.extra,"ticket",quickShow());
      setStatus("收到加轉券","＋"+outcome.extra.length+" 轉 · 投遞至轉數字輪");PostAudio.cue("paper");
      await pause(750,160);if(run!==state.run)return;
      PostAudio.cue("travel");await flyTickets(outcome.extra);if(run!==state.run)return;
      b.left+=outcome.extra.length;render();
      PostAudio.cue("extra");stamp($("turn-meter"));setStatus("加轉券 ＋"+outcome.extra.length+" 轉 · 剩餘 "+b.left+" 轉",award?award+" · 本轉獎金 "+money(outcome.win)+" 點":"下一轉繼續免費投遞");
    }
    const trigger=outcome.scatters.length>=3;
    const showQualification=()=>{
      highlightPayout(new Set(outcome.scatters.map(([c,r])=>c+":"+r)));
      PostIcons.play(reels,outcome.scatters,"scatter",quickShow());
      setStatus(outcome.scatters.length+" 封密函 · 獲得免費遊戲","密函獎 "+money(outcome.scatterWin)+" 點 · 本轉合計 "+money(outcome.win)+" 點");
      PostAudio.cue("way-total");
    };
    if(trigger&&wayCount&&!bigAward)showQualification();
    const hold=trigger&&!bigAward?1650:refundOnly?560:b?.left===0?1000:outcome.win||outcome.extra.length?900:430;
    if(!wayCount || trigger || outcome.extra.length){await pause(hold,trigger?290:refundOnly?230:150);if(run!==state.run)return;}
    if(bigAward){await bigWin(outcome.win,run,award,outcome.lit);if(run!==state.run)return;}
    if(b){if(b.left>0){await spin();}else await receipt();}
    else if(trigger){
      if(bigAward){showQualification();await pause(1900,200);}
      await openChoices(previewOrigin,outcome);
    }
    else{PostIcons.clear();state.phase="idle";render();if(!previewOrigin)advanceSequence(outcome.win);}
  }
  function stopSequence(){
    clearTimeout(nextSpinTimer);batch=null;heldSpace=false;render();
  }
  function advanceSequence(win){
    if(!batch&&!heldSpace)return;
    let reason="";
    if(batch){
      const change=state.balance-batch.start;
      if(batch.loss&&-change>=batch.loss)reason="已達減額停止條件";
      else if(batch.gain&&change>=batch.gain)reason="已達增額停止條件";
      else if(batch.single&&win>batch.single)reason="單次獎金超過設定金額";
      else if(batch.left===0)reason="指定次數已完成";
    }
    if(!reason&&state.balance<stake())reason="郵務點數不足";
    if(reason){stopSequence();setStatus("連續投遞結束",reason);return;}
    nextSpinTimer=setTimeout(()=>{
      if((batch||heldSpace)&&state.phase==="idle"&&!document.querySelector("dialog[open]")&&!document.hidden)void spin();
    },240);
  }
  function startAuto(options){
    if(state.phase!=="idle"||batch||state.balance<stake())return;
    heldSpace=false;clearTimeout(nextSpinTimer);
    batch={...options,start:state.balance};void spin();
  }
  function spinPressed(){
    if(document.querySelector("dialog[open]"))return;
    if(batch){stopSequence();return;}
    if(state.phase==="rolling"){
      state.stop=true;seal.brake();
    }else if(state.phase==="idle")void spin();
  }
  // Navigation buttons have no physical or award cue of their own.
  document.addEventListener("click",event=>{
    const button=event.target.closest("button");
    if(button?.matches("#menu,#auto,#wallet-menu,#bet-menu,#history-meter,#player-menu button:not(#sound),.sheet-close,#max-bet,#test-menu,#close-tests,#previews button,#exit,#skip")){
      PostAudio.cue("ui");
    }
  },true);
  $("spin").onclick=spinPressed;
  const desk=PostalControls.attach({state,stake,show,close,render,startAuto,openTests,positionDialogs});
  $("details-button").onclick=()=>{
    playerMenu.close();$("way-details").hidden=!$("way-details").hidden;
    $("details-button").setAttribute("aria-expanded",String(!$("way-details").hidden));
  };
  $("board").addEventListener("click",()=>{if(state.phase==="rolling"){state.stop=true;seal.brake();}});
  $("speed").onclick=()=>{state.fast=!state.fast;PostAudio.cue("register");render();};
  $("exit").onclick=()=>{if(state.bonus?.test)leaveBonus();};
  $("sound").onclick=()=>{
    soundOn=PostAudio.toggle();if(soundOn)PostAudio.cue("ui");$("sound").querySelector("span").textContent=soundOn?"聲音開":"聲音關";
    $("sound").setAttribute("aria-pressed",String(soundOn));
  };
  async function preview(scene){
    PostAudio.unlock();
    if(spinPreviews[scene]){
      activePreview=spinPreviews[scene];rushPreviewAdvance=false;
      if(activePreview.rushTurn)PostAudio.setMode("rush");
      try{await spin(activePreview.grid);}
      finally{if(activePreview?.rushTurn)PostAudio.setMode("");
        activePreview=null;rushPreviewAdvance=false;render();}
      return;
    }
    clearWayDetails();
    if(scene==="receipt"){
      state.bonus=bonusState("rush",true);
      Object.assign(state.bonus,{left:0,played:6,total:21*stake()});
      machine.dataset.route="rush";await receipt();return;
    }
    state.phase="preview-win";render();
    const priorGrid=shownGrid;
    const fiveLetters=[["S","K","bell"],["A","S","9"],["bag","Q","S"],["10","S","J"],["key","S","seal"]];
    const result=settle(fiveLetters,stake());paint(fiveLetters);
    await bigWin(result.win,++state.run,"五封密函 · 200 倍大獎試播",result.lit);
    paint(priorGrid);
    state.phase="idle";setStatus("大獎演出測試完成");render();
  }
  panel.addEventListener("click",event=>{
    const button=event.target.closest("[data-route],[data-preview]");
    if(!button||state.phase!=="idle")return;
    closeDrawer();
    if(button.dataset.preview)void preview(button.dataset.preview);
    else void startBonus(button.dataset.route,true);
  });
  modal.addEventListener("cancel",e=>{e.preventDefault();if(state.phase==="idle")close();else if(closeCelebration)closeCelebration();else if(state.phase==="receipt")void collectReceipt();});
  document.addEventListener("keydown",e=>{
    if(e.code!=="Space"||e.repeat||document.querySelector("dialog[open]")||
       (e.target!==document.body&&e.target!==$("spin")))return;
    e.preventDefault();
    if(batch){stopSequence();return;}
    if(state.phase==="idle")heldSpace=state.balance>=stake();
    spinPressed();
  });
  document.addEventListener("keyup",e=>{if(e.code==="Space"){heldSpace=false;if(!batch)clearTimeout(nextSpinTimer);}});
  window.addEventListener("blur",()=>{heldSpace=false;});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&(batch||heldSpace))stopSequence();});
  render();positionDialogs();
  PostOpening.start([cabinetArt,consoleArt,deskArt,selectorArt,treasureArt,performersArt,$("game-insignia"),...HallWindow.assets,DispatchDesk.asset],()=>{
    cast.start();
    $("spin").focus({preventScroll:true});
  });
})();
