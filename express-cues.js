"use strict";
// Foil, paper and brass contacts share the picture clock in the game and storyboard.
const ExpressCues=(()=>{
  function play(name,row,foley,note,speed=1){
    switch(name){
      case "express-hit":
        foley("stamp",.88,.73);foley("envelope",.37,.83,.016/speed,-.20);
        note(87.3,.15,.18,"sine");break;
      case "express-open":
        foley("express-clasp",.84);foley("envelope",.62,1.24,.028/speed,.18);break;
      case "express-wild":{
        const rate=2**([0,4,7][row]/12),pan=(row-1)*.14;
        foley("envelope",.30,1.47+row*.09,0,pan);
        foley("score-pluck",.56,rate*2,0,pan);
        foley("lantern",.37,rate,.018/speed,pan);break;
      }
      case "express-lock":
        foley("express-clasp",.56,.79);foley("lantern",.54,2);break;
    }
  }
  return {play};
})();
