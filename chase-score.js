"use strict";
const ChaseScore=(()=>{
  const files=["chase-letters","chase-letters-fast","chase-found","chase-return"];
  // A short playable score for file previews and browsers without an Ogg decoder.
  function fallback(ctx,clip){
    const duration={"chase-letters":3.66,"chase-letters-fast":.67,"chase-found":.96,"chase-return":.62}[clip];
    const rate=22050,buffer=ctx.createBuffer(1,Math.ceil(duration*rate),rate),data=buffer.getChannelData(0);
    function string(at,midi,length,level,bowed=false){
      const start=Math.round(at*rate),count=Math.min(Math.ceil(length*rate),data.length-start);
      const omega=2*Math.PI*440*2**((midi-69)/12)/rate;
      for(let i=0;i<count;i++){
        const t=i/rate,tail=(count-1-i)/rate;
        const env=Math.min(1,t/(bowed?.034:.009),tail/.044)*Math.exp(-t*(bowed?1.8:7));
        data[start+i]+=level*env*(Math.sin(omega*i)+.28*Math.sin(omega*i*2)+.13*Math.sin(omega*i*3));
      }
    }
    if(clip==="chase-letters"){
      [[38,53,65],[34,53,62],[43,55,65],[45,61,70]].forEach(([bass,harmony,lead],bar)=>{
        const at=bar*.915,steps=bar===3?8:bar===2?6:4;
        string(at,harmony,.8,.084,true);string(at+.13,lead,.59,.103,true);
        for(let i=0;i<steps;i++)string(at+i*.915/steps,bass+(i%2?7:0),.195,.17);
      });
    }else{
      const pitches=clip==="chase-letters-fast"?[50,57,65,61]:clip==="chase-found"?[62,66,69,74]:[65,60,57,50];
      pitches.forEach((pitch,i)=>string(i*duration*.15,pitch,duration*(i===3?.54:.31),.16));
      string(0,clip==="chase-found"?50:38,duration*.67,.14,true);
    }
    return buffer;
  }
  function create(ctx,bus,buffers,onChange){
    let current=null;
    function fade(voice){
      const now=ctx.currentTime;
      voice.gain.gain.setTargetAtTime(0,now,.015);voice.source.stop(now+.085);
    }
    function stop(){
      if(!current)return;
      const old=current;current=null;fade(old);onChange();
    }
    function play(clip){
      if(current)fade(current);
      if(!buffers.has(clip))buffers.set(clip,fallback(ctx,clip));
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=buffers.get(clip);source.connect(gain);gain.connect(bus);
      gain.gain.value=0;gain.gain.setTargetAtTime(.94,ctx.currentTime,.008);
      const voice={source,gain};current=voice;
      source.onended=()=>{
        source.disconnect();gain.disconnect();
        if(current===voice){current=null;onChange();}
      };
      onChange();source.start();
    }
    return {play,stop,get active(){return !!current;}};
  }
  return {files,create};
})();
