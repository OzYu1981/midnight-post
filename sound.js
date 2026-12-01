"use strict";
const PostAudio=(()=>{
  let ctx,bus,noiseBuffer,clock,enabled=true,mode="",step=0,roller,parade,chaseScore,expressScore,winSection="way";
  const effects=new Set();
  const samples=new Map(),musicCache=new Map();
  let coinBeat=0,expressSpeed=1,entranceQueued=false,gameSoundsQueued=false;
  let bed=null,requested=null,musicRequest=0,lastScene="";
  const scores={
    "":{bpm:80,notes:[220,0,330,392,0,294,247,0,196,0,294,370,0,330,247,0]},
    choose:{bpm:68,notes:[196,0,294,0,349,0,330,0]},
    archive:{bpm:72,notes:[262,0,392,494,0,440,392,0]},
    travel:{bpm:88,notes:[294,440,0,523,494,0,392,0]},
    rush:{bpm:96,notes:[196,0,294,392,220,0,330,440]},
    receipt:{bpm:72,notes:[262,0,330,0,392,0,294,0]}
  };
  async function decode(path,decoder=ctx,priority="auto"){
    const response=await fetch(path,{priority});
    if(!response.ok)throw new Error(path);
    return decoder.decodeAudioData(await response.arrayBuffer());
  }
  async function loadSample(name,path,decoder){
    try{samples.set(name,await decode("audio/"+path,decoder,"low"));}
    catch{ /* The cue's instrument can play this part without a recording. */ }
  }
  function prepare(){
    if(entranceQueued||location.protocol==="file:")return;
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    if(!Offline&&!ctx)return;
    let decoder;
    try{decoder=ctx||new Offline(1,1,44100);}catch{return;}
    entranceQueued=true;
    for(const name of ["desk-key","counter-bell"])void loadSample(name,"midnight-desk/"+name+".wav",decoder);
  }
  function prepareGameSounds(){
    if(gameSoundsQueued||location.protocol==="file:")return;
    gameSoundsQueued=true;
    prepare();
    const desk=["sorting-belt","typebar","stamp","score-pluck","envelope","lantern","meter","coin-tray","coin-rim","coin-face","express-clasp"];
    const files=desk.map(name=>[name,"midnight-desk/"+name+".wav"]);
    for(const name of WinParade.files)files.push([name,WinParade.asset(name)]);
    for(const name of [...ChaseScore.files,"express-arrival","express-arrival-fast"])files.push([name,name+".ogg"]);
    // Limit competition with the live scene's music and share each decoded buffer across spins.
    let next=0;
    async function loadNext(){
      while(next<files.length){
        const [name,path]=files[next++];
        await loadSample(name,path,ctx);
      }
    }
    for(let i=0;i<3;i++)void loadNext();
  }
  function fadeOutBed(){
    if(!bed)return;
    const {source,gain}=bed,now=ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0,now,.055);source.stop(now+.28);
    bed=null;
  }
  function bedLevel(){
    if(chaseScore?.active||expressScore?.active)return .12;
    return mode==="counting" ? .13 : .69;
  }
  function balanceBed(){
    if(bed)bed.gain.gain.setTargetAtTime(bedLevel(),ctx.currentTime,chaseScore.active||expressScore.active ? .032 : .12);
  }
  function syncMusic(){
    if(!ctx)return;
    if(!enabled||document.hidden){
      musicRequest++;requested=null;fadeOutBed();parade.stop();clearInterval(clock);clock=null;return;
    }
    if(mode==="award"||mode==="prize"){
      if(requested!=="win-parade"){
        musicRequest++;requested="win-parade";fadeOutBed();clearInterval(clock);clock=null;
      }
      parade.mix(winSection);return;
    }
    parade.stop();
    const scene=mode==="counting"?lastScene:mode;
    if(bed?.scene===scene)balanceBed();
    if(requested===scene)return;
    requested=scene;
    const request=++musicRequest;
    clearInterval(clock);clock=null;
    if(bed?.scene===scene)return;
    const play=buffer=>{
      if(request!==musicRequest)return;
      clearInterval(clock);clock=null;
      fadeOutBed();
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=buffer;source.loop=true;source.connect(gain);gain.connect(bus);
      gain.gain.value=0;gain.gain.setTargetAtTime(bedLevel(),ctx.currentTime,.075);
      source.onended=()=>{source.disconnect();gain.disconnect();};
      source.start();bed={scene,source,gain};
    };
    if(musicCache.has(scene))play(musicCache.get(scene));
    else{
      // Start the scene's live motif while the recording is in transit or unavailable.
      fadeOutBed();clock=setInterval(music,30000/scores[scene].bpm);
      if(location.protocol!=="file:")decode("audio/"+(scene||"night")+".ogg",ctx,"high").then(buffer=>{
        if(request!==musicRequest)return;
        if(musicCache.size>=3)musicCache.delete(musicCache.keys().next().value);
        musicCache.set(scene,buffer);play(buffer);
      }).catch(()=>{});
    }
  }
  function sample(id,volume=1,rate=1,delay=0,pan=0){
    const buffer=samples.get(id);
    if(!buffer||document.hidden)return false;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;source.playbackRate.value=rate;
    gain.gain.value=volume;source.connect(gain);
    const panner=pan&&ctx.createStereoPanner?ctx.createStereoPanner():null;
    if(panner){panner.pan.value=pan;gain.connect(panner);panner.connect(bus);}
    else gain.connect(bus);
    source.onended=()=>{source.disconnect();gain.disconnect();panner?.disconnect();};
    track(source);source.start(ctx.currentTime+delay);return true;
  }
  let recordingCue=false;
  function track(source) {
    if(!recordingCue)return;
    effects.add(source);
    source.addEventListener("ended",()=>effects.delete(source),{once:true});
  }
  function stopEffects(){
    coinBeat=0;
    stopPaper();
    chaseScore?.stop();
    endExpress();
    for(const source of effects){try{source.stop();}catch{}}
    effects.clear();
  }
  function unlock(){
    if(!enabled)return;
    const opening=document.querySelector("#opening[open]");
    if(opening&&opening.dataset.phase!=="entering")return;
    try {
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        bus=ctx.createGain();bus.gain.value=.48;bus.connect(ctx.destination);
        roller=ReelAudio.create(ctx,bus);
        parade=WinParade.create(ctx,bus,samples);
        chaseScore=ChaseScore.create(ctx,bus,samples,balanceBed);
        expressScore=ChaseScore.create(ctx,bus,samples,balanceBed);
        noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*.4,ctx.sampleRate);
        const data=noiseBuffer.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;

      }
      if(ctx.state==="suspended")ctx.resume().catch(()=>{});
      syncMusic();
      prepareGameSounds();
    }catch{}
  }
  function note(hz,duration=.15,level=.1,type="sine",delay=0,pan=0){
    if(!ctx||!enabled||document.hidden)return;
    const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);
    g.gain.exponentialRampToValueAtTime(level,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration+.012);
    o.connect(g);
    if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(bus);}else g.connect(bus);
    track(o);o.start(t);o.stop(t+duration+.025);
  }
  function noise(seconds,frequency,level,loop=false,delay=0){
    if(!ctx||!enabled||document.hidden)return;
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
    s.buffer=noiseBuffer;s.loop=loop;f.type="bandpass";f.frequency.value=frequency;
    const t=ctx.currentTime+delay;
    g.gain.setValueAtTime(level,t);s.connect(f);f.connect(g);g.connect(bus);track(s);s.start(t);
    if(!loop){g.gain.exponentialRampToValueAtTime(.0001,t+seconds);s.stop(t+seconds);}
    return s;
  }
  function stopPaper(){roller?.stop();}
  function music(){
    if(document.hidden||!enabled||chaseScore?.active||expressScore?.active||mode==="counting")return;
    const phrase=scores[mode].notes;
    const i=step++%phrase.length,f=phrase[i];
    if(f)note(f,mode==="choose"?.2:.55,["choose","receipt"].includes(mode)?.021:.045,"triangle");
    if(i%4===0)note(phrase[0]/2,.7,.035);
    if(mode==="archive"&&f)note(f*2,.44,.04);
    if(mode==="travel"&&f&&i%2===1)note(f*2,.38,.04,"sine",.07,-.4);
    if(mode==="rush")noise(.04,1200,.09);
  }
  // The painted score motif uses G as its root. Transpose the same ZzFX pluck
  // across payouts so a higher award sounds related to the previous one.
  function pitched(id, steps, level, delay=0, pan=0){
    const rate=2**(steps/12);
    if(!sample(id,level,rate,delay,pan)){
      const hz=({meter:523.25,"desk-key":245})[id]||392;
      note(hz*rate,id==="lantern"?.48:id==="meter"?.055:.17,level*.25,"triangle",delay,pan);
    }
  }
  function phrase(steps,spacing,level=.38,id="score-pluck",start=0){
    steps.forEach((step,i)=>pitched(id,step,level,start+i*spacing));
  }
  function foley(id,level,rate=1,delay=0,pan=0){
    if(!sample(id,level,rate,delay,pan)){
      if(id==="counter-bell")note(1175*rate,.46,level*.3,"sine",delay,pan);
      else if(id==="express-clasp")note(1450*rate,.105,level*.30,"triangle",delay,pan);
      else if(id==="lantern"||id==="score-pluck")note(392*rate,id==="lantern"?.48:.17,level*.25,"triangle",delay,pan);
      else note((id==="stamp"?110:220)*rate,.08,level*.2,"triangle",delay,pan);
    }
  }
  // A compact version of the post-horn and walking bass for local file playback.
  function expressFallback(speed){
    const rate=22050,buffer=ctx.createBuffer(1,Math.ceil(2.70*rate/speed),rate),data=buffer.getChannelData(0);
    for(const [at,midi,length,level] of [
      [0,62,.11,.24],[.14,69,.09,.22],[.26,74,.12,.24],[.50,43,.24,.34],[.52,71,.16,.25],
      [.71,67,.17,.20],[.98,50,.19,.27],[.99,69,.17,.20],[1.28,43,.23,.31],[1.28,67,.18,.25],
      [1.52,47,.18,.29],[1.52,71,.18,.27],[1.76,50,.23,.28],[1.76,74,.23,.28],
      [2.05,43,.40,.31],[2.05,71,.34,.16],[2.05,79,.34,.24]
    ]){
      const start=Math.round(at*rate/speed),count=Math.round(length*rate/speed);
      const omega=2*Math.PI*440*2**((midi-69)/12)/rate;
      for(let i=0;i<count;i++){
        const env=Math.min(1,i/(rate*.012),(count-i)/(rate*.048))*Math.exp(-i/(rate*.38));
        data[start+i]+=level*env*(Math.sin(omega*i)+.34*Math.sin(omega*i*2)+.17*Math.sin(omega*i*3));
      }
    }
    return buffer;
  }
  function startExpress(fast=false){
    expressSpeed=fast?1.65:1;
    if(!ctx||!enabled||document.hidden)return;
    const clip=fast?"express-arrival-fast":"express-arrival";
    if(!samples.has(clip))samples.set(clip,expressFallback(expressSpeed));
    chaseScore.stop();expressScore.play(clip);
  }
  function endExpress(){expressScore?.stop();}
  function strikeCoin(id,level,rate,delay=0,pan=0){
    if(sample(id,level,rate,delay,pan))return;
    // The same two metal modes remain audible if the local WAVs cannot load.
    const hz=id==="coin-face"?1865:1546;
    note(hz*rate,.095,level*.33,"sine",delay,pan);
    note(hz*1.83*rate,.044,level*.20,"sine",delay,pan);
  }
  function countCoins(tier){
    const step=coinBeat++,pattern=step%6;
    const rim=pattern===0||pattern===3||pattern===5;
    const rate=[.97,1.04,.94,1.01,1.07,.99][pattern];
    const pan=[-.17,.15,.05,-.10,.22,-.05][pattern];
    strikeCoin(rim?"coin-rim":"coin-face",.62+(tier-1)*.065,rate,0,pan);
    // One coin per pulse in Big. Coins start rebounding in pairs in Mega,
    // then scatter across the tray in Super. Each pulse belongs to a number change.
    if(tier===3||tier===2&&step%2===0){
      strikeCoin(rim?"coin-face":"coin-rim",.38,rate*1.07,.047+(step%3)*.007,-pan);
    }
    if(tier===3&&step%3===1)strikeCoin("coin-rim",.31,rate*.93,.102,pan*.5);
  }
  function bandHit(id,level,rate=1,delay=0,pan=0){
    if(sample(id,level,rate,delay,pan))return;
    if(id==="win-palmas"){
      noise(.061,1460*rate,level*.28,false,delay);
      noise(.082,1740*rate,level*.20,false,delay+.018);
    }else{
      note(237*rate,.078,level*.36,"triangle",delay,pan-.12);
      note(174*rate,.10,level*.34,"triangle",delay+.063,pan+.12);
    }
  }
  function arrange(section){
    if(section===winSection)return;
    winSection=section;
    if(enabled&&!document.hidden&&ctx)parade.mix(section);
  }
  function finishWin(tier=0){
    if(mode!=="award"&&mode!=="prize")return;
    arrange("hold");
    if(enabled&&!document.hidden&&ctx)parade.finish(tier);
  }
  function cue(name,n=0,motionRate=1){
    // The score follows the same frame as the paying cells and tier title.
    // Keep the arrangement current even when the player mutes a long count.
    if(mode==="award"){
      if((name==="way"&&(n.strong||n.index>=4))||name==="way-double"||name==="turn-multiplier")arrange("accent");
      else if(winSection==="way"&&((name==="way"&&n.index>0)||name==="scatter"))arrange("chain");
    }else if(mode==="prize"&&name==="big")arrange(["big","mega","super"][n-1]);
    if(!enabled||!ctx||document.hidden)return;
    recordingCue=true;
    try {
      switch(name){
        case "enter-post":
          pitched("desk-key",-2,.5);foley("counter-bell",.44,.88,.05);break;
        case "ui":case "register": pitched("desk-key",2,.48);break;
        case "key-strike":case "pick-press":
          pitched("desk-key",-4,.66);foley("stamp",.57,1.23,.012);break;
        case "route-lock":
          foley("stamp",.66);pitched("lantern",[0,7,12][n],.48,.07);break;
        case "spin":chaseScore.stop();roller.start(Boolean(n),ctx.currentTime,samples.get("sorting-belt"));break;
        case "land":foley("typebar",n===4?.57:.41,.88+n*.055,0,(n-2)*.18);break;
        case "seal-contact":{
          const {count,apex,pan,chaseHit}=n;
          foley("stamp",.48,1.35,0,pan);
          if(!chaseHit)pitched("score-pluck",[0,4,7][Math.min(3,count)-1],.5,apex,pan);
          break;
        }
        case "bell-swing":foley("counter-bell",.47,1.05);break;
        case "refund":foley("coin-tray",.55);pitched("score-pluck",-5,.32,.16);break;
        case "paper":foley("envelope",.73);break;
        case "open":case "unseal":
          foley("envelope",.7,.93);pitched("lantern",7,.35,.16);break;
        case "letter":foley("envelope",.43,1.38);pitched("score-pluck",n*3,.29,.07);break;
        case "rush":case "stamp":foley("stamp",.79,.96);break;
        case "desk-imprint":foley("stamp",.34+.06*n,1.04);break;
        case "express-hit":case "express-open":case "express-wild":case "express-lock":
          ExpressCues.play(name,n,foley,note,expressSpeed);break;
        case "heavy":foley("stamp",.96,.75);pitched("desk-key",-12,.46);break;
        case "brake":chaseScore.play(n?"chase-letters-fast":"chase-letters");foley("envelope",.27,.72);break;
        case "chase-tick":foley("typebar",.29,1+n*.025,0,.42);break;
        case "chase-return":chaseScore.play("chase-return");foley("envelope",.40,.84);break;
        case "chase-hit":chaseScore.play("chase-found");foley("stamp",.60);break;
        case "archive":foley("counter-bell",.44,.75);pitched("lantern",-5,.43,.12);break;
        case "travel":
          foley("envelope",.56,1.1,0,.55);foley("envelope",.36,1.36,.16,-.45);
          pitched("score-pluck",7,.32,.21,-.45);break;
        case "extra":phrase([2,9,14],.094,.41);break;
        case "scatter":pitched("lantern",[0,4,7,12,16][n%5],.54);break;
        case "win":phrase([0,7],.12,.42);break;
        case "way":{
          const {index,arrival,strong}=n,step=[0,4,7,2][index%4];
          pitched("score-pluck",step,.44,0,-.32);
          bandHit("win-palmas",strong?.53:.32,1.05,0,.08);
          pitched(strong?"lantern":"score-pluck",step+7,strong?.53:.39,arrival,.34);
          if(strong)bandHit("win-timbale",.40,1.04,arrival,.06);
          break;
        }
        case "way-double":bandHit("win-palmas",.46);phrase([7,19],.095,.49,"lantern");break;
        case "turn-multiplier":foley("stamp",.65,.88);bandHit("win-timbale",.64);phrase([-5,2,11],.085,.5,"lantern",.05);break;
        case "way-total":bandHit("win-timbale",.49,.93);pitched("score-pluck",7,.42,.064);break;
        case "prize-call":foley("counter-bell",.42,1.16);break;
        case "big":{
          bandHit("win-palmas",.49+n*.055,1);
          if(n>=2)bandHit("win-timbale",.51,.94,.26/motionRate);
          if(n===3)bandHit("win-palmas",.48,1.07,.58/motionRate);
          break;
        }
        case "coin-count":countCoins(n);break;
        case "coin-land":
          foley("stamp",.45,.84);
          strikeCoin("coin-rim",.9,.83);
          break;
        case "tick":pitched("meter",[-5,0,4][n]??0,.23);break;
        case "receipt":
          foley("envelope",.63,.86);
          for(let i=0;i<3;i++)foley("typebar",.45,1+i*.04,.12+i*.092);
          break;
      }
    }finally{recordingCue=false;}
  }
  function toggle(){enabled=!enabled;if(!enabled){stopEffects();syncMusic();if(bus)bus.gain.value=0;}else{unlock();if(bus)bus.gain.value=.48;}return enabled;}
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stopEffects();syncMusic();});
  document.addEventListener("pointerdown",unlock,{once:true,capture:true});
  document.addEventListener("click",unlock,{once:true,capture:true});
  document.addEventListener("keydown",unlock,{once:true,capture:true});
  return {prepare,unlock,toggle,cue,finishWin,startExpress,endExpress,stopPaper,stopEffects,reelLanded(column){roller?.land(column);},brakeReel(p){roller?.brake(p);},setMode(value){if(mode!==value){
    chaseScore?.stop();
    endExpress();
    mode=value;
    if(value==="prize")winSection="call";
    else if(value==="award")winSection="way";
    else if(value!=="counting")lastScene=value;
    step=0;syncMusic();
  }}};
})();
