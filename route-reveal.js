"use strict";
const RouteReveal=(()=>{
  // Measured on the 1080 × 1920 sorting-circle painting.
  const dial={x:540,y:1098,rx:303,ry:302};
  const seal={x:540,y:936};
  const colors={
    archive:{face:"#63401c",enamel:"#29190b",light:"#ffd98c",spark:"#ffd792"},
    travel:{face:"#155856",enamel:"#092e33",light:"#b8fae6",spark:"#85e9df"},
    rush:{face:"#823a33",enamel:"#3f1720",light:"#ffe1a0",spark:"#ff9d75"}
  };
  const tau=Math.PI*2;
  const timing=Object.freeze({impact:.62,title:.49,turns:.79,rule:1.00,duration:2.6});
  const clamp=v=>Math.max(0,Math.min(1,v));
  const smooth=v=>{const p=clamp(v);return p*p*(3-2*p);};
  const progress=(t,start)=>smooth((t-start)/.24);

  function shine(g,x,y,r,color){
    const light=g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);light.addColorStop(.23,color+"96");light.addColorStop(1,color+"00");
    g.fillStyle=light;g.fillRect(x-r,y-r,r*2,r*2);
  }
  function star(g,x,y,size){
    g.beginPath();g.moveTo(x,y-size);g.quadraticCurveTo(x+size*.14,y-size*.12,x+size*.67,y);
    g.quadraticCurveTo(x+size*.13,y+size*.14,x,y+size);
    g.quadraticCurveTo(x-size*.12,y+size*.14,x-size*.67,y);
    g.quadraticCurveTo(x-size*.14,y-size*.12,x,y-size);g.fill();
  }
  function track(g,t,tone){
    const progress=smooth(t/.48);
    const power=clamp(t/.065)*(1-smooth((t-.48)/.19));
    if(power<=0)return;
    g.save();g.globalCompositeOperation="screen";g.lineCap="round";
    for(const side of [-1,1]){
      function point(p,d=0){
        const a=p*Math.PI/2;
        return [dial.x+side*(dial.rx+d)*Math.cos(a),dial.y-(dial.ry+d)*Math.sin(a)];
      }
      for(let i=0;i<14;i++){
        const a=progress-i*.024;
        if(a<=0)break;
        const [x1,y1]=point(a),[x2,y2]=point(Math.max(0,a-.025));
        const v=1-i/14;
        g.globalAlpha=power*v*.83;g.strokeStyle=i<4?"#fff0bb":tone.spark;g.lineWidth=1.5+v*4;
        g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
      }
      const [x,y]=point(progress);
      g.globalAlpha=power;shine(g,x,y,25,tone.spark);g.fillStyle="#fff5cc";star(g,x,y,13);
      for(let i=1;i<=6;i++){
        if(progress<=i*.038)continue;
        const [sx,sy]=point(progress-i*.038,Math.sin(i*3.7)*8);
        g.globalAlpha=power*(1-i/8);g.fillStyle=tone.spark;star(g,sx,sy,i%2?2.7:4.1);
      }
    }
    g.restore();
  }
  function drop(g,t,tone){
    if(t<.43||t>.68)return;
    const p=clamp((t-.43)/.19),y=dial.y-dial.ry+(seal.y-(dial.y-dial.ry))*p*p;
    g.save();g.globalCompositeOperation="screen";g.globalAlpha=Math.sin(Math.PI*clamp((t-.43)/.25));
    const streak=g.createLinearGradient(0,y-42,0,y);
    streak.addColorStop(0,tone.spark+"00");streak.addColorStop(1,"#ffefbd");
    g.fillStyle=streak;g.beginPath();g.moveTo(seal.x,y-42);g.lineTo(seal.x+2,y);g.lineTo(seal.x-2,y);g.fill();
    shine(g,seal.x,y,17,tone.spark);g.fillStyle="#fff0b5";star(g,seal.x,y,9);g.restore();
  }
  // Use the same relief, mount and lighting for all three postal emblems.
  const feather=new Path2D("M -19 18 Q -20 -2 -6 -13 Q 5 -22 24 -21 Q 21 -8 12 0 L 4 1 L 8 4 Q -1 13 -14 14 Z");
  const featherCuts=new Path2D("M -18 17 Q -4 4 15 -14 M -10 9 L -9 0 M -4 3 L 6 1 M 2 -2 L 3 -10");
  const key=new Path2D("M -7 0 L 20 0 M 11 1 L 11 8 L 15 8 M 18 1 L 18 6");
  const bow=new Path2D("M -11 -4 C -17 -14 -28 -9 -23 -2 C -31 2 -24 12 -17 7 C -14 13 -5 8 -9 2 C -5 0 -6 -4 -11 -4 Z");
  const fin=new Path2D("M 34 -10 C 53 -19 71 -16 107 -23 C 98 -13 81 -7 61 -6 C 76 -7 87 -8 93 -9 Q 85 -1 63 2 Q 73 2 78 1 Q 70 10 50 9 L 39 13 Z");
  function glyph(g,id,tone){
    g.lineCap="round";g.lineJoin="round";g.strokeStyle=tone.light;g.fillStyle=tone.light;
    g.shadowColor="#100c08";g.shadowBlur=2;g.shadowOffsetY=2.5;
    if(id==="archive"){
      g.rotate(-.54);g.lineWidth=4.8;g.stroke(key);g.stroke(bow);
      g.shadowBlur=0;g.shadowOffsetY=0;g.strokeStyle="#fff2c4";g.lineWidth=1.4;
      g.translate(0,-1);g.stroke(key);g.stroke(bow);
    }else if(id==="travel"){
      g.fill(feather);g.shadowBlur=0;g.shadowOffsetY=0;
      g.strokeStyle="#544425";g.lineWidth=1.5;g.stroke(featherCuts);
      g.strokeStyle="#fff1b2";g.lineWidth=2;g.beginPath();g.moveTo(-23,23);g.lineTo(-8,8);g.stroke();
    }else{
      g.lineWidth=3.1;g.beginPath();g.arc(0,3,17,0,tau);g.stroke();
      g.beginPath();g.moveTo(-4,-18);g.lineTo(4,-18);g.moveTo(0,-17);g.lineTo(0,-14);g.stroke();
      g.shadowBlur=0;g.shadowOffsetY=0;g.lineWidth=1.7;
      for(let i=0;i<12;i++){
        const a=i*tau/12,r=i%3?13:11.4;
        g.beginPath();g.moveTo(r*Math.sin(a),3-r*Math.cos(a));g.lineTo(14.7*Math.sin(a),3-14.7*Math.cos(a));g.stroke();
      }
      g.lineWidth=2.6;g.beginPath();g.moveTo(-5,-3);g.lineTo(0,3);g.lineTo(8,-6);g.stroke();
    }
  }
  function badge(g,id,tone,scale,alpha){
    if(alpha<=0)return;
    g.save();g.globalAlpha=alpha;g.translate(seal.x,seal.y);g.scale(scale,scale);
    const metal=g.createLinearGradient(0,-47,9,48);
    for(const [stop,color] of [[0,"#fff1b4"],[.22,"#d5a254"],[.41,"#75471f"],[.56,"#f6ce81"],[.80,"#94602e"],[1,"#4b2916"]])metal.addColorStop(stop,color);
    for(const side of [-1,1]){
      g.save();g.scale(side,1);g.fillStyle=metal;g.strokeStyle="#452512";g.lineWidth=2;g.fill(fin);g.stroke(fin);
      g.strokeStyle="#f0c078";g.lineWidth=1.5;g.beginPath();g.moveTo(44,-5);g.quadraticCurveTo(71,-10,95,-16);g.stroke();g.restore();
    }
    const face=g.createRadialGradient(-9,-14,2,0,1,40);
    face.addColorStop(0,tone.face);face.addColorStop(1,tone.enamel);
    g.beginPath();g.arc(0,0,44,0,tau);g.fillStyle=metal;g.fill();g.strokeStyle="#4b301e";g.lineWidth=1.8;g.stroke();
    g.beginPath();g.arc(0,0,37,0,tau);g.fillStyle=face;g.fill();g.strokeStyle="#ffe3a1";g.lineWidth=1.5;g.stroke();
    g.beginPath();g.arc(0,0,32,0,tau);g.strokeStyle="#d9b07470";g.setLineDash([1.6,3.8]);g.lineWidth=1.5;g.stroke();g.setLineDash([]);
    g.fillStyle=metal;
    for(const sign of [-1,1]){
      g.beginPath();g.moveTo(0,sign*50);g.lineTo(3.3,sign*44);g.lineTo(0,sign*40);g.lineTo(-3.3,sign*44);g.closePath();g.fill();
    }
    glyph(g,id,tone);g.restore();
  }
  function strike(g,t,tone){
    const p=(t-timing.impact)/.64;
    if(p<0||p>=1)return;
    g.save();g.translate(seal.x,seal.y);g.globalCompositeOperation="screen";
    const out=1-(1-p)*(1-p),fade=(1-p)*(1-p);
    g.globalAlpha=fade*.84;g.strokeStyle=tone.spark;g.lineWidth=1+4*fade;
    g.beginPath();g.ellipse(0,0,51+out*93,40+out*26,0,0,tau);g.stroke();
    for(let i=0;i<18;i++){
      const a=i*2.39996,dist=54+out*(40+i%5*11),x=Math.cos(a)*dist,y=Math.sin(a)*dist*.56;
      g.globalAlpha=fade*(i%3?.77:1);g.strokeStyle=i%3?tone.spark:"#fff0b4";g.lineWidth=i%3?1.4:2.4;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*6*fade,y+Math.sin(a)*5*fade);g.stroke();
    }
    g.restore();
  }
  function draw(g,id,elapsed,reduced=false){
    const tone=colors[id];
    if(!tone)return;
    const t=reduced?1.6:Math.max(0,elapsed);
    track(g,t,tone);drop(g,t,tone);
    const show=smooth((t-.44)/.18);
    const scale=t<.62?1.29-.34*show:t<.77?.95+.08*smooth((t-.62)/.15):1.03-.03*smooth((t-.77)/.16);
    badge(g,id,tone,scale,show);
    strike(g,t,tone);
    if(t>.68&&t<1.42){
      const p=(t-.68)/.74;
      g.save();g.globalCompositeOperation="screen";g.globalAlpha=Math.sin(Math.PI*p)*.88;
      for(const side of [-1,1]){
        const x=seal.x+side*(47+p*49),y=seal.y-7-11*p;
        g.fillStyle="#fff1be";star(g,x,y,6.5);shine(g,x,y,10,tone.spark);
      }
      g.restore();
    }
  }
  return {draw,timing,progress};
})();
