"use strict";
const PostalControls=(()=>{
  const $=id=>document.getElementById(id);
  const fmt=n=>n.toLocaleString("en-US");
  const sizes=[1,5,40],levels=Array.from({length:10},(_,i)=>i+1);
  const amounts=[...new Set(sizes.flatMap(size=>levels.map(level=>25*size*level)))].sort((a,b)=>a-b);
  const historyKey="midnight-post.rounds.v1";
  const localDate=t=>new Date(t-new Date(t).getTimezoneOffset()*60000).toISOString().slice(0,10);
  const options=list=>list.map(n=>'<option value="'+n+'">'+fmt(n)+'</option>').join("");
  function attach({state,stake,show,close,render,startAuto,openTests,positionDialogs}){
    const menu=$("player-menu"),content=$("dialog-content");
    let records=[];
    try{
      const saved=JSON.parse(localStorage.getItem(historyKey)||"[]");
      if(Array.isArray(saved))records=saved.filter(r=>Number.isFinite(r.at)&&Array.isArray(r.grid)&&typeof r.route==="string").slice(0,500);
    }catch{}
    function record(grid,outcome,bet,bonus,balance,multiplier){
      const item={at:Date.now(),bet:bonus?0:bet,unit:bet,route:bonus?.id||"",win:outcome.win,balance,
        multiplier,grid:grid.map(c=>c.slice()),ways:outcome.winningWays.length,letters:outcome.scatters.length};
      records.unshift(item);if(records.length>500)records.pop();
      try{localStorage.setItem(historyKey,JSON.stringify(records));}catch{}
    }
    function openMenu(){
      if(state.phase!=="idle")return;
      close();positionDialogs();if(!menu.open)menu.showModal();
    }
    function sheet(title,html,back){
      menu.close();
      show('<header class="sheet-head"><h2>'+title+'</h2><button class="sheet-close" aria-label="返回">×</button></header>'+html,"player-sheet");
      content.querySelector(".sheet-close").onclick=back||close;
    }
    function setAmount(amount,preferred){
      const size=[preferred,...sizes].find(s=>levels.includes(amount/(s*25)));
      return {size,level:amount/(size*25)};
    }
    function changeBet(size,level){
      state.denom=size;state.level=level;render();PostAudio.cue("register");
    }
    function stepBet(direction){
      const next=amounts[amounts.indexOf(stake())+direction];if(next===undefined)return;
      const {size,level}=setAmount(next,state.denom);changeBet(size,level);
    }
    function openBet(){
      sheet("投注設定",'<form id="stake-form"><div class="stake-pickers"><label>投注大小<select id="stake-size">'+options(sizes)+'</select></label><label>投注倍數<select id="stake-level">'+options(levels)+'</select></label><label>投注總額<select id="stake-total">'+options(amounts)+'</select></label></div><p class="stake-formula" id="stake-formula"></p><div class="sheet-actions"><button type="button" id="max-bet">最大投注</button><button class="primary">確認投注</button></div></form>');
      const size=$("stake-size"),level=$("stake-level"),total=$("stake-total");
      function sync(s,l){
        size.value=s;level.value=l;total.value=25*s*l;
        $("stake-formula").textContent="25 × "+s+" × "+l+" ＝ "+fmt(25*s*l)+" 點";
      }
      sync(state.denom,state.level);
      size.onchange=level.onchange=()=>sync(Number(size.value),Number(level.value));
      total.onchange=()=>{const v=setAmount(Number(total.value),Number(size.value));sync(v.size,v.level);};
      $("max-bet").onclick=()=>sync(sizes.at(-1),levels.at(-1));
      $("stake-form").onsubmit=e=>{e.preventDefault();changeBet(Number(size.value),Number(level.value));close();};
    }
    function openAuto(){
      const limit=(id,label)=>'<label class="threshold">'+label+'<input name="'+id+'" type="number" inputmode="numeric" min="1" step="1" placeholder="未設定"></label>';
      sheet("自動旋轉",'<form id="auto-form"><fieldset><legend>旋轉次數</legend><div class="spin-counts">'+[10,30,50,80,100].map((n,i)=>'<label><input type="radio" name="count" value="'+n+'" '+(i===0?"checked":"")+'><span>'+n+'</span></label>').join("")+'</div></fieldset>'+limit("loss","餘額減少達")+'<details><summary>更多停止條件</summary>'+limit("gain","餘額增加達")+limit("single","單次獎金超過")+'</details><p class="sheet-hint">每轉 '+fmt(stake())+' 點，點中央停止鍵可隨時結束自動旋轉。</p><button class="primary start-auto" '+(state.balance<stake()?"disabled":"")+'>'+(state.balance<stake()?"郵務點數不足":"開始自動旋轉")+'</button></form>');
      const form=$("auto-form");
      form.onsubmit=e=>{e.preventDefault();const data=new FormData(form),num=k=>Number(data.get(k))||0;
        close();startAuto({left:num("count"),loss:num("loss"),gain:num("gain"),single:num("single")});};
    }
    function paytable(){
      const rows=Object.entries(PostRules.awards).map(([id,values])=>{
        const name=PostRules.names[PostRules.art.indexOf(id)]||id;
        return '<tr><th>'+name+'</th>'+values.map(v=>'<td>'+fmt(v*stake()/25)+'</td>').join("")+'</tr>';
      }).join("");
      sheet("賠付表",'<p class="sheet-hint">每轉 '+fmt(stake())+' 點 · 每一組合的基礎獎金</p><div class="sheet-scroll"><table class="mail-table"><thead><tr><th>符號</th><th>3 軸</th><th>4 軸</th><th>5 軸</th></tr></thead><tbody>'+rows+'</tbody></table><p>任意位置出現 2、3、4、5 封密函，分別支付投注的 1、2、20、200 倍。</p></div>',openMenu);
    }
    function rules(){
      sheet("遊戲規則",'<ul class="guide"><li>五軸三列，共 243 種組合。由最左軸起，連續三軸以上出現相同符號即計獎。</li><li>燕子 Wild 可替代普通符號。使用 Wild 的組合獎金 ×2，整軸 Wild 事件按基礎獎計算。</li><li>三封以上密函可選免費遊戲。典藏專送 12 轉只留高獎符號，逆風投遞 8 轉讓 Wild 向左移，午夜急件 5 轉由 ×5 逐轉加 5，最高 ×100。加轉券每張增加一轉。</li><li>點旋轉鍵或按空白鍵開始，轉動中點盤面可停輪。按住空白鍵可連續投遞，放開即停止續轉。</li><li>閃電鍵切換極速。AUTO 可指定次數與停止條件。點投注金額調整投注，點本次獲得查看紀錄。</li></ul>',openMenu);
    }
    function history(back){
      sheet("投遞紀錄",'<div class="history-dates"><label>起日<input type="date" id="date-from"></label><label>迄日<input type="date" id="date-to"></label></div><div class="history-list sheet-scroll" id="history-list"></div>',back);
      const list=$("history-list"),from=$("date-from"),to=$("date-to");
      function refresh(){
        list.replaceChildren();
        const filtered=records.filter(r=>{const date=localDate(r.at);return (!from.value||date>=from.value)&&(!to.value||date<=to.value);});
        if(!filtered.length){list.textContent="此期間尚無投遞紀錄";return;}
        let offset=0;
        function more(){
          for(const r of filtered.slice(offset,offset+20)){
            const row=document.createElement("details"),head=document.createElement("summary"),detail=document.createElement("p");
            const route=PostRules.routes[r.route]?.name||"主遊戲";
            head.textContent=new Date(r.at).toLocaleString("zh-TW",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"})+"　"+route+"　＋"+fmt(r.win);
            detail.textContent="投注 "+fmt(r.bet)+" 點 · 結算餘額 "+fmt(r.balance)+" 點 · "+r.ways+" 組符號獎 · "+r.letters+" 封密函"+(r.multiplier>1?" · 整轉 ×"+r.multiplier:"");
            const grid=document.createElement("div");grid.className="receipt-grid";
            for(let y=0;y<3;y++)for(const reel of r.grid){
              const cell=document.createElement("span"),id=reel[y];cell.textContent=PostRules.names[PostRules.art.indexOf(id)]||id;grid.append(cell);
            }
            row.append(head,detail,grid);list.append(row);
          }
          offset+=20;
        }
        more();list.onscroll=()=>{if(offset<filtered.length&&list.scrollHeight-list.scrollTop-list.clientHeight<30)more();};
      }
      from.onchange=to.onchange=()=>{from.max=to.value;to.min=from.value;refresh();};refresh();
    }
    $("menu").onclick=openMenu;menu.querySelector(".sheet-close").onclick=()=>menu.close();
    $("bet-menu").onclick=openBet;$("auto").onclick=openAuto;
    $("minus").onclick=()=>stepBet(-1);$("plus").onclick=()=>stepBet(1);
    $("wallet-menu").onclick=()=>sheet("郵務錢包",'<div class="wallet-line"><span>可用郵務點數</span><strong>'+fmt(state.balance)+'</strong></div>');
    $("history-meter").onclick=()=>history(close);$("history-menu").onclick=()=>history(openMenu);
    $("paytable-menu").onclick=paytable;$("help").onclick=rules;
    $("settings-menu").onclick=()=>{
      sheet("更多設定",'<div class="settings-line"><label for="turbo-setting">極速旋轉</label><input type="checkbox" id="turbo-setting"></div><button class="settings-link" id="test-menu">演出測試 <span aria-hidden="true">›</span></button>',openMenu);
      $("turbo-setting").checked=state.fast;$("turbo-setting").onchange=e=>{state.fast=e.target.checked;render();};
      $("test-menu").onclick=openTests;
    };
    return {record};
  }
  return {attach,amounts};
})();
