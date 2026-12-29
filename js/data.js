// data.js：老店資料（只放資料，互動邏輯寫在 main.js）
// 查證日期：2026-12-23，2026-12-29 新增兩家
// status：「營業中」= 2026 年的報導、更新頁面或 Google 地圖仍列為營業；填「待確認」時彈窗會自動顯示提醒
// closedDays：每週公休日（0 = 週日，1 = 週一 … 6 = 週六），以店家公告為準
// map：示意地圖上的圖釘位置（SVG 座標）
// stayMinutes 是散步規劃用的估計值，不是店家提供的資料

const shops = [
  {
    id: "chou-fish",
    name: "周家老漁舖",
    district: "鹽埕",
    category: "市場老舖",
    year: 1908,
    address: "高雄市鹽埕區新興街90號",
    phone: "07-561-9776",
    story: "第一代在鹽埕的市場買賣漁獲，早年以烏魚子為主。第二代向借用攤位的老師傅學會做福州丸，家業從此轉向魚漿與魚丸。",
    closedDays: [0, 1],
    map: { x: 536, y: 140 },
    stayMinutes: 15,
    image: "assets/images/chou-fish.svg",
    alt: "周家老漁舖示意插圖：市場攤位上擺著魚丸與魚漿製品",
    sources: [
      { title: "微笑台灣（歷史）", url: "https://smiletaiwan.cw.com.tw/article/786" },
      { title: "Google 地圖（地址與營業狀況）", url: "https://www.google.com/maps/search/?api=1&query=%E5%91%A8%E5%AE%B6%E8%80%81%E6%BC%81%E8%88%96%20%E9%AB%98%E9%9B%84" }
    ],
    status: "營業中"
  },
  {
    id: "grandma-ice",
    name: "高雄婆婆冰",
    district: "鹽埕",
    category: "冰品甜湯",
    year: 1934,
    address: "高雄市鹽埕區七賢三路135號",
    phone: "07-561-6567",
    story: "從市場裡的小涼水攤起家，創辦人自己醃漬楊桃、李鹹和芒果青。常來光顧的女學生喊她「阿婆」，店名就這樣叫開，之後搬了三次家，都沒有離開鹽埕。",
    closedDays: [2],
    map: { x: 660, y: 138 },
    stayMinutes: 30,
    image: "assets/images/grandma-ice.svg",
    alt: "高雄婆婆冰示意插圖：冰店櫃檯上放著一碗蜜餞水果剉冰",
    sources: [
      { title: "高雄畫刊（2009 年 8 月）", url: "https://takao.kcg.gov.tw/article/2818" },
      { title: "食尚玩家", url: "https://supertaste.tvbs.com.tw/food/345960" }
    ],
    status: "營業中"
  },
  {
    id: "lee-tangyuan",
    name: "李家圓仔冰",
    district: "鹽埕",
    category: "冰品甜湯",
    year: 1953,
    address: "高雄市鹽埕區五福四路234號",
    phone: "07-521-1418",
    story: "開在鹽埕第一公有市場入口，傳到第三代，湯圓仍然每天用手捏。品項只有紅豆湯、花生湯、圓仔湯和綜合冰，冷熱都能點。",
    closedDays: [1],
    map: { x: 668, y: 296 },
    stayMinutes: 25,
    image: "assets/images/lee-tangyuan.svg",
    alt: "李家圓仔冰示意插圖：市場口的甜湯攤與一碗手工湯圓",
    sources: [
      { title: "鏡週刊（2026 年 1 月）", url: "https://www.mirrormedia.mg/story/20260115food001" }
    ],
    status: "營業中"
  },
  {
    id: "gangyuan-noodle",
    name: "港園牛肉麵館",
    district: "鹽埕",
    category: "小吃",
    year: 1953,
    address: "高雄市鹽埕區大成街55號",
    phone: "",
    story: "由孫家經營的家庭麵館，兄弟下麵、家人招呼客人，第三代也進了廚房。乾拌牛肉麵附一碗清湯，菜單還備有日文版和韓文版。",
    closedDays: [],
    map: { x: 830, y: 338 },
    stayMinutes: 40,
    image: "assets/images/gangyuan-noodle.svg",
    alt: "港園牛肉麵館示意插圖：老麵館門口與一碗牛肉拌麵",
    sources: [
      { title: "食尚玩家（創立年份）", url: "https://supertaste.tvbs.com.tw/hot/321548" },
      { title: "食尚玩家（地址）", url: "https://supertaste.tvbs.com.tw/food/345960" }
    ],
    status: "營業中"
  },
  {
    id: "marlin-fishball",
    name: "哈瑪星黑旗魚丸大王",
    district: "哈瑪星",
    category: "小吃",
    year: 1953,
    address: "高雄市鼓山區鼓波街27-7號",
    phone: "07-521-0948",
    story: "守在代天宮廟口的魚丸店，現在由第二代兩兄弟接手。一碗綜合魚丸湯能同時吃到旗魚丸、蝦丸和肉丸，坐在戶外位子就看得到廟埕人來人往。",
    closedDays: [1, 4],
    map: { x: 206, y: 352 },
    stayMinutes: 35,
    image: "assets/images/marlin-fishball.svg",
    alt: "哈瑪星黑旗魚丸大王示意插圖：廟口小吃店與一碗綜合魚丸湯",
    sources: [
      { title: "鏡週刊（2026 年 1 月）", url: "https://www.mirrormedia.mg/story/20260122food001" },
      { title: "食尚玩家（地址）", url: "https://supertaste.tvbs.com.tw/review/318695" }
    ],
    status: "營業中"
  },
  {
    id: "ajin-noodle",
    name: "阿進切仔麵",
    district: "鹽埕",
    category: "小吃",
    year: 1954,
    address: "高雄市鹽埕區瀨南街148號",
    phone: "07-521-1028",
    closedDays: [1],
    map: { x: 626, y: 222 },
    stayMinutes: 35,
    story: "「阿進」本名陳進，從台南來到鹽埕，在瀨南街擺起路邊麵攤。第二代從小在攤子上幫忙，後來買下隔壁店面，讓客人不必再大排長龍。",
    image: "assets/images/ajin-noodle.svg",
    alt: "阿進切仔麵示意插圖：麵店櫃檯上有一碗切仔麵、一盤切料和燙麵用的麵切子",
    sources: [
      { title: "微笑台灣（歷史）", url: "https://smiletaiwan.cw.com.tw/article/200" },
      { title: "Google 地圖（地址與營業狀況）", url: "https://www.google.com/maps/search/?api=1&query=%E9%98%BF%E9%80%B2%E5%88%87%E4%BB%94%E9%BA%B5%20%E9%B9%BD%E5%9F%95" }
    ],
    status: "營業中"
  },
  {
    id: "jin-wonton",
    name: "金溫州餛飩大王",
    district: "鹽埕",
    category: "小吃",
    year: 1954,
    address: "高雄市鹽埕區新樂街163巷1號",
    phone: "07-551-1378",
    closedDays: [],
    map: { x: 746, y: 284 },
    stayMinutes: 35,
    story: "藏在新樂街的小巷裡，餛飩個頭大、肉餡扎實。附近還有兩家老牌溫州餛飩，在地人各有各的擁護者，平日下午才開門，別太早到。",
    image: "assets/images/jin-wonton.svg",
    alt: "金溫州餛飩大王示意插圖：巷子裡的小吃店與一碗大餛飩湯",
    sources: [
      { title: "飄兒部落格（創立年份）", url: "https://www.bring-you.info/?p=7450" },
      { title: "Google 地圖（地址與營業狀況）", url: "https://www.google.com/maps/search/?api=1&query=%E9%87%91%E6%BA%AB%E5%B7%9E%E9%A4%9B%E9%A3%A9%E5%A4%A7%E7%8E%8B" }
    ],
    status: "營業中"
  },
  {
    id: "duck-zhen",
    name: "鴨肉珍",
    district: "鹽埕",
    category: "小吃",
    year: 1960,
    address: "高雄市鹽埕區五福四路258號",
    phone: "07-521-5018",
    story: "由吳登珍創立，目前交到第三代手上。招牌鴨肉飯把鴨肉鋪在肉燥飯上，再切一盤鴨心、鴨肝、鴨腸和鴨胗，是常見的點法。",
    closedDays: [2],
    map: { x: 560, y: 300 },
    stayMinutes: 40,
    image: "assets/images/duck-zhen.svg",
    alt: "鴨肉珍示意插圖：騎樓下的鴨肉店與一碗鴨肉飯",
    sources: [
      { title: "鏡週刊（2026 年 1 月）", url: "https://www.mirrormedia.mg/story/20260115food001" }
    ],
    status: "營業中"
  },
  {
    id: "huada-milktea",
    name: "樺達奶茶（總店）",
    district: "鹽埕",
    category: "飲品",
    year: 1982,
    address: "高雄市鹽埕區新樂街101號",
    phone: "07-551-2151",
    story: "原本是賣茶葉和茶壺的茶行，後來改用鮮奶直接沖茶，再以普洱茶的比例調整甜度。新樂街因為奶茶店聚集，有了「奶茶一條街」的稱號。",
    closedDays: [],
    map: { x: 772, y: 198 },
    stayMinutes: 15,
    image: "assets/images/huada-milktea.svg",
    alt: "樺達奶茶總店示意插圖：街邊茶飲店與一杯奶茶",
    sources: [
      { title: "食尚玩家", url: "https://supertaste.tvbs.com.tw/food/344722" },
      { title: "VOGUE（LINE TODAY）", url: "https://today.line.me/tw/v3/article/6836LB" }
    ],
    status: "營業中"
  },
  {
    id: "sea-ice",
    name: "渡船頭海之冰",
    district: "哈瑪星",
    category: "冰品甜湯",
    year: 1990,
    address: "高雄市鼓山區濱海一路76號",
    phone: "07-551-3773",
    story: "中山大學的學生一再要求把冰做大一點，店家乾脆換上越來越大的碗公，多人份剉冰就成了招牌，牆上也留滿客人的塗鴉。",
    closedDays: [1],
    map: { x: 196, y: 476 },
    stayMinutes: 30,
    image: "assets/images/sea-ice.svg",
    alt: "渡船頭海之冰示意插圖：渡船頭旁的冰店與一大碗公水果冰",
    sources: [
      { title: "高雄畫刊（2009 年 8 月）", url: "https://takao.kcg.gov.tw/article/2818" },
      { title: "食尚玩家（地址）", url: "https://supertaste.tvbs.com.tw/food/308956" },
      { title: "Google 地圖（營業狀況）", url: "https://www.google.com/maps/search/?api=1&query=%E6%B8%A1%E8%88%B9%E9%A0%AD%E6%B5%B7%E4%B9%8B%E5%86%B0" }
    ],
    status: "營業中"
  }
];
