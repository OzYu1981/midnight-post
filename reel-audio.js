"use strict";
// A felt-lined paper roller. Generate the loop once, independently of output sample rate.
const ReelAudio=(()=>{
  function paperLoop(ctx){
    const rate=24000,length=rate*2,crossfade=1440;
    const pcm=new Float32Array(length+crossfade);
    let seed=74191,low=0,mid=0,silk=0,soft=0;
    for(let i=0;i<pcm.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const white=seed/2147483648-1;
      low+=.021*(white-low);mid+=.105*(white-mid);silk+=.20*(white-silk);
      soft+=.15*((mid-low)*1.45+(silk-mid)*.46-soft);
      const phase=i/length*2*Math.PI;
      pcm[i]=soft*(.77+.12*Math.cos(phase*7)+.08*Math.sin(phase*3));
    }
    // Wrap both the soft contact pulses and the noise seam onto the same two-second loop.
    for(let n=0;n<15;n++){
      const start=Math.floor((n+.15+.12*Math.sin(n*2.4))*length/15);
      const pitch=154+20*Math.sin(n*1.7),level=.062+.014*Math.cos(n*2);
      for(let j=0;j<rate*.095;j++){
        const t=j/rate,env=(1-Math.exp(-t*180))*Math.exp(-t*47);
        pcm[(start+j)%length]+=level*env*Math.sin(2*Math.PI*(pitch*t-110*t*t));
      }
    }
    const buffer=ctx.createBuffer(1,length,rate),data=buffer.getChannelData(0);
    let energy=0;
    for(let i=0;i<length;i++){
      const blend=Math.min(1,i/crossfade);
      data[i]=i<crossfade?pcm[length+i]*(1-blend)+pcm[i]*blend:pcm[i];
      energy+=data[i]*data[i];
    }
    const norm=.17/Math.sqrt(energy/length);
    for(let i=0;i<length;i++)data[i]*=norm;
    return buffer;
  }
  function create(ctx,bus){
    const loop=paperLoop(ctx);
    let active=null;
    function stop(at=ctx.currentTime){
      if(!active)return;
      const {source,gain}=active;active=null;
      gain.gain.cancelScheduledValues(at);gain.gain.setTargetAtTime(0,at,.013);source.stop(at+.075);
    }
    function start(fast=false,at=ctx.currentTime,paper){
      stop(at);
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      const speed=fast?1.11:1;
      source.buffer=paper||loop;source.loop=true;source.connect(gain);gain.connect(bus);
      gain.gain.setValueAtTime(0,at);gain.gain.setTargetAtTime(.27,at,.045);
      source.playbackRate.setValueAtTime(speed*.82,at);source.playbackRate.setTargetAtTime(speed,at,.075);
      source.onended=()=>{source.disconnect();gain.disconnect();};
      active={source,gain,speed};source.start(at);
    }
    function land(column,at=ctx.currentTime){
      if(!active)return;
      if(column===4){stop(at);return;}
      const {gain,source,speed}=active;
      gain.gain.setTargetAtTime(.105+.16*(4-column)/5,at,.032);
      source.playbackRate.setTargetAtTime(speed*(1-.032*(column+1)),at,.08);
    }
    function brake(progress){
      if(active)active.source.playbackRate.setTargetAtTime(.85-.34*progress,ctx.currentTime,.085);
    }
    return {start,land,brake,stop};
  }
  return {create};
})();
