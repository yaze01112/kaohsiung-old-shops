# 還開著｜高雄鹽埕區觀光美食介紹網站

組員：智慧商務系一甲　陳亞澤、曾翊睿

線上預覽：https://yaze01112.github.io/kaohsiung-old-shops/

開啟方式：解壓縮後，用瀏覽器打開 `index.html`（天氣需要連網）

## 專題主題

介紹高雄鹽埕、哈瑪星十家 1908 到 1990 年開業、仍在營業的美食老店，讓使用者排出散步路線。

## 設計理念

以「年代」為主軸：拖動年份，地圖上的店依序亮燈。配色取自鹽埕老建築：磨石子灰當底、鐵窗綠當主色、招牌紅用在重點。

## 技術亮點

- 圖卡、圖釘、篩選與排序都由 `data.js` 的陣列產生
- 用 Pointer Events 做拖曳排序，滑鼠和觸控共用，並以 localStorage 保存
- 串接 Open-Meteo 天氣 API；選到公休日時，行程表會提醒
- 用 Web Audio API 合成車鈴與開燈音效

## 困難與解決方式

1. **資料說法不一**：鴨肉珍的創立時間有兩種說法。改採寫明年份的報導，並附上來源連結。
2. **圖片被切掉**：用 jQuery 建立圖片時，`height` 被當成 CSS 樣式，圖片超出外框。改用 `.attr()` 後恢復正常。
3. **核取方塊點不到**：錯誤訊息消失時表單往上跳，點擊落空。替訊息預留固定高度後解決。

## AI 使用說明

本專題使用 Claude 協助撰寫程式、繪製店面插圖與除錯。

## 檔案結構

```
kaohsiung-old-shops/
├── index.html
├── README.md
├── css/      reset.css、style.css
├── js/       data.js、main.js、vendor/jquery.min.js
└── assets/   images/、videos/、fonts/
```

照片、字型與資料的授權和來源列在網頁頁尾，各店資料來源列在介紹視窗。
