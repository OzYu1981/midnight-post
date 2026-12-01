# 午夜郵局 · Midnight Post

1080 × 1920 直式瀏覽器遊戲。玩家從 10,000 點試玩點數開始，按「進入遊戲」，再按盤面下方的紅色投遞章轉動五軸。

[開啟線上試玩](https://ozyu1981.github.io/midnight-post/)

## 遊戲與演出測試

兩封密函可取回該次投注，三封密函會開啟免費遊戲三選一。要直接看特定演出，點右下角的「遊戲選單」→「更多設定」→「演出測試」。這裡可以選三種免費遊戲、重播中獎算式或直接看 200 倍大獎升階。

## 發布到 GitHub Pages

1. 將這份專案推到 `OzYu1981/midnight-post` 的 `main` 分支。`index.html`、`audio/` 與 `design/` 位於儲存庫根目錄。
2. 在儲存庫的 **Settings → Pages**，選 **Deploy from a branch**，指定 **main** 與 **/(root)**，按 **Save**。
3. 等 **Actions → pages build and deployment** 完成，再從 **Settings → Pages → Visit site** 開啟並分享網址。之後推送到 `main` 就會更新；網站由 GitHub 提供，朋友試玩時你的電腦可以關機。

[GitHub Pages 官方發布說明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 素材與試玩驗證

正式版的開場、櫃台、大獎牌與結算回執沿用原尺寸，四張 PNG 改為 WebP 後合計從 10.66 MB 降至 1.67 MB。透明獎牌的 Alpha 通道逐像素核對。原始 PNG、錄影與試聽輸出放在本機工作資料夾，Git 只收錄發布所用的版本。

「進入遊戲」在必要圖片解碼完成後開放。兩個進場短音預先載入，其他音效分批載入；配樂檔暫時無法播放時，使用遊戲內建的合成樂。音效來源隨附於 [音效素材清單](audio/midnight-desk/sources.json)。

以 Chromium 模擬 390 × 844 手機、4 Mbps、100 ms 延遲與兩倍 CPU 降速，各做三次清除快取後的首次載入。「進入遊戲」可按的中位時間從 31.1 秒縮短到 10.0 秒，按鈕出現前已傳完的資源內容由 15.32 MB 減至 4.81 MB。這是固定條件下的比較，實際時間會隨網路與裝置而變動。

本機預覽可在專案根目錄執行 `python -m http.server 8174 --bind 127.0.0.1`，再開啟 [本機試玩](http://127.0.0.1:8174/)。發布前可利用測試面板巡覽三選一、三條免費路線、200 倍大獎與回執，確認手機版圖案、金額和按鈕都可見。
