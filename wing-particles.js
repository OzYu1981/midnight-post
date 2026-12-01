"use strict";
// Positions follow the painted wingtips and brass crest in the 1080 × 1920 hall.
const WingParticles=(()=>{
  const tau=2*Math.PI;
  const plumes=[
    [[425,771],[360,638],[165,697],[69,391]],
    [[650,765],[715,625],[884,666],[997,340]]
  ];
  const edges=[
    [[438,606],[251,551],[127,396],[55,273]],
    [[618,598],[807,492],[930,313],[1032,196]]
  ];
  const colors=["#ffe3a4","#ffc56a","#b9eee5"];
  let seed=1847,atlas;
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const grains=Array.from({length:120},(_,i)=>({
    side:i%2,alongCrest:i<70,quill:i>=108,glint:i%7===0,
    phase:random(),life:2.25+random()*2.8,origin:.05+random()*.85,
    offset:random()-.5,drift:15+random()*57,rise:90+random()*107,
    swirl:random()*tau,flutter:1.1+random()*2.2,
    radius:3.6+random()*5.4,color:i%13===0?2:random()<.56?0:1
  }));
  function cubic(points,t,axis){
    const u=1-t;
    return u*u*u*points[0][axis]+3*u*u*t*points[1][axis]+3*u*t*t*points[2][axis]+t*t*t*points[3][axis];
  }
  // Paint small luminous sprites once. Each flight reuses them at a different depth.
  function makeAtlas(){
    const sheet=document.createElement("canvas");sheet.width=64*colors.length;sheet.height=128;
    const g=sheet.getContext("2d");
    colors.forEach((color,i)=>{
      g.save();g.translate(32+64*i,32);
      const glow=g.createRadialGradient(0,0,0,0,0,31);
      glow.addColorStop(0,"#fffbde");glow.addColorStop(.16,color);glow.addColorStop(.42,color+"8a");glow.addColorStop(1,color+"00");
      g.fillStyle=glow;g.fillRect(-32,-32,64,64);
      g.fillStyle="#fff6d7";g.beginPath();g.arc(0,0,4.2,0,tau);g.fill();
      g.translate(0,64);g.drawImage(sheet,64*i,0,64,64,-26,-26,52,52);
      g.fillStyle=color;g.beginPath();g.moveTo(0,-27);g.quadraticCurveTo(1,-4,17,0);
      g.quadraticCurveTo(2,2,0,25);g.quadraticCurveTo(-2,2,-17,0);g.quadraticCurveTo(-2,-3,0,-27);g.fill();
      g.restore();
    });
    return sheet;
  }
  function mote(g,color,glint,x,y,r){
    g.drawImage(atlas,color*64,glint?64:0,64,64,x-r,y-r,2*r,2*r);
  }
  function draw(g,age,reduced=false){
    atlas??=makeAtlas();
    const time=reduced?2.6:Math.max(0,age);
    g.save();g.globalCompositeOperation="screen";g.lineCap="round";
    const alpha=g.globalAlpha;
    for(let i=0;i<grains.length;i++){
      if(reduced&&i%3!==0)continue;
      const grain=grains[i],side=grain.side,dir=side?1:-1;
      const p=(grain.phase+time/grain.life)%1;
      const wave=grain.swirl+p*tau*grain.flutter;
      let x,y;
      if(grain.alongCrest){
        const path=plumes[side],spread=13+p*46;
        x=cubic(path,p,0)+grain.offset*spread+Math.sin(wave)*(3+p*12);
        y=cubic(path,p,1)+Math.cos(wave)*(5+p*11);
      }else{
        const edge=edges[side];
        x=cubic(edge,grain.origin,0)+dir*grain.drift*p+Math.sin(wave)*(6+p*16);
        y=cubic(edge,grain.origin,1)+grain.offset*41-grain.rise*p+Math.cos(wave)*9;
      }
      const fade=Math.min(1,p*8,(1-p)*5);
      const twinkle=.65+.35*Math.sin(wave+time*.8)**2;
      g.globalAlpha=alpha*fade*twinkle*(reduced?.62:1);
      if(grain.quill){
        // A few warm foil flakes turn edge-on as they rise away from the feathers.
        g.save();g.translate(x,y);g.rotate(dir*.67+.57*Math.sin(wave));
        g.fillStyle=colors[grain.color];g.beginPath();g.moveTo(0,-grain.radius);
        const width=1.0+2.8*Math.abs(Math.cos(wave));
        g.quadraticCurveTo(width,0,0,grain.radius);g.quadraticCurveTo(-width,1,0,-grain.radius);g.fill();g.restore();
      }else{
        if(grain.glint&&!reduced){
          g.strokeStyle=colors[grain.color]+"99";g.lineWidth=1.55;
          g.beginPath();g.moveTo(x-dir*5,y+grain.radius*1.8);g.quadraticCurveTo(x-dir*3,y+4,x,y);g.stroke();
        }
        const radius=grain.radius*(grain.glint?1.85:1.24);
        mote(g,grain.color,grain.glint,x,y,radius);
      }
    }
    // A short spray follows the downstroke. The two continuous plumes stay active
    // for as long as the player leaves the entrance on screen.
    if(!reduced&&age>.25&&age<1.95){
      for(let i=0;i<34;i++){
        const grain=grains[i],side=grain.side,dir=side?1:-1;
        const t=(age-.25-grain.origin*.44)/1.23;
        if(t<=0||t>=1)continue;
        const edge=edges[side],travel=t*(2-t);
        const x=cubic(edge,grain.origin,0)+dir*travel*(32+grain.drift)+Math.sin(t*5+grain.swirl)*t*11;
        const y=cubic(edge,grain.origin,1)-travel*(72+grain.rise*.80)+t*t*64;
        g.globalAlpha=alpha*Math.min(1,t*8)*(1-t);
        mote(g,grain.color,i%4===0,x,y,grain.radius*(1.85-t*.7));
      }
    }
    g.restore();
  }
  return {draw};
})();
