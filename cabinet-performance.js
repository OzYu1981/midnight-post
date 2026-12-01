"use strict";
const CabinetPerformance=(()=>{
  // Both bands use the same event clock. The board, meters and controls sit above them.
  const durations={send:1.38,way:1.05,double:1.05,chase:3.9,total:1.32,refund:1.12,prize:1.55};
  function create(machine,hallCanvas,deskCanvas,hallArt,deskArt,onImprint){
    const hall=hallCanvas.getContext("2d"),desk=deskCanvas.getContext("2d");
    const preference=matchMedia("(prefers-reduced-motion: reduce)");
    let active=false,visible=false,frame=0,wake=0,last=-Infinity,route="",width=0;
    let beat="idle",strength=1,start=0,imprinted=false;
    function fit(){
      width=Math.max(1,Math.min(1080,Math.round(machine.getBoundingClientRect().width*devicePixelRatio)));
      for(const [canvas,height] of [[hallCanvas,540],[deskCanvas,494]]){
        canvas.width=width;canvas.height=Math.max(1,Math.round(width*height/1080));
      }
    }
    function paint(now,force=false){
      if(!visible)return;
      const reduced=preference.matches;
      if(!force&&!reduced&&now-last<(beat==="idle"?48:26))return;
      last=now;
      let age=Math.max(0,(now-start)/1000);
      if(beat!=="idle"&&age>=durations[beat]){beat="idle";age=0;strength=1;}
      const t=reduced?0:now/1000;
      if(hall&&hallArt.naturalWidth){
        hall.setTransform(width/1080,0,0,hallCanvas.height/540,0,0);hall.clearRect(0,0,1080,540);
        HallWindow.draw(hall,hallArt,t,beat,age,strength,reduced,route);
      }
      if(desk&&deskArt.naturalWidth){
        desk.setTransform(width/1080,0,0,deskCanvas.height/494,0,0);desk.clearRect(0,0,1080,494);
        DispatchDesk.draw(desk,deskArt,t,beat,age,strength,reduced);
      }
      if(!imprinted&&(beat==="total"||beat==="prize"||beat==="refund")&&(reduced||age>=.28)){
        imprinted=true;onImprint(strength);
      }
    }
    function tick(now){frame=0;paint(now);if(visible&&!preference.matches)frame=requestAnimationFrame(tick);}
    function refresh(){
      cancelAnimationFrame(frame);clearTimeout(wake);frame=0;
      visible=active&&!document.hidden&&!document.querySelector("dialog[open]:not(.prize-stage)");
      if(!visible)return;
      paint(performance.now(),true);
      if(!preference.matches)frame=requestAnimationFrame(tick);
      else if(beat!=="idle")wake=setTimeout(refresh,Math.max(16,start+durations[beat]*1000-performance.now()+10));
    }
    const observer=new MutationObserver(refresh);
    for(const dialog of document.querySelectorAll("dialog"))observer.observe(dialog,{attributes:true,attributeFilter:["open","class"]});
    new ResizeObserver(()=>{fit();refresh();}).observe(machine);
    document.addEventListener("visibilitychange",refresh);preference.addEventListener("change",refresh);
    return {
      start(){active=true;machine.classList.add("cast-ready");fit();refresh();},
      route(value){if(value!==route){route=value;refresh();}},
      play(name,weight=1){
        beat=name;strength=Math.max(1,Math.min(3,weight));start=performance.now();imprinted=false;
        refresh();
      }
    };
  }
  return {create};
})();
