"use strict";
const PostalStage=(()=>{
  // The cabinet is painted in contiguous bands on the 1080 × 1920 master.
  function cabinet(g,im,free,consoleArt,table){
    const foot=free?[[1070,1234,1326,358],[1002,1068,1684,112]]:[[1002,1068,1326,100]];
    for(const [start,end,y,height] of [[0,468,0,540],[468,550,540,110],[550,1002,650,676],...foot]){
      g.drawImage(im,0,start*im.height/1586,im.width,(end-start)*im.height/1586,0,y,1080,height);
    }
    if(free)g.drawImage(table,0,table.height*.68,table.width,table.height*.32,0,1796,1080,124);
    else{
      g.drawImage(table,0,1426,1080,494);
      g.save();g.translate(540,1545);g.scale(.90,.90);
      g.fillStyle="#56191b";g.beginPath();g.arc(0,0,82,0,Math.PI*2);g.fill();
      g.save();g.beginPath();g.arc(0,0,116,0,Math.PI*2);g.arc(0,0,79,0,Math.PI*2);g.clip("evenodd");
      g.drawImage(consoleArt,730,103,400,400,-116,-116,232,232);g.restore();
      g.restore();
    }
  }
  const controls={speed:126,minus:293,plus:776,auto:916,menu:1030};
  function deskKey(g,kind){
    g.save();
    if(kind==="menu"){
      g.strokeStyle="#edd098";g.lineWidth=5.5;g.lineCap="round";
      for(const y of [-14,0,14]){g.beginPath();g.moveTo(-16,y);g.lineTo(16,y);g.stroke();}
      g.restore();return;
    }
    const r=kind==="plus"||kind==="minus"?36:43;
    const metal=g.createLinearGradient(0,-r,0,r);
    metal.addColorStop(0,"#ffe6a9");metal.addColorStop(.24,"#986734");metal.addColorStop(.57,"#624829");metal.addColorStop(.9,"#d1a35f");metal.addColorStop(1,"#684b2b");
    g.shadowColor="#090a0b";g.shadowBlur=6;g.shadowOffsetY=3;
    g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fillStyle=metal;g.fill();g.shadowBlur=0;g.shadowOffsetY=0;
    const enamel=g.createRadialGradient(-r*.26,-r*.60,0,0,3,r);
    enamel.addColorStop(0,"#315d5d");enamel.addColorStop(.57,"#153737");enamel.addColorStop(1,"#071e21");
    g.beginPath();g.arc(0,0,r-3.8,0,Math.PI*2);g.fillStyle=enamel;g.fill();
    g.beginPath();g.arc(0,0,r-7.3,0,Math.PI*2);g.strokeStyle="#69857a";g.lineWidth=1;g.stroke();
    g.fillStyle="#ffe1a1";g.strokeStyle="#ffe1a1";g.lineCap="round";g.lineJoin="round";
    if(kind==="speed"||kind==="auto"){
      const icon=kind==="auto"?"M -10 -26 L 16 -10 Q 18 -8 16 -6 L -10 8 Z":"M 6 -30 L -15 -5 L -4 -5 L -8 8 L 15 -16 L 4 -16 Z";
      g.fill(new Path2D(icon));
      g.font='bold 14px Georgia,serif';g.textAlign="center";g.fillText(kind==="auto"?"AUTO":"TURBO",0,24);
    }else{
      g.lineWidth=4.5;g.beginPath();g.moveTo(-13,0);g.lineTo(13,0);
      if(kind==="plus"){g.moveTo(0,-13);g.lineTo(0,13);}g.stroke();
    }
    g.restore();
  }
  const fullTurn=Math.PI*2;
  // Fixed seeds keep the moving dust continuous, including when scrubbing the storyboard.
  const brassFlakes=Array.from({length:36},(_,i)=>{
    const seed=k=>{const h=Math.sin(i*63.81+k*41.29)*9307.23;return h-Math.floor(h);};
    return {phase:seed(1),spread:seed(2),size:seed(3),life:.60+seed(4)*.65,spin:seed(5)};
  });
  function keyGlint(g,x,y,size,tilt,tint){
    g.save();g.translate(x,y);g.rotate(tilt);g.fillStyle=tint;
    g.beginPath();g.moveTo(0,-size);
    g.quadraticCurveTo(.14*size,-.11*size,.75*size,0);
    g.quadraticCurveTo(.12*size,.10*size,0,size);
    g.quadraticCurveTo(-.12*size,.11*size,-.75*size,0);
    g.quadraticCurveTo(-.14*size,-.11*size,0,-size);g.fill();g.restore();
  }
  function polish(g,tip,r,span,width,teal,alpha){
    g.save();g.rotate(tip);g.globalAlpha*=alpha;
    // A continuous tapered reflection follows the curvature of the engraved brass.
    const paint=g.createLinearGradient(r*Math.cos(span),-r*Math.sin(span),r,0);
    paint.addColorStop(0,teal?"#609b9c00":"#be6a2600");
    paint.addColorStop(.37,teal?"#6fbab3bb":"#ea9a43c9");
    paint.addColorStop(.8,teal?"#91cec0":"#ffbf5a");
    paint.addColorStop(1,teal?"#d8f7e9":"#fff0b7");
    g.fillStyle=paint;g.beginPath();
    for(let i=0;i<=32;i++){
      const t=i/32,a=(t-1)*span,rr=r+(1-t)*6+width*Math.sin(t*Math.PI)**1.2;
      if(i)g.lineTo(rr*Math.cos(a),rr*Math.sin(a));else g.moveTo(rr*Math.cos(a),rr*Math.sin(a));
    }
    for(let i=32;i>=0;i--){
      const t=i/32,a=(t-1)*span,rr=r+(1-t)*6-width*.45*Math.sin(t*Math.PI);
      g.lineTo(rr*Math.cos(a),rr*Math.sin(a));
    }
    g.closePath();g.fill();
    g.strokeStyle=teal?"#daf5dfbb":"#ffe8ae";g.lineWidth=1.65;
    g.beginPath();g.arc(0,0,r-2,-span*.49,-.025);g.stroke();
    // A fine strand peels away from the reflection into the darker air.
    g.strokeStyle=paint;g.lineWidth=teal?1.9:2.7;g.lineCap="round";g.beginPath();
    for(let i=0;i<=22;i++){
      const t=i/22,a=-span*.93*(1-t),d=r+18*(1-t)**1.45;
      if(i)g.lineTo(d*Math.cos(a),d*Math.sin(a));else g.moveTo(d*Math.cos(a),d*Math.sin(a));
    }
    g.stroke();const bloom=g.createRadialGradient(r,0,0,r,0,22);
    bloom.addColorStop(0,teal?"#c6fff2":"#fff6bc");bloom.addColorStop(.25,teal?"#92e2d594":"#ffd58cba");
    bloom.addColorStop(1,teal?"#50bdb300":"#ffc66b00");g.fillStyle=bloom;g.fillRect(r-22,-22,44,44);
    keyGlint(g,r,0,teal?9:14,.35,teal?"#d6fff2":"#fff4c1");g.restore();
  }
  function drawGilding(g,angle,time,glow,brake,release,impulse){
    const lead=angle*.43+.24*time-1.14,other=lead+3.06+.21*Math.sin(time*2.35);
    const drift=(1-.56*brake)*(1-release);
    g.save();g.globalCompositeOperation="screen";
    // Faraway dust moves more slowly than the foil thrown off the wheel.
    for(let i=0;i<12;i++){
      const f=brassFlakes[i],a=f.phase*fullTurn+time*(.38+.22*f.spin);
      const r=119+drift*(16+21*f.spread)+3*Math.sin(time*1.2+i);
      const x=r*Math.cos(a),y=r*Math.sin(a)*.84;
      const shimmer=(1+Math.sin(a*2+time*2.5+i))*.5;
      g.globalAlpha=glow*(.24+.46*shimmer);g.fillStyle=i%5===0?"#81cdc4":"#efba72";
      g.beginPath();g.arc(x,y,1.85+2.5*f.size,0,fullTurn);g.fill();
    }
    g.globalAlpha=glow;
    polish(g,other,106+4*drift,1.28,4.4,true,.78);
    polish(g,lead,106+9*drift,1.95,6.8,false,1);
    // Foil lifts off the two leading edges. Near flakes expose a bright face and darker fold.
    for(let i=12;i<brassFlakes.length;i++){
      const f=brassFlakes[i],p=(f.phase+time/f.life)%1;
      const fold=.5+.5*Math.sin(f.phase*fullTurn+time*(5+f.spin*4));
      const fade=Math.sin(p*Math.PI),cool=i%4===1;
      const a=(cool?other:lead)-p*(1.6+f.spread*1.65)+.13*Math.sin(p*fullTurn+f.phase*9);
      const r=106+(4+(40+14*f.spin)*drift)*p+4*drift;
      const x=r*Math.cos(a),rawY=r*Math.sin(a)+drift*7*p*p;
      const y=rawY< -120?-120+(rawY+120)*.24:rawY;
      const size=(2.6+4.4*f.size)*(1+.18*impulse);
      g.globalAlpha=glow*fade*(.72+.28*fold);
      if(i%3===0){
        g.save();g.translate(x,y);g.rotate(a+p*(1.7+f.spin*3));
        const w=size*(.45+.67*fold),h=size*1.4;
        g.fillStyle=cool?"#a5dccc":"#ffe09a";g.beginPath();
        g.moveTo(-w,-h*.64);g.lineTo(w*.56,-h);g.lineTo(w,h*.43);g.lineTo(-w*.3,h);g.closePath();g.fill();
        g.fillStyle=cool?"#679f99":"#c68943";g.beginPath();g.moveTo(-w,-h*.64);g.lineTo(w,h*.43);g.lineTo(-w*.3,h);g.closePath();g.fill();g.restore();
      }else if(i%5===0){
        keyGlint(g,x,y,size*(1.05+.79*fold),f.spin+.35*time,cool?"#c9f5e6":"#fff2bc");
      }else{
        g.fillStyle=cool?"#90d4c7":"#ffda8e";g.beginPath();
        g.ellipse(x,y,size*.7,size*(.72+.49*fold),a,0,fullTurn);g.fill();
      }
    }
    if(impulse>0){
      g.globalAlpha=impulse*glow*.70;g.strokeStyle="#ffdfa0";g.lineCap="round";
      for(const tip of [-.77,2.49]){
        const r=111+(1-impulse)*12;
        g.lineWidth=1.4+impulse*2.6;g.beginPath();g.arc(0,0,r,tip-.34,tip+.28);g.stroke();
      }
    }
    g.restore();
  }
  // Origin is the centre of the wax seal, in 1080-wide stage coordinates.
  // Only the inner face rotates. Its brass mount is part of the static painting.
  function drawSpinKey(g,art,angle,glow,pressure,pulse,reduced=false,elapsed=0,brake=0,release=0){
    const r=80;
    g.save();
    g.translate(0,pressure*4);g.scale(1-pressure*.06,1-pressure*.06);
    g.save();g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.clip();
    // Only the unengraved wax is sampled. The arrow pair has one owner.
    g.drawImage(art,868,241,124,124,-r,-r,2*r,2*r);
    const varnish=g.createRadialGradient(-20,-34,5,0,4,80);
    varnish.addColorStop(0,"#f0914d26");varnish.addColorStop(.75,"#4c101022");varnish.addColorStop(1,"#26090bbd");
    g.fillStyle=varnish;g.fillRect(-r,-r,2*r,2*r);g.rotate(angle);
    const gold=g.createLinearGradient(0,-53,0,50);gold.addColorStop(0,"#fff1b7");gold.addColorStop(.52,"#edbe6b");gold.addColorStop(1,"#ffe6a0");
    g.fillStyle=gold;g.shadowColor="#511b0e";g.shadowBlur=3;g.shadowOffsetY=2;
    const arrow=new Path2D("M -54 5 C -49 -42 -5 -60 28 -32 L 36 -46 L 42 -9 L 6 -10 L 18 -22 C -6 -38 -37 -25 -54 5 Z");
    g.fill(arrow);g.rotate(Math.PI);g.fill(arrow);g.restore();
    if(glow>0){
      g.globalCompositeOperation="screen";
      const halo=g.createRadialGradient(0,0,79,0,0,133);
      halo.addColorStop(0,"transparent");halo.addColorStop(.34,"rgba(255,166,66,"+(.46*glow)+")");halo.addColorStop(1,"transparent");
      g.fillStyle=halo;g.fillRect(-133,-133,266,266);
      if(!reduced)drawGilding(g,angle,elapsed,glow,brake,release,pulse);
    }
    g.restore();
  }
  const plates={
    archive:{x:540,y:924,w:348,h:229,ink:"#ffc361"},
    travel:{x:365,y:1190,w:284,h:221,ink:"#6ef2df"},
    rush:{x:702,y:1190,w:276,h:221,ink:"#ff9570"}
  };
  // Trace the crest, shoulders and brass feet of the three painted fittings.
  const outline=new Path2D("M -99 -13 Q -84 -20 -82 -38 L -65 -38 Q -64 -57 -49 -52 Q -34 -75 0 -75 Q 34 -75 49 -52 Q 65 -57 65 -38 L 82 -38 Q 85 -19 99 -13 L 99 48 Q 83 52 82 74 L -82 74 Q -84 54 -99 48 Z");
  function drawRouteLock(g,im,id,name,turns,t,reduced){
    const {x,y,w,h,ink}=plates[id];
    const unit=v=>Math.max(0,Math.min(1,v));
    const lift=reduced?1.12:readCurve([[0,1],[.075,.945],[.22,1.29],[.38,1.14],[.52,1.18]],t);
    g.save();
    g.fillStyle="rgba(8,16,22,"+(.40*(reduced?1:unit(t/.16)))+")";g.fillRect(0,0,1080,1920);
    g.translate(x,y);
    const aura=g.createRadialGradient(0,0,w*.23,0,0,w*.93);
    aura.addColorStop(0,ink);aura.addColorStop(.52,ink+"6e");aura.addColorStop(1,ink+"00");
    g.fillStyle=aura;g.fillRect(-w,-w,w*2,w*2);
    if(!reduced){
      const p=unit((t-.08)/.72);
      if(p>0&&p<1){
        g.save();g.globalAlpha=Math.sin(Math.PI*p)*.92;
        g.strokeStyle=ink;g.lineWidth=4*(1-p)+1;
        g.beginPath();g.ellipse(0,0,w*(.50+.44*p),h*(.49+.49*p),0,0,Math.PI*2);g.stroke();
        for(let i=0;i<20;i++){
          const a=i*2.39996,ray=1+(i%4)*.09,d=.51+.41*p*ray;
          const sx=Math.cos(a)*w*d,sy=Math.sin(a)*h*d;
          g.strokeStyle=i%3?"#fff2bd":ink;g.lineWidth=i%4===0?4:2;
          g.beginPath();g.moveTo(sx,sy);g.lineTo(sx+Math.cos(a)*(9+14*(1-p)),sy+Math.sin(a)*(9+14*(1-p)));g.stroke();
        }
        g.restore();
      }
    }
    g.scale(lift,lift);g.save();g.scale(w/200,h/150);
    g.shadowColor=ink;g.shadowBlur=14;g.strokeStyle="#ffdf8c";g.lineWidth=3;g.stroke(outline);
    g.shadowBlur=0;g.clip(outline);
    g.drawImage(im,(x-w/2)*im.naturalWidth/1080,(y-h/2)*im.naturalHeight/1920,
      w*im.naturalWidth/1080,h*im.naturalHeight/1920,-100,-75,200,150);
    if(!reduced&&t<.58){
      const sweep=-180+unit((t-.10)/.48)*365,shine=g.createLinearGradient(sweep-32,0,sweep+32,-12);
      shine.addColorStop(0,"#fff0b700");shine.addColorStop(.5,"#fff5ca9c");shine.addColorStop(1,"#fff0b700");
      g.fillStyle=shine;g.fillRect(-100,-75,200,150);
    }
    g.restore();
    g.textAlign="center";g.textBaseline="middle";g.fillStyle="#fff1c6";g.shadowColor="#291407";g.shadowBlur=5;
    g.font='bold 39px Georgia,"PMingLiU",serif';g.fillText(name,0,1);
    g.font='bold 52px Georgia,"PMingLiU",serif';g.fillText(turns+" 轉",0,54);
    g.restore();
  }
  const awardCurve=[[.7,0],[1.09,162.56],[2.09,515.26],[3.15,967.34],[6.1,2208.69],[9.09,3478.71],[9.15,3500],[10.10,3672.37],[17.09,4940.66],[17.4,5000],[18.11,5121.07],[21.08,5670.53],[22.09,5877.53],[24.09,7124.85],[25.08,11290.39],[26.09,20000]];
  const awardScales=[1,1.13,1.26],awardPeaks=[1.045,1.24,1.40];
  function easedPhase(value){
    const t=Math.max(0,Math.min(1,value));
    return t*t*(3-2*t);
  }
  // Time zero is the title change and musical downbeat. The old face folds
  // into the same small silhouette from which the next engraving opens.
  function awardPlaquePose(tier,age,untilUpgrade=Infinity,reduced=false){
    const rest=awardScales[tier-1],peak=awardPeaks[tier-1],fold=.60;
    if(reduced)return {scale:rest,opacity:1,glint:0};
    if(untilUpgrade<.30){
      const foldIn=easedPhase((.30-untilUpgrade)/.275);
      return {scale:rest+(fold-rest)*foldIn,opacity:1-.68*foldIn,glint:0};
    }
    if(age>=.62)return {scale:rest,opacity:1,glint:0};
    const opening=tier===1?.88:fold;
    const rise=easedPhase(age/.26);
    let scale=opening+(peak-opening)*rise;
    if(age>=.26){
      const recoil=rest*.982;
      scale=age<.43?peak+(recoil-peak)*easedPhase((age-.26)/.17)
        :recoil+(rest-recoil)*easedPhase((age-.43)/.19);
    }
    const glint=easedPhase(age/.26)*(1-easedPhase((age-.26)/.26));
    return {scale,opacity:.32+.68*easedPhase(age/.16),glint};
  }
  const receiptCurve=[[.35,0],[.61,49.97],[1.08,196.8],[1.63,474.83],[2.58,1250.07],[3.09,1718.16],[3.55,2100]];
  function readCurve(keys,t){
    for(let i=1;i<keys.length;i++){
      const [end,v]=keys[i],[start,u]=keys[i-1];
      if(t<=end)return u+(v-u)*Math.max(0,(t-start)/(end-start));
    }
    return keys.at(-1)[1];
  }
  return {cabinet,controls,deskKey,drawSpinKey,drawRouteLock,awardCurve,awardPlaquePose,receiptCurve,readCurve};
})();
