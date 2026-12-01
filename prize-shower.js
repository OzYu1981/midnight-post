"use strict";
// Positions are in the cabinet's 1080 × 1920 design space. A time sample is
// sufficient to render a frame, including when scrubbing the storyboard.
const PrizeShower = (() => {
  const plaqueTop=600;
  const plaquePivot=1080*.66*2/3*.96;
  const plaqueY=(offset,scale)=>plaqueTop+plaquePivot+(offset-plaquePivot)*scale;
  // Put the veil behind the falling treasure and type. Both stages use these same ink densities.
  const veilStops=[[0,"#06101e9c"],[.30,"#08142199"],[.60,"#08152286"],[1,"#060e1baa"]];
  const veilCSS="linear-gradient(180deg,"+veilStops.map(([stop,color])=>color+" "+stop*100+"%").join(",")+")";
  function drawVeil(g){
    const gradient=g.createLinearGradient(0,0,0,1920);
    for(const [stop,color] of veilStops)gradient.addColorStop(stop,color);
    g.fillStyle=gradient;g.fillRect(0,0,1080,1920);
  }
  const clamp = value => Math.max(0, Math.min(1, value));
  const tau = Math.PI * 2;
  // Each award level adds nozzles. A coin already in flight keeps its trajectory.
  const jets = [
    {pairs:3, base:2, interval:.55, lift:850, size:43},
    {pairs:4, base:3, interval:.51, lift:1020, size:49},
    {pairs:6, base:3, interval:.48, lift:1160, size:54}
  ];
  const flights=Array.from({length:96},(_,i)=>{
    const seed=k=>{const n=Math.sin((i+1)*91.31+k*43.73)*43758.55;return n-Math.floor(n);};
    return {spread:seed(1),height:seed(2),weight:seed(3),shine:seed(4),twist:seed(5),edge:seed(6)};
  });

  function jewel(g, atlas, gem, x, y, size, angle, face, flash, opacity) {
    if (opacity <= 0) return;
    g.save();
    g.translate(x, y);
    g.globalAlpha = opacity;
    g.rotate(angle);
    const width = size * (gem ? .70 + .30 * face : .22 + .78 * face);
    const tile = atlas.height;
    g.drawImage(atlas, gem ? tile : 0, 0, tile, tile, -width/2, -size/2, width, size);
    if (flash > .04) {
      g.globalAlpha *= flash;
      g.translate(-width * .21, -size * (gem ? .21 : .32));
      const r = size * (gem ? .27 : .19);
      g.fillStyle = gem ? "#e4ffff" : "#fff6c4";
      g.beginPath();
      g.moveTo(0, -r); g.lineTo(r*.14, -r*.13); g.lineTo(r*.83, 0);
      g.lineTo(r*.13, r*.13); g.lineTo(0, r); g.lineTo(-r*.13, r*.13);
      g.lineTo(-r*.83, 0); g.lineTo(-r*.13, -r*.13); g.closePath(); g.fill();
    }
    g.restore();
  }

  function fountain(g,atlas,time,tier,growth,starts,motionRate){
    g.save();
    for(let layer=0;layer<tier;layer++){
      const jet=jets[layer],clock=time-starts[layer];
      if(clock<0)continue;
      const pairs=layer===tier-1?jet.base+(jet.pairs-jet.base)*growth:jet.pairs;
      for(let i=0;i<Math.ceil(pairs)*2;i++){
        const pair=Math.floor(i/2),side=i%2?1:-1,id=layer*16+i;
        const interval=jet.interval*(.94+.12*flights[id].shine);
        const delay=(pair+.34*(i%2))*interval/jet.pairs;
        const elapsed=clock-delay;
        const latest=Math.floor(elapsed/interval);
        // All flights exit the viewport within 2.9 s. Seeking never accumulates old particles.
        for(let n=Math.max(0,Math.ceil((elapsed-2.9)/interval));n<=latest;n++){
          const launch=starts[layer]+delay+n*interval,age=time-launch;
          // Sample the launch socket once in world space. Reconstructing it from
          // birth time keeps old coins on their paths when another plaque opens.
          let launchTier=tier;
          while(launchTier>1&&launch<starts[launchTier-1])launchTier--;
          const launchAge=(launch-starts[launchTier-1])*motionRate;
          const socket=PostalStage.awardPlaquePose(launchTier,launchAge,Infinity,false).scale;
          const f=flights[(n*31+id*11)%flights.length];
          const lift=jet.lift+155*f.height,gravity=1350+145*f.weight;
          const y=plaqueY(157,socket)-lift*age+.5*gravity*age*age;
          const spread=(f.spread-.29)*237;
          const x=540+side*((278+(f.edge-.5)*27)*socket+spread*age+17*Math.sin(age*3+f.twist*tau)*age);
          if(x< -55||x>1135||y>1980)continue;
          const size=(jet.size+f.weight*29)*(.75+.25*clamp(age/.22));
          const spin=age*(6+f.twist*3)+f.edge*tau;
          const alpha=clamp(pairs-pair)*(.80+.20*f.weight);
          const gem=layer>0&&(n+id)%13===4;
          if(age>.02&&age<.23&&!gem){
            g.beginPath();g.moveTo(x,y);g.lineTo(x-side*spread*.026,y+18*(1-age/.23));
            g.strokeStyle="rgba(255,204,117,"+(.48*alpha*(1-age/.23))+")";g.lineWidth=2.5;g.stroke();
          }
          jewel(g,atlas,gem,x,y,size,side*(f.twist-.5+age*(1+f.edge)),
            Math.abs(Math.cos(spin)),Math.max(0,Math.sin(spin+.6))**14,alpha);
        }
      }
    }
    g.restore();
  }

  // tier is 1..3. The printed stake multiple increases density within each tier.
  function draw(g, atlas, time, tier, multiple, tierAge, settledAge = -1, reduced = false, tierStarts, motionRate=1) {
    if (!atlas?.naturalWidth) return;
    const growth = tier === 1 ? clamp(multiple / 35) :
      tier === 2 ? clamp((multiple - 35) / 15) : clamp(Math.log1p(Math.max(0, multiple-50) / 50) / Math.log(4));
    if (!reduced) {
      fountain(g,atlas,time,tier,growth,tierStarts||[0,tier===2?time-tierAge:0,time-tierAge],motionRate);

      // A short upward fan punctuates the exact frame each tier is announced.
      const beat = tierAge / (1.05 + tier*.13);
      if (beat >= 0 && beat < 1) {
        // Two arcs peel off the crest, leaving the award lettering readable.
        const plaqueAge=tierAge*motionRate,impact=plaqueAge/(.49+tier*.085);
        if(impact<1){
          const ease=1-(1-impact)**2,ink=["","#ffe1a0","#a7f4de","#ffd49e"][tier];
          const scale=PostalStage.awardPlaquePose(tier,plaqueAge,Infinity,false).scale;
          g.save();g.translate(540,plaqueY(204,scale));g.scale(scale,.60*scale);
          g.globalAlpha=(1-impact)*.82;g.strokeStyle=ink;
          for(let j=0;j<tier;j++){
            const r=241+ease*(154+j*39),angle=.33+j*.07;
            g.lineWidth=2.6+2*(1-ease);
            for(const side of [0,Math.PI]){
              g.beginPath();g.arc(0,0,r,side-angle,side+angle);g.stroke();
            }
          }
          g.restore();
        }
        const releaseScale=PostalStage.awardPlaquePose(tier,0,Infinity,false).scale;
        for (let i=0; i<tier*3; i++) {
          const side = i%2?1:-1, spread = flights[i].spread;
          const x = 540 + side * (370*releaseScale - beat*(80 + spread*290));
          const y = plaqueY(252,releaseScale) - (445 + spread*240 + tier*66)*4*beat*(1-beat) + 200*beat;
          jewel(g, atlas, tier>1 && i%3===2, x,y, 42 + spread*39, side*(.3 + beat*3),
            Math.abs(Math.cos(i + beat*7)), Math.pow(1-beat, 3), clamp((1-beat)*4));
        }
      }
    }

    // Stationary treasure frames the total while the fountains continue behind it.
    if (reduced || settledAge >= 0) {
      const amount = reduced ? 1 : clamp(settledAge*2);
      for (let i=0; i<tier*2; i++) {
        const row = Math.floor(i/2), side = i%2?1:-1;
        jewel(g, atlas, row===1 || (row===2 && side>0),
          540+side*(438+row*20), plaqueTop+332-row*124, 67+row*8,
          side*(.3+row*.17), .92, .42, amount);
      }
    }
  }
  return {draw,plaqueTop,veilCSS,drawVeil};
})();
