"use strict";

const ExpressWild=(()=>{
  // Art space is one reel. The caller fits it to that reel and clears between frames.
  const timing=Object.freeze({hit:.50,open:.98,rows:Object.freeze([1.28,1.52,1.76]),lock:2.05,end:2.70,speed:1.65});
  const fullCircle=Math.PI*2;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ease=n=>{const p=clamp(n);return p*p*(3-2*p);};
  const phase=(t,a,b)=>ease((t-a)/(b-a));
  const bright="#ffe3a0",brass="#a77c41",teal="#84e8d1";
  const rowY=[109,330,551];

  function gradient(g,x,y,x2,y2,stops){
    const v=g.createLinearGradient(x,y,x2,y2);
    for(const [at,color] of stops)v.addColorStop(at,color);
    return v;
  }
  function glow(g,x,y,r,color,amount){
    if(amount<=0)return;
    g.save();g.translate(x,y);g.globalAlpha*=Math.min(1,amount);
    const v=g.createRadialGradient(0,0,0,0,0,r);
    v.addColorStop(0,color);v.addColorStop(.27,color+"89");v.addColorStop(1,color+"00");
    g.fillStyle=v;g.fillRect(-r,-r,r*2,r*2);g.restore();
  }
  function ellipse(g,x,y,rx,ry,fill){
    g.fillStyle=fill;g.beginPath();g.ellipse(x,y,rx,ry,0,0,fullCircle);g.fill();
  }
  function star(g,x,y,r,color){
    g.save();g.translate(x,y);g.fillStyle=color;
    g.beginPath();g.moveTo(0,-r);g.quadraticCurveTo(1,-1,r*.68,0);
    g.quadraticCurveTo(1,1,0,r);g.quadraticCurveTo(-1,1,-r*.68,0);
    g.quadraticCurveTo(-1,-1,0,-r);g.fill();g.restore();
  }
  function metalwork(g,t){
    const shine=phase(t,.04,.47)*(1-phase(t,.6,.9));
    g.fillStyle=gradient(g,0,0,190,600,[[0,"#223e42"],[.29,"#11282c"],[.57,"#152b2b"],[1,"#0b2027"]]);
    g.fillRect(0,0,200,660);
    g.strokeStyle="#586452";g.lineWidth=.65;
    for(const y of [27,45,615,633]){
      g.beginPath();g.moveTo(11,y);g.lineTo(29,y);g.lineTo(42,y+(y<330?6:-6));
      g.lineTo(158,y+(y<330?6:-6));g.lineTo(171,y);g.lineTo(189,y);g.stroke();
    }
    const metal=gradient(g,0,0,200,0,[[0,"#5b351a"],[.021,"#fae1a0"],[.04,"#77542c"],[.10,"#ac8248"],[.50,bright],[.90,"#a27b40"],[.96,"#81522b"],[.979,"#f1d492"],[1,"#4e301c"]]);
    g.lineWidth=3.4;g.strokeStyle=metal;g.strokeRect(2,2,196,656);
    g.lineWidth=1;g.strokeRect(6,6,188,648);
    const trimByY=gradient(g,0,10,0,650,[[0,bright],[.04,"#926733"],[.36,"#b58949"],[.56,"#e7c482"],[.94,"#956f38"],[1,bright]]);
    g.strokeStyle=trimByY;
    for(const side of [-1,1]){
      g.save();
      if(side<0){g.translate(200,0);g.scale(-1,1);}
      g.beginPath();g.moveTo(8,88);g.lineTo(13,72);g.lineTo(13,35);g.quadraticCurveTo(15,14,42,12);
      g.lineTo(71,12);g.moveTo(8,572);g.lineTo(13,588);g.lineTo(13,625);g.quadraticCurveTo(15,646,42,648);g.lineTo(71,648);g.stroke();
      for(const y of [18,642]){
        ellipse(g,19,y,3.5,3.5,"#56381f");
        ellipse(g,18.5,y-1,2.1,2.1,"#eac786");
      }
      g.restore();
    }
    if(shine>0)for(const x of [8,192]){
      const y=585-(1-Math.cos(Math.min(1,t/.50)*Math.PI))*.5*516;
      g.fillStyle=gradient(g,x,y-64,x,y+68,[[0,"#fff2b100"],[.5,"#ffe896"],[1,"#ffd26b00"]]);
      g.fillRect(x-1,y-64,2,132);glow(g,x,y,13,bright,shine);
    }
  }
  // The flap edge follows the decorated leather seam in the actual bag sprite.
  const flap=new Path2D("M10 153 L22 82 Q29 42 62 42 L85 44 Q126 16 177 43 L245 43 Q272 43 273 81 L263 99 L249 104 Q239 141 209 150 Q162 169 101 156 L77 153 L69 128 L57 128 L44 161 L24 173 Z");
  const body=new Path2D("M3 176 L42 159 L63 112 L73 130 L76 151 Q153 176 213 149 Q244 142 253 111 L272 86 L293 119 L300 270 L1 270 Z");
  function sprite(g,im,col,row,x,y,w,h){
    if(!im?.naturalWidth)return;
    const tile=im.naturalWidth/3,th=im.naturalHeight/3;
    g.drawImage(im,col*tile,row*th,tile,th,x,y,w,h);
  }
  function satchel(g,im,t,still){
    const lift=phase(t,.06,.32)*(1-phase(t,.32,.50));
    const shock=still?0:Math.sin(clamp((t-.5)/.24)*Math.PI*2)*(1-clamp((t-.5)/.24));
    const open=phase(t,.98,1.18),away=phase(t,1.23,1.68);
    if(away>=1)return;
    g.save();g.globalAlpha*=1-away;
    g.translate(100,318-57*lift+9*shock+66*away);g.rotate(still?0:-.09*lift+.028*shock);
    const scale=(.68+.075*phase(t,.30,.50)-.22*away);
    g.scale(scale*(1+.043*shock),scale*(1-.065*shock));g.translate(-150,-145);
    if(open<.001){
      sprite(g,im,2,1,0,0,300,300);
    }else{
      g.save();g.clip(body);sprite(g,im,2,1,0,0,300,300);g.restore();
      // The two folded side gussets tether the back of the raised flap to the pouch.
      for(const side of [-1,1]){
        const x=150+side*96;
        g.fillStyle=gradient(g,x,82,x,160,[[0,"#532a18"],[.56,"#ac7134"],[1,"#4f2919"]]);
        g.beginPath();g.moveTo(x-side*11,148);g.lineTo(x+side*9,146-54*open);
        g.lineTo(x+side*17,134-22*open);g.lineTo(x+side*4,158);g.closePath();g.fill();
      }
      ellipse(g,151,148,100,6+11*open,"#c18b42");
      ellipse(g,151,147,96,5+10*open,"#4d321f");
      ellipse(g,151,149,74,2+5*open,"#eca94f");
      g.save();g.translate(0,145-55*open);g.scale(1,1-.48*open);g.translate(0,-145);g.clip(flap);
      sprite(g,im,2,1,0,0,300,300);g.restore();
      glow(g,147,138,67,bright,open*.80);
    }
    g.restore();
  }
  function departureLight(g,t,still){
    // Letterpress postmark behind the bag, followed by a narrow shaft of warm light.
    const seal=1-phase(t,1.02,1.56);
    if(seal>0){
      g.save();g.translate(100,315);g.globalAlpha*=seal*(.27+.23*phase(t,.22,.5));
      g.strokeStyle=brass;g.lineWidth=1.2;
      for(const r of [90,95]){g.beginPath();g.arc(0,0,r,.14,Math.PI-.14);g.moveTo(-r,0);g.arc(0,0,r,Math.PI+.14,fullCircle-.14);g.stroke();}
      for(let i=0;i<26;i++){const a=i*fullCircle/26;g.beginPath();g.moveTo(88*Math.cos(a),88*Math.sin(a));g.lineTo(83*Math.cos(a),83*Math.sin(a));g.stroke();}
      g.restore();
    }
    if(still)return;
    const light=phase(t,.90,1.12)*(1-phase(t,1.47,1.96));
    if(!light)return;
    g.save();g.globalCompositeOperation="screen";g.globalAlpha*=light;
    const origin=323,reach=272*phase(t,.91,1.25);
    const shaft=gradient(g,0,origin,0,origin-reach,[[0,"#ffe29bc9"],[.22,"#ffcb736c"],[.75,"#e6d59021"],[1,"#ffb66200"]]);
    for(let i=-3;i<=3;i++){
      const base=100+i*4,dest=100+i*40+8*Math.sin(t*5+i),height=origin-reach+Math.abs(i)*16;
      g.fillStyle=shaft;g.beginPath();g.moveTo(base-2,origin);g.lineTo(dest-13,height);
      g.lineTo(dest+13,height);g.lineTo(base+2,origin);g.fill();
    }
    for(let i=0;i<15;i++){
      const distance=((t-.92)*.82+i*.137)%1;
      const drift=Math.sin(i*2.4+distance*5);
      const x=100+(19+73*distance)*drift,y=origin-reach*distance;
      star(g,x,y,(2+i%3)*Math.sin(distance*Math.PI),i%3?bright:teal);
    }
    g.restore();
  }
  function badge(g,x,y){
    g.save();g.translate(x,y);g.fillStyle="#122527";
    g.strokeStyle="#e9bc6a";g.lineWidth=1.4;g.beginPath();g.roundRect(-34,-10.5,68,21,3);g.fill();g.stroke();
    g.fillStyle="#ffe5a4";g.textAlign="center";g.textBaseline="middle";g.font="bold 17px Georgia,serif";g.fillText("WILD",0,1);g.restore();
  }
  function cartouche(g,t){
    const alpha=1-phase(t,.74,1.03);if(!alpha)return;
    g.save();g.globalAlpha*=alpha;
    for(const [y,scale] of [[176,1],[444,-1]]){
      g.save();g.translate(100,y);g.scale(1,scale);g.strokeStyle=brass;g.lineWidth=1.2;
      for(const dir of [-1,1]){
        g.beginPath();g.moveTo(dir*6,-2);g.quadraticCurveTo(dir*27,-23,dir*57,-12);
        g.quadraticCurveTo(dir*34,-14,dir*17,-3);g.stroke();
        g.beginPath();g.moveTo(dir*60,-12);g.lineTo(dir*70,-9);g.stroke();
      }
      star(g,0,-6,9,bright);g.restore();
    }
    g.textAlign="center";g.textBaseline="middle";g.fillStyle="#f8dba0";g.font='bold 22px "PMingLiU",serif';
    g.fillText("特快郵袋",100,482);g.restore();
  }
  function shower(g,x,y,age,life,color,spread,count){
    if(age<0||age>=life)return;
    const p=age/life,out=1-(1-p)**2;
    g.save();g.globalAlpha*=(1-p)**1.6;g.lineCap="round";
    for(let i=0;i<count;i++){
      const a=i*2.39996+.3,reach=spread*(.52+((i*3)%7)/12);
      const dx=Math.cos(a),dy=Math.sin(a);
      const sx=x+dx*(9+out*reach),sy=y+dy*(8+out*reach*.83)+p*p*15;
      g.strokeStyle=i%3?color:"#fff2c0";g.lineWidth=i%3?1.2:2.2;
      g.beginPath();g.moveTo(sx,sy);g.lineTo(sx-dx*8*(1-p),sy-dy*6*(1-p));g.stroke();
      if(i%5===0)star(g,sx,sy,3.7*(1-p),bright);
    }
    g.restore();
  }
  function contact(g,t,still){
    const dt=t-.50,p=clamp(dt/.43);
    if(!still&&dt>=0&&p<1){
      g.save();g.globalAlpha*=(1-p)*.82;g.strokeStyle=bright;g.lineWidth=3*(1-p)+.5;
      g.beginPath();g.ellipse(100,394,25+96*p,4+19*p,0,0,fullCircle);g.stroke();g.restore();
      shower(g,100,395,dt,.45,bright,88,25);
      for(const dir of [-1,1]){
        const y=394+dir*226*(1-(1-p)**2);
        for(const x of [7,193]){glow(g,x,y,24,bright,(1-p)*.95);star(g,x,y,8*(1-p),bright);}
      }
    }
    const release=clamp((t-.74)/.24)*(1-phase(t,.98,1.32));
    if(release>0){
      glow(g,100,321,48,bright,.68*release);star(g,100,321,10*release,"#fff4cd");
    }
    if(!still)shower(g,100,321,t-.98,.54,"#ffc475",95,35);
  }
  function bird(g,im,t,row,still){
    const land=timing.rows[row],start=land-.34,p=phase(t,start,land);
    if(still?t<land:t<start)return;
    const flight=still?1:p,direction=row===1?-1:1,arc=Math.sin(flight*Math.PI);
    const endY=rowY[row],x=100-direction*45*arc,y=315+(endY-315)*flight-26*arc;
    const age=t-land,pop=still?0:Math.sin(clamp(age/.22)*Math.PI)*(1-clamp(age/.22));
    if(!still&&flight>0&&flight<1){
      g.save();g.globalAlpha*=.7*arc;g.lineWidth=2;g.strokeStyle=row===1?teal:bright;
      g.beginPath();g.moveTo(100,315);g.quadraticCurveTo(100-direction*58,305,x,y);g.stroke();g.restore();
    }
    glow(g,x,y,91,row===1?teal:bright,flight*.19+Math.max(0,pop)*.49);
    g.save();g.translate(x,y);g.rotate(still?0:direction*.42*arc);
    const span=(50+130*flight)*(1+.11*pop);
    g.globalAlpha*=still?1:Math.min(1,p*4);
    sprite(g,im,0,2,-span/2,-span/2,span,span);g.restore();
    if(age>=0){
      const alpha=still?1:clamp(age/.085);
      g.save();g.globalAlpha*=alpha;badge(g,100,endY+86);g.restore();
      if(!still)shower(g,102,endY+10,age,.38,row===1?teal:bright,81,17);
    }
  }
  function draw(g,im,seconds,reduced=false){
    const real=Math.max(0,seconds);
    if(real>=2.60)return;
    const stage=reduced?(real<.5?0:real<.98?.65:real<1.28?1.14:real<1.52?1.28:real<1.76?1.52:real<2.05?1.76:2.05):real;
    const fade=reduced?(real<2.48?1:0):1-phase(real,2.12,2.60);
    if(!fade)return;
    g.save();g.beginPath();g.rect(0,0,200,660);g.clip();g.globalAlpha*=fade;
    metalwork(g,stage);
    const split=phase(stage,.99,1.38);
    if(split){
      g.save();g.globalAlpha*=split;
      for(const y of [219,441]){
        g.strokeStyle="#997a4b";g.lineWidth=1;g.beginPath();g.moveTo(6,y);g.lineTo(194,y);g.stroke();
      }
      g.restore();
    }
    departureLight(g,stage,reduced);cartouche(g,stage);satchel(g,im,stage,reduced);contact(g,stage,reduced);
    for(let i=0;i<3;i++)bird(g,im,stage,i,reduced);
    if(stage>=timing.lock){
      const p=clamp((stage-timing.lock)/.34);
      g.save();g.globalAlpha*=(1-p)*.74;g.strokeStyle=bright;g.lineWidth=3.2;
      g.strokeRect(5,5,190,650);g.restore();
      if(!reduced)for(const [x,y] of [[12,15],[188,645]])shower(g,x,y,stage-timing.lock,.36,bright,53,14);
    }
    g.restore();
  }
  function drawWaiting(g,im,reduced=false){draw(g,im,0,reduced);}
  return {timing,drawWaiting,draw};
})();
