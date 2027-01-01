/**
 * ============================================================
 *  MAIN APP ORCHESTRATION — Birthday Experience for Talita
 * ============================================================
 */
(function () {
  "use strict";

  const CFG = window.BIRTHDAY_CONFIG;
  const birthDate = new Date(CFG.birthDate);
  const birthMonth = birthDate.getMonth(); // 0 = Jan
  const birthDay = birthDate.getDate();    // 2
  const birthYear = birthDate.getFullYear();

  // Engines
  const fx = new window.BirthdayCanvasFX(
    document.getElementById("sky-canvas"),
    document.getElementById("fx-canvas")
  );
  const audio = new window.BirthdayAudio(CFG);

  // Storage keys
  const STORE_WISHES = "talita_bday_opened_wishes_v1";
  const STORE_LANTERNS = "talita_bday_lanterns_v1";

  // Helper: format Indonesian numbers
  const fmtInt = (n) => Math.floor(n).toLocaleString("id-ID");
  const pad2 = (n) => String(Math.floor(Math.max(0, n))).padStart(2, "0");
  const escapeHTML = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  // Toast helper
  let toastTimer = null;
  function showToast(msg, ms = 2800) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), ms);
  }

  // Safe localStorage helpers
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage quota full or unavailable — fail gracefully
    }
  }

  // ==========================================================
  // 1. HYDRATE PERSONALIZED TEXT FROM CONFIG
  // ==========================================================
  function getUpcomingBirthdayInfo(now = new Date()) {
    const currentYear = now.getFullYear();
    const thisYearBday = new Date(currentYear, birthMonth, birthDay, 0, 0, 0);
    const isTodayBirthday =
      now.getMonth() === birthMonth && now.getDate() === birthDay;

    let nextBday;
    let turningAge;

    if (isTodayBirthday) {
      nextBday = thisYearBday;
      turningAge = currentYear - birthYear;
    } else if (now < thisYearBday) {
      nextBday = thisYearBday;
      turningAge = currentYear - birthYear;
    } else {
      nextBday = new Date(currentYear + 1, birthMonth, birthDay, 0, 0, 0);
      turningAge = currentYear + 1 - birthYear;
    }

    return { isTodayBirthday, nextBday, turningAge };
  }

  function hydrateConfig() {
    const info = getUpcomingBirthdayInfo();
    const targetAge = info.turningAge;

    const displayName = CFG.fullName || CFG.name;

    document.title = `Selamat Ulang Tahun ke-${targetAge}, ${displayName} — 02.01.2008`;
    document.getElementById("gate-name").textContent = displayName;
    document.getElementById("hero-eyebrow").textContent = CFG.heroEyebrow;
    document.getElementById("hero-name").textContent = displayName;
    document.getElementById("hero-age").textContent = String(targetAge);
    document.getElementById("hero-birthdate").textContent = CFG.displayBirthDate;
    document.getElementById("hero-subtitle").textContent = CFG.heroSubtitle;
    document.getElementById("birth-date-inline").textContent = CFG.displayBirthDate;
    document.getElementById("chip-day").textContent = CFG.displayBirthDate;
    document.getElementById("chip-zodiac").textContent = CFG.zodiac;
    document.getElementById("chip-stone").textContent = CFG.birthstone;
    document.getElementById("chip-flower").textContent = CFG.birthFlower;
    document.getElementById("cake-badge-age").textContent = String(targetAge);
    document.getElementById("env-recipient").textContent = displayName;
    document.getElementById("env-monogram").textContent = CFG.monogram;
    document.getElementById("finale-name").textContent = displayName;
    document.getElementById("footer-name").textContent = displayName;
    document.getElementById("audio-title").textContent = CFG.songTitle;
    document.getElementById("letter-title").textContent = CFG.letterTitle;
    document.getElementById("letter-greeting").textContent = CFG.letterGreeting;
    document.getElementById("letter-signoff").textContent = CFG.senderSignOff;
    document.getElementById("letter-sender").textContent = CFG.senderName;
  }

  hydrateConfig();

  // ==========================================================
  // 2. OPENING GATE & LIVE COUNTDOWN
  // ==========================================================
  const gateScreen = document.getElementById("gate-screen");
  const countdownGrid = document.getElementById("countdown-grid");
  const gateReadyBadge = document.getElementById("gate-ready-badge");
  const gateReadyText = document.getElementById("gate-ready-text");
  const gateStatus = document.getElementById("gate-status");
  const gateHint = document.getElementById("gate-hint");
  const chapterNav = document.getElementById("chapter-nav");

  let gateOpened = false;
  let celebratedMidnight = false;
  let autoUnlockBound = false;

  document.body.classList.add("gate-locked");

  function unlockAudioOnFirstTap() {
    if (autoUnlockBound) return;
    autoUnlockBound = true;
    const handler = () => {
      if (audio.customEl) {
        audio.customEl.play().catch(() => {});
        audio.isPlaying = true;
        syncAudioUI(true);
      } else {
        audio.ensureContext();
        if (!audio.isPlaying) {
          audio.start();
        }
        syncAudioUI(true);
      }
      document.removeEventListener("pointerdown", handler);
    };
    document.addEventListener("pointerdown", handler, { once: true });
  }

  function updateCountdown() {
    const now = new Date();
    const { isTodayBirthday, nextBday, turningAge } = getUpcomingBirthdayInfo(now);

    if (isTodayBirthday) {
      countdownGrid.classList.add("hidden");
      gateReadyBadge.classList.remove("hidden");
      gateReadyText.textContent = `Selamat ulang tahun ke-${turningAge}, ${CFG.fullName || CFG.name}!`;
      gateStatus.textContent = "Hari spesialmu akhirnya tiba ✨";
      gateHint.textContent = "Membuka kejutan untukmu…";

      if (!celebratedMidnight) {
        celebratedMidnight = true;
        setTimeout(() => {
          if (!gateOpened) {
            enterCelebration();
            showToast(`Selamat ulang tahun ke-${turningAge}, ${CFG.name}! ✨`, 4500);
          }
        }, 700);
      }
      return;
    }

    const diff = Math.max(0, nextBday.getTime() - now.getTime());
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);

    document.getElementById("cd-days").textContent = pad2(days);
    document.getElementById("cd-hours").textContent = pad2(hours);
    document.getElementById("cd-mins").textContent = pad2(mins);
    document.getElementById("cd-secs").textContent = pad2(secs);

    countdownGrid.classList.remove("hidden");
    gateReadyBadge.classList.add("hidden");
    gateStatus.textContent = `Menuju ulang tahun ke-${turningAge} (${CFG.displayBirthDate.replace("2008", String(nextBday.getFullYear()))})`;
    gateHint.textContent = "Kejutan akan terbuka otomatis tepat pukul 00:00 WIB ✨";
  }

  function enterCelebration() {
    gateOpened = true;
    gateScreen.classList.add("dismissed");
    document.body.classList.remove("gate-locked");
    chapterNav.classList.add("visible");

    // Start music if browser allows, otherwise start automatically on first tap anywhere
    const ok = audio.start();
    syncAudioUI(ok);
    if (!audio.ctx || audio.ctx.state === "suspended") {
      unlockAudioOnFirstTap();
    }

    // Grand entrance burst
    setTimeout(() => {
      fx.burstConfetti(window.innerWidth / 2, window.innerHeight * 0.35, 110);
      fx.fireworkShow(5);
    }, 320);

    window.scrollTo({ top: 0, behavior: "instant" });
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  // ==========================================================
  // 3. AUDIO PLAYER TOGGLE
  // ==========================================================
  const eqBars = document.getElementById("eq-bars");
  const audioSub = document.getElementById("audio-sub");

  function syncAudioUI(playing) {
    eqBars.classList.toggle("playing", playing);
    audioSub.textContent = playing ? "Sedang berputar" : "Dijeda · ketuk untuk putar";
  }

  document.getElementById("audio-toggle").addEventListener("click", () => {
    const playing = audio.toggle();
    syncAudioUI(playing);
  });

  // ==========================================================
  // 4. LIVE LIFE STATISTICS (SINCE 2 JAN 2008)
  // ==========================================================
  function updateLifeStats() {
    const now = new Date();
    const elapsedMs = Math.max(0, now.getTime() - birthDate.getTime());
    const totalSeconds = elapsedMs / 1000;
    const totalMinutes = totalSeconds / 60;
    const totalHours = totalMinutes / 60;
    const totalDays = totalHours / 24;

    // Exact completed years
    let years = now.getFullYear() - birthYear;
    const annivThisYear = new Date(now.getFullYear(), birthMonth, birthDay, 0, 0, 0);
    if (now < annivThisYear) years -= 1;

    const hoursRem = Math.floor(totalHours % 24);
    const minsRem = Math.floor(totalMinutes % 60);
    const secsRem = Math.floor(totalSeconds % 60);

    document.getElementById("life-years").textContent = String(Math.max(0, years));
    document.getElementById("life-days").textContent = fmtInt(totalDays);
    document.getElementById("life-hours").textContent = pad2(hoursRem);
    document.getElementById("life-mins").textContent = pad2(minsRem);
    document.getElementById("life-secs").textContent = pad2(secsRem);

    // Fun poetic estimates
    const heartbeats = totalMinutes * 72; // ~72 bpm average
    const fullMoons = totalDays / 29.53059;
    // Earth travels ~940 million km per year (~2.573 million km/day)
    const orbitMillionsKm = (totalDays * 940) / 365.2422;

    document.getElementById("stat-heartbeats").textContent = `${(heartbeats / 1e6).toFixed(1).replace(".", ",")} jt`;
    document.getElementById("stat-moons").textContent = fmtInt(fullMoons);
    document.getElementById("stat-orbit").textContent = `${fmtInt(orbitMillionsKm)} jt`;
  }

  updateLifeStats();
  setInterval(updateLifeStats, 1000);

  // ==========================================================
  // 5. INTERACTIVE BIRTHDAY CAKE + MIC BLOW DETECTION
  // ==========================================================
  const CANDLE_COUNT = 5;
  const candlesRow = document.getElementById("candles-row");
  const cakeStatus = document.getElementById("cake-status");
  const wishAurora = document.getElementById("wish-aurora");
  const micBtn = document.getElementById("mic-btn");
  const micBtnLabel = document.getElementById("mic-btn-label");
  const relightBtn = document.getElementById("relight-btn");
  const micMeter = document.getElementById("mic-meter");
  const micFill = document.getElementById("mic-fill");
  const wishBox = document.getElementById("wish-box");

  let candleStates = Array(CANDLE_COUNT).fill(true);
  let micStream = null;
  let micCtx = null;
  let micRaf = null;

  function renderCandles() {
    candlesRow.innerHTML = "";
    candleStates.forEach((isLit, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `candle${isLit ? "" : " out"}`;
      btn.setAttribute("aria-label", isLit ? `Tiup lilin ${idx + 1}` : `Lilin ${idx + 1} sudah padam`);
      btn.innerHTML = `<span class="wick"></span><span class="flame"></span>`;
      btn.addEventListener("click", () => extinguishCandle(idx));
      candlesRow.appendChild(btn);
    });
    updateCakeStatus();
  }

  function spawnSmoke(candleEl) {
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        const puff = document.createElement("span");
        puff.className = "smoke-puff";
        candleEl.appendChild(puff);
        setTimeout(() => puff.remove(), 2000);
      }, i * 180);
    }
  }

  function extinguishCandle(idx) {
    if (!candleStates[idx]) return;
    candleStates[idx] = false;
    const el = candlesRow.children[idx];
    if (el) {
      el.classList.add("out");
      el.setAttribute("aria-label", `Lilin ${idx + 1} sudah padam`);
      spawnSmoke(el);
    }
    audio.sfxSparkle();
    updateCakeStatus();
  }

  function relightCandles() {
    candleStates = Array(CANDLE_COUNT).fill(true);
    wishAurora.classList.remove("lit");
    wishBox.classList.add("hidden");
    relightBtn.classList.add("hidden");
    renderCandles();
    showToast("Lilin menyala kembali ✨");
  }

  function updateCakeStatus() {
    const remaining = candleStates.filter(Boolean).length;
    if (remaining > 0) {
      cakeStatus.textContent = `${remaining} lilin masih menyala — siap membuat permohonan?`;
      return;
    }

    // All candles extinguished!
    stopMic();
    cakeStatus.textContent = "Permohonanmu sudah diterbangkan ke langit malam ✨";
    wishAurora.classList.add("lit");
    wishBox.classList.remove("hidden");
    relightBtn.classList.remove("hidden");

    audio.sfxWishComplete();
    fx.burstConfetti(window.innerWidth / 2, window.innerHeight * 0.45, 110);
    fx.fireworkShow(5);
  }

  function stopMic() {
    if (micRaf) cancelAnimationFrame(micRaf);
    micRaf = null;
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    if (micCtx) {
      micCtx.close().catch(() => {});
      micCtx = null;
    }
    micMeter.classList.add("hidden");
    micBtnLabel.textContent = "Gunakan Mikrofon";
    micFill.style.width = "0%";
  }

  async function toggleMic() {
    if (micStream) {
      stopMic();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("Browser tidak mendukung mikrofon — ketuk tiap lilinnya langsung ya.");
      return;
    }
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      micCtx = new AudioCtx();
      const source = micCtx.createMediaStreamSource(micStream);
      const analyser = micCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      micMeter.classList.remove("hidden");
      micBtnLabel.textContent = "Matikan Mikrofon";
      showToast("Mikrofon aktif! Tiuplah perlahan ke arah layar.");

      let loudFrames = 0;
      const detect = () => {
        if (!micStream) return;
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        const pct = Math.min(100, (avg / 85) * 100);
        micFill.style.width = `${pct}%`;

        if (avg > 44) {
          loudFrames += 1;
          if (loudFrames >= 4) {
            const nextLit = candleStates.findIndex(Boolean);
            if (nextLit >= 0) extinguishCandle(nextLit);
            loudFrames = 0;
          }
        } else {
          loudFrames = Math.max(0, loudFrames - 1);
        }
        micRaf = requestAnimationFrame(detect);
      };
      detect();
    } catch {
      showToast("Izin mikrofon ditolak — kamu tetap bisa ketuk tiap lilinnya langsung.");
      stopMic();
    }
  }

  micBtn.addEventListener("click", toggleMic);
  relightBtn.addEventListener("click", relightCandles);
  renderCandles();

  // Wish Lantern Form (with localStorage persistence)
  const wishForm = document.getElementById("wish-form");
  const wishInput = document.getElementById("wish-input");
  const releasedWishesEl = document.getElementById("released-wishes");
  let savedLanterns = loadJSON(STORE_LANTERNS, []);

  function renderLanternChips() {
    releasedWishesEl.innerHTML = "";
    savedLanterns.forEach((txt) => {
      const chip = document.createElement("span");
      chip.className = "lantern-chip";
      chip.textContent = `🏮 ${txt}`;
      releasedWishesEl.appendChild(chip);
    });
  }

  wishForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = wishInput.value.trim();
    if (!val) return;

    fx.releaseLantern(val);
    audio.sfxChime();
    savedLanterns.unshift(val);
    savedLanterns = savedLanterns.slice(0, 6);
    saveJSON(STORE_LANTERNS, savedLanterns);
    renderLanternChips();

    wishInput.value = "";
    showToast("Lentera harapanmu sudah terbang ke langit ✨");
  });

  renderLanternChips();

  // ==========================================================
  // 6. POLAROID GALLERY + CUSTOM PHOTO UPLOAD + LIGHTBOX
  // ==========================================================
  const polaroidGrid = document.getElementById("polaroid-grid");
  const lightbox = document.getElementById("lightbox");
  const lightboxMedia = document.getElementById("lightbox-media");

  function buildArtSVG(motif, palette) {
    const [bg, accent, light] = palette || ["#2c1b29", "#e8b4a0", "#faf1e4"];
    const shapes = {
      star: `<path d="M50 14 L58 38 L84 40 L63 56 L70 82 L50 67 L30 82 L37 56 L16 40 L42 38 Z" fill="${light}" fill-opacity="0.92"/><circle cx="50" cy="48" r="24" fill="none" stroke="${accent}" stroke-width="1.2" stroke-dasharray="3 4"/>`,
      moon: `<path d="M62 20 A30 30 0 1 0 80 68 A24 24 0 1 1 62 20 Z" fill="${light}"/><circle cx="30" cy="28" r="2.2" fill="${accent}"/><circle cx="72" cy="26" r="1.6" fill="${light}"/><circle cx="78" cy="48" r="1.4" fill="${accent}"/>`,
      flower: `<g fill="${light}" fill-opacity="0.88"><ellipse cx="50" cy="30" rx="10" ry="18"/><ellipse cx="50" cy="70" rx="10" ry="18"/><ellipse cx="30" cy="50" rx="18" ry="10"/><ellipse cx="70" cy="50" rx="18" ry="10"/></g><circle cx="50" cy="50" r="10" fill="${accent}"/>`,
      horizon: `<circle cx="50" cy="54" r="22" fill="${accent}" fill-opacity="0.85"/><path d="M8 66 Q30 56 50 64 T92 62 L92 92 L8 92 Z" fill="${bg}"/><path d="M12 66 Q50 58 88 66" fill="none" stroke="${light}" stroke-width="1.5" stroke-opacity="0.7"/>`,
      spark: `<path d="M50 10 Q54 44 88 50 Q54 56 50 90 Q46 56 12 50 Q46 44 50 10 Z" fill="${light}"/><circle cx="26" cy="26" r="3" fill="${accent}"/><circle cx="76" cy="74" r="3.5" fill="${accent}"/><circle cx="74" cy="28" r="2" fill="${light}"/>`
    };
    return `
      <div class="polaroid-art" style="background: radial-gradient(circle at 35% 28%, ${accent}66, ${bg} 76%);">
        <svg viewBox="0 0 100 100" aria-hidden="true">${shapes[motif] || shapes.star}</svg>
      </div>
    `;
  }

  function getAllMemories() {
    return CFG.memories;
  }

  function renderGallery() {
    const items = getAllMemories();
    const tilts = [-2.4, 1.8, -1.2, 2.2, -1.6, 1.4];
    polaroidGrid.innerHTML = "";

    // Special centered Photostrip Showcase when there's only 1 photo
    if (items.length === 1) {
      const item = items[0];
      const safeTitle = escapeHTML(item.title);
      const safeDate = escapeHTML(item.date);
      const safeCaption = escapeHTML(item.caption);
      const mediaHTML = item.image
        ? `<img src="${escapeHTML(item.image)}" alt="${safeTitle}" />`
        : buildArtSVG(item.motif, item.palette);

      polaroidGrid.classList.add("single-mode");

      const wrap = document.createElement("div");
      wrap.className = "featured-strip-wrap";
      const card = document.createElement("button");
      card.type = "button";
      card.className = "featured-strip";
      card.setAttribute("aria-label", `Perbesar foto ${item.title}`);
      card.innerHTML = `
        ${mediaHTML}
        <span class="featured-strip-stamp">${safeDate}</span>
      `;
      card.addEventListener("click", () => openLightbox(item));
      wrap.appendChild(card);

      const story = document.createElement("aside");
      story.className = "featured-story glass-card";
      story.innerHTML = `
        <span class="featured-story-date">${safeDate}</span>
        <h3 class="featured-story-title">${safeTitle}</h3>
        <p class="featured-story-caption">${safeCaption}</p>
        <p class="featured-story-quote">“Teteh Psikolog dan kembarannya”</p>
        <button class="btn-primary btn-sm" type="button" id="open-featured-photo">Lihat Foto Penuh</button>
      `;
      story.querySelector("#open-featured-photo").addEventListener("click", () => openLightbox(item));

      polaroidGrid.appendChild(wrap);
      polaroidGrid.appendChild(story);
      return;
    }

    polaroidGrid.classList.remove("single-mode");

    items.forEach((item, idx) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "polaroid";
      card.style.setProperty("--tilt", `${tilts[idx % tilts.length]}deg`);

      const safeTitle = escapeHTML(item.title);
      const safeDate = escapeHTML(item.date);
      const safeCaption = escapeHTML(item.caption);
      const mediaHTML = item.image
        ? `<img src="${escapeHTML(item.image)}" alt="${safeTitle}" loading="lazy" />`
        : buildArtSVG(item.motif, item.palette);

      card.innerHTML = `
        <div class="polaroid-media">${mediaHTML}</div>
        <span class="polaroid-date">${safeDate}</span>
        <h3 class="polaroid-title">${safeTitle}</h3>
        <p class="polaroid-caption">${safeCaption}</p>
      `;

      card.addEventListener("click", () => openLightbox(item));
      polaroidGrid.appendChild(card);
    });
  }

  function openLightbox(item) {
    lightboxMedia.innerHTML = item.image
      ? `<img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)}" />`
      : buildArtSVG(item.motif, item.palette);
    document.getElementById("lightbox-date").textContent = item.date;
    document.getElementById("lightbox-title").textContent = item.title;
    document.getElementById("lightbox-caption").textContent = item.caption;
    lightbox.classList.remove("hidden");
    audio.sfxFlip();
  }

  function closeLightbox() {
    lightbox.classList.add("hidden");
  }

  document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  renderGallery();

  // ==========================================================
  // 7. 19 FLIP WISH CARDS
  // ==========================================================
  const wishesGrid = document.getElementById("wishes-grid");
  const wishesProgress = document.getElementById("wishes-progress");
  let openedWishes = new Set(loadJSON(STORE_WISHES, []));

  function updateWishProgress() {
    wishesProgress.textContent = `${openedWishes.size} / ${CFG.wishes.length} terbuka`;
  }

  function renderWishes() {
    wishesGrid.innerHTML = "";
    CFG.wishes.forEach((w) => {
      const card = document.createElement("button");
      card.type = "button";
      const isOpen = openedWishes.has(w.num);
      card.className = `wish-card${isOpen ? " flipped" : ""}`;
      card.setAttribute("aria-label", `Kartu doa nomor ${w.num}`);
      card.innerHTML = `
        <div class="wish-card-inner">
          <div class="wish-face wish-front">
            <span class="wish-num">${w.num}</span>
            <div class="wish-front-bottom">
              <span>${w.tag}</span>
              <span>Buka →</span>
            </div>
          </div>
          <div class="wish-face wish-back">
            <span class="wish-tag">Doa ${w.num} · ${w.tag}</span>
            <p class="wish-text">${w.text}</p>
          </div>
        </div>
      `;

      card.addEventListener("click", () => {
        const flipped = card.classList.toggle("flipped");
        if (flipped) {
          openedWishes.add(w.num);
          audio.sfxFlip();
        } else {
          openedWishes.delete(w.num);
        }
        saveJSON(STORE_WISHES, Array.from(openedWishes));
        updateWishProgress();

        if (openedWishes.size === CFG.wishes.length && flipped) {
          fx.burstConfetti(window.innerWidth / 2, window.innerHeight * 0.5, 95);
          audio.sfxChime();
          showToast("Semua 19 doa sudah terbuka! Semoga semuanya terkabul ✨", 4000);
        }
      });

      wishesGrid.appendChild(card);
    });
    updateWishProgress();
  }

  document.getElementById("reveal-all-wishes").addEventListener("click", () => {
    CFG.wishes.forEach((w) => openedWishes.add(w.num));
    saveJSON(STORE_WISHES, Array.from(openedWishes));
    renderWishes();
    audio.sfxChime();
    fx.burstConfetti(window.innerWidth / 2, window.innerHeight * 0.5, 80);
  });

  document.getElementById("reset-wishes").addEventListener("click", () => {
    openedWishes.clear();
    saveJSON(STORE_WISHES, []);
    renderWishes();
  });

  renderWishes();

  // ==========================================================
  // 8. WAX-SEALED ENVELOPE & TYPEWRITER LETTER
  // ==========================================================
  const envelope = document.getElementById("envelope");
  const letterPaper = document.getElementById("letter-paper");
  const letterBody = document.getElementById("letter-body");
  const letterSignature = document.getElementById("letter-signature");
  const letterActions = document.getElementById("letter-actions");
  const letterSkipBtn = document.getElementById("letter-skip-btn");

  let typingTimer = null;
  let typingActive = false;

  function renderFullLetter() {
    clearTimeout(typingTimer);
    typingActive = false;
    letterBody.innerHTML = "";
    CFG.letterParagraphs.forEach((para) => {
      const p = document.createElement("p");
      p.textContent = para;
      letterBody.appendChild(p);
    });
    letterSignature.classList.remove("hidden");
    letterActions.classList.remove("hidden");
    letterSkipBtn.classList.add("hidden");
  }

  function startTypewriterLetter() {
    clearTimeout(typingTimer);
    typingActive = true;
    letterBody.innerHTML = "";
    letterSignature.classList.add("hidden");
    letterActions.classList.add("hidden");
    letterSkipBtn.classList.remove("hidden");

    const paras = CFG.letterParagraphs;
    let pIdx = 0;
    let cIdx = 0;
    let currentP = document.createElement("p");
    letterBody.appendChild(currentP);

    const tick = () => {
      if (!typingActive) return;
      const text = paras[pIdx];
      currentP.textContent = text.slice(0, cIdx + 1);
      cIdx += 1;

      if (cIdx >= text.length) {
        pIdx += 1;
        cIdx = 0;
        if (pIdx >= paras.length) {
          typingActive = false;
          letterSignature.classList.remove("hidden");
          letterActions.classList.remove("hidden");
          letterSkipBtn.classList.add("hidden");
          audio.sfxChime();
          return;
        }
        currentP = document.createElement("p");
        letterBody.appendChild(currentP);
        typingTimer = setTimeout(tick, 320);
      } else {
        const ch = text[cIdx - 1];
        const pause = ch === "." || ch === "," ? 52 : 16;
        typingTimer = setTimeout(tick, pause);
      }
    };
    tick();
  }

  document.getElementById("open-letter-btn").addEventListener("click", () => {
    audio.sfxChime();
    envelope.classList.add("opening");
    setTimeout(() => {
      envelope.classList.add("hidden");
      letterPaper.classList.remove("hidden");
      startTypewriterLetter();
    }, 620);
  });

  letterSkipBtn.addEventListener("click", renderFullLetter);

  document.getElementById("close-letter-btn").addEventListener("click", () => {
    clearTimeout(typingTimer);
    typingActive = false;
    letterPaper.classList.add("hidden");
    envelope.classList.remove("hidden", "opening");
  });

  // ==========================================================
  // 9. INTERACTIVE FIREWORKS FINALE & SPARKLE CURSOR
  // ==========================================================
  const skyFinale = document.getElementById("langit");
  skyFinale.addEventListener("click", (e) => {
    if (e.target.closest("button, a")) return;
    fx.launchFirework(e.clientX, Math.min(e.clientY, window.innerHeight * 0.58));
    audio.sfxSparkle();
  });

  document.getElementById("finale-show-btn").addEventListener("click", () => {
    audio.sfxWishComplete();
    fx.fireworkShow(10);
    fx.burstConfetti(window.innerWidth / 2, window.innerHeight * 0.35, 110);
  });

  document.getElementById("scroll-top-btn").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Keyboard Escape closes lightbox
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !lightbox.classList.contains("hidden")) {
      closeLightbox();
    }
  });

  // Subtle mouse trail sparkles (throttled)
  let lastSparkle = 0;
  window.addEventListener("pointermove", (e) => {
    const now = performance.now();
    if (now - lastSparkle > 65) {
      fx.sprinkle(e.clientX, e.clientY);
      lastSparkle = now;
    }
  });

  // ==========================================================
  // 10. SCROLL REVEAL & ACTIVE CHAPTER INDICATOR
  // ==========================================================
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
        }
      });
    },
    { threshold: 0.14 }
  );
  document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

  const navLinks = Array.from(document.querySelectorAll(".chapter-nav a"));
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach((a) => a.classList.toggle("active", a.dataset.nav === id));
      });
    },
    { rootMargin: "-40% 0px -45% 0px" }
  );
  document.querySelectorAll("main .section").forEach((sec) => navObserver.observe(sec));
})();
