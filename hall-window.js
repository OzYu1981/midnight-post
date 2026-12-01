"use strict";
const HallWindow=(()=>{
  // The atlas holds the repaired glass, carried letter, and matted swallow.
  // Its crop is registered to PostalStage's 1080 × 540 upper cabinet band.
  const atlas=new Image();
  atlas.src=new URL("design/hall-swallow.webp",document.currentScript?.src||document.baseURI).href;
  const lamps=new Image();
  lamps.src=new URL("design/hall-lanterns.webp",document.currentScript?.src||document.baseURI).href;
  const assets=[atlas,lamps],crop={x:474,y:143,w:414,h:335};
  const tau=Math.PI*2,rad=Math.PI/180;
  const smooth=p=>p*p*(3-2*p);
  const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
  // Seconds, body x/y, bank in degrees, wing stroke, letter swing in degrees.
  const rest=[0,0,0,0,0,0];
  const poses={
    send:[rest,[.12,-10,-9,4,.68,-6],[.36,23,23,-10,-1.00,15],[.63,30,12,-5,.73,8],[.91,9,-4,2,-.32,-5],[1.28,0,0,0,0,0]],
    way:[rest,[.13,-4,4,2,-.23,4],[.34,6,-15,-5,.67,-8],[.60,3,-7,-2,-.26,3],[.93,0,0,0,0,0]],
    double:[rest,[.15,-5,-10,-5,.68,-8],[.30,4,3,4,-.55,8],[.48,13,-21,-7,.96,-12],[.69,7,-9,3,-.46,6],[1.02,0,0,0,0,0]],
    total:[rest,[.16,-5,3,3,-.28,5],[.42,1,-17,-4,.81,-9],[.76,2,-15,-3,.64,-5],[1.03,2,-4,1,-.22,3],[1.30,0,0,0,0,0]],
    prize:[rest,[.17,-9,6,3,-.39,5],[.42,9,-23,-7,1.02,-12],[.67,13,-16,2,-.57,7],[.89,12,-25,-3,.93,-7],[1.19,4,-11,2,-.31,3],[1.51,0,0,0,0,0]],
    refund:[rest,[.16,3,8,-3,-.29,-4],[.43,-2,4,2,.33,5],[.71,-1,-3,1,.15,-2],[1.04,0,0,0,0,0]],
    chase:[rest,[.24,10,-4,-4,.48,-2],[.60,29,6,-11,-.62,11],[.97,37,-4,-12,.55,8],
      [1.42,42,2,-10,-.35,6],[2.02,47,-6,-13,.54,9],[2.66,49,0,-13,-.37,10],[3.18,51,-5,-14,.46,9],
      [3.48,45,1,-10,-.28,7],[3.88,0,0,0,0,0]]
  };
  function poseAt(name,age){
    const frames=poses[name];
    if(!frames||age<=0||age>=frames.at(-1)[0])return rest;
    let i=1;
    while(age>frames[i][0])i++;
    const a=frames[i-1],b=frames[i],p=smooth((age-a[0])/(b[0]-a[0]));
    return a.map((v,k)=>v+(b[k]-v)*p);
  }
  const glass=new Path2D("M110 513 L110 284 C111 226 166 179 241 147 C329 110 425 108 540 115 C677 103 791 137 869 178 C927 209 958 243 958 286 L958 513 Z");
  function glow(g,x,y,r,color,alpha){
    if(alpha<=0)return;
    const gradient=g.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,color);gradient.addColorStop(1,color.slice(0,7)+"00");
    g.save();g.globalAlpha*=alpha;g.fillStyle=gradient;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
  }
  function weather(g,time,reduced){
    g.save();g.clip(glass);
    if(!reduced){
      g.lineWidth=1.65;g.lineCap="round";
      for(let i=0;i<38;i++){
        const t=(time*(.31+(i%6)*.055)+i*.618034)%1;
        const x=125+(i*193.73)%817-10*t,y=101+425*t;
        g.strokeStyle="rgba(163,220,233,"+(.12+.13*Math.sin(t*Math.PI))+")";
        g.beginPath();g.moveTo(x,y);g.lineTo(x-.9,y+5+i%13);g.stroke();
      }
    }
    glow(g,662,179,71,"#b5ebf5",reduced?.075:.085+.025*Math.sin(time*1.27));
    g.restore();
  }
  // Each 80 × 150 column contains the repaired post above its detached brass lamp.
  // The sockets are riveted at y=310 and are part of the original painting.
  const lanterns=[
    {x:49,pivot:88.5,pillar:44,phase:.35,rate:1.93,arc:4.7},
    {x:951,pivot:990.5,pillar:1035,phase:2.31,rate:1.68,arc:4.35}
  ];
  const lampGlass=new Path2D("M-25 43 Q0 40 24 43 L19 89 Q0 94 -19 89 Z");
  function lightLantern(g,lamp,index,time,beat,age,reduced){
    const {x,pivot,pillar,phase,rate,arc}=lamp,clock=time*rate+phase;
    const movable=!reduced&&lamps.complete&&lamps.naturalWidth>0;
    const breeze=!reduced&&(beat==="send"||beat==="chase")&&age<1.1
      ?Math.sin(Math.PI*age/1.1)**2*(index?-1:1):0;
    const angle=movable?rad*(arc*Math.sin(clock)+.42*Math.sin(clock*.61+phase)+breeze):0;
    // Slow changes in the flame need not follow the mechanical swing.
    const flame=reduced?.62:.52+.29*Math.sin(time*(2.18+index*.31)+phase)+.12*Math.sin(time*3.71+phase*2);
    g.save();
    if(movable)g.drawImage(lamps,index*80,0,80,150,x,301,80,150);
    g.translate(pivot,310);g.rotate(angle);
    if(movable)g.drawImage(lamps,index*80,150,80,150,x-pivot,-9,80,150);
    g.save();g.clip(lampGlass);
    g.fillStyle="rgba(91,53,26,"+(.20-.15*flame)+")";g.fillRect(-26,39,52,56);
    g.globalCompositeOperation="screen";
    glow(g,0,65,36,"#ffd484",.12+.48*flame);g.restore();
    g.globalCompositeOperation="screen";
    glow(g,0,66,67,"#ef9c3b",.075+.14*flame);g.restore();

    // A thin, stationary reflection on the adjacent fluted pillar responds to the flame.
    // Only its height and strength vary; the masonry and the lettering stay still.
    g.save();g.globalCompositeOperation="screen";
    g.translate(pillar,379+Math.sin(angle)*30);
    g.scale(.26,1);glow(g,0,0,65,"#ffb354",.09+.27*flame);
    g.restore();
  }
  function flare(g,x,y,r){
    g.beginPath();g.moveTo(x-r,y);g.quadraticCurveTo(x-1,y-1,x,y-r*1.4);
    g.quadraticCurveTo(x+1,y-1,x+r,y);g.quadraticCurveTo(x+1,y+1,x,y+r*1.4);
    g.quadraticCurveTo(x-1,y+1,x-r,y);g.fill();
  }
  function imprint(g,beat,age,level,reduced){
    if(!["way","double","total","prize","refund"].includes(beat)&&!(reduced&&(beat==="send"||beat==="chase")))return;
    const cool=beat==="double"||beat==="chase",n=beat==="prize"?16+level*4:beat==="refund"?5:6+level*2;
    const p=clamp((age-.12)/.78),alpha=reduced?.24:Math.sin(Math.PI*p)*.88;
    if(alpha<=.002)return;
    g.save();g.globalCompositeOperation="screen";g.globalAlpha*=alpha;
    glow(g,608,403,30+level*4,cool?"#80ddd3":"#ffd381",.86);
    if(!reduced){
      g.fillStyle=cool?"#b5fff0":"#ffdf96";
      for(let i=0;i<n;i++){
        const a=i*2.39996,r=(8+p*(31+(i%5)*9))*(1+level*.07);
        flare(g,608+Math.cos(a)*r,403+Math.sin(a)*r*.66-p*14,(1.5+i%3)*(1-p*.58));
      }
    }
    g.restore();
  }
  function swallow(g,time,beat,age,strength,reduced,route){
    const wave=reduced?0:Math.sin(time*2.02),routeScale={archive:1.16,travel:1.18,rush:1.20}[route]||1;
    const p=reduced?rest:poseAt(beat,age);
    const power=.87+strength*.13;
    let dx=p[1]*power,dy=p[2]*power+3.5*wave,roll=p[3]*power+.95*wave;
    let wing=p[4]*power+.10*wave,mail=p[5]*power-2.2*wave;
    if(!reduced){
      // A double wingbeat punctuates a slower breathing cycle, including at idle.
      const cycle=route==="rush"?2.27:route==="travel"?3.26:4.58;
      const t=(time%cycle)/cycle,flap=t<.32?Math.sin(t/.32*tau)*Math.sin(t/.32*Math.PI):0;
      wing+=flap*(route==="rush"?.72:.47);dy-=flap*4;
      if(route==="archive"){
        dx+=Math.cos(time*1.27)*7;dy+=Math.sin(time*1.27)*4;roll+=Math.sin(time*1.27)*2.7;
      }else if(route==="travel"){
        dx+=Math.sin(time*1.72)*10;roll-=4+2*Math.sin(time*1.72);mail+=3.8;
      }else if(route==="rush"){
        dx+=2.8*Math.sin(time*3.62);roll+=2.3*flap;
      }
    }
    if(route)dy-=10;
    g.save();g.clip(glass);
    g.translate(641+dx,349+dy);g.rotate(roll*rad);g.scale(routeScale,routeScale);g.translate(-641,-349);
    const {x,y,w,h}=crop;
    // The letter swings from the bill independently, always behind the face.
    g.save();g.translate(609,383);g.rotate(mail*rad);g.translate(-609,-383);
    g.drawImage(atlas,0,h,w,h,x,y,w,h);imprint(g,beat,age,strength,reduced);g.restore();
    // Skin the painted wings in strips, leaving the joints and chest stationary.
    // Padding the source at subpixel strip boundaries prevents transparent seams.
    function edge(at){
      const left=at<624,dist=left?clamp((624-at)/137):clamp((at-657)/217);
      const bend=dist*dist*(.80+.20*dist),side=left?-1:1;
      const asymmetry=left?.83:1;
      return [at+side*bend*(5*wing-6*Math.abs(wing)),bend*wing*-48*asymmetry];
    }
    for(let at=x;at<x+w;at+=6){
      const width=Math.min(6,x+w-at),a=edge(at),b=edge(at+width),overlap=Math.min(.72,x+w-at-width);
      g.save();g.transform((b[0]-a[0])/width,(b[1]-a[1])/width,0,1,a[0],y+a[1]);
      g.drawImage(atlas,at-x,2*h,width+overlap,h,0,0,width+overlap,h);g.restore();
    }
    g.restore();
  }
  function draw(g,cabinetArt,time,beat="idle",age=0,strength=1,reduced=false,route=""){
    if(!cabinetArt?.naturalWidth)return;
    g.save();
    const ready=atlas.complete&&atlas.naturalWidth>0;
    const articulated=ready&&(!reduced||Boolean(route));
    if(articulated){
      const {x,y,w,h}=crop;
      g.drawImage(atlas,0,0,w,h,x,y,w,h);
    }
    weather(g,time,reduced);
    if(articulated)swallow(g,time,beat,age,strength,reduced,route);
    else if(reduced)imprint(g,beat,age,strength,true);
    lanterns.forEach((lamp,index)=>lightLantern(g,lamp,index,time,beat,age,reduced));
    g.restore();
  }
  return {draw,assets};
})();
