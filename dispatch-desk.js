"use strict";
// A transparent overlay on the original 1080 × 494 dispatch table.
const DispatchDesk=(()=>{
  const asset=new Image();
  asset.src=new URL("design/dispatch-desk-underlay.webp",document.currentScript?.src||document.baseURI).href;
  const sealX=656,sealY=360,homeX=301,homeY=364;
  const tau=Math.PI*2;
  const clamp=t=>Math.max(0,Math.min(1,t));
  const smooth=t=>{const u=clamp(t);return u*u*(3-2*u);};
  const mailShape=new Path2D("M539.5 241.5 Q541 241 545 242 L876.8 304.5 Q879.5 305 878.4 308.8 L811.8 474.8 Q811.4 476.5 808.3 475.7 L436.3 383.2 Q434 382.5 436.8 379.7 Z");
  const stampShape=new Path2D(
    "M140 311 C138.5 292 147.7 273 162.5 265.0 C177.9 256.7 195.6 257.1 208.1 264.2 "+
    "C219 270.6 223.7 282.4 227.5 291.6 C231.2 300.1 238.8 306.1 245.6 310.1 "+
    "C256.5 305.5 266.9 309.0 271.5 315.6 L274.6 319.9 C286.1 310.4 296.8 306.5 306.4 308.1 "+
    "C312 309.2 321.3 313.7 329.2 316.0 C338.3 318.1 343.6 326.7 346.1 335.4 "+
    "C351.4 355.6 339.8 381.7 324.0 397.1 C307.3 413.6 289.8 419.0 276.5 413.2 "+
    "L261.6 405.8 C251.2 400.6 245.4 390.2 245.0 379.1 L245.4 369.0 "+
    "C234 369.5 225.0 362.1 223.8 355.1 C215.8 352.1 209.1 350.4 201 350.3 "+
    "C189.3 350.3 176.3 353.5 165.9 348.8 C151.3 342.1 141.2 328.0 140 311 Z");
  let lastArt,stampSprite,mailSprite;
  function cut(art,shape,x,y,w,h){
    const sprite=document.createElement("canvas");
    sprite.width=Math.ceil(w*art.naturalWidth/1080);sprite.height=Math.ceil(h*art.naturalHeight/494);
    const g=sprite.getContext("2d");
    g.scale(sprite.width/w,sprite.height/h);g.translate(-x,-y);g.clip(shape);
    g.drawImage(art,0,0,1080,494);
    return sprite;
  }
  function ready(art){
    if(!art?.naturalWidth||!asset.complete||!asset.naturalWidth)return false;
    if(lastArt!==art){
      stampSprite=cut(art,stampShape,136,254,216,166);
      mailSprite=cut(art,mailShape,430,237,452,243);
      lastArt=art;
    }
    return true;
  }
  function glow(g,x,y,r,alpha,color="255,194,104"){
    if(alpha<.003)return;
    const gradient=g.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,"rgba("+color+","+alpha+")");
    gradient.addColorStop(.38,"rgba("+color+","+alpha*.44+")");
    gradient.addColorStop(1,"rgba("+color+",0)");
    g.fillStyle=gradient;g.fillRect(x-r,y-r,2*r,2*r);
  }
  function glint(g,x,y,r,alpha){
    if(alpha<=0)return;
    g.save();g.translate(x,y);g.rotate(.27);g.globalAlpha*=alpha;
    glow(g,0,0,r*1.65,.45);g.fillStyle="#ffebc0";g.beginPath();
    g.moveTo(0,-r);g.quadraticCurveTo(1,-1,r*.88,0);g.quadraticCurveTo(1,1,0,r);
    g.quadraticCurveTo(-.9,1,-r*.85,0);g.quadraticCurveTo(-1,-1,0,-r);g.fill();g.restore();
  }
  function sendMail(g,age){
    if(age<0||age>=.74)return;
    const p=age/.74,lift=Math.sin(p*Math.PI)**1.5,flutter=Math.sin(p*Math.PI*3.2)*lift;
    g.drawImage(asset,0,211,462,249,424,233,462,249);
    g.save();g.translate(647+11.5*lift,358-8.8*lift);
    g.rotate(-.022*lift+.008*flutter);g.transform(1,-.006*flutter,.023*lift,1-.038*lift,0,0);
    g.drawImage(mailSprite,430-647,237-358,452,243);
    // Let the lamp catch the same painted fold as the envelope changes angle.
    g.translate(-647,-358);g.clip(mailShape);
    const x=445+438*p,shine=g.createLinearGradient(x-32,300,x+24,308);
    shine.addColorStop(0,"#ffe9af00");shine.addColorStop(.55,"rgba(255,232,176,"+(.18*lift)+")");shine.addColorStop(1,"#ffe9af00");
    g.fillStyle=shine;g.fillRect(x-50,235,108,245);g.restore();
  }
  function impact(g,age,strength,teal=false){
    if(age<0||age>.47)return;
    const p=age/.47,energy=.46+.14*strength;
    glow(g,sealX,sealY,40+strength*9,energy*(1-p)**2,teal?"159,237,214":"255,188,95");
    g.save();g.strokeStyle=teal?"#b3efe1":"#ffce86";g.lineWidth=1.7*(1-p)+.6;
    g.globalAlpha*=energy*(1-p);
    g.beginPath();g.ellipse(sealX,sealY,36+34*p,22+21*p,-.09,.10,6.05);g.stroke();
    for(let i=0;i<3+2*strength;i++){
      const angle=i*2.39996,dist=40+(20+(i%3)*7)*p;
      glint(g,sealX+Math.cos(angle)*dist,sealY+Math.sin(angle)*dist*.61,1.3+1.5*(i%2),1-p);
    }
    g.restore();
  }
  function strike(g,age,strength){
    if(age<0||age>=1.02)return;
    const toSeal=age<.28?smooth(age/.215):1-smooth((age-.49)/.53);
    const lift=age<.28?1-smooth((age-.215)/.065):smooth((age-.33)/.115);
    const arc=toSeal*(1-toSeal)*4;
    const x=homeX+toSeal*(654-homeX);
    const y=homeY-24*toSeal-11*arc-toSeal*lift*(13+strength*2);
    // The plate removes both the painted die and its cast shadow before
    // the exact original cutout takes their place at the moving coordinates.
    g.save();
    g.drawImage(asset,0,0,283,211,121,247,283,211);
    g.save();g.translate(x,y);g.scale(1-.19*toSeal,1-.31*toSeal);g.rotate(.72*toSeal);
    g.shadowColor="rgba(33,13,8,"+(.37-.15*toSeal*lift)+")";
    g.shadowOffsetX=4+toSeal*lift*4;g.shadowOffsetY=6+toSeal*lift*8;g.shadowBlur=5+8*toSeal*lift;
    g.drawImage(stampSprite,136-homeX,254-homeY,216,166);g.restore();g.restore();
    impact(g,age-.28,strength);
  }
  function draw(g,art,time,beat="idle",age=0,strength=1,reduced=false){
    const level=Math.max(1,Math.min(3,strength));
    g.save();
    if(reduced){
      glow(g,sealX-10,sealY-12,29,beat==="idle"?.075:.22);
      g.restore();return;
    }
    const canMove=ready(art);
    if(beat==="send"&&canMove)sendMail(g,age);
    const striking=beat==="total"||beat==="prize"||beat==="refund";
    if(striking){
      if(canMove)strike(g,age,level);else impact(g,age-.28,level);
    }
    if(beat==="way"||beat==="double"){
      impact(g,age,beat==="double"?2:1,beat==="double");
      if(beat==="double")impact(g,age-.17,1,true);
    }
    if(beat==="chase"){
      const rising=.5+.5*Math.sin(Math.max(0,age)*5);
      glow(g,sealX-13,sealY-12,32,.09+.19*rising);
    }
    if(beat!=="send"||age>.74){
      const warmth=.065+.033*Math.sin(time*1.1);
      glow(g,sealX-13,sealY-13,27,warmth);
      glint(g,sealX+23,sealY-13,3.6,.46*Math.max(0,Math.sin(time*.98))**9);
    }
    if(!striking||age>=1.02){
      const metal=Math.max(0,Math.cos(time*1.23-.5))**8;
      glint(g,166,274,4.6,.54*metal);
    }
    g.restore();
  }
  return {draw,asset};
})();
