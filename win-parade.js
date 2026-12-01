"use strict";
const WinParade=(()=>{
  const stems=["win-parade","win-parade-lift","win-parade-brass","win-drumline","win-crown"];
  const files=Object.freeze([...stems,"win-cadence","win-call","win-fanfare-big","win-fanfare-mega","win-fanfare-super","win-palmas","win-timbale"]);
  const asset=id=>id+".ogg?v=street-band-23";
  const beat=60/144;
  // Pocket band, trombone replies, harmonized trumpets, street drums, high counterline.
  const levels={
    way:[.91,.10,0,.12,0],chain:[.94,.57,.12,.26,0],accent:[.96,.69,.45,.42,0],
    call:[0,0,0,0,0],big:[.99,.36,.76,.52,0],
    mega:[1,.99,.94,.79,.16],super:[1,1,1,.98,1],hold:[.56,.29,.28,.13,0]
  };
  const tiers={big:1,mega:2,super:3};
  const voicings=[
    [43,59,62,64],[40,55,59,62],[48,55,60,64],[38,54,60,64],
    [47,59,62,67],[48,57,64,67],[45,60,64,67],[43,59,62,64]
  ];
  // Local instrument voices also supply the tier hits and the file:// fallback.
  // Sound is scheduled on the audio clock; the drawing frame never drives a beat.
  function instruments(ctx){
    const rate=22050,cache=new Map(),samples=new Map(),tau=Math.PI*2;
    function sample(kind,midi,span){
      const key=kind+" "+midi+" "+span;
      if(samples.has(key))return samples.get(key);
      const seconds=span*beat,length=Math.ceil(seconds*rate),data=new Float32Array(length);
      const pitch=440*2**((midi-69)/12),attack=kind==="horn"?.025:.006;
      let seed=2939,previous=0,body=0;
      for(let i=0;i<length;i++){
        const t=i/rate,phase=tau*t*pitch;
        const envelope=Math.min(1,t/attack)*Math.min(1,(seconds-t)/.035);
        let v;
        if(kind==="snare"||kind==="metal"){
          seed=(Math.imul(seed,1664525)+1013904223)>>>0;
          const white=seed/2147483648-1,edge=(white-previous)*.63;previous=white;
          body+=.42*(white-body);
          v=kind==="snare"?(body+.19*Math.sin(tau*178*t))*Math.exp(-22*t):
            (edge+.17*Math.sin(phase*2.58))*Math.exp(-7*t);
        }else if(kind==="kick"){
          v=Math.sin(tau*62*t+3.5*(1-Math.exp(-t*35)))*Math.exp(-13*t);
        }else if(kind==="horn"){
          const open=.5+.5*Math.min(1,t/.07);
          v=(Math.sin(phase)+open*(.45*Math.sin(phase*2)+.28*Math.sin(phase*3)+.13*Math.sin(phase*4)))*.75;
        }else if(kind==="reed"){
          v=(Math.sin(phase)+.26*Math.sin(phase*3)+.08*Math.sin(phase*5))*(1-.23*t/seconds);
        }else if(kind==="bass"){
          v=(Math.sin(phase)+.32*Math.sin(phase*2))*Math.exp(-5*t);
        }else{
          v=(Math.sin(phase)+.36*Math.sin(phase*2.01)*Math.exp(-11*t))*Math.exp(-6*t);
        }
        data[i]=v*envelope;
      }
      samples.set(key,data);return data;
    }
    function render(name){
      if(cache.has(name))return cache.get(name);
      const stem=stems.indexOf(name),loop=stem>=0&&stem<3,drums=name==="drumline";
      const final=name.startsWith("final"),tier=Number(name.slice(-1));
      const crown=name==="high-cornet";
      const beats=loop||crown?32:drums?8:name==="win-call"?.70/beat:name==="win-cadence"?3.2:final?1.9:2.75;
      const track=ctx.createBuffer(2,Math.round(beats*beat*rate),rate);
      const l=track.getChannelData(0),r=track.getChannelData(1);
      function hit(at,kind,midi,span,level,pan=0){
        const start=Math.round(at*beat*rate),data=sample(kind,midi,span);
        const left=level*Math.sqrt((1-pan)/2),right=level*Math.sqrt((1+pan)/2);
        for(let i=0;i<Math.min(data.length,l.length-start);i++){
          l[start+i]+=data[i]*left;r[start+i]+=data[i]*right;
        }
      }
      if(loop){
        voicings.forEach((notes,bar)=>{
          for(let n=0;n<4;n++){
            const at=bar*4+n;
            const chord=bar>=6&&n>=2?[38,54,60,64]:notes;
            if(stem===0){
              hit(at,"bass",chord[0]+(n%2?12:0),.47,.27);
              hit(at+.74,"bass",chord[0]+7,.21,.17);
              hit(at+.50,"key",chord[1],.23,.14,-.24);
              hit(at,n%2?"snare":"kick",48,.34,n%2?.12:.19);
            }else if(stem===1){
              if(n>=2)hit(at+.18,"horn",chord[1+(n+1)%3],.30,.19,.27);
              hit(at+.54,"metal",78,.20,.064,.34);
            }else if(n%2){
              hit(at,"snare",48,.38,.14,.09);
            }
          }
          if(stem===0||stem===2){
            const root=[67,64,72,62,67,72,69,67][bar],third=bar===1||bar===6?3:4;
            const phrase=[[0,0,.18],[.25,0,.19],[.75,7,.43],[1.50,third,.64],[2.75,7,.28],[3.25,9,.34]];
            for(const [when,step,duration] of phrase){
              hit(bar*4+when,stem===0?"reed":"horn",root+step,duration,stem===0?.17:.21,-.17);
              if(stem===2)hit(bar*4+when+.014,"horn",root+step-12,duration*.94,.14,.38);
            }
          }
        });
      }else if(crown){
        voicings.forEach((notes,bar)=>{
          const answer=bar>=6?[38,54,60,64]:notes;
          const melody=[[.48,notes[2]+12,.45],[1.05,notes[3]+12,.82],
            [2.55,answer[2]+12,.33],[3.03,answer[3]+12,.70]];
          for(const [at,pitch,length] of melody){
            hit(bar*4+at,"horn",pitch,length,.23,-.23);
            hit(bar*4+at+.012,"key",pitch+12,length*.85,.11,.47);
          }
        });
      }else if(drums){
        for(const at of [1,3,5,7])hit(at,"snare",48,.32,.22,-.12);
        for(const at of [2.6,3.76,6.52,7.48,7.73])hit(at,"snare",48,.21,.105,.22);
        for(const at of [0,4,6])hit(at,"kick",48,.54,.25);
        hit(0,"metal",81,1.12,.10,.36);hit(4.56,"metal",78,.52,.095,-.29);
      }else if(name==="win-call"){
        for(let j=0;j<7;j++)hit(j*.2,"snare",48,.2,.075+j*.024,-.2+j*.06);
        for(const [off,note] of [[0,62],[.5,66],[.98,69]])hit(off,"horn",note,.26,.18,.22);
      }else if(name==="win-cadence"){
        hit(0,"horn",74,.21,.22,-.18);hit(.24,"horn",78,.21,.23,.15);
        [55,59,62,67,79].forEach((n,i)=>hit(.5,i===4?"horn":"key",n,1.08,.17,(i-2)*.15));
        hit(.5,"bass",43,1.32,.32);hit(.5,"kick",48,.6,.20);
      }else{
        // The cadence recording resolves at half a beat. Put the final impact there.
        const at=final?.5:0;
        hit(at,"kick",48,.68,.42);
        if(!final){
          const notes=tier===3?[79,79,83,86]:tier===2?[74,74,78,81]:[67,67,74,79];
          for(let i=0;i<notes.length;i++){
            const off=[0,.25,.52,1.0][i],span=i===3?.66:.20;
            hit(off,"horn",notes[i],span,.23,-.22);
            hit(off+.012,"horn",notes[i]-12,span,.18,.24);
          }
        }
        if(tier>=2){
          hit(at,"metal",81,1,.17,.32);
          hit(final?.20:.24,"snare",48,.25,.22,-.18);
          hit(at,"horn",67,.55,.23,-.32);
          hit(final?.5:.48,"horn",74,.62,.20,.33);
        }
        if(tier===3){
          hit(final?.36:.12,"snare",48,.22,.19,.25);
          hit(at+.01,"horn",71,.72,.14,-.46);
          hit(at+.51,"horn",79,1,.22,.36);
          hit(at+.53,"key",86,1.04,.14,-.28);
        }
      }
      cache.set(name,track);return track;
    }
    return render;
  }
  function create(ctx,bus,buffers){
    const render=instruments(ctx);
    let session=null,section="";
    function open(speed){
      const master=ctx.createGain(),bed=ctx.createGain(),now=ctx.currentTime;
      master.gain.setValueAtTime(0,now);master.gain.linearRampToValueAtTime(.90,now+.012);
      bed.connect(master);master.connect(bus);
      return {master,bed,playing:new Set(),stems:[],title:null,speed};
    }
    function play(run,buffer,dest,start,loopBeats,gain,offset=0){
      const src=ctx.createBufferSource(),level=ctx.createGain();
      src.buffer=buffer;src.loop=loopBeats>0;
      let rate=run.speed;
      if(src.loop){
        src.loopEnd=Math.min(buffer.duration,loopBeats*beat);
        const alignment=src.loopEnd/(loopBeats*beat);
        rate*=alignment;offset=(offset%(loopBeats*beat))*alignment;
      }
      src.playbackRate.value=rate;
      level.gain.value=gain;src.connect(level);level.connect(dest);run.playing.add(src);
      src.onended=()=>{
        src.disconnect();level.disconnect();run.playing.delete(src);
        if(run.title?.source===src)run.title=null;
        if(!run.playing.size){
          run.master.disconnect();run.bed.disconnect();
          if(session===run){session=null;section="";}
        }
      };
      src.start(start,offset);return {source:src,gain:level.gain};
    }
    function mix(next,{offset=0,speed=1,hit=true}={}){
      if(!Object.hasOwn(levels,next))return;
      if(session&&session.speed!==speed)stop();
      if(next===section)return;
      if(next==="call"){
        stop();
        const opening=buffers.get("win-call")||render("win-call");
        if(offset<opening.duration){
          const run=session=open(speed);
          run.title=play(run,opening,run.master,ctx.currentTime,0,.92,offset);
        }
        section=next;return;
      }
      const run=session??=open(speed);
      if(!run.stems.length){
        const loops=stems.map((id,i)=>buffers.get(id)||render(i===3?"drumline":i===4?"high-cornet":id));
        const downbeat=ctx.currentTime+.009;
        run.stems=loops.map((b,i)=>play(run,b,run.bed,downbeat,i===3&&!buffers.has(stems[3])?8:32,0,offset).gain);
      }
      const now=ctx.currentTime,targets=levels[next];
      run.stems.forEach((gain,i)=>{
        gain.cancelScheduledValues(now);gain.setTargetAtTime(targets[i],now,next==="hold"?.10:.038);
      });
      // A Turbo promotion or quick collect can arrive before the previous fanfare resolves.
      if(run.title){
        run.title.gain.setTargetAtTime(0,now,.009);run.title.source.stop(now+.048);run.title=null;
      }
      section=next;
      if(tiers[next]&&hit){
        const fanfare=buffers.get("win-fanfare-"+next)||render("title"+tiers[next]);
        run.title=play(run,fanfare,run.master,ctx.currentTime,0,1.02);
      }
    }
    function finish(tier=0,offset=0){
      const cadence=buffers.get("win-cadence")||render("win-cadence");
      if(offset>=cadence.duration)return;
      const run=session??=open(1),final=tier>0?render("final"+tier):null,now=ctx.currentTime;
      const duck=run.bed.gain;
      duck.cancelScheduledValues(now);duck.setTargetAtTime(.32,now,.022);
      duck.setTargetAtTime(1,now+Math.max(.015,(cadence.duration*.73-offset)/run.speed),.16);
      play(run,cadence,run.master,now,0,tier?.91:.76,offset);
      if(final&&offset<final.duration)play(run,final,run.master,now,0,.64,offset);
    }
    function stop(){
      const run=session;if(!run)return;
      session=null;section="";
      const now=ctx.currentTime;
      run.master.gain.cancelScheduledValues(now);run.master.gain.setTargetAtTime(0,now,.017);
      for(const src of run.playing)src.stop(now+.10);
    }
    return {mix,finish,stop};
  }
  return {create,files,asset};
})();
