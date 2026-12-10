"use strict";

(() => {
  const $ = (id) => document.getElementById(id);
  const questions = [
    {
      type: "АСУУЛТ", text: "Би жиний хувьд хэн бэ?",
      options: ["Хүн", "Bro", "Хэнч биш", "Өөрийн хариулт бичих"],
      correct: [], custom: 3,
    },
    {
      type: "АСУУЛТ", text: "Би чиний юунд хамгийн дуртай вэ?",
      options: ["Элэг", "Ходоод", "Хацар", "Бүүүүүүх юманд жинь"],
      correct: [3],
    },
    {
      type: "АСУУЛТ", text: "Надаа хайртаймоо",
      options: ["Тийм", "Мэдээж", "Жөндөө", "Зайл"],
      correct: [0, 1, 2],
    },
    {
      type: "ТААВАР", text: "3 муур 3 хулганыг 3 минутад барьдаг. Ижил хурдтай 100 муур 100 хулганыг хэдэн минутад барих вэ?",
      options: ["1", "3", "100. Муурнууд хурал хийнэ."],
      correct: [1],
    },
    {
      type: "АСУУЛТ", text: "Шинэ жилээр ямар бэлэг авмаар байна.", gift: true,
    },
    {
      type: "СҮҮЛЧИЙН АСУУЛТ", text: "Миний хамгийн их харамладаг зүйл юү вэ?",
      options: ["Утас", "НЭГ ХӨӨРХӨН ОХИН", "Мөнгө", "Хоол"],
      correct: [1],
    },
  ];
  const screens = ["intro", "quiz", "platform", "finale", "done"];
  const keyControls = new Map([
    ["ArrowLeft", "left"], ["KeyA", "left"], ["ArrowRight", "right"], ["KeyD", "right"],
    ["Space", "jump"], ["ArrowUp", "jump"], ["KeyW", "jump"],
  ]);
  const pointerControls = new Map();
  const sessionKey = "mayas-love-quest-invite";
  const maxHp = 10;
  const maxBytes = 12 * 1024 * 1024;
  const formatByExtension = new Map([
    ["jpg", "image/jpeg"], ["jpeg", "image/jpeg"], ["png", "image/png"], ["webp", "image/webp"],
    ["heic", "image/heic"], ["heif", "image/heif"],
  ]);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let invite = "";
  let endpoint;
  let screen = "intro";
  let questionIndex = 0;
  let love = 0;
  let answered = false;
  let correct = false;
  let customButton;
  let giftDodges = 0;
  let runMode = "ready";
  let attempts = 0;
  let deaths = 0;
  let health = 3;
  let nextSlot = 1;
  let unlockedPhotos = 0;
  let lastLetter;
  let busy = false;
  let animationTime = 0;

  function initializeUploads() {
    const fragment = new URLSearchParams(location.hash.slice(1));
    const token = fragment.get("invite");
    if (token && /^[A-Za-z0-9_-]{43}$/.test(token)) invite = token;
    try {
      if (fragment.has("invite")) {
        history.replaceState(history.state, "", location.pathname + location.search);
        if (invite) sessionStorage.setItem(sessionKey, invite);
        else sessionStorage.removeItem(sessionKey);
      } else {
        invite = sessionStorage.getItem(sessionKey) || "";
      }
    } catch {
      // The invitation can still be used in memory.
    }
    try {
      const url = new URL(window.LOVE_QUEST_CONFIG?.uploadUrl);
      const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
      if (url.protocol === "https:" || (loopback && url.protocol === "http:")) endpoint = url.href;
    } catch {
      // When uploads are unconfigured, both no-photo paths remain available.
    }
  }

  function setLove(value, announce = true) {
    love = value;
    $("loveValue").textContent = love.toFixed(1) + "%";
    $("loveTrack").setAttribute("aria-valuenow", String(love));
    $("loveTrack").dataset.low = String(love < 55);
    $("loveFill").style.width = love + "%";
    $("loveAnnouncement").textContent = announce ? "Хайрын хэмжээ " + love.toFixed(1) + " хувь." : "";
  }

  function setHealth(value) {
    health = value;
    $("health").textContent = "♥".repeat(health) || "♡";
    $("health").setAttribute("aria-label", "Амь " + health);
  }

  function show(next, stage, focus) {
    screen = next;
    for (const id of screens) $(id).hidden = id !== next;
    $("stageArt").hidden = next === "intro" || next === "platform";
    document.querySelectorAll("#route li").forEach((item) => {
      if (Number(item.dataset.step) === stage) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    });
    if (focus) $(focus).focus({ preventScroll: true });
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
  }

  function showQuestion() {
    answered = false;
    correct = false;
    customButton = undefined;
    giftDodges = 0;
    const question = questions[questionIndex];
    $("questionType").textContent = question.type;
    $("questionNumber").textContent = (questionIndex + 1) + " / " + questions.length;
    $("question").textContent = question.text;
    $("next").hidden = true;
    $("writtenAnswer").hidden = !question.gift;
    $("writtenText").value = "";
    $("writtenText").setCustomValidity("");
    $("writtenLabel").textContent = question.gift ? "Бэлгээ бичээрэй" : "Хариултаа бичээрэй";
    $("noGift").hidden = !question.gift;
    $("noGift").style.transform = "";
    $("writtenAnswer").classList.toggle("gift", Boolean(question.gift));
    $("answers").hidden = Boolean(question.gift);
    $("answers").replaceChildren(...(question.options || []).map((text, index) => {
      const button = document.createElement("button");
      const key = document.createElement("span");
      button.className = "answer";
      button.type = "button";
      key.className = "answer-key";
      key.textContent = String.fromCharCode(65 + index);
      key.setAttribute("aria-hidden", "true");
      button.append(key, document.createTextNode(text));
      button.addEventListener("click", () => {
        if (answered) return;
        if (question.custom === index) {
          customButton = button;
          $("writtenAnswer").hidden = false;
          $("writtenText").focus();
          return;
        }
        answer(question.correct.includes(index), button);
      });
      return button;
    }));
    show("quiz", questionIndex < 3 ? 0 : 2, "question");
  }

  function answer(isCorrect, button) {
    if (screen !== "quiz" || answered) return;
    answered = true;
    correct = isCorrect;
    const question = questions[questionIndex];
    const last = questionIndex === questions.length - 1;
    $("writtenAnswer").hidden = true;
    for (const option of $("answers").children) {
      option.setAttribute("aria-disabled", "true");
      if (option !== button) option.tabIndex = -1;
    }
    const result = correct ? "yes" : "no";
    if (button) button.dataset.result = result;
    if (correct) setLove(last ? 99.9 : Math.min(99, love + 20));
    else setLove(love - Math.min(love, 8));
    $("next").textContent = last ? (correct ? "Төгсгөл рүү" : "Дахин бодох") : (questionIndex === 2 ? "Тоглоом руу" : "Дараагийн асуулт");
    $("next").hidden = false;
    if (button === customButton) $("next").focus({ preventScroll: true });
  }

  $("writtenText").addEventListener("input", () => $("writtenText").setCustomValidity(""));
  $("writtenAnswer").addEventListener("submit", (event) => {
    event.preventDefault();
    const text = $("writtenText").value.trim();
    if (!text) {
      $("writtenText").setCustomValidity("Хариултаа бичээрэй.");
      $("writtenText").reportValidity();
      return;
    }
    if (questions[questionIndex].gift) {
      questionIndex++;
      showQuestion();
    } else if (customButton) {
      answer(true, customButton);
    }
  });

  $("noGift").addEventListener("click", () => {
    if (!questions[questionIndex].gift || answered) return;
    if (giftDodges === 3) {
      questionIndex++;
      showQuestion();
      return;
    }
    const button = $("noGift");
    const travel = Math.max(0, button.parentElement.clientWidth - button.offsetLeft - button.offsetWidth);
    const positions = [[1, 47], [.22, 52], [.76, 1]];
    const [fraction, y] = positions[giftDodges++];
    button.style.transform = "translate(" + Math.round(travel * fraction) + "px, " + y + "px)";
  });

  $("start").addEventListener("click", showQuestion);
  $("next").addEventListener("click", () => {
    if (!answered) return;
    if (questionIndex === 2) {
      openPlatform();
    } else if (questionIndex === questions.length - 1) {
      if (correct) {
        $("finalStatus").textContent = "";
        show("finale", 2, "finaleTitle");
      } else showQuestion();
    } else {
      questionIndex++;
      showQuestion();
    }
  });

  function clearPointers() {
    for (const button of pointerControls.values()) delete button.dataset.pressed;
    pointerControls.clear();
  }

  const level = $("level");
  const platformer = window.LoveQuestArt.makePlatformer(level, {
    onCrumble() {},
    onCheckpoint() {},
    onBox: (letter) => {
      lastLetter = letter;
      $("letterPanel").hidden = false;
      $("letterText").hidden = true;
      $("readLetter").setAttribute("aria-expanded", "false");
    },
    onReadLetter: (letter) => {
      lastLetter = letter;
      $("letterPanel").hidden = false;
      $("letterText").textContent = letter.text;
      $("letterText").hidden = false;
      $("readLetter").setAttribute("aria-expanded", "true");
    },
    onDeath: () => {
      deaths++;
      setHealth(Math.max(0, health - 1));
      setOverlay("dead");
    },
    onWin: () => setOverlay("won"),
  });

  function setOverlay(mode) {
    runMode = mode;
    clearPointers();
    $("gameOverlay").hidden = false;
    const needPhoto = mode === "dead" && health === 0 && unlockedPhotos < maxHp && nextSlot <= maxHp;
    const content = {
      ready: ["Бэлэн үү?", "Тоглох", "flag"],
      dead: ["Пөөх, уначихлаа!", "Дахин амилъя", "heart"],
      paused: ["Түр зогслоо", "Үргэлжлүүлэх", "flag"],
      won: ["Тоглоомоо давлаа!", "Асуулт руу буцах", "heart"],
    }[mode];
    $("overlayTitle").textContent = content[0];
    $("run").textContent = content[1];
    $("overlayIcon").setAttribute("href", "#" + content[2]);
    $("run").hidden = needPhoto;
    $("revivePhoto").hidden = !needPhoto;
    $("reviveStatus").textContent = "";
    updateUploadButtons();
    $("overlayTitle").focus({ preventScroll: true });
  }

  function openPlatform() {
    attempts = 0;
    deaths = 0;
    setHealth(3);
    lastLetter = undefined;
    $("letterPanel").hidden = true;
    $("attempt").textContent = "БЭЛДЭХ";
    platformer.reset(true);
    show("platform", 1, "platformTitle");
    setOverlay("ready");
    platformer.draw(0);
  }

  function startRun(resume = false) {
    if (!resume) {
      if (health === 0) setHealth(1);
      platformer.reset();
      attempts++;
      $("attempt").textContent = "ОРОЛДЛОГО " + attempts;
    }
    $("gameOverlay").hidden = true;
    $("platformTitle").focus({ preventScroll: true });
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
    platformer.start();
  }

  function pauseRun() {
    if (screen !== "platform" || !platformer.active) return;
    platformer.stop();
    setOverlay("paused");
  }

  $("run").addEventListener("click", () => {
    if (runMode === "won") {
      questionIndex++;
      showQuestion();
    } else if (!busy) {
      startRun(runMode === "paused");
    }
  });

  $("readLetter").addEventListener("click", () => {
    if (!lastLetter) return;
    if (!lastLetter.read) {
      platformer.readLetter(lastLetter.index);
      return;
    }
    $("letterText").hidden = !$("letterText").hidden;
    $("readLetter").setAttribute("aria-expanded", String(!$("letterText").hidden));
  });
  level.addEventListener("click", (event) => {
    const rect = level.getBoundingClientRect();
    const x = (event.clientX - rect.left) * level.width / rect.width;
    const y = (event.clientY - rect.top) * level.height / rect.height;
    platformer.tapLetter(x, y, animationTime);
  });

  window.addEventListener("keydown", (event) => {
    if (screen !== "platform" || !platformer.active || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code === "Escape") {
      pauseRun();
      return;
    }
    const control = keyControls.get(event.code);
    if (!control || (event.code === "Space" && event.target.closest?.("button"))) return;
    event.preventDefault();
    if (!event.repeat) platformer.control(control, event.code, true);
  });
  window.addEventListener("keyup", (event) => {
    const control = keyControls.get(event.code);
    if (control) platformer.control(control, event.code, false);
  });
  window.addEventListener("blur", pauseRun);
  document.addEventListener("visibilitychange", () => { if (document.hidden) pauseRun(); });
  document.querySelectorAll("[data-control]").forEach((button) => {
    const control = button.dataset.control;
    button.addEventListener("pointerdown", (event) => {
      if (!platformer.active || event.button !== 0) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      pointerControls.set(event.pointerId, button);
      button.dataset.pressed = "true";
      platformer.control(control, event.pointerId, true);
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      button.addEventListener(type, (event) => {
        if (!pointerControls.delete(event.pointerId)) return;
        if (![...pointerControls.values()].includes(button)) delete button.dataset.pressed;
        platformer.control(control, event.pointerId, false);
      });
    }
    button.addEventListener("keydown", (event) => {
      if (!platformer.active || !["Space", "Enter"].includes(event.code)) return;
      event.preventDefault();
      if (!event.repeat) platformer.control(control, button, true);
    });
    button.addEventListener("keyup", (event) => {
      if (["Space", "Enter"].includes(event.code)) platformer.control(control, button, false);
    });
    button.addEventListener("blur", () => platformer.control(control, button, false));
  });

  function finish() {
    setLove(100);
    $("doneMessage").textContent = "Зураг чинь Маяад очлоо. Миний бяцхан тоглоомыг дуустал тоглосон чамдаа баярлалаа.";
    show("done", 2, "doneTitle");
    $("confetti").replaceChildren(...Array.from({ length: 35 }, (_, i) => {
      const piece = document.createElement("i");
      piece.style.setProperty("--left", Math.round(Math.random() * 100) + "%");
      piece.style.setProperty("--size", (3 + i % 6) + "px");
      piece.style.setProperty("--delay", (i % 11 / 16) + "s");
      piece.style.setProperty("--drift", (i % 2 === 0 ? "" : "-") + (16 + i * 3) + "px");
      piece.style.setProperty("--color", ["#ff9dbc", "#ffc88f", "#cba2ff", "#c5efbc"][i % 4]);
      return piece;
    }));
  }

  $("replay").addEventListener("click", () => {
    questionIndex = 0;
    setLove(0, false);
    show("intro", -1, "start");
  });

  function updateUploadButtons() {
    $("revivePhoto").disabled = busy;
    $("finalPhoto").disabled = busy;
    $("run").disabled = busy;
  }

  function openPicker(input, status) {
    if (!endpoint) {
      $(status).textContent = "Зураг илгээх холболт идэвхгүй байна.";
      return;
    }
    if (!invite) {
      $(status).textContent = "Зураг илгээхэд Маяагийн хувийн урилгын холбоос хэрэгтэй.";
      return;
    }
    $(status).textContent = "";
    $(input).click();
  }

  function uploadType(file) {
    const type = file.type.toLowerCase();
    if ([...formatByExtension.values()].includes(type)) return type;
    return formatByExtension.get(file.name.toLowerCase().split(".").at(-1));
  }

  async function postPhoto(file, type, slot, uploadId) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": type, "X-Game-Invite": invite, "X-Photo-Slot": slot, "X-Upload-Id": uploadId,
        },
        body: file, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", signal: controller.signal,
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.ok === true) return "saved";
      if (response.status === 409 && result.error === "slot_taken") return "taken";
      if (response.status === 403) return "denied";
      if (response.status === 413) return "large";
      if ([415, 422].includes(response.status)) return "invalid";
      return "failed";
    } catch {
      return "uncertain";
    } finally {
      clearTimeout(timeout);
    }
  }

  async function uploadFile(file, final) {
    const type = uploadType(file);
    if (!type || file.size === 0) return "invalid";
    if (file.size > maxBytes) return "large";
    const uploadId = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
    while (final || nextSlot <= maxHp) {
      const slot = final ? "finale" : String(nextSlot);
      let result = await postPhoto(file, type, slot, uploadId);
      if (result === "uncertain") result = await postPhoto(file, type, slot, uploadId);
      if (final) return result;
      if (result === "saved" || result === "taken") nextSlot++;
      if (result !== "taken") return result;
    }
    return "limit";
  }

  const photoErrors = {
    denied: "Энэ урилга эсвэл сайтын хаягийг зөвшөөрөөгүй байна.",
    large: "12 МБ-аас бага зураг сонгоорой.",
    invalid: "JPG, PNG, WebP эсвэл HEIC/HEIF зураг сонгоорой.",
    limit: "10 зураг илгээгдсэн байна.",
    taken: "Энэ урилгын төгсгөлийн зураг өмнө нь хадгалагдсан.",
    uncertain: "Илгээлтийг баталгаажуулж чадсангүй.",
    failed: "Зургийг илгээж чадсангүй. Дахин оролдоод үзээрэй.",
  };

  $("revivePhoto").addEventListener("click", () => openPicker("reviveFile", "reviveStatus"));
  $("finalPhoto").addEventListener("click", () => openPicker("finalFile", "finalStatus"));

  async function sendSelected(input, final) {
    const validScreen = final ? screen === "finale" : screen === "platform" && runMode === "dead" && health === 0;
    if (!validScreen || busy || !input.files.length || !invite || !endpoint) return;
    const selected = Array.from(input.files);
    input.value = "";
    const status = final ? $("finalStatus") : $("reviveStatus");
    const count = final ? 1 : Math.min(selected.length, maxHp - health, maxHp - unlockedPhotos);
    if (count <= 0) return;
    let saved = 0;
    let error = "";
    busy = true;
    updateUploadButtons();
    try {
      for (const file of selected.slice(0, count)) {
        status.textContent = "…";
        const result = await uploadFile(file, final);
        if (result !== "saved") {
          error = photoErrors[result] || photoErrors.failed;
          break;
        }
        saved++;
        if (final) {
          finish();
          return;
        }
        unlockedPhotos++;
        setHealth(health + 1);
      }
      if (saved) setOverlay("dead");
      status.textContent = error;
    } finally {
      busy = false;
      updateUploadButtons();
    }
  }

  $("reviveFile").addEventListener("change", (event) => sendSelected(event.target, false));
  $("finalFile").addEventListener("change", (event) => sendSelected(event.target, true));

  const hero = window.LoveQuestArt.makeBackdrop($("heroArt"), true);
  const stage = window.LoveQuestArt.makeBackdrop($("stageArt"), false);
  let lastDraw = 0;
  let paintedScreen;
  function animate(time) {
    const platform = screen === "platform";
    if (platform || paintedScreen !== screen || (!reducedMotion.matches && time - lastDraw >= 35)) {
      animationTime = time;
      const visualTime = reducedMotion.matches ? 0 : time;
      if (screen === "intro") hero(visualTime);
      else if (platform) platformer.draw(time);
      else stage(visualTime);
      paintedScreen = screen;
      lastDraw = time;
    }
    requestAnimationFrame(animate);
  }

  initializeUploads();
  hero(0);
  requestAnimationFrame(animate);
})();

