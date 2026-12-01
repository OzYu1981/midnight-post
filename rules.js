"use strict";
const PostRules = (() => {
  const routes = {
    archive: {name:"典藏專送", code:"COLLECTOR'S MAIL", count:12, effect:"只留高獎符號", prop:"典藏"},
    travel: {name:"逆風投遞", code:"SWALLOW EXPRESS", count:8, effect:"Wild 逐軸向左移", prop:"飛遞"},
    rush: {name:"午夜急件", code:"MIDNIGHT PRIORITY", count:5, effect:"倍率每轉加 5", prop:"×5"}
  };
  const high = ["key","seal","ink","blade","bell","bag"];
  const low = ["A","K","Q","J","10","9"];
  const art = [...high,"W","S","F"];
  const names = ["黃銅鑰匙","紅蠟印璽","藍瓷墨水瓶","銀柄拆信刀","櫃檯手鈴","皮革郵袋","燕子郵差","紅蠟密函","加轉券"];
  const awards = {
    key:[25,80,400],seal:[25,80,350],ink:[15,60,300],blade:[15,60,280],bell:[12,50,250],bag:[12,50,200],
    A:[8,20,125],K:[8,20,125],Q:[6,15,100],J:[6,15,100],"10":[4,12,80],"9":[4,12,80],W:[80,200,1250]
  };
  const pick = list => list[Math.floor(Math.random()*list.length)];
  function draw(mode, previous, demonstration, turn) {
    const pool = mode==="archive" ? high : [...high,...low,...low];
    const grid = Array.from({length:5},()=>Array.from({length:3},()=>pick(pool)));
    for (const reel of grid) {
      if (Math.random() < (mode==="travel"?.22:.11)) reel[pick([0,1,2])]="W";
      if (Math.random() < (mode?.027:.145)) reel[pick([0,1,2])]=mode?"F":"S";
    }
    const stacks=[];
    if (!mode && Math.random()<.028) {
      const remaining=[0,1,2,3,4];
      const count=pick([1,1,1,2,2,3,4,5]);
      for (let i=0;i<count;i++) {
        const [column]=remaining.splice(Math.floor(Math.random()*remaining.length),1);
        stacks.push(column);grid[column].fill("W");
      }
    }
    if (demonstration && mode==="travel" && turn===1) grid[4][1]="W";
    if (demonstration && mode==="rush" && turn===3) grid[3][1]="F";
    if (mode==="travel") for(const [c,r] of previous) if(c>0) grid[c-1][r]="W";
    return {grid, stacks};
  }
  function locations(grid,id) {
    const cells=[];
    grid.forEach((col,c)=>col.forEach((symbol,r)=>{if(symbol===id)cells.push([c,r]);}));
    return cells;
  }
  function settle(grid,bet,stacks=[],multiplier=1) {
    let waysWin=0;
    const lit=new Set(), wildPaid=new Set(), symbols=[], winningWays=[];
    // Count a symbol's longest consecutive run. Natural and wild-assisted ways
    // have separate awards. All-wild prefixes receive their own pay only once.
    for(const id of [...high,...low,"W"]){
      const columns=[];
      for(const reel of grid){
        const rows=[0,1,2].filter(r=>reel[r]===id || reel[r]==="W");
        if(!rows.length)break;
        columns.push(rows);
      }
      if(columns.length<3)continue;
      const before=waysWin;
      let ways=0;
      const value=awards[id][columns.length-3]*bet/25;
      function count(column,path,hasNatural,hasWild){
        if(column===columns.length){
          if(id!=="W"&&!hasNatural)return;
          if(id==="W"&&wildPaid.has(path.join("")))return;
          const wildFactor=hasWild&&!stacks.length?2:1;
          const amount=value*wildFactor;
          waysWin+=amount;
          winningWays.push({id,rows:path,base:value,wildFactor,amount});
          ways++;
          path.forEach((row,c)=>lit.add(c+":"+row));
          if(id!=="W"&&hasWild){
            for(let n=3;n<path.length;n++){
              if(path.slice(0,n).every((row,c)=>grid[c][row]==="W"))wildPaid.add(path.slice(0,n).join(""));
            }
          }
          return;
        }
        for(const r of columns[column]){
          const wild=grid[column][r]==="W";
          count(column+1,[...path,r],hasNatural||!wild,hasWild||wild);
        }
      }
      count(0,[],false,false);
      if(ways)symbols.push({id,reels:columns.length,ways,amount:waysWin-before});
    }
    const scatters=locations(grid,"S"), extra=locations(grid,"F");
    const scatterWin=([0,0,25,50,500,5000][Math.min(5,scatters.length)])*bet/25;
    if(scatterWin)scatters.forEach(([c,r])=>lit.add(c+":"+r));
    const subtotal=waysWin+scatterWin;
    return {subtotal,win:subtotal*multiplier,lit,scatters,scatterWin,symbols,winningWays,extra,wilds:locations(grid,"W")};
  }
  return {routes,art,names,awards,draw,settle};
})();
