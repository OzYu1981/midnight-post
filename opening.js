"use strict";
const PostOpening=(()=>{
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  // Trace the two lower wing edges of the painted swallow in 1080 × 1920 art space.
  const wings=[[44,245,95,434,295,518,504,633],[1054,161,995,398,760,534,511,633]];
  function light(g,x,y,r,alpha){
    const glow=g.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,"rgba(255,211,120,"+alpha+")");
    glow.addColorStop(.34,"rgba(255,164,64,"+alpha*.56+")");
    glow.addColorStop(1,"rgba(255,155,53,0)");
    g.fillStyle=glow;g.fillRect(x-r,y-r,r*2,r*2);
  }
  function wingPoint(curve,t){
    const u=1-t;
    return [0,1].map(k=>u*u*u*curve[k]+3*u*u*t*curve[k+2]+3*u*t*t*curve[k+4]+t*t*t*curve[k+6]);
  }
  function animateHall(canvas,scene,choosing=false){
    const g=canvas.getContext("2d");
    if(!g)return ()=>{};
    const start=performance.now();
    let frame=0,last=-100,stopped=false;
    function paint(now){
      if(stopped)return;
      const age=(now-start)/1000,still=reduced.matches;
      if(now-last<30&&!still){frame=requestAnimationFrame(paint);return;}
      last=now;
      const width=Math.min(820,Math.max(320,Math.round(canvas.clientWidth*(devicePixelRatio||1))));
      if(canvas.width!==width){canvas.width=width;canvas.height=Math.round(width*1920/1080);}
      g.setTransform(canvas.width/1080,0,0,canvas.height/1920,0,0);g.clearRect(0,0,1080,1920);
      // Warp only a narrow band about each wing. The head and each strip's
      // outer boundaries stay fixed, so the bird remains attached to the hall.
      const strokeAge=choosing?age%3.75:age;
      if(!still&&strokeAge<1.42&&scene.naturalWidth){
        const stroke=Math.sin(Math.PI*strokeAge/1.42)**2*Math.sin(strokeAge*5.4)*(choosing?1.3:1);
        const sx=scene.naturalWidth/1080,sy=scene.naturalHeight/1920;
        for(let x=30;x<1050;x+=12){
          const side=Math.min(1,Math.abs(x-500)/515),center=574-365*side;
          const top=center-139,bottom=center+124,delta=-31*side*stroke;
          g.drawImage(scene,x*sx,top*sy,12.2*sx,(center-top)*sy,x,top,12.2,center-top+delta);
          g.drawImage(scene,x*sx,center*sy,12.2*sx,(bottom-center)*sy,x,center+delta,12.2,bottom-center-delta);
        }
      }
      g.globalCompositeOperation="screen";
      const warmth=still?.23:.23+Math.min(1,age/.35)*.14+.06*Math.sin(age*2.5);
      light(g,116,147,160,warmth);
      if(!still){
        const lead=(age-.18)/.92;
        if(lead>0&&lead<1.26)for(const wing of wings){
          const from=Math.max(0,lead-.26),to=Math.min(1,lead);
          g.beginPath();
          for(let i=0;i<=14;i++){
            const [x,y]=wingPoint(wing,from+(to-from)*i/14);
            if(i)g.lineTo(x,y);else g.moveTo(x,y);
          }
          g.strokeStyle="rgba(255,213,130,"+(.87*Math.min(1,(1.26-lead)/.26))+")";
          g.lineWidth=2.2;g.stroke();
          if(lead<1){const [x,y]=wingPoint(wing,to);light(g,x,y,31,.85);}
        }
        const halo=(age-.88)/1.03;
        if(!choosing&&halo>0&&halo<1){
          g.strokeStyle="rgba(255,213,131,"+Math.sin(halo*Math.PI)*.78+")";g.lineWidth=3.4;
          for(const dir of [-1,1]){
            const a=-Math.PI/2+dir*halo*Math.PI;
            g.beginPath();g.arc(530,1091,320,a-dir*.22,a,dir<0);g.stroke();
            light(g,530+320*Math.cos(a),1091+320*Math.sin(a),20,.72);
          }
        }
      }
      WingParticles.draw(g,age,still);
      g.globalCompositeOperation="source-over";
      if(!still)frame=requestAnimationFrame(paint);
    }
    function restart(){cancelAnimationFrame(frame);if(!document.hidden&&!stopped)paint(performance.now());}
    const resize=new ResizeObserver(restart);resize.observe(canvas);
    document.addEventListener("visibilitychange",restart);reduced.addEventListener("change",restart);
    restart();
    return ()=>{stopped=true;cancelAnimationFrame(frame);resize.disconnect();
      document.removeEventListener("visibilitychange",restart);reduced.removeEventListener("change",restart);};
  }
  async function start(gameArt,onEnter){
    const dialog=document.getElementById("opening"),scene=document.getElementById("opening-scene"),
      logo=document.getElementById("opening-logo"),enter=document.getElementById("enter-post"),
      progress=document.getElementById("load-progress"),label=document.getElementById("load-label");
    dialog.addEventListener("cancel",e=>e.preventDefault());
    dialog.addEventListener("keydown",e=>{if(e.key==="Escape")e.preventDefault();});
    dialog.showModal();
    let stopHall=()=>{};
    const images=[scene,logo,...gameArt];
    for(const file of ["mail-symbols.webp","design/mail-performers.webp","design/dispatch-counter.webp","design/award-plaque.webp","design/last-receipt.webp"]){
      const im=new Image();im.src=file;images.push(im);
    }
    progress.max=images.length;
    const loads=images.map(im=>im.decode().then(()=>{progress.value++;}));
    try{
      const reveal=Promise.all(loads.slice(0,2)).then(()=>{
        dialog.classList.add("lit");stopHall=animateHall(document.getElementById("hall-lights"),scene);
        return wait(reduced.matches?180:1950);
      });
      await Promise.all([reveal,...loads]);
    }catch{
      dialog.dataset.phase="failed";label.textContent="素材載入中斷";progress.hidden=true;
      enter.textContent="重新載入";enter.hidden=false;enter.disabled=false;
      enter.onclick=()=>location.reload();return;
    }
    dialog.dataset.phase="ready";document.getElementById("load-indicator").hidden=true;
    enter.hidden=false;enter.disabled=false;enter.focus({preventScroll:true});
    PostAudio.prepare();
    enter.onclick=async()=>{
      if(dialog.dataset.phase!=="ready")return;
      dialog.dataset.phase="entering";enter.disabled=true;
      PostAudio.unlock();PostAudio.cue("enter-post");
      await wait(reduced.matches?110:540);
      stopHall();dialog.close();dialog.remove();onEnter();
    };
  }
  return {start,animateHall};
})();
