"use strict";
// The tracks use reel coordinates so the two lights always start on the landed seals.
const LetterChase=(()=>{
  const W=1000,H=660,TAU=Math.PI*2;
  const clamp=n=>Math.max(0,Math.min(1,n));
  function flare(g,x,y,r,ink){
    g.fillStyle=ink;g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.17,y-r*.17);
    g.lineTo(x+r,y);g.lineTo(x+r*.17,y+r*.17);g.lineTo(x,y+r);
    g.lineTo(x-r*.17,y+r*.17);g.lineTo(x-r,y);g.lineTo(x-r*.17,y-r*.17);g.closePath();g.fill();
  }
  function glow(g,x,y,r,ink){
    const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,"#"+ink+"b0");
    grad.addColorStop(.42,"#"+ink+"42");grad.addColorStop(1,"#"+ink+"00");
    g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);
  }
  function ring(g,x,y,r,start,length,ink,weight){
    g.strokeStyle=ink;g.lineWidth=weight;g.beginPath();g.arc(x,y,r,start,start+length);g.stroke();
  }
  function sealLight(g,x,y,t,amount,reduced){
    g.save();g.globalAlpha*=amount;glow(g,x,y,95,"ffb746");
    const angle=reduced?-.7:t*2.6;
    for(let i=0;i<3;i++){
      const a=angle+i*TAU/3;
      ring(g,x,y,76,a,1.02,"#ffca69",3);
      ring(g,x,y,82,-a,.60,"#9be6d9",1.8);
      flare(g,x+76*Math.cos(a),y+76*Math.sin(a),i===0?10:6,"#fff3bf");
    }
    g.restore();
  }
  function pathPoint(source,index,u){
    const [c,r]=source,x=100+200*c,y=110+220*r;
    const endY=210+index*230;
    const v=1-u,bend=y<115?74:y>500?-84:index?92:-82;
    return [v*v*v*x+3*v*v*u*(x+132)+3*v*u*u*683+u*u*u*812,
      v*v*v*y+3*v*v*u*(y+bend)+3*v*u*u*(endY-bend)+u*u*u*endY];
  }
  function trail(g,source,index,from,to,ink,width){
    if(to<=from)return;
    g.strokeStyle=ink;g.lineWidth=width;g.beginPath();
    for(let j=0;j<=28;j++){
      const [x,y]=pathPoint(source,index,from+(to-from)*j/28);
      if(!j)g.moveTo(x,y);else g.lineTo(x,y);
    }
    g.stroke();
  }
  function courier(g,x,y,a){
    g.save();g.translate(x,y);g.rotate(a);g.fillStyle="#ffdf9b";g.fillRect(-9,-6,18,12);
    g.strokeStyle="#865133";g.lineWidth=1.8;g.beginPath();g.moveTo(-9,-6);g.lineTo(0,1);g.lineTo(9,-6);g.stroke();g.restore();
  }
  function reelLight(g,t,p,beat,reduced){
    const x=803,w=194;
    const wash=g.createLinearGradient(x,0,x+w,0);wash.addColorStop(0,"#80e9de6e");
    wash.addColorStop(.16,"#46bab922");wash.addColorStop(.63,"#c8913a0d");wash.addColorStop(1,"#ffbf506e");
    g.fillStyle=wash;g.fillRect(x,1,w,H-2);
    const rim=new Path2D();rim.roundRect(x+3,4,w-8,H-8,14);
    g.strokeStyle="#b76f2d";g.lineWidth=8;g.stroke(rim);g.strokeStyle="#ffda81";g.lineWidth=3;g.stroke(rim);
    g.save();g.setLineDash([78,245]);g.lineDashOffset=reduced?28:-t*235;
    g.strokeStyle="#d6ffef";g.lineWidth=4;g.stroke(rim);g.restore();
    if(reduced)return;
    const scan=36+(H-72)*(.5+.5*Math.sin(t*4.2-.9));
    const band=g.createLinearGradient(0,scan-54,0,scan+25);
    band.addColorStop(0,"#78f9e100");band.addColorStop(.70,"#80eeda42");band.addColorStop(.73,"#fff1bc9c");band.addColorStop(1,"#7edcd800");
    g.fillStyle=band;g.fillRect(x+7,Math.max(5,scan-54),w-14,Math.min(79, H-scan+47));
    for(let i=0;i<16;i++){
      const edge=i%2===0?x+7:x+w-8,travel=(t*(.19+.024*(i%5))+i*.618)%1;
      const xx=edge+(i%2===0?1:-1)*(6+12*Math.sin(travel*Math.PI)),yy=9+(H-18)*travel;
      flare(g,xx,yy,3+(i%4)+p*2,"#ffdb87");
    }
    for(const edge of [x+6,x+w-8]){
      glow(g,edge,scan,23+14*beat,"ffc064");flare(g,edge,scan,10+9*beat,"#fff1b3");
    }
  }
  function landing(g,sources,row,p,reduced){
    const hit=row>=0,ease=1-(1-p)**2;
    g.save();g.globalAlpha=1-p*p;
    for(const [i,source] of sources.entries()){
      sealLight(g,100+200*source[0],110+220*source[1],.4,1,reduced);
      const end=hit?1:1-ease;
      trail(g,source,i,Math.max(0,end-.25),end,i?"#89e7dd":"#ffce79",4);
      if(!hit&&!reduced){const [x,y]=pathPoint(source,i,end);glow(g,x,y,24,"ffbd68");flare(g,x,y,12,"#fff1c7");}
    }
    if(hit){
      const x=900,y=110+220*row,r=reduced?76:32+ease*106;
      glow(g,x,y,114,"ffd367");ring(g,x,y,r,0,TAU,"#fff0b9",5-3*p);ring(g,x,y,r*.83,0,TAU,"#76e7d6",2.5);
      if(!reduced)for(let j=0;j<28;j++){
        const a=j*2.39996,d=36+ease*(62+(j%5)*17),xx=x+Math.cos(a)*d,yy=y+Math.sin(a)*d;
        if(j%7===0)courier(g,xx,yy,a+ease);else flare(g,xx,yy,3+(j%4),"#ffda8c");
      }
    }
    g.restore();
  }
  function draw(g,sources,p,{row,finish=-1,reduced=false}={}){
    g.save();g.lineCap="round";
    if(finish>=0){landing(g,sources,row,clamp(finish),reduced);g.restore();return;}
    const t=p*3.66,intensity=clamp(t*4+.32);
    // Leave the actual winning envelopes and the spinning column at full contrast.
    g.fillStyle="rgba(7,19,26,"+.23*intensity+")";g.beginPath();g.rect(0,0,800,H);
    for(const [c,r] of sources)g.rect(c*200,r*220,200,220);g.fill("evenodd");
    const marks=10*(1-(1-p)**2),beat=reduced?0:Math.exp(-6*(marks%1));
    reelLight(g,t,p,beat,reduced);
    for(const [i,source] of sources.entries()){
      const [c,r]=source,ink=i?"#8df0df":"#ffd782",inkHex=i?"79e5dd":"ffbd57";
      const reach=reduced?1:clamp((t-.06-i*.12)/.48);
      trail(g,source,i,0,reach,ink+"48",9);trail(g,source,i,0,reach,ink+"bf",2.4);
      if(!reduced&&reach>0){
        for(let j=0;j<2;j++){
          const u=reach<1?reach:((t*.73+i*.23+j*.50)%1);
          trail(g,source,i,Math.max(0,u-.095),u,ink,3.5);
          const [x,y]=pathPoint(source,i,u),[aheadX,aheadY]=pathPoint(source,i,Math.min(1,u+.006));
          glow(g,x,y,19,inkHex);if(j===0)courier(g,x,y,Math.atan2(aheadY-y,aheadX-x));else flare(g,x,y,8,"#fff6ce");
          if(reach<1)break;
        }
      }
      sealLight(g,100+200*c,110+220*r,t+i*.6,intensity,reduced);
    }
    g.restore();
  }
  function mount(board,sources,reduced){
    const canvas=document.createElement("canvas");canvas.className="letter-chase";canvas.width=W;canvas.height=H;
    canvas.setAttribute("aria-hidden","true");board.append(canvas);
    const g=canvas.getContext("2d");
    return {frame(p,row,finish){if(g){g.clearRect(0,0,W,H);draw(g,sources,p,{row,finish,reduced});}},
      remove(){canvas.remove();}};
  }
  return {mount,draw};
})();
