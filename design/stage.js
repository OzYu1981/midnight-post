"use strict";
const artFiles={desk:"sorting-desk.webp",console:"dispatch-console.webp",table:"night-dispatch-table.webp",insignia:"midnight-post-insignia.webp",choice:"sorting-circle.webp",selector:"route-selector.webp",counter:"dispatch-counter.webp",plaque:"award-plaque.webp",treasures:"postal-treasures.webp",receipt:"last-receipt.webp",symbols:"../mail-symbols.webp",performers:"mail-performers.webp"};
const reducedAwardMotion=matchMedia("(prefers-reduced-motion: reduce)");
const art={};
const artReady=Promise.all([...HallWindow.assets,DispatchDesk.asset].map(im=>im.decode()).concat(Object.entries(artFiles).map(([key,file])=>new Promise((resolve,reject)=>{
  const img=new Image();img.onload=()=>{art[key]=img;resolve();};img.onerror=()=>reject(new Error(file));img.src=file;
}))));
const symbolIds=["key","seal","ink","blade","bell","bag","W","S","F"];
const boards={
  main:[["key","Q","bell"],["A","ink","9"],["K","bag","J"],["10","seal","W"],["S","J","Q"]],
  two:[["Q","bell","S"],["J","K","K"],["W","K","A"],["J","A","bag"],["Q","J","S"]],
  anticipate:[["Q","bell","S"],["J","K","K"],["W","S","A"],["J","A","bag"],["Q","J","ink"]],
  choice:[["S","K","bell"],["A","ink","9"],["bag","Q","S"],["10","blade","J"],["key","S","seal"]],
  ways:[["Q","A","bell"],["A","ink","W"],["bag","A","J"],["K","seal","9"],["blade","10","Q"]],
  rush:[["A","K","bell"],["A","W","seal"],["A","K","key"],["J","9","ink"],["bag","10","ink"]],
  archive:[["key","seal","bell"],["blade","ink","bag"],["W","seal","ink"],["bag","blade","key"],["ink","bell","seal"]],
  stack:[["A","Q","bell"],["W","W","W"],["A","K","J"],["9","bag","ink"],["10","seal","ink"]],
  travel:[["A","K","bell"],["seal","Q","10"],["bag","9","key"],["J","W","ink"],["bag","10","ink"]],
  ticket:[["ink","K","bell"],["A","Q","seal"],["9","F","key"],["J","9","ink"],["bag","10","ink"]]
};
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const fmt=n=>Math.round(n).toLocaleString("en-US");
function beatIndex(shot,time){return shot.beats.findLastIndex(b=>b.at<=time);}
const {awardCurve,receiptCurve,readCurve}=PostalStage;
const awardReveals=shots.find(s=>s.id==="big").beats
  .filter(b=>["big","mega","super"].includes(b.pose)).map(b=>b.at);
const fountainStarts=awardReveals.map(t=>t-awardReveals[0]);
let crestReflection;
function awardReflection(){
  if(crestReflection)return crestReflection;
  const sheet=document.createElement("canvas"),w=sheet.width=720,h=sheet.height=480;
  const brush=sheet.getContext("2d");
  const shine=brush.createLinearGradient(0,95,720,385);
  for(const [stop,color] of [[.15,"#ffdf9400"],[.24,"#ffdf943e"],[.36,"#ffdf9400"],[.69,"#fff0b500"],[.81,"#fff0b54a"],[.90,"#fff0b500"]])shine.addColorStop(stop,color);
  brush.fillStyle=shine;brush.fillRect(0,0,w,h);
  brush.save();brush.translate(w*.5,h*.21);brush.scale(w*.28,h*.44);
  const crest=brush.createRadialGradient(0,0,0,0,0,1);
  crest.addColorStop(0,"#fff0b279");crest.addColorStop(1,"#fff0b200");
  brush.fillStyle=crest;brush.fillRect(-1,-1,2,2);brush.restore();
  brush.globalCompositeOperation="destination-in";brush.drawImage(art.plaque,0,0,w,h);
  crestReflection=sheet;
  return sheet;
}
function drawStage(canvas,shot,time){
  const g=canvas.getContext("2d"),id=shot.id,beat=shot.beats[beatIndex(shot,time)],pose=beat.pose,age=time-beat.at;
  const free=["archive","travel","rush","ticket","receipt"].includes(id);
  let roleBeat=/^way\d|stackwin/.test(pose)?"way":/^double/.test(pose)?"double":
    ({roll:"send",fly:"send",sum:"total",factor:"total",refund:"refund",waiting:"chase",brake:"chase",
      big:"prize",mega:"prize",super:"prize",qualified:"total"})[pose]||"idle";
  let roleAge=age;
  if(id==="spin"&&pose.startsWith("land")){
    roleAge=time-shot.beats.find(b=>b.pose==="roll").at;
    roleBeat=roleAge<1.38?"send":"idle";
  }else if(pose==="brake"){
    roleAge=time-shot.beats.find(b=>b.pose==="waiting").at;
  }else if(id==="stack"&&time>=expressStart+express.open&&time<expressStart+express.lock){
    roleBeat="send";roleAge=time-expressStart-express.open;
  }
  const roleStrength=pose==="super"?3:["mega","factor","qualified"].includes(pose)?2:1;
  const gold="#e4bc73",ivory="#fff0c5";
  g.setTransform(canvas.width/1080,0,0,canvas.height/1920,0,0);
  const text=(str,x,y,size,color=ivory,align="center",family="serif",weight=700,max=1000)=>{
    g.fillStyle=color;g.textAlign=align;g.textBaseline="middle";g.font=weight+" "+size+"px "+(family==="serif"?'"PMingLiU",Georgia,serif':'"Microsoft JhengHei",sans-serif');g.fillText(str,x,y,max);
  };
  function grad(y,h,colors){const v=g.createLinearGradient(0,y,0,y+h);colors.forEach((c,i)=>v.addColorStop(i/(colors.length-1),c));return v;}
  function box(x,y,w,h,fill,stroke,r=0,lw=3){
    g.beginPath();g.roundRect(x,y,w,h,r);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke();}
  }
  function ring(x,y,r,fill,edge,width=4){g.beginPath();g.arc(x,y,r,0,Math.PI*2);if(fill){g.fillStyle=fill;g.fill();}if(edge){g.lineWidth=width;g.strokeStyle=edge;g.stroke();}}
  function line(x,y,x2,y2,color,width=3){g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.strokeStyle=color;g.lineWidth=width;g.stroke();}
  function wayNumber(n,x,y){
    const w=Math.max(47,18+String(n).length*17);
    box(x-w/2,y-18,w,36,grad(y-18,36,["#365253","#172a2c"]),grad(y-18,36,["#ffe1a2","#947248","#dbb978"]),10,2);
    text(String(n),x,y+1,26,"#ffebba","center","serif");
  }
  function photo(img,x,y,w,h,fx=.5,fy=.5){
    if(!img)return;
    const scale=Math.max(w/img.width,h/img.height),sw=w/scale,sh=h/scale;
    g.drawImage(img,(img.width-sw)*fx,(img.height-sh)*fy,sw,sh,x,y,w,h);
  }
  function plaque(x,y,w,h,a,b){box(x,y,w,h,grad(y,h,[a,b]),"#624727",16,7);box(x+6,y+6,w-12,h-12,null,gold,12,2);}
  function seal(x,y,r,word,fill="#753c37",size=r*.67){
    ring(x,y+8,r+7,"#101b1e9c");ring(x,y,r,fill,gold,7);ring(x,y,r*.89,null,"#f5d197",2);
    ring(x,y,r*.79,null,"#f5d19755",3);text(word,x,y+2,size,ivory);
  }
  function sparkle(x,y,r,a){g.save();g.globalAlpha=clamp(a);g.fillStyle="#ffedaf";g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x+2,y-2,x+r*.65,y);g.quadraticCurveTo(x+2,y+2,x,y+r);g.quadraticCurveTo(x-2,y+2,x-r*.65,y);g.quadraticCurveTo(x-2,y-2,x,y-r);g.fill();g.restore();}
  function sprite(s,x,y,w,h){
    const n=symbolIds.indexOf(s);
    if(n>=0&&art.symbols){const im=art.symbols,sw=im.width/3,sh=im.height/3;
      g.save();g.globalCompositeOperation="lighten";g.drawImage(im,n%3*sw,Math.floor(n/3)*sh,sw,sh,x,y,w,h);g.restore();
    }else{text(s,x+w/2,y+h*.54,h*.70,{A:"#f2c295",K:"#e7cc85",Q:"#cdb4ea",J:"#a8c5f2","10":"#b1d2b7","9":"#a3c6d7"}[s]||ivory);}
  }
  function cabinet(){
    PostalStage.cabinet(g,art.desk,free,art.console,art.table);
    g.save();
    if(free){
      g.beginPath();g.rect(0,1796,1080,124);g.clip();
      const scale=124/(494*.32);g.translate(0,1796-494*.68*scale);g.scale(1,scale);
    }else g.translate(0,1426);
    DispatchDesk.draw(g,art.table,time,roleBeat,roleAge,roleStrength,reducedAwardMotion.matches);g.restore();
  }
  function upper(){
    const route=free?(id==="archive"||id==="travel"?id:"rush"):"";
    HallWindow.draw(g,art.desk,time,roleBeat,roleAge,roleStrength,reducedAwardMotion.matches,route);
    const tint={archive:"#ce842321",travel:"#5348aa2a",rush:"#c64b3f25",ticket:"#c64b3f25"}[id];if(tint)box(0,0,1080,540,tint);
    g.save();g.shadowColor="#09131b";g.shadowBlur=15;
    if(free){
      text(({archive:"COLLECTOR'S MAIL",travel:"SWALLOW EXPRESS"}[id]||"MIDNIGHT PRIORITY"),90,394,19,gold,"left","sans");
      text(({archive:"典藏專送",travel:"逆風投遞"}[id]||"午夜急件"),87,457,65,ivory,"left");
    }else{
      g.shadowBlur=3;g.shadowOffsetY=3;g.drawImage(art.insignia,73,316,421,211);
    }
    g.restore();
    if(id==="rush"&&["factor","next"].includes(pose))seal(887,410,77,pose==="factor"?"×5":"×10","#903c35",60);
  }
  const paths=id==="rush"?[[0,0,0],[0,1,0],[1,1,1]]:[[1,0,1],[1,2,1]];
  const activeWay=/^(?:way|double)(\d+)$/.exec(pose)?.[1];
  function lit(c,r){
    if(["way1","way2","way3","double2","double3"].includes(pose))return paths[Number(pose.slice(-1))-1]?.[c]===r;
    if(["factor","subtotal","sum"].includes(pose))return paths.some(p=>p[c]===r);
    if(id==="two"&&["first","second","refund","returned"].includes(pose))return r===2&&(c===0||(pose!=="first"&&c===4));
    if(id==="choice"&&["third","qualified"].includes(pose))return boards.choice[c][r]==="S";
    if(id==="anticipate")return boards.anticipate[c][r]==="S"||(["waiting","brake"].includes(pose)&&c===4);
    if(id==="stack"&&pose==="stackwin")return r===0&&c<3;
    if(pose==="origin")return c===3&&r===1;
    if(pose==="landed")return c===2&&r===1;
    if(["ticket","flyticket"].includes(pose))return c===2&&r===1;
    return null;
  }
  function board(){
    const grid=boards[id]||boards.main;const x=52,y=661,cw=195.2,ch=213.5;
    box(40,650,1000,664,"#2e242a","#9d7448",6,3);
    for(let c=0;c<5;c++){
      const chasing=id==="anticipate"&&c===4&&["waiting","brake"].includes(pose);
      const rolling=pose==="roll"||chasing||(id==="spin"&&pose.startsWith("land")&&c>=Number(pose.slice(4)));
      const rebound=id==="spin"&&pose==="land"+(c+1)?Math.sin(clamp(age/.12)*Math.PI)*12:0;
      const xx=x+c*cw;g.save();g.beginPath();g.rect(xx,y,cw-3,ch*3);g.clip();
      const travel=chasing?1650*(1-Math.exp(-time/.95))+time*94:time*1180;
      const shift=rolling?(travel+c*30)%ch:rebound;
      for(let j=rolling?-1:0;j<3;j++){
        const r=(j+3)%3,yy=y+j*ch+shift;
        let sym=grid[c][r];if(rolling)sym=[...symbolIds,"A","K","Q","J"][(c*5+j+21+Math.floor(travel/ch))%13];
        if(id==="travel"&&r===1&&["fly","landed"].includes(pose)){if(c===3)sym="J";if(c===2&&pose==="landed")sym="W";}
        const hl=lit(c,r);const face=(c+r)%2?"#283c43":"#2f4141";
        box(xx+2,yy+2,cw-6,ch-5,grad(yy,ch,[free?"#514244":face,"#172932"]),hl?ivory:"#a3856288",6,hl?6:2);
        sprite(sym,xx+12,yy+14,cw-27,ch-29);
        if(["S","F","W"].includes(sym)){
          const tag={S:"密 函",F:"+1 轉",W:"WILD"}[sym];box(xx+40,yy+ch-44,cw-84,35,"#142427d9",gold,5,1);
          text(tag,xx+cw/2-1,yy+ch-26,24);
        }
        if(hl===false)box(xx+2,yy+2,cw-6,ch-5,"#07131dcc");
        if(hl===true){box(xx+6,yy+6,cw-14,ch-13,null,"#f7c363",6,4);
          if(activeWay)wayNumber(activeWay,xx+35,yy+29);
          if(pose.startsWith("double")&&sym==="W")seal(xx+cw-40,yy+ch-43,32,"×2","#984831",26);}
      }
      g.restore();
    }
    if(id==="stack"&&time>=expressStart&&time<expressStart+express.end){
      for(let c=0;c<5;c++)if(c!==1)box(x+c*cw,y,cw-3,ch*3,"rgba(0,0,0,.20)");
      g.save();g.translate(x+cw,y);g.scale((cw-3)/200,3*ch/660);
      ExpressWild.draw(g,art.performers,time-expressStart,reducedAwardMotion.matches);g.restore();
    }
    if(id==="travel"&&pose==="fly"){const p=clamp(age/.42);sprite("W",x+(3-p)*cw,y+ch-90*Math.sin(Math.PI*p),cw,ch);}
    if(id==="ticket"&&pose==="flyticket"){const p=clamp(age/.55);sprite("F",x+2*cw+30,y+ch+620*p-125*Math.sin(p*Math.PI),145,145);}
    if(id==="anticipate"&&["waiting","brake","nomail"].includes(pose)){
      g.save();g.translate(x,y);g.scale(5*cw/1000,3*ch/660);
      LetterChase.draw(g,[[0,2],[2,1]],clamp(time/3.66),{row:-1,finish:pose==="nomail"?clamp(age/.41):-1,reduced:reducedAwardMotion.matches});g.restore();
    }
  }
  const messages={rest:"夜班分信櫃",uncover:"夜班分信櫃",roll:"分信櫃轉動中",miss:"本轉未中獎",first:"已停出 1 封密函",second:"已停出 2 封密函",refund:"兩封密函　·　退回投注 100",returned:"投注 100　·　獲得 100　·　淨增減 0",third:"三封密函",qualified:"密函獎 200　·　獲得免費遊戲",way1:"A 連三軸　·　32 點",way2:"Wild 替代 A　·　基礎獎 32",way3:"Wild 替代 K　·　基礎獎 32",double2:"32 × 2 ＝ 64",double3:"32 × 2 ＝ 64",sum:"32 ＋ 64 ＝ 96",subtotal:"32 ＋ 64 ＋ 64 ＝ 160",factor:"整轉　160 × 5 ＝ 800",next:"下一轉倍率　×10",drop:"特快車進站",split:"整軸 Wild　·　本轉按基礎獎計算",stackwin:"A 連三軸　·　32 點",origin:"燕子鎖定第 4 軸",fly:"下一轉，向左投遞",landed:"抵達第 3 軸",arrive:"高獎符號進櫃",ticket:"收到加轉券",flyticket:"加轉券投遞中",added:"免費轉數 ＋1",last:"最後一次免費投遞",before:"本轉大獎　·　準備計數",settled:"停輪完成　·　開始計獎"};
  function freeTurnCounter(){
    const x=24,y=1328,w=1032,h=334;
    g.drawImage(art.counter,x,y,w,h);
    let count={archive:12,travel:8,rush:5,ticket:1,receipt:0}[id];
    let label="剩餘免費轉數",from=count;
    if(pose==="next"){from=5;count=4;}
    if(pose==="last")label="最後一轉";
    if(pose==="ticket"||pose==="flyticket"){label="加轉待登記";count=0;from=0;}
    if(pose==="added"){from=0;count=1;}
    if(id==="receipt")label="本輪結束";
    const cy=y+h*.55;
    g.save();g.shadowColor="#211409";g.shadowBlur=3;g.shadowOffsetY=2;
    text(label,x+w*.385,cy,49,grad(cy-26,52,["#fff0c5","#d7b478"]),"center","serif",700,w*.335);g.restore();
    const cx=x+w*.743,drumHeight=103;
    const progress=clamp(age/.31),turn=1-Math.pow(1-progress,3);
    const digit=(value,offset)=>text(String(value).padStart(2,"0"),cx,cy+offset,95,"#442d20","center","serif",700,184);
    g.save();g.beginPath();g.rect(cx-101,cy-drumHeight/2,202,drumHeight);g.clip();
    if(from!==count&&turn<1){
      digit(from,-turn*drumHeight);digit(count,(1-turn)*drumHeight);
    }else digit(count,0);
    g.restore();
  }
  function controls(){
    const my=free?1690:1326;
    let amount={sum:96,factor:800,next:800,refund:100,returned:100,qualified:200}[pose]||0;
    [["郵務點數","10,000"],["每次投遞","100"],[free?"本輪所得":"本次獲得",fmt(amount)]].forEach(([k,v],i)=>{
      const xx=207+i*333;text(k,xx,my+25,21,"#d6c6a3","center","sans");text(v,xx,my+66,40);if(i)line(40+i*333,my+17,40+i*333,my+83,"#9f8461",2);});
    if(free){freeTurnCounter();return;}
    const brakingAt=1.292,landingAt=1.476,landDuration=.088;
    const spinning=id==="spin"&&time>0&&time<landingAt+landDuration;
    for(const [kind,x] of Object.entries(PostalStage.controls)){
      g.save();g.translate(x,1541);const scale=kind==="menu"?.88:1.13;g.scale(scale,scale);
      if(spinning)g.globalAlpha*=.80;
      PostalStage.deskKey(g,kind);g.restore();
    }
    g.save();g.translate(540,1545);g.scale(.90,.90);
    if(spinning){
      const still=reducedAwardMotion.matches,release=clamp((time-landingAt)/landDuration);
      const brake=clamp((time-brakingAt)/.165),landTime=Math.min(time,landingAt);
      const movingAngle=10.4*Math.min(landTime,brakingAt)+5.2*Math.max(0,landTime-brakingAt);
      const home=Math.round(movingAngle/Math.PI)*Math.PI;
      const angle=movingAngle+(home-movingAngle)*(1-(1-release)**2);
      PostalStage.drawSpinKey(g,art.console,still?0:angle,still?.42:(1-release)*.96,
        still?0:clamp(1-time/.115),still?0:clamp(1-time/.21),still,time,brake,release);
    }else PostalStage.drawSpinKey(g,art.console,0,0,0,0);
    g.restore();
  }
  function base(){
    cabinet();upper();board();controls();
    const title=messages[pose]||beat.title;
    if(activeWay){
      g.font='700 42px "PMingLiU",Georgia,serif';const width=Math.min(840,g.measureText(title).width);
      wayNumber(activeWay,540-width/2-10,596);text(title,571,596,42,ivory,"center","serif",700,840);
    }else text(title,540,596,42,ivory,"center","serif",700,938);
  }
  function fullPhoto(){photo(art.choice,0,0,1080,1920);box(0,0,1080,1920,grad(0,1920,["#0c172218","#1b16270a","#25152472"]));}
  function choice(){
    const selected=pose==="chosen";
    g.save();
    photo(art.selector,0,0,1080,1920);
    const n=({tray:0,card1:1,card2:2,card3:3,choose:3,chosen:3})[pose]??0;
    // Coordinates follow the key, wing and clock castings in the illustrated dial.
    [[540,955,310,"典藏專送",12],[366,1218,246,"逆風投遞",8],[704,1218,246,"午夜急件",5]].forEach(([x,y,w,name,count],i)=>{
      const entering=pose==="card"+(i+1),on=i<n,dimmed=selected&&i!==1;
      g.save();g.translate(x,y);
      const tint=g.createRadialGradient(0,0,w*.12,0,0,w*.66);
      tint.addColorStop(0,on&&!dimmed?"#00000000":"#0b1419b8");tint.addColorStop(1,"#00000000");
      box(-w*.72,-w*.70,w*1.44,w*1.38,tint);
      if(on&&!(selected&&i===1)){
        g.globalAlpha=dimmed?.52:entering?.5+.5*clamp(age/.22):1;
        g.shadowColor="#211309";g.shadowOffsetY=3;g.shadowBlur=4;
        const ink=grad(-51,104,["#fff1c6","#efd6a6","#fff1ce"]);
        text(name,0,-25,39,ink,"center","serif",700,w*.80);
        text(count+" 轉",0,26,52,ink,"center","serif",700,w*.79);
        if(entering||selected&&i===1){
          const p=clamp(age/.34);
          sparkle(-w*.42+p*w*.82,-65,15,entering?Math.sin(p*Math.PI):.7);
          if(selected&&i===1)sparkle(w*.40,61,11,.8);
        }
      }
      g.restore();});
    g.restore();
    g.save();g.shadowColor="#101319";g.shadowBlur=12;g.shadowOffsetY=3;
    if(selected)PostalStage.drawRouteLock(g,art.selector,"travel","逆風投遞",8,age,reducedAwardMotion.matches);
    text(selected?"已選定逆風投遞":"選擇特殊投遞",540,705,64);g.restore();
    g.save();g.shadowColor="#180f0b";g.shadowBlur=6;g.shadowOffsetY=2;
    if(pose==="choose")text("自動選信　"+(30-Math.floor(age))+" 秒",540,1740,39);
    if(selected)text("8 次免費投遞　·　Wild 逐軸向左移",540,1740,39);
    g.restore();
  }
  function fullAward(){
    PrizeShower.drawVeil(g);
    const band={big:0,mega:1,super:2,holdbig:2}[pose];
    const tierAge=time-awardReveals[band],untilUpgrade=(awardReveals[band+1]??Infinity)-time;
    const reduced=reducedAwardMotion.matches;
    const amount=readCurve(awardCurve,time);
    PrizeShower.draw(g,art.treasures,time-awardReveals[0],band+1,amount/100,tierAge,
      pose==="holdbig"?age:-1,reduced,fountainStarts);
    const plaquePose=PostalStage.awardPlaquePose(band+1,tierAge,untilUpgrade,reduced);
    const top=PrizeShower.plaqueTop,w=1080*.66,h=w*2/3,pivot=top+h*.96;
    g.save();g.globalAlpha*=plaquePose.opacity;
    g.translate(540,pivot);g.scale(plaquePose.scale,plaquePose.scale);g.translate(-540,-pivot);
    g.drawImage(art.plaque,(1080-w)/2,top,w,h);
    g.save();g.translate(540,top+h*.66);g.scale(1,.33);
    const glow=g.createRadialGradient(0,0,0,0,0,328);
    glow.addColorStop(0,["#585bc8c9","#398859c9","#a03c37c9"][band]);glow.addColorStop(1,"#00000000");box(-328,-328,656,656,glow);g.restore();
    if(plaquePose.glint>0){
      g.save();g.globalAlpha*=plaquePose.glint;
      g.drawImage(awardReflection(),(1080-w)/2,top,w,h);g.restore();
    }
    g.shadowColor="#3a1e0f";g.shadowBlur=7;
    text(["BIG WIN","MEGA WIN","SUPER MEGA WIN"][band],540,top+h*.58,band===2?54:64);
    text(fmt(amount),540,top+h*.75,83,"#ffe081");g.restore();
  }
  function receipt(){
    if(pose==="flash"){box(0,0,1080,1920,"rgba(255,226,151,"+clamp(age/.35)*.95+")");return;}
    g.save();if(pose==="print"){g.globalAlpha=.35+.65*clamp(age/.30);g.translate(0,-95*(1-clamp(age/.48)));}
    photo(art.receipt,0,0,1080,1920);const y=480;
    text("夜 班 投 遞 回 執",540,y+176,58,"#633b2c");text("午夜急件　／　實玩 6 轉",540,y+287,38,"#594b3e");
    line(267,y+375,813,y+375,"#9b8059");text("總獎金",540,y+469,48,"#614235");
    text(fmt(readCurve(receiptCurve,time)),540,y+601,139,"#75432e");
    if(pose!=="print")seal(755,y+721,73,"已核","#893e32",42);
    g.restore();
    if(pose==="collect"){plaque(325,1525,430,128,"#81513b","#402b31");text("收取回執",540,1590,48);}
  }
  base();
  if(id==="opening"&&pose!=="rest"){
    g.save();if(pose==="doorpress")g.globalAlpha=1-clamp(age/.54);
    photo(art.choice,0,0,1080,1920);
    WingParticles.draw(g,time,reducedAwardMotion.matches);
    g.save();if(pose==="cover")g.globalAlpha*=clamp((age-.73)/.76);
    g.shadowColor="#180e0b";g.shadowOffsetY=4;g.shadowBlur=3;
    g.drawImage(art.insignia,258,960,555,278);g.restore();
    if(pose==="cover"){
      text("郵局準備中",540,1270,30);box(392,1311,296,9,"#132424",gold,4,2);
      box(392,1311,Math.max(1,296*clamp(age/1.95)),9,gold,null,4);
    }else{
      plaque(368,1249,344,88,"#783c30","#3c2124");text("進入遊戲",540,1293,42);
    }
    g.restore();
  }else if(pose==="seal"){
    const route=PostRules.routes[id],still=reducedAwardMotion.matches,timing=RouteReveal.timing;
    fullPhoto();RouteReveal.draw(g,id,age,still);
    g.save();g.shadowColor="#25170c";g.shadowBlur=4;
    g.globalAlpha=still?1:RouteReveal.progress(age,timing.title);
    text(route.name,540,1055,80);
    g.globalAlpha=still?1:RouteReveal.progress(age,timing.turns);
    text("免費投遞　"+route.count+" 轉",540,1150,42,gold);
    g.globalAlpha=still?1:RouteReveal.progress(age,timing.rule);
    text(route.effect,540,1234,37,ivory);g.restore();
  }
  if(id==="choice"&&!["third","qualified","sweep"].includes(pose))choice();
  if(pose==="sweep"||pose==="uncover"){const p=clamp(age/(pose==="sweep"?1.45:1.2));g.save();g.translate(1370-2250*p,250);g.rotate(.23);box(0,-650,1680,2850,"#eee0bd",gold,4,10);g.restore();}
  if(id==="big"&&["big","mega","super","holdbig"].includes(pose))fullAward();
  if(id==="receipt"&&pose!=="back")receipt();
  if(pose==="back"&&id==="receipt"){drawStage(canvas,shots[0],0);return;}
  g.strokeStyle="#a48455";g.lineWidth=5;g.strokeRect(4,4,1072,1912);
}
