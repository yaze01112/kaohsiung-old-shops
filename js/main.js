/* =====================================================
   main.js：互動邏輯（使用 jQuery 3.7.1）
   資料放在 data.js 的 shops 陣列，這個檔案負責把資料變成畫面
   ===================================================== */
$(function () {
  "use strict";

  // 告訴 CSS「JavaScript 有執行」，才啟用捲動漸入（避免沒有 JS 時內容消失）
  $("html").addClass("js");

  const STORAGE_KEY = "kaohsiung-old-shops-route";
  const WALK_MINUTES = 10; // 店與店之間的步行時間估計值
  const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 依創立年份排序，之後的圖釘、清單、圖卡都用同一個順序
  const sortedShops = [...shops].sort((a, b) => a.year - b.year);

  // 用 id 找店家資料
  function findShop(id) {
    return shops.find((shop) => shop.id === id);
  }

  /* ---------- 1. 導覽列、漢堡選單、回到頂部 ---------- */
  const $header = $("#siteHeader");
  const $menuToggle = $("#menuToggle");

  function setMenu(open) {
    $header.toggleClass("menu-open", open);
    $menuToggle.attr({ "aria-expanded": open, "aria-label": open ? "關閉選單" : "開啟選單" });
    $("body").css("overflow", open ? "hidden" : "");
  }

  $menuToggle.on("click", () => setMenu(!$header.hasClass("menu-open")));
  $("#siteNav").on("click", "a", () => setMenu(false));

  $(document).on("keydown", (event) => {
    if (event.key === "Escape" && $header.hasClass("menu-open")) {
      setMenu(false);
      $menuToggle.trigger("focus");
    }
  });

  // 從手機寬度拉回桌面時，把選單狀態還原
  window.matchMedia("(min-width: 768px)").addEventListener("change", () => setMenu(false));

  function updateOnScroll() {
    const y = window.scrollY;
    $header.toggleClass("is-scrolled", y > 40);
    $("#backTop").toggleClass("is-visible", y > 500);
  }

  $(window).on("scroll", updateOnScroll);
  updateOnScroll();

  $("#backTop").on("click", () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });

  /* ---------- 2. Intersection Observer：捲動漸入、目前區塊 ---------- */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target); // 只播放一次
      }
    });
  }, { threshold: 0.12 });

  function observeReveal($elements) {
    $elements.each((index, element) => revealObserver.observe(element));
  }

  observeReveal($(".reveal"));

  // 導覽列標示目前看到哪一區
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      $(`#siteNav a[href="#${entry.target.id}"]`).toggleClass("is-current", entry.isIntersecting);
    });
  }, { rootMargin: "-45% 0px -50% 0px" });

  $("#story, #map, #shops, #route").each((index, section) => sectionObserver.observe(section));

  // 影片：使用者要求減少動態時暫停；離開畫面時也暫停，節省電力
  const heroVideo = document.getElementById("heroVideo");
  if (reduceMotion) {
    heroVideo.removeAttribute("autoplay");
    heroVideo.pause();
  } else {
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        heroVideo.play().catch(() => {}); // 瀏覽器擋下自動播放時，會停在封面圖
      } else {
        heroVideo.pause();
      }
    }).observe(heroVideo);
  }

  /* ---------- 3. 互動音效：用 Web Audio API 即時合成，不需要音檔 ---------- */
  let audioContext = null;
  let soundOn = false;

  // 播放一個會漸弱的單音
  function playTone(frequency, delay, duration, volume, type) {
    const start = audioContext.currentTime + delay;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }

  const sounds = {
    // 腳踏車鈴：兩個高音疊在一起，連響兩聲
    bell() {
      [0, 0.16].forEach((delay) => {
        playTone(2100, delay, 0.5, 0.12, "sine");
        playTone(3170, delay, 0.35, 0.06, "sine");
      });
    },
    // 開燈：短促的「喀」加上一個暖音
    lamp() {
      playTone(180, 0, 0.05, 0.2, "square");
      playTone(660, 0.04, 0.4, 0.08, "triangle");
    }
  };

  function playSound(name) {
    if (soundOn) sounds[name]();
  }

  $("#soundToggle").on("click", function () {
    soundOn = !soundOn;
    $(this).attr("aria-pressed", soundOn).text(soundOn ? "音效：開" : "音效：關");
    if (soundOn) {
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      audioContext.resume();
      playSound("bell");
    }
  });

  /* ---------- 4. 天氣：Open-Meteo API ---------- */
  // 把 WMO 天氣代碼轉成中文
  function describeWeather(code) {
    if (code === 0) return "晴朗";
    if (code <= 2) return "晴時多雲";
    if (code === 3) return "陰天";
    if (code <= 48) return "有霧";
    if (code <= 57) return "毛毛雨";
    if (code <= 67) return "下雨";
    if (code <= 77) return "下雪";
    if (code <= 82) return "陣雨";
    return "雷雨";
  }

  function getWalkAdvice(temperature, rainChance) {
    if (rainChance >= 60) return "帶把傘，沿著騎樓走也淋不太到。";
    if (temperature >= 32) return "很熱，先排一家冰店，傍晚再走遠一點。";
    if (temperature >= 26) return "有點暖，記得喝水，冰店正好派上用場。";
    if (temperature >= 18) return "很適合走路，出門吧。";
    return "有點涼，加件外套，先喝碗熱湯。";
  }

  function showWeatherError() {
    $("#weatherMain").text("暫時查不到天氣");
    $("#weatherAdvice").text("不影響排路線，出門前再看一下天空。");
  }

  async function loadWeather() {
    // 已知離線就不發送請求
    if (!navigator.onLine) {
      showWeatherError();
      return;
    }
    const url = "https://api.open-meteo.com/v1/forecast?latitude=22.624&longitude=120.284" +
      "&current=temperature_2m,weather_code&daily=precipitation_probability_max" +
      "&timezone=Asia%2FTaipei&forecast_days=1";
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000); // 超過 8 秒就放棄
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error("weather response " + response.status);
      const data = await response.json();
      const temperature = Math.round(data.current.temperature_2m);
      const rainChance = data.daily.precipitation_probability_max[0] ?? 0;
      $("#weatherMain").text(`${temperature}°C ${describeWeather(data.current.weather_code)}`);
      $("#weatherAdvice").text(`今天降雨機率 ${rainChance}%。${getWalkAdvice(temperature, rainChance)}`);
    } catch (error) {
      showWeatherError();
    } finally {
      clearTimeout(timer);
    }
  }

  loadWeather();

  /* ---------- 5. 年代地圖：圖釘、亮燈清單、滑桿 ---------- */
  const $yearRange = $("#yearRange");
  let litCount = 0;
  let playTimer = null;

  // SVG 元素必須用命名空間建立，不能直接用 $("<circle>")
  function createSvg(tag, attributes, text) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    if (text !== undefined) element.textContent = text;
    return element;
  }

  sortedShops.forEach((shop, index) => {
    const { x, y } = shop.map;
    const pin = createSvg("g", {
      class: "map-pin",
      "data-id": shop.id,
      tabindex: 0,
      role: "button",
      "aria-label": `${shop.name}，${shop.year} 年創立，查看介紹`
    });
    const body = createSvg("g", { class: "pin-body" });
    body.append(
      createSvg("circle", { class: "pin-glow", cx: x, cy: y, r: 34 }),
      createSvg("circle", { class: "pin-bulb", cx: x, cy: y, r: 21 }),
      createSvg("text", { class: "pin-num", x: x, y: y + 9 }, index + 1)
    );
    pin.append(createSvg("title", {}, `${shop.year} ${shop.name}`), createSvg("circle", { class: "pin-hit", cx: x, cy: y, r: 38 }), body);
    $("#mapPins").append(pin);

    $("<li>").append(
      $("<button>", { type: "button", class: "lamp-item", "data-id": shop.id, "data-num": index + 1 }).append(
        $("<span>", { class: "lamp-year", text: shop.year }),
        $("<span>", { class: "lamp-name", text: shop.name })
      )
    ).appendTo("#lampList");
  });

  // 依滑桿年份決定哪些店亮燈
  function updateYear(year) {
    const min = Number($yearRange.attr("min"));
    const max = Number($yearRange.attr("max"));
    $("#yearNow").text(year);
    $yearRange.css("--progress", `${((year - min) / (max - min)) * 100}%`);

    sortedShops.forEach((shop) => {
      const isLit = shop.year <= year;
      const $pin = $(`.map-pin[data-id="${shop.id}"]`);
      const wasLit = $pin.hasClass("is-lit");
      $pin.toggleClass("is-lit", isLit).toggleClass("just-lit", isLit && !wasLit);
      $(`.lamp-item[data-id="${shop.id}"]`).toggleClass("is-lit", isLit);
    });

    const newCount = sortedShops.filter((shop) => shop.year <= year).length;
    if (newCount !== litCount) {
      $("#yearCount").text(newCount === 0 ? "還沒有店開張" : `已經亮了 ${newCount} 盞燈`);
      if (newCount > litCount) playSound("lamp");
      litCount = newCount;
    }
  }

  function stopPlay() {
    clearInterval(playTimer);
    playTimer = null;
    $("#yearPlay").text("自動播放");
  }

  $yearRange.on("input", function () {
    stopPlay();
    updateYear(Number(this.value));
  });

  $("#yearPlay").on("click", function () {
    if (playTimer) {
      stopPlay();
      return;
    }
    const max = Number($yearRange.attr("max"));
    let year = Number($yearRange.val());
    if (year >= max) year = Number($yearRange.attr("min")); // 已經到底就從頭播放
    $(this).text("暫停");
    playTimer = setInterval(() => {
      year += 1;
      $yearRange.val(year);
      updateYear(year);
      if (year >= max) stopPlay();
    }, 90);
  });

  updateYear(Number($yearRange.val()));

  // 圖釘和清單都能打開彈窗；圖釘另外支援 Enter 和空白鍵
  $("#mapPins").on("click", ".map-pin", function () {
    openDialog($(this).data("id"));
  }).on("keydown", ".map-pin", function (event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openDialog($(this).data("id"));
    }
  });

  $("#lampList").on("click", ".lamp-item", function () {
    openDialog($(this).data("id"));
  });

  /* ---------- 6. 老店圖卡：動態渲染與篩選 ---------- */
  const filterState = { district: "全部", category: "全部", sort: "old" };

  function createCard(shop) {
    return $("<article>", { class: "shop-card reveal", "data-id": shop.id }).append(
      $("<button>", { type: "button", class: "card-media", "aria-label": `看${shop.name}的故事` }).append(
        // 寬高要用 .attr()：寫在 $("<img>", {...}) 裡會被 jQuery 當成 CSS 樣式
        $("<img>", { src: shop.image, alt: shop.alt, loading: "lazy" }).attr({ width: 800, height: 600 }),
        $("<span>", { class: "card-mask", "aria-hidden": "true", text: "看故事" })
      ),
      $("<div>", { class: "card-text" }).append(
        $("<p>", { class: "card-year", text: shop.year }),
        $("<h3>", { text: shop.name }),
        $("<p>", { class: "card-meta", text: `${shop.district}的${shop.category}` }),
        $("<button>", { type: "button", class: "btn btn-red card-add" })
      )
    );
  }

  function renderShops() {
    const isFiltered = filterState.district !== "全部" || filterState.category !== "全部";
    const result = sortedShops.filter((shop) =>
      (filterState.district === "全部" || shop.district === filterState.district) &&
      (filterState.category === "全部" || shop.category === filterState.category)
    );

    // sortedShops 原本就是由老到新，選「由新到老」時反轉（filter 會回傳新陣列，不影響原資料）
    if (filterState.sort === "new") result.reverse();
    const orderText = filterState.sort === "new" ? "由新到老" : "由老到新";

    $("#shopGrid")
      .toggleClass("is-filtered", isFiltered)
      .attr("data-count", result.length)
      .empty()
      .append(result.map(createCard));

    $("#shopsStatus").text(result.length
      ? `${orderText}，${isFiltered ? "符合條件的有" : "共"} ${result.length} 家`
      : `${filterState.district}沒有「${filterState.category}」這一類的店，換個條件看看。`);

    observeReveal($("#shopGrid .reveal"));
    updateAddButtons();
  }

  // 從資料自動整理出篩選選項，新增店家時不必改 HTML
  function buildFilter(selector, key) {
    const options = ["全部", ...new Set(sortedShops.map((shop) => shop[key]))];
    options.forEach((option) => {
      $("<label>").append(
        $("<input>", { type: "radio", name: key, value: option, checked: option === "全部" }),
        $("<span>", { text: option })
      ).appendTo(selector);
    });
  }

  buildFilter("#districtFilter", "district");
  buildFilter("#categoryFilter", "category");

  $("#filters").on("change", "input", function () {
    filterState[this.name] = this.value;
    renderShops();
  });

  $("#shopGrid").on("click", ".card-media", function () {
    openDialog($(this).closest(".shop-card").data("id"));
  }).on("click", ".card-add", function () {
    toggleRoute($(this).closest(".shop-card").data("id"));
  });

  /* ---------- 7. 詳情彈窗：使用原生 <dialog> ---------- */
  // showModal() 會自動鎖住背景、支援 Esc 關閉，關閉後焦點回到原本的元素
  const dialog = document.getElementById("shopDialog");

  function formatClosedDays(days) {
    return days.length ? days.map((day) => `週${WEEKDAYS[day]}`).join("、") : "沒有固定公休日";
  }

  function openDialog(id) {
    const shop = findShop(id);
    stopPlay();
    $(dialog).data("id", id);
    $("#dialogImage").attr({ src: shop.image, alt: shop.alt });
    $("#dialogYear").text(shop.year);
    $("#dialogName").text(shop.name);
    $("#dialogWarning").prop("hidden", shop.status !== "待確認");
    $("#dialogStory").text(shop.story);

    const info = [
      ["地址", shop.address],
      ["電話", shop.phone],
      ["公休", formatClosedDays(shop.closedDays)],
      ["建議停留", `約 ${shop.stayMinutes} 分鐘`]
    ].filter(([, value]) => value); // 沒有電話的店就不顯示那一列

    $("#dialogInfo").empty().append(info.flatMap(([label, value]) => [
      $("<dt>", { text: label }), $("<dd>", { text: value })
    ]));

    $("#dialogSources").text("資料來源：").append(shop.sources.map((source) =>
      $("<a>", { href: source.url, target: "_blank", rel: "noopener", text: source.title })
    ));

    updateAddButtons();
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  $("#dialogClose").on("click", () => dialog.close());
  $("#dialogAdd").on("click", () => toggleRoute($(dialog).data("id")));

  // 點到彈窗外面的背景時關閉
  $(dialog).on("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  /* ---------- 8. 我的散步路線：加入、排序、刪除、保存 ---------- */
  let route = loadRoute();

  // localStorage 在無痕模式可能無法使用，所以都包在 try/catch 裡
  function loadRoute() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(saved) ? saved.filter((id) => findShop(id)) : [];
    } catch (error) {
      return [];
    }
  }

  function saveRoute() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(route));
    } catch (error) {
      // 無法保存時，路線仍可在這次瀏覽中使用
    }
  }

  function setRoute(newRoute) {
    route = newRoute;
    saveRoute();
    renderRoute();
  }

  function toggleRoute(id) {
    const shop = findShop(id);
    if (route.includes(id)) {
      setRoute(route.filter((item) => item !== id));
      showToast(`已移除 ${shop.name}`);
    } else {
      setRoute([...route, id]);
      playSound("bell");
      showToast(`已加入 ${shop.name}，路線有 ${route.length} 站`);
    }
  }

  // 讓圖卡和彈窗的按鈕文字跟路線同步
  function updateAddButtons() {
    function sync($button, id) {
      const added = route.includes(id);
      $button.toggleClass("is-added", added).text(added ? "移出路線" : "加入路線");
    }
    $("#shopGrid .shop-card").each((index, card) => sync($(card).find(".card-add"), $(card).data("id")));
    sync($("#dialogAdd"), $(dialog).data("id"));
  }

  const icons = {
    handle: '<svg viewBox="0 0 20 28" aria-hidden="true"><circle cx="6" cy="5" r="2.6"/><circle cx="14" cy="5" r="2.6"/><circle cx="6" cy="14" r="2.6"/><circle cx="14" cy="14" r="2.6"/><circle cx="6" cy="23" r="2.6"/><circle cx="14" cy="23" r="2.6"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15L12 7L20 15"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9L12 17L20 9"/></svg>',
    remove: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19"/></svg>'
  };

  function createToolButton(action, label, icon, disabled) {
    return $("<button>", { type: "button", "data-action": action, "aria-label": label, disabled: disabled, html: icon });
  }

  function renderRoute() {
    const isEmpty = route.length === 0;
    const $list = $("#routeList").empty();

    route.forEach((id, index) => {
      const shop = findShop(id);
      $("<li>", { class: "route-item", "data-id": id }).append(
        $("<span>", { class: "route-handle", title: "拖曳排序", html: icons.handle }).css("display", "grid"),
        $("<span>", { class: "route-order", text: index + 1 }),
        $("<p>", { class: "route-name", text: shop.name }).append(
          $("<small>", { text: `${shop.district}，停留約 ${shop.stayMinutes} 分鐘` })
        ),
        $("<div>", { class: "route-tools" }).append(
          createToolButton("up", `${shop.name}往前移`, icons.up, index === 0),
          createToolButton("down", `${shop.name}往後移`, icons.down, index === route.length - 1),
          createToolButton("remove", `移除${shop.name}`, icons.remove, false)
        )
      ).appendTo($list);
    });

    $("#routeEmpty, #routeSample").prop("hidden", !isEmpty);
    $("#routeHint").prop("hidden", route.length < 2);
    $("#routeTotal").prop("hidden", isEmpty).text(isEmpty ? "" : `共 ${route.length} 站，含步行約 ${formatDuration(getTotalMinutes())}`);

    // 地圖上依順序連線
    $("#mapRoute").attr("points", route.map((id) => {
      const { x, y } = findShop(id).map;
      return `${x},${y}`;
    }).join(" "));

    updateAddButtons();
  }

  function getTotalMinutes() {
    const stay = route.reduce((sum, id) => sum + findShop(id).stayMinutes, 0);
    return stay + Math.max(route.length - 1, 0) * WALK_MINUTES;
  }

  function formatDuration(minutes) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return [hours ? `${hours} 小時` : "", rest ? `${rest} 分鐘` : ""].filter(Boolean).join(" ");
  }

  $("#routeSample").on("click", () => {
    setRoute(["marlin-fishball", "sea-ice", "duck-zhen", "huada-milktea"]);
    showToast("已帶入範例路線，可以自己調整");
  });

  $("#routeList").on("click", "[data-action]", function () {
    const action = $(this).data("action");
    const id = $(this).closest(".route-item").data("id");
    const index = route.indexOf(id);
    const newRoute = [...route];

    if (action === "remove") {
      newRoute.splice(index, 1);
    } else {
      const target = action === "up" ? index - 1 : index + 1;
      [newRoute[index], newRoute[target]] = [newRoute[target], newRoute[index]]; // 兩站互換
    }
    setRoute(newRoute);

    // 重新渲染後，把鍵盤焦點放回同一家店的按鈕
    const $item = $(`.route-item[data-id="${id}"]`);
    const $same = $item.find(`[data-action="${action}"]:not(:disabled)`);
    ($same.length ? $same : $item.find("button:not(:disabled)").first()).trigger("focus");
  });

  // 拖曳排序：用 Pointer Events，滑鼠和手指觸控共用同一套程式
  // （HTML5 原生 Drag & Drop 在手機觸控上不會觸發）
  $("#routeList").on("pointerdown", ".route-handle", function (event) {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = this;
    const item = $(handle).closest(".route-item")[0];
    const list = document.getElementById("routeList");
    let startY = event.clientY;

    handle.setPointerCapture(event.originalEvent.pointerId);
    item.classList.add("is-dragging");

    function onMove(moveEvent) {
      let offset = moveEvent.clientY - startY;
      item.style.transform = `translateY(${offset}px)`;

      // 拖過鄰居的一半高度，就跟鄰居交換位置
      const previous = item.previousElementSibling;
      const next = item.nextElementSibling;
      const box = item.getBoundingClientRect();
      let neighbour = null;
      if (previous && box.top < previous.getBoundingClientRect().top + previous.offsetHeight / 2) neighbour = previous;
      if (next && box.bottom > next.getBoundingClientRect().top + next.offsetHeight / 2) neighbour = next;

      if (neighbour) {
        const before = item.offsetTop;
        list.insertBefore(item, neighbour === previous ? previous : next.nextElementSibling);
        startY += item.offsetTop - before; // 補回位置改變的距離，畫面才不會跳動
        offset = moveEvent.clientY - startY;
        item.style.transform = `translateY(${offset}px)`;
        $("#routeList .route-order").each((index, element) => $(element).text(index + 1));
      }
    }

    function onEnd() {
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", onEnd);
      handle.removeEventListener("pointercancel", onEnd);
      setRoute($("#routeList .route-item").map((index, element) => $(element).data("id")).get());
    }

    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", onEnd);
    handle.addEventListener("pointercancel", onEnd);
  });

  /* ---------- 9. 規劃表單：即時驗證與行程表 ---------- */
  // 用本地時間組出 YYYY-MM-DD（toISOString 是 UTC，台灣早上會變成前一天）
  function getToday() {
    const now = new Date();
    const pad = (number) => String(number).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }

  $("#planDate").attr("min", getToday());

  // 每個欄位的檢查規則：沒問題就回傳空字串
  const validators = {
    planName: (value) => (value.trim() ? "" : "請填暱稱"),
    planDate: (value) => {
      if (!value) return "請選日期";
      return value < getToday() ? "日期不能早於今天" : "";
    },
    planTime: (value) => (value ? "" : "請選出發時間"),
    planPeople: (value) => (value ? "" : "請選人數")
  };

  function validateField(id) {
    const $input = $(`#${id}`);
    const message = validators[id]($input.val());
    $input.toggleClass("is-invalid", Boolean(message)).attr("aria-invalid", Boolean(message));
    $(`#${id}Error`).text(message);
    return !message;
  }

  function validateInterests() {
    const valid = $("input[name='interest']:checked").length > 0;
    $("#planInterestsError").text(valid ? "" : "至少選一個");
    return valid;
  }

  Object.keys(validators).forEach((id) => {
    $(`#${id}`).on("change blur", () => validateField(id));
  });
  $("input[name='interest']").on("change", validateInterests);

  // 把「14:00」加上分鐘數，換成新的時間
  function addMinutes(time, minutes) {
    const [hour, minute] = time.split(":").map(Number);
    const total = (hour * 60 + minute + minutes) % 1440;
    const pad = (number) => String(number).padStart(2, "0");
    return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
  }

  $("#planForm").on("submit", function (event) {
    event.preventDefault();
    const fieldResults = Object.keys(validators).map(validateField);
    const interestsValid = validateInterests();

    if (fieldResults.includes(false) || !interestsValid) {
      const $firstError = $(this).find(".is-invalid").first();
      ($firstError.length ? $firstError : $("input[name='interest']").first()).trigger("focus");
      return;
    }
    if (route.length === 0) {
      showToast("路線還是空的，先加入至少一家店");
      document.getElementById("routeTitle").scrollIntoView({ block: "center" });
      return;
    }
    renderTicket();
  });

  function renderTicket() {
    const [year, month, day] = $("#planDate").val().split("-").map(Number);
    const weekday = new Date(year, month - 1, day).getDay();
    const startTime = $("#planTime").val();
    const interests = $("input[name='interest']:checked").map((index, input) => input.value).get();
    let elapsed = 0;

    // 使用者輸入的文字一律用 .text() 放入，避免被當成 HTML 執行
    $("#ticketTitle").text(`${$("#planName").val().trim()}的老店散步`);
    $("#ticketMeta").text(`${month} 月 ${day} 日（週${WEEKDAYS[weekday]}），${$("#planPeople").val()}，想${interests.join("、")}`);

    $("#ticketStops").empty().append(route.map((id) => {
      const shop = findShop(id);
      const arrive = addMinutes(startTime, elapsed);
      elapsed += shop.stayMinutes + WALK_MINUTES;
      const $detail = $("<div>").append($("<strong>", { text: shop.name }), $("<small>", { text: shop.address }));
      // 選到公休日就提醒
      if (shop.closedDays.includes(weekday)) {
        $detail.append($("<span>", { class: "ticket-closed", text: `週${WEEKDAYS[weekday]}公休，建議換一天` }));
      }
      return $("<li>").append($("<time>", { datetime: arrive, text: arrive }), $detail);
    }));

    const note = $("#planNote").val().trim();
    $("#ticketNote").text(`預計 ${addMinutes(startTime, getTotalMinutes())} 結束，站與站之間以步行 ${WALK_MINUTES} 分鐘估算。${note ? `備註：${note}` : ""}`);

    $("body").addClass("has-ticket");
    $("#ticket").prop("hidden", false).trigger("focus");
    document.getElementById("ticket").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    playSound("bell");
  }

  $("#ticketPrint").on("click", () => window.print());

  /* ---------- 10. 提示訊息 ---------- */
  let toastTimer = null;

  function showToast(message) {
    const $toast = $("#toast");
    // 彈窗開著時，把提示移進彈窗，否則會被蓋在下面
    $toast.appendTo(dialog.open ? dialog : document.body).text(message);
    requestAnimationFrame(() => $toast.addClass("is-visible"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $toast.removeClass("is-visible"), 2600);
  }

  $(dialog).on("close", () => $("#toast").removeClass("is-visible").appendTo(document.body));

  /* ---------- 11. 首次渲染 ---------- */
  renderShops();
  renderRoute();
});
