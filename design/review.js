"use strict";
const score=(()=>{
  let ctx,master,noise,bed,roller,parade,clip,arrangement="",featureName="",rate=1,landed=0,bedScene="",bedFailed=false;
  const voices=new Set(),buffers=new Map();
  const tracks={"夜班":"night","選信":"choose","典藏":"archive","逆風":"travel","急件":"rush","大獎":"night","回執":"receipt"};
  const deskSounds={"coin-rim":1546,"coin-face":1865,"counter-bell":1175,lantern:392,envelope:220,"score-pluck":392,"express-clasp":720,stamp:110};
  const parts={before:"call",big:"big",mega:"mega",super:"super",holdbig:"hold",stackwin:"way",
    way1:"way",way2:"chain",way3:"accent",double2:"accent",double3:"accent",subtotal:"accent",factor:"hold",sum:"hold"};
  async function prepare(){
    if(location.protocol==="file:")return;
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    if(!Offline)return;
    const decoder=new Offline(1,1,44100);
    const files=WinParade.files.map(id=>[id,WinParade.asset(id)]);
    for(const id of ["chase-letters","chase-return","express-arrival"])files.push([id,id+".ogg"]);
    for(const id of Object.keys(deskSounds))files.push([id,"midnight-desk/"+id+".wav"]);
    await Promise.allSettled(files.map(async ([id,path])=>{
      const response=await fetch("../audio/"+path);
      if(response.ok)buffers.set(id,await decoder.decodeAudioData(await response.arrayBuffer()));
    }));
  }
  function open(scene,position,speed){
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      ctx=new Audio();master=ctx.createGain();master.gain.value=.52;master.connect(ctx.destination);
      roller=ReelAudio.create(ctx,master);parade=WinParade.create(ctx,master,buffers);
      noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const samples=noise.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    }
    if(ctx.state==="suspended")ctx.resume().catch(()=>{});
    if(!bed||scene!==bedScene){
      bed?.pause();bedScene=scene;bedFailed=false;
      bed=new Audio("../audio/"+tracks[scene]+".ogg");bed.loop=true;bed.volume=.32;
    }
    const current=bed;
    if(Number.isFinite(current.duration))current.currentTime=position%current.duration;
    else current.onloadedmetadata=()=>{
      if(current===bed&&playing)current.currentTime=time%current.duration;
      current.onloadedmetadata=null;
    };
    current.playbackRate=speed;
    current.play().catch(error=>{if(current===bed&&error.name!=="AbortError")bedFailed=true;});
  }
  function voice(hz,duration,level,type="sine",delay=0,pan=0){
    if(!ctx)return;
    const t=ctx.currentTime+delay,gain=ctx.createGain();
    let src;
    if(type==="noise"){src=ctx.createBufferSource();src.buffer=noise;src.loop=true;const f=ctx.createBiquadFilter();f.type="bandpass";f.frequency.value=hz;src.connect(f);f.connect(gain);}
    else{src=ctx.createOscillator();src.type=type;src.frequency.value=hz;src.connect(gain);}
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(level,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    if(pan&&ctx.createStereoPanner){const stereo=ctx.createStereoPanner();stereo.pan.value=pan;gain.connect(stereo);stereo.connect(master);}else gain.connect(master);
    voices.add(src);src.onended=()=>{voices.delete(src);gain.disconnect();};src.start(t);src.stop(t+duration+.02);
  }
  function chord(notes,spacing=.05,amp=.14){notes.forEach((hz,i)=>voice(hz,.46,amp,"triangle",spacing*i));}
  function deskSound(id,level,pitch=1,delay=0,pan=0){
    const buffer=buffers.get(id);
    if(!buffer){voice(deskSounds[id]*pitch,.14,level*.28,"sine",delay,pan);return;}
    const src=ctx.createBufferSource(),gain=ctx.createGain();
    src.buffer=buffer;src.playbackRate.value=pitch;gain.gain.value=level;src.connect(gain);
    const stereo=pan&&ctx.createStereoPanner?ctx.createStereoPanner():null;
    if(stereo){stereo.pan.value=pan;gain.connect(stereo);stereo.connect(master);}else gain.connect(master);
    voices.add(src);src.onended=()=>{voices.delete(src);src.disconnect();gain.disconnect();stereo?.disconnect();};
    src.start(ctx.currentTime+delay);
  }
  function sealImpact(id,speed){
    if(id==="archive"){
      deskSound("counter-bell",.44,.75);deskSound("lantern",.43,2**(-5/12),.12/speed);
    }else{
      deskSound("envelope",.56,1.1,0,.55);deskSound("envelope",.36,1.36,.16/speed,-.45);
      deskSound("score-pluck",.32,2**(7/12),.21/speed,-.45);
    }
  }
  function coinPulse(tier,step,speed){
    const face=step%2===1,pitch=[.97,1.04,.94,1.01,1.07,.99][step%6],pan=face?.15:-.17;
    deskSound(face?"coin-face":"coin-rim",.62+(tier-1)*.065,pitch,0,pan);
    if(tier===3||tier===2&&step%2===0)deskSound(face?"coin-rim":"coin-face",.38,pitch*1.07,.053/speed,-pan);
    if(tier===3&&step%3===1)deskSound("coin-rim",.31,pitch*.93,.102/speed,pan*.5);
  }
  function hit(cue,index){
    if(cue.startsWith("express-")){
      const row=cue.startsWith("express-row")?Number(cue.slice(-1)):null;
      ExpressCues.play(row===null?cue:"express-wild",row,deskSound,voice,rate);return;
    }
    const pose=shot.beats[index].pose;
    if(Object.hasOwn(parts,pose)&&buffers.has("win-palmas")){
      if(cue==="way"||cue==="double")deskSound("win-palmas",cue==="double"?.46:.32);
      const tier={big:1,mega:2,super:3}[pose];
      if(tier)deskSound("win-palmas",.49+tier*.055);
      if(buffers.has("win-timbale")){
        if(pose==="sum")deskSound("win-timbale",.49,.93);
        if(pose==="factor")deskSound("win-timbale",.64);
        if(tier>=2)deskSound("win-timbale",.51,.94,.26/rate);
      }
    }
    switch(cue){
      case "roll":landed=0;roller.start();break;
      case "brake":roller.brake(.45);voice(185,.22,.05);break;
      case "land":roller.land(landed++);voice(720+55*(index%5),.052,.16,"noise");voice(147+12*(index%5),.075,.11);break;
      case "way":voice([440,554,659][index%3],.30,.22,"triangle");break;
      case "double":voice(587,.14,.24);voice(1174,.36,.19,"sine",.08);break;
      case "letter":voice([523,659,784][index%3],.43,.24);break;
      case "stamp":voice(760,.09,.43,"noise");voice(123,.12,.26,"triangle");break;
      case "heavy":voice(580,.18,.49,"noise");voice(92,.24,.34,"triangle");chord([330,415,494],.02);break;
      case "open":voice(1840,.25,.3,"noise");chord([247,370,494],.10);break;
      case "paper":case "print":voice(2800,cue==="print"?.42:.27,.34,"noise");break;
      case "wing":voice(1850,.24,.31,"noise",0,.75);voice(1200,.24,.28,"noise",.15,-.7);break;
      case "unseal":voice(3200,.07,.44,"noise");voice(950,.28,.3,"noise",.08);break;
      case "lock":voice(128,.09,.2,"triangle");voice(1400,.07,.23,"noise");voice(784,.27,.14,"sine",.17,-.3);voice(1175,.35,.12,"sine",.25,.35);break;
      case "total":chord([392,494,587],.07);break;
    }
  }
  const tempos={"夜班":80,"選信":68,"典藏":72,"逆風":88,"急件":96,"大獎":96,"回執":72};
  function stopClip(){
    if(clip){clip.stop();clip=null;}
  }
  function music(shot,t,prev,speed){
    if(!ctx)return;
    const point=shot.beats[beatIndex(shot,t)],pose=point.pose,mode=shot.music;
    const part=parts[pose]||"";
    const age=t-point.at;
    if(part!==arrangement||speed!==rate){
      if(part){
        const start=shot.beats.find(b=>parts[b.pose]).at;
        parade.mix(part,{offset:Math.max(0,t-start),speed,hit:age<.09});
        if(part==="hold")parade.finish(pose==="holdbig"?3:0,age);
      }else parade.stop();
      arrangement=part;
    }
    const stackPlaying=shot.id==="stack"&&t>=expressStart&&t<expressStart+express.end;
    const feature=stackPlaying?"express-arrival":shot.id==="anticipate"?({waiting:"chase-letters",brake:"chase-letters",nomail:"chase-return"}[pose]||""):"";
    if(feature!==featureName||speed!==rate){
      stopClip();featureName=feature;
      const buffer=buffers.get(feature),offset=stackPlaying?t-expressStart:feature==="chase-letters"?t:age;
      if(buffer&&offset<buffer.duration){
        const src=ctx.createBufferSource();src.buffer=buffer;src.playbackRate.value=speed;
        const gain=ctx.createGain();gain.gain.value=.83;src.connect(gain);gain.connect(master);
        src.onended=()=>{src.disconnect();gain.disconnect();if(clip===src)clip=null;};
        src.start(ctx.currentTime,offset);clip=src;
      }
    }
    rate=speed;
    if(!/^(roll|land[1-4]|waiting|brake)$/.test(pose))roller.stop();
    const unit=60/tempos[mode]/2,i=Math.floor(t/unit);
    const quiet=/^(way|double|subtotal|factor|sum|print|sealed)/.test(pose);
    if(bed){bed.volume=part?0:feature?.065:quiet?.09:.32;if(bed.playbackRate!==speed)bed.playbackRate=speed;}
    if(bedFailed&&!part&&i!==Math.floor(prev/unit)){
      const level=quiet?.032:.078;
      const motif={"典藏":[392,0,494,587,0,494,440,0],"逆風":[330,494,0,587,494,0,370,0],"急件":[220,0,330,220,0,294,330,0],"選信":[247,0,0,370,0,0,494,0]}[mode]||[294,0,440,523,0,392,330,0];
      if(motif[i%8])voice(motif[i%8],unit*1.7,level,mode==="典藏"?"sine":"triangle");
      if(i%4===0)voice(i%8?98:147,unit*2.4,level*.9);
    }
    // A seek paints its destination silently. Only cross a cue in continuous playback.
    if(t<=prev||t-prev>.25*speed)return;
    if(pose==="seal"&&(shot.id==="archive"||shot.id==="travel")){
      const impact=point.at+RouteReveal.timing.impact;
      if(prev<impact&&t>=impact)sealImpact(shot.id,speed);
    }
    const tier=({big:1,mega:2,super:3,print:1})[pose];
    if(tier){
      const curve=pose==="print"?PostalStage.receiptCurve:PostalStage.awardCurve;
      const step=Math.floor(age/.14);
      if(step>Math.floor((prev-point.at)/.14)&&
          Math.round(PostalStage.readCurve(curve,t))>Math.round(PostalStage.readCurve(curve,prev)))coinPulse(tier,step,speed);
    }
    if(pose==="holdbig"&&prev<point.at)deskSound("coin-rim",.9,.83);
  }
  function stop(){bed?.pause();roller?.stop();parade?.stop();stopClip();arrangement="";featureName="";
    for(const src of voices){try{src.stop();}catch{}}voices.clear();}
  return {open,hit,music,stop,prepare};
})();
const $=id=>document.getElementById(id);
let shot=shots[0],time=0,playing=false,audible=true,frame=0,lastTick=0,activeBeat=-1,ready=false;
const choose=$("scene"),scrub=$("scrub"),stage=$("stage");
function paint(){
  if(ready)drawStage(stage,shot,time);
  const n=beatIndex(shot,time);
  if(n!==activeBeat){
    const rows=$("beats").children;if(rows[activeBeat])rows[activeBeat].removeAttribute("aria-current");
    rows[n].setAttribute("aria-current","true");
    if(playing){const list=$("beats"),r=rows[n].getBoundingClientRect(),pane=list.getBoundingClientRect();
      if(r.bottom>pane.bottom||r.top<pane.top)list.scrollTop+=r.top-pane.top;}
    activeBeat=n;
  }
  $("position").textContent=time.toFixed(2)+" s";scrub.value=time;
  $("frame-id").textContent=(shot.group+"　/　"+shot.beats[n].title);
}
function stop(){
  playing=false;cancelAnimationFrame(frame);score.stop();$("play").textContent=time>=shot.length?"↺　重播分鏡":"▶　播放分鏡";
}
function tick(now){
  // The first RAF timestamp can precede the click that started playback in the same frame.
  const prev=time,elapsed=Math.max(0,now-lastTick);
  lastTick=Math.max(lastTick,now);time=Math.min(shot.length,time+elapsed/1000*Number($("speed").value));
  const n=beatIndex(shot,time);paint();
  if(audible){if(elapsed<=250)for(let i=beatIndex(shot,prev)+1;i<=n;i++)score.hit(shot.beats[i].cue,i);
    score.music(shot,time,prev,Number($("speed").value));}
  if(time>=shot.length)stop();else frame=requestAnimationFrame(tick);
}
function play(){
  if(playing){stop();return;}if(!ready)return;
  if(time>=shot.length)time=0;playing=true;lastTick=performance.now();$("play").textContent="Ⅱ　暫停";
  if(audible){const speed=Number($("speed").value);score.open(shot.music,time,speed);score.music(shot,time,time,speed);
    const i=beatIndex(shot,time);if(Math.abs(time-shot.beats[i].at)<.02)score.hit(shot.beats[i].cue,i);}
  paint();frame=requestAnimationFrame(tick);
}
function selectShot(id,t=0){
  stop();shot=shots.find(s=>s.id===id)||shots[0];time=clamp(t,0,shot.length);activeBeat=-1;
  choose.value=shot.id;$("group").textContent=shot.group+"　／　"+shot.music+"配樂";$("scene-name").textContent=shot.name;
  $("length").textContent=shot.length.toFixed(2)+" s";scrub.max=shot.length;$("play").textContent="▶　播放分鏡";
  $("beats").replaceChildren(...shot.beats.map(b=>{
    const button=document.createElement("button");button.className="beat";button.innerHTML="<time>"+b.at.toFixed(2)+" s</time><div><strong>"+b.title+"</strong><span>"+b.motion+"</span><em>♪ "+b.sound+"</em></div>";
    button.onclick=()=>{stop();time=b.at;paint();};return button;
  }));$("beats").scrollTop=0;
  $("reference").textContent=shot.note||"本段時間為《午夜郵局》動作設計目標。";
  if(shot.ref!=null){const a=document.createElement("a");a.href="https://www.youtube.com/watch?v=rmx3rJkhhsE&t="+shot.ref+"s";a.target="_blank";a.rel="noreferrer";a.textContent="原片 "+Math.floor(shot.ref/60)+":"+String(shot.ref%60).padStart(2,"0")+" ↗";$("reference").append(a);}
  paint();
}
function showTab(tab){
  stop();for(const name of ["player","style","catalog"])$(name).hidden=name!==tab;
  document.querySelectorAll("[data-tab]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.tab===tab)));
  const url=new URL(location.href);url.hash=tab==="player"?"":tab;history.replaceState(null,"",url);
}
for(const s of shots){
  let group=[...choose.children].find(g=>g.label===s.group);
  if(!group){group=document.createElement("optgroup");group.label=s.group;choose.append(group);}
  group.append(new Option(s.name,s.id));
  const button=document.createElement("button");button.className="inventory-item";
  button.innerHTML="<small>"+s.group+"</small><b>"+s.name+"</b><span>"+s.length.toFixed(1)+" s　↗</span>";
  button.onclick=()=>{showTab("player");selectShot(s.id);window.scrollTo(0,0);};$("inventory").append(button);
}
function renderKeyframes(){
  const keys=[["spin",0,"主遊戲",4],["choice",9,"全屏選信",35],["rush",9.9,"免費遊戲",246],["big",23,"大獎升階",196],["receipt",5.5,"結算回執",263]];
  for(const [id,t,name,ref] of keys){const frame=document.createElement("div"),b=document.createElement("button"),c=document.createElement("canvas"),caption=document.createElement("span");
    c.width=432;c.height=768;drawStage(c,shots.find(s=>s.id===id),t);caption.textContent=name;b.append(c,caption);
    b.onclick=()=>{showTab("player");selectShot(id,t);window.scrollTo(0,0);};
    const link=document.createElement("a");link.href="https://www.youtube.com/watch?v=rmx3rJkhhsE&t="+ref+"s";link.target="_blank";link.rel="noreferrer";
    link.textContent="原片 "+Math.floor(ref/60)+":"+String(ref%60).padStart(2,"0")+" ↗";
    frame.append(b,link);$("keyframes").append(frame);}
}
choose.onchange=()=>selectShot(choose.value);
$("play").disabled=true;
$("play").onclick=play;
$("audio").onclick=()=>{audible=!audible;$("audio").textContent=audible?"音效開":"音效關";$("audio").setAttribute("aria-pressed",String(audible));if(audible&&playing)score.open(shot.music,time,Number($("speed").value));else score.stop();};
scrub.oninput=()=>{stop();time=Number(scrub.value);paint();};
document.querySelectorAll("[data-tab]").forEach(button=>button.onclick=()=>showTab(button.dataset.tab));
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
selectShot("spin");showTab(["#style","#catalog"].includes(location.hash)?location.hash.slice(1):"player");
Promise.all([artReady,score.prepare().catch(()=>{})]).then(()=>{
  ready=true;renderKeyframes();paint();$("play").disabled=false;
}).catch(err=>{$("reference").textContent="場景圖讀取失敗，請重新整理。"+err.message;});
