"use strict";
// One cast per award beat. Rebuild it even when consecutive ways share a cell.
const PostIcons=(()=>{
  const actors=new Map(),flights=new Set(),contacts=new Map();
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  // A landed letter can rebound while later reels are still in motion.
  function landLetter(cell,count,fast){
    const duration=fast?240:510;
    const imprint=layer("seal-contact");
    imprint.setAttribute("aria-hidden","true");
    imprint.append(layer("contact-rim"),layer("contact-rays"));
    cell.style.setProperty("--contact-time",duration+"ms");
    cell.dataset.contact=String(Math.min(3,count));
    cell.append(imprint);
    const finish=()=>{
      if(contacts.get(cell)!==finish)return;
      contacts.delete(cell);delete cell.dataset.contact;
      cell.style.removeProperty("--contact-time");imprint.remove();
    };
    contacts.set(cell,finish);
    const pulse=imprint.animate([{opacity:1,offset:0},{opacity:1,offset:.57},{opacity:0}],
      {duration,easing:"ease-out"});
    pulse.finished.then(finish,finish);
    return reduced.matches?0:duration*.34/1000;
  }
  function clear(){
    for(const finish of contacts.values())finish();
    for(const [cell,actor] of actors){
      actor.remove();delete cell.dataset.performance;
    }
    actors.clear();
    for(const flight of flights)flight.cancel();
    flights.clear();
  }
  function layer(name){
    const node=document.createElement("i");node.className=name;return node;
  }
  // Route the ink line through the lower third of the actual winning cells.
  function traceWay(host,cells,arrival,duration){
    if(reduced.matches||cells.length<2)return;
    const bounds=host.getBoundingClientRect();
    if(!bounds.width||!bounds.height)return;
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    const path=document.createElementNS(svg.namespaceURI,"path");
    svg.setAttribute("viewBox","0 0 "+bounds.width+" "+bounds.height);
    svg.setAttribute("aria-hidden","true");svg.setAttribute("class","way-trace");
    path.setAttribute("d",cells.map((cell,i)=>{
      const r=cell.getBoundingClientRect();
      return (i?"L":"M")+(r.left+r.width*.50-bounds.left)+" "+(r.top+r.height*.72-bounds.top);
    }).join(" "));
    path.setAttribute("pathLength","1");svg.append(path);host.append(svg);
    const draw=path.animate([
      {strokeDashoffset:1,opacity:0},{strokeDashoffset:.96,opacity:.85,offset:.12},
      {strokeDashoffset:0,opacity:.85,offset:arrival/duration},{strokeDashoffset:0,opacity:0}
    ],{duration,easing:"linear",fill:"both"});
    flights.add(draw);
    draw.finished.catch(()=>{}).finally(()=>{svg.remove();flights.delete(draw);});
  }
  function play(reels,positions,beat,fast,{trace,strong=false}={}){
    clear();
    const short=beat==="refund";
    const stagger=short?(fast?5:12):beat==="way"?(fast?26:56):(fast?17:37);
    const duration=short?(fast?170:330):beat==="salute"?(fast?285:510):(fast?325:540);
    const cells=[];
    for(const [column,row] of positions){
      const cell=reels[column].children[row],id=cell.dataset.id;
      cells.push(cell);
      const actor=layer("symbol-performance"),face=layer("perform-face");
      if(strong)actor.classList.add("strong-way");
      actor.setAttribute("aria-hidden","true");
      actor.style.setProperty("--lead",(column*stagger)+"ms");
      actor.style.setProperty("--duration",duration+"ms");
      const original=cell.querySelector(".art");
      if(original){
        face.style.setProperty("--tile",original.style.backgroundPosition);
        face.append(layer("perform-paint"));
        if(["W","S","bag","bell"].includes(id))face.append(layer("perform-joint"));
        if(id==="S")face.prepend(layer("perform-letter"));
        face.append(layer("perform-foil"));
      }else face.append(cell.querySelector(".rank").cloneNode(true));
      actor.append(layer("perform-aura"),face,layer("perform-sparks"));
      cell.dataset.performance=beat;cell.append(actor);actors.set(cell,actor);
    }
    const arrival=(cells.length-1)*stagger+duration*.25;
    if(beat==="way"&&trace)traceWay(trace,cells,arrival,arrival+duration*.63);
    return reduced.matches?0:arrival/1000;
  }
  // A gold impression leaves one winning symbol on each participating reel.
  function gather(flightLayer,fast){
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const box=flightLayer.getBoundingClientRect(),columns=new Set();
    for(const cell of actors.keys()){
      if(columns.has(cell.parentElement))continue;
      columns.add(cell.parentElement);
      const r=cell.getBoundingClientRect(),x=r.left+r.width/2-box.left,y=r.top+r.height/2-box.top;
      const mote=layer("award-impression");
      mote.setAttribute("aria-hidden","true");
      mote.style.left=x+"px";mote.style.top=y+"px";flightLayer.append(mote);
      const dx=box.width*.5-x,dy=box.height*.12-y;
      const flight=mote.animate([
        {opacity:0,transform:"translate(-50%,-50%) scale(.3)"},
        {opacity:1,transform:"translate(-50%,-50%) scale(1.15)",offset:.18},
        {opacity:1,transform:"translate("+dx*.55+"px,"+(dy*.65-r.height*.15)+"px) rotate(60deg)",offset:.67},
        {opacity:0,transform:"translate("+dx+"px,"+dy+"px) scale(.35) rotate(90deg)"}
      ],{duration:fast?240:435,delay:fast?75:125,easing:"ease-in-out",fill:"both"});
      flights.add(flight);
      flight.finished.catch(()=>{}).finally(()=>{mote.remove();flights.delete(flight);});
    }
  }
  return {play,clear,gather,landLetter};
})();
