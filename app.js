(function () {
  "use strict";

  const STORAGE_KEYS = {
    HEART_COUNT: "lin_bday_heart_count",
    CLAIMED_COUPONS: "lin_bday_claimed_coupons",
    LIKED_PHOTOS: "lin_bday_liked_photos",
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  let config = deepClone(window.BIRTHDAY_CONFIG || {});
  let activeCategory = "All";
  let currentNoteIndex = 0;
  let currentLightboxIndex = 0;
  let filteredPhotosCache = [];
  let activeVideoIndex = 0;
  let demoTimer = null;
  let demoRunning = false;
  let demoProgress = 0;
  let candlesBlown = [false, false, false, false, false];
  let musicPlaying = false;
  let musicBoxTimer = null;
  let audioCtx = null;

  // ---------------------------------------------------------------------------
  // Utility Helpers
  // ---------------------------------------------------------------------------
  function $(id) {
    return document.getElementById(id);
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === "string") el.textContent = text;
    return el;
  }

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
      // Ignore storage errors in restricted browsing contexts
    }
  }

  function buildArtPlaceholder(title, subtitle, palette) {
    const colors = Array.isArray(palette) && palette.length >= 3
      ? palette
      : ["#f6d5c9", "#e8a598", "#7d4f50"];

    const wrap = createEl("div", "art-placeholder");
    wrap.style.background = `radial-gradient(circle at 25% 20%, ${colors[0]}, transparent 60%), linear-gradient(135deg, ${colors[1]}, ${colors[2]})`;

    const inner = createEl("div", "art-placeholder-inner");
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "32");
    svg.setAttribute("height", "32");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.6");
    svg.innerHTML =
      '<rect x="3" y="5" width="18" height="14" rx="3"></rect><circle cx="8.5" cy="10.5" r="1.5"></circle><path d="M21 16l-5-4.5L7 19"></path>';

    const label = createEl("span", "art-placeholder-label", title || "Our Memory");
    const sub = createEl("span", "art-placeholder-sub", subtitle || "Add your photo in config.js");

    inner.appendChild(svg);
    inner.appendChild(label);
    inner.appendChild(sub);
    wrap.appendChild(inner);
    return wrap;
  }

  // ---------------------------------------------------------------------------
  // Ambient Particles & Confetti Engine
  // ---------------------------------------------------------------------------
  const confettiParticles = [];
  let confettiAnimating = false;

  function launchConfetti(count = 90) {
    const canvas = $("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const palette = ["#e07a7a", "#f4a261", "#ffd166", "#f2b5d4", "#a8dadc", "#c8646c"];
    for (let i = 0; i < count; i++) {
      confettiParticles.push({
        x: window.innerWidth * (0.2 + Math.random() * 0.6),
        y: window.innerHeight * 0.35 + (Math.random() - 0.5) * 80,
        vx: (Math.random() - 0.5) * 11,
        vy: -Math.random() * 9 - 3,
        size: 6 + Math.random() * 6,
        color: palette[i % palette.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
        alpha: 1,
      });
    }

    if (confettiAnimating) return;
    confettiAnimating = true;

    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = confettiParticles.length - 1; i >= 0; i--) {
        const p = confettiParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.26;
        p.vx *= 0.99;
        p.rotation += p.vRot;
        p.alpha -= 0.0085;

        if (p.alpha <= 0 || p.y > canvas.height + 30) {
          confettiParticles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
        ctx.restore();
      }

      if (confettiParticles.length > 0) {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confettiAnimating = false;
      }
    }

    requestAnimationFrame(tick);
  }

  function initAmbientCanvas() {
    const canvas = $("ambient-canvas");
    if (!canvas) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext("2d");
    const orbs = [];

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    for (let i = 0; i < 24; i++) {
      orbs.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: 2 + Math.random() * 4.5,
        vy: -0.18 - Math.random() * 0.35,
        vx: (Math.random() - 0.5) * 0.25,
        alpha: 0.14 + Math.random() * 0.25,
      });
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const o of orbs) {
        o.x += o.vx;
        o.y += o.vy;
        if (o.y < -12) {
          o.y = canvas.height + 12;
          o.x = Math.random() * canvas.width;
        }
        if (o.x < -12) o.x = canvas.width + 12;
        if (o.x > canvas.width + 12) o.x = -12;

        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200, 100, 108, ${o.alpha})`;
        ctx.fill();
      }
      requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);
  }

  // ---------------------------------------------------------------------------
  // "Perfect" (Slowed + Reverb Version) Audio Engine + Custom MP3 Reverb
  // ---------------------------------------------------------------------------
  const NOTE_HZ = {
    Db3: 138.59,
    Eb3: 155.56,
    F3: 174.61,
    G3: 196.0,
    Ab3: 207.65,
    Bb3: 233.08,
    C4: 261.63,
    Db4: 277.18,
    Eb4: 311.13,
    F4: 349.23,
    G4: 392.0,
    Ab4: 415.3,
    Bb4: 466.16,
    C5: 523.25,
    Db5: 554.37,
    Eb5: 622.25,
    F5: 698.46,
    G5: 783.99,
    Ab5: 830.61,
  };

  // 8 bars in 6/8 sway (Ab -> Fm -> Db -> Eb, Verse & Chorus-inspired motif)
  const PERFECT_BARS = [
    {
      arp: ["Ab3", "Eb4", "Ab4", "C5", "Ab4", "Eb4"],
      pad: ["Ab3", "Eb4"],
      melody: { 0: ["Eb5", 2], 2: ["F5", 1], 3: ["Ab5", 3] },
    },
    {
      arp: ["F3", "C4", "F4", "Ab4", "F4", "C4"],
      pad: ["F3", "C4"],
      melody: { 0: ["Ab5", 2], 2: ["G5", 1], 3: ["F5", 2], 5: ["Eb5", 1] },
    },
    {
      arp: ["Db3", "Ab3", "Db4", "F4", "Db4", "Ab3"],
      pad: ["Db3", "Ab3"],
      melody: { 0: ["F5", 3], 3: ["Eb5", 2], 5: ["Db5", 1] },
    },
    {
      arp: ["Eb3", "Bb3", "Eb4", "G4", "Eb4", "Bb3"],
      pad: ["Eb3", "Bb3"],
      melody: { 0: ["Eb5", 4], 4: ["C5", 1], 5: ["Db5", 1] },
    },
    {
      arp: ["Ab3", "Eb4", "Ab4", "C5", "Ab4", "Eb4"],
      pad: ["Ab3", "Eb4"],
      melody: { 0: ["Eb5", 2], 2: ["F5", 1], 3: ["Eb5", 2], 5: ["C5", 1] },
    },
    {
      arp: ["F3", "C4", "F4", "Ab4", "F4", "C4"],
      pad: ["F3", "C4"],
      melody: { 0: ["C5", 2], 2: ["Db5", 1], 3: ["Eb5", 2], 5: ["C5", 1] },
    },
    {
      arp: ["Db3", "Ab3", "Db4", "F4", "Db4", "Ab3"],
      pad: ["Db3", "Ab3"],
      melody: { 0: ["Db5", 2], 2: ["C5", 1], 3: ["Bb4", 3] },
    },
    {
      arp: ["Eb3", "Bb3", "Eb4", "G4", "Eb4", "Bb3"],
      pad: ["Eb3", "Bb3"],
      melody: { 0: ["Ab4", 5] },
    },
  ];

  let audioBus = null;
  let mediaElementSource = null;

  function createHallImpulse(ctx, seconds = 3.4, decay = 2.6) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = Math.random() * 2 - 1;
        // Gentle lowpass smoothing inside the tail for warm hall reverb
        prev = prev * 0.55 + white * 0.45;
        data[i] = prev * env;
      }
    }
    return impulse;
  }

  function ensureAudioGraph() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    if (!audioBus) {
      const masterFilter = audioCtx.createBiquadFilter();
      masterFilter.type = "lowpass";
      masterFilter.frequency.value = 3200;

      const dryGain = audioCtx.createGain();
      const wetGain = audioCtx.createGain();
      const convolver = audioCtx.createConvolver();
      convolver.buffer = createHallImpulse(audioCtx, 3.4, 2.5);

      masterFilter.connect(dryGain);
      masterFilter.connect(convolver);
      convolver.connect(wetGain);
      dryGain.connect(audioCtx.destination);
      wetGain.connect(audioCtx.destination);

      audioBus = { masterFilter, dryGain, wetGain };
    }

    const reverbOn = !config.music || config.music.reverbEnabled !== false;
    audioBus.dryGain.gain.setTargetAtTime(reverbOn ? 0.52 : 0.85, audioCtx.currentTime, 0.05);
    audioBus.wetGain.gain.setTargetAtTime(reverbOn ? 0.68 : 0.0, audioCtx.currentTime, 0.05);

    return audioBus;
  }

  function triggerTone(freq, startTime, durationSec, peakGain, type = "sine") {
    const bus = ensureAudioGraph();
    if (!bus || !freq) return;

    const osc = audioCtx.createOscillator();
    const overtone = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    const overtoneGain = audioCtx.createGain();
    overtoneGain.gain.setValueAtTime(0.14, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.045);
    gain.gain.exponentialRampToValueAtTime(peakGain * 0.45, startTime + durationSec * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(bus.masterFilter);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + durationSec + 0.08);
    overtone.stop(startTime + durationSec + 0.08);
  }

  function playPerfectStep(stepIndex) {
    if (!musicPlaying) return;
    ensureAudioGraph();
    if (!audioCtx) return;

    const reverbOn = !config.music || config.music.reverbEnabled !== false;
    const stepMs = reverbOn ? 430 : 365; // Slowed feel when reverb is active
    const stepSec = stepMs / 1000;

    const totalSteps = PERFECT_BARS.length * 6;
    const wrapped = stepIndex % totalSteps;
    const barIdx = Math.floor(wrapped / 6);
    const beatInBar = wrapped % 6;
    const bar = PERFECT_BARS[barIdx];
    const now = audioCtx.currentTime + 0.02;

    // 6/8 arpeggiated piano note
    const arpNote = bar.arp[beatInBar];
    triggerTone(NOTE_HZ[arpNote], now, stepSec * 2.4, beatInBar === 0 ? 0.065 : 0.045, "sine");

    // Soft sustained pad chord at start of each bar
    if (beatInBar === 0 && Array.isArray(bar.pad)) {
      bar.pad.forEach((padNote) => {
        triggerTone(NOTE_HZ[padNote], now, stepSec * 5.8, 0.026, "triangle");
      });
    }

    // Melody line
    const melodyEntry = bar.melody && bar.melody[beatInBar];
    if (melodyEntry) {
      const [melNote, beats] = melodyEntry;
      triggerTone(NOTE_HZ[melNote], now, stepSec * beats * 1.18, 0.075, "sine");
    }

    musicBoxTimer = window.setTimeout(() => playPerfectStep(stepIndex + 1), stepMs);
  }

  function updateMusicButton() {
    const btn = $("music-toggle-btn");
    const label = $("music-label");
    if (!btn || !label) return;
    btn.classList.toggle("is-playing", musicPlaying);
    btn.setAttribute("aria-pressed", String(musicPlaying));
    const songTitle = (config.music && config.music.title) || "Perfect — Ed Sheeran (Reverb Version)";
    label.textContent = musicPlaying ? songTitle : `Play · ${songTitle}`;
    btn.title = songTitle;
  }

  function startMusic() {
    const audio = $("bg-audio");
    const customSrc = config.music && config.music.audioSrc;
    const reverbOn = !config.music || config.music.reverbEnabled !== false;
    musicPlaying = true;
    updateMusicButton();

    if (customSrc && audio) {
      if (audio.getAttribute("src") !== customSrc) {
        audio.setAttribute("src", customSrc);
      }
      audio.volume = 0.72;
      audio.playbackRate = reverbOn ? (config.music.slowedRate || 0.9) : 1.0;
      if ("preservesPitch" in audio) {
        audio.preservesPitch = !reverbOn;
      }

      // Route uploaded/same-origin MP3 through hall reverb when supported
      try {
        const bus = ensureAudioGraph();
        if (bus && !mediaElementSource) {
          mediaElementSource = audioCtx.createMediaElementSource(audio);
          mediaElementSource.connect(bus.masterFilter);
        }
      } catch {
        // Fallback to direct <audio> playback if CORS restricts MediaElementSource
      }

      audio.play().catch(() => {
        musicPlaying = false;
        updateMusicButton();
      });
    } else {
      window.clearTimeout(musicBoxTimer);
      playPerfectStep(0);
    }
  }

  function stopMusic() {
    const audio = $("bg-audio");
    musicPlaying = false;
    updateMusicButton();
    window.clearTimeout(musicBoxTimer);
    if (audio && !audio.paused) {
      audio.pause();
    }
  }

  // ---------------------------------------------------------------------------
  // Text & Hero Rendering
  // ---------------------------------------------------------------------------
  function renderBindings() {
    document.title = `Happy Birthday, ${config.recipientName || "Love"} — Interactive Keepsake`;

    document.querySelectorAll("[data-bind]").forEach((el) => {
      const key = el.getAttribute("data-bind");
      if (config[key] !== undefined) {
        el.textContent = config[key];
      }
    });

    $("intro-greeting").textContent = config.introGreeting || "For my favorite person";
    $("intro-prompt").textContent = config.introPrompt || "Tap the wax seal to open your birthday surprise";
    $("hero-title").textContent = config.heroTitle || `Happy Birthday, ${config.recipientName}`;
    $("hero-subtitle").textContent = config.heroSubtitle || "";
    $("hero-date-chip").textContent = config.birthdayDate || "";
    $("hero-milestone-chip").textContent = config.milestoneText || "";

    renderHeroPolaroid();
  }

  function createPhotoElement(photo, fallbackSubtitle) {
    const img = document.createElement("img");
    img.src = photo.src;
    img.alt = photo.title || "Birthday memory";
    img.loading = "lazy";
    img.addEventListener("error", () => {
      const isHeic = /\.heic$/i.test(photo.src || "");
      const note = isHeic
        ? "HEIC photo — view on Safari/iPhone or convert to .JPG"
        : fallbackSubtitle || photo.date || "Memory";
      const placeholder = buildArtPlaceholder(photo.title, note, photo.palette);
      if (img.parentNode) {
        img.parentNode.replaceChild(placeholder, img);
      }
    });
    return img;
  }

  function renderHeroPolaroid() {
    const container = $("hero-polaroid-media");
    const captionEl = $("hero-polaroid-caption");
    if (!container) return;
    container.innerHTML = "";

    const photos = config.photos || [];
    const firstWebPhoto =
      photos.find((p) => p.src && /\.(jpe?g|png|webp|gif)$/i.test(p.src)) ||
      photos.find((p) => Boolean(p.src));

    if (firstWebPhoto) {
      container.appendChild(createPhotoElement(firstWebPhoto, "Favorite chapter & counting"));
      captionEl.textContent = firstWebPhoto.title || "Favorite chapter & counting";
    } else {
      const firstPhoto = photos[0] || {};
      container.appendChild(
        buildArtPlaceholder(
          `For ${config.recipientName || "You"}`,
          "Preview or add your favorite photo",
          firstPhoto.palette
        )
      );
      captionEl.textContent = "Favorite chapter & counting";
    }
  }

  // ---------------------------------------------------------------------------
  // Love Letter & Jar of Notes
  // ---------------------------------------------------------------------------
  function renderLetter(animate = true) {
    const letter = config.letter || {};
    $("letter-heading").textContent = letter.heading || "A Letter For Your Birthday";
    $("letter-date-label").textContent = letter.dateLabel || "Written with all my heart";
    $("letter-signoff").textContent = letter.signOff || "Forever yours,";

    const body = $("letter-paragraphs");
    body.innerHTML = "";
    const paragraphs = Array.isArray(letter.paragraphs) ? letter.paragraphs : [];

    paragraphs.forEach((text, index) => {
      const p = createEl("p", "", text);
      body.appendChild(p);
      if (animate) {
        window.setTimeout(() => p.classList.add("is-visible"), 140 * (index + 1));
      } else {
        p.classList.add("is-visible");
      }
    });
  }

  function renderNote(animate = false) {
    const notes = config.loveNotes || [];
    if (notes.length === 0) return;
    const safeIdx = ((currentNoteIndex % notes.length) + notes.length) % notes.length;
    currentNoteIndex = safeIdx;

    const card = $("note-card-display");
    $("note-text").textContent = notes[safeIdx];
    $("notes-counter").textContent = `Note ${safeIdx + 1} of ${notes.length}`;

    if (animate && card) {
      card.classList.remove("flip");
      void card.offsetWidth;
      card.classList.add("flip");
    }
  }

  // ---------------------------------------------------------------------------
  // Photo Gallery & Lightbox
  // ---------------------------------------------------------------------------
  function renderPhotoFilters() {
    const filtersEl = $("photo-filters");
    if (!filtersEl) return;
    filtersEl.innerHTML = "";

    const categories = ["All", ...new Set((config.photos || []).map((p) => p.category).filter(Boolean))];
    categories.forEach((cat) => {
      const btn = createEl("button", `filter-pill${cat === activeCategory ? " active" : ""}`, cat);
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(cat === activeCategory));
      btn.addEventListener("click", () => {
        activeCategory = cat;
        renderPhotoFilters();
        renderPhotos();
      });
      filtersEl.appendChild(btn);
    });
  }

  function renderPhotos() {
    const grid = $("photo-grid");
    if (!grid) return;
    grid.innerHTML = "";

    const allPhotos = config.photos || [];
    filteredPhotosCache =
      activeCategory === "All" ? allPhotos : allPhotos.filter((p) => p.category === activeCategory);

    filteredPhotosCache.forEach((photo, idx) => {
      const card = createEl("article", `photo-card${photo.featured ? " is-featured" : ""}`);
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `View photo: ${photo.title}`);

      const mediaWrap = createEl("div", "photo-media-wrap");
      if (photo.src) {
        mediaWrap.appendChild(createPhotoElement(photo, photo.date));
      } else {
        mediaWrap.appendChild(buildArtPlaceholder(photo.title, photo.date, photo.palette));
      }

      if (photo.category) {
        mediaWrap.appendChild(createEl("span", "photo-category-badge", photo.category));
      }

      const body = createEl("div", "photo-card-body");
      if (photo.date) body.appendChild(createEl("span", "photo-date", photo.date));
      body.appendChild(createEl("h3", "photo-title", photo.title || "Sweet Memory"));
      body.appendChild(createEl("p", "photo-caption", photo.caption || ""));

      card.appendChild(mediaWrap);
      card.appendChild(body);

      const openHandler = () => openLightbox(idx);
      card.addEventListener("click", openHandler);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openHandler();
        }
      });

      grid.appendChild(card);
    });
  }

  function updateLightboxView() {
    const photo = filteredPhotosCache[currentLightboxIndex];
    if (!photo) return;

    const media = $("lightbox-media");
    media.innerHTML = "";
    if (photo.src) {
      media.appendChild(createPhotoElement(photo, photo.caption));
    } else {
      media.appendChild(buildArtPlaceholder(photo.title, photo.caption, photo.palette));
    }

    $("lightbox-date").textContent = photo.date || "";
    $("lightbox-title").textContent = photo.title || "";
    $("lightbox-caption").textContent = photo.caption || "";

    const likedSet = new Set(loadJSON(STORAGE_KEYS.LIKED_PHOTOS, []));
    const liked = likedSet.has(photo.id);
    $("lightbox-heart-label").textContent = liked ? "Loved ♥" : "Love";
  }

  function openLightbox(index) {
    if (!filteredPhotosCache.length) return;
    currentLightboxIndex = index;
    updateLightboxView();
    $("lightbox-modal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    $("lightbox-modal").classList.add("hidden");
    document.body.style.overflow = "";
  }

  // ---------------------------------------------------------------------------
  // Video Theater (Real HTML5 Video + Animated Story Reel Fallback)
  // ---------------------------------------------------------------------------
  function stopDemoReel() {
    demoRunning = false;
    window.clearInterval(demoTimer);
    demoTimer = null;
    const playLabel = $("demo-play-label");
    if (playLabel) playLabel.textContent = "Play Story Reel";
  }

  function startDemoReel(slides) {
    const list = Array.isArray(slides) && slides.length ? slides : [`Happy Birthday, ${config.recipientName}`];
    stopDemoReel();
    demoRunning = true;
    demoProgress = 0;
    $("demo-play-label").textContent = "Pause Reel";
    const slideEl = $("demo-slide-text");
    const fillEl = $("demo-progress-fill");

    let slideIdx = 0;
    slideEl.textContent = list[0];
    fillEl.style.width = "0%";

    demoTimer = window.setInterval(() => {
      demoProgress += 2;
      if (demoProgress > 100) {
        demoProgress = 0;
      }
      fillEl.style.width = `${demoProgress}%`;

      const targetSlide = Math.min(
        list.length - 1,
        Math.floor((demoProgress / 100) * list.length)
      );
      if (targetSlide !== slideIdx) {
        slideIdx = targetSlide;
        slideEl.style.opacity = "0";
        window.setTimeout(() => {
          slideEl.textContent = list[slideIdx];
          slideEl.style.opacity = "1";
        }, 180);
      }
    }, 140);
  }

  function selectVideo(index) {
    const videos = config.videos || [];
    if (!videos.length) return;
    activeVideoIndex = ((index % videos.length) + videos.length) % videos.length;
    const vdo = videos[activeVideoIndex];

    const videoEl = $("main-video");
    const demoEl = $("demo-reel");
    stopDemoReel();

    $("active-video-tag").textContent = vdo.tag || "Memory Reel";
    $("active-video-title").textContent = vdo.title || "Birthday Video";
    $("active-video-desc").textContent = vdo.description || "";

    if (vdo.src) {
      demoEl.classList.add("hidden");
      videoEl.classList.remove("hidden");
      if (vdo.poster) {
        videoEl.setAttribute("poster", vdo.poster);
      } else {
        videoEl.removeAttribute("poster");
      }
      videoEl.src = vdo.src;
      videoEl.load();
    } else {
      videoEl.pause();
      videoEl.removeAttribute("src");
      videoEl.classList.add("hidden");
      demoEl.classList.remove("hidden");
      const firstSlide = (vdo.demoSlides && vdo.demoSlides[0]) || vdo.title;
      $("demo-slide-text").textContent = firstSlide;
      $("demo-progress-fill").style.width = "0%";
    }

    renderVideoPlaylist();
  }

  function renderVideoPlaylist() {
    const listEl = $("video-playlist");
    if (!listEl) return;
    listEl.innerHTML = "";

    (config.videos || []).forEach((vdo, idx) => {
      const btn = createEl("button", `playlist-card${idx === activeVideoIndex ? " active" : ""}`);
      btn.type = "button";

      const thumb = createEl("div", "playlist-thumb");
      if (vdo.poster) {
        const img = document.createElement("img");
        img.src = vdo.poster;
        img.alt = vdo.title || "Video thumbnail";
        thumb.appendChild(img);
      } else {
        thumb.innerHTML =
          '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
      }

      const meta = createEl("div", "playlist-meta");
      meta.appendChild(createEl("p", "playlist-title", vdo.title || "Video Memory"));
      meta.appendChild(
        createEl("span", "playlist-sub", `${vdo.tag || "Clip"} · ${vdo.duration || "VDO"}`)
      );

      btn.appendChild(thumb);
      btn.appendChild(meta);
      btn.addEventListener("click", () => selectVideo(idx));
      listEl.appendChild(btn);
    });
  }

  // ---------------------------------------------------------------------------
  // Date Coupons
  // ---------------------------------------------------------------------------
  function renderCoupons() {
    const grid = $("coupons-grid");
    if (!grid) return;
    grid.innerHTML = "";

    const claimed = new Set(loadJSON(STORAGE_KEYS.CLAIMED_COUPONS, []));
    (config.coupons || []).forEach((coupon) => {
      const isClaimed = claimed.has(coupon.id);
      const card = createEl("article", `coupon-card${isClaimed ? " claimed" : ""}`);

      const info = createEl("div");
      info.appendChild(createEl("span", "coupon-tag", coupon.tag || "Gift"));
      info.appendChild(createEl("h3", "coupon-title", coupon.title));
      info.appendChild(createEl("p", "coupon-detail", coupon.detail));

      const btn = createEl("button", "coupon-btn", isClaimed ? "Claimed ♥" : "Claim Coupon");
      btn.type = "button";
      btn.addEventListener("click", () => {
        const current = new Set(loadJSON(STORAGE_KEYS.CLAIMED_COUPONS, []));
        if (current.has(coupon.id)) {
          current.delete(coupon.id);
        } else {
          current.add(coupon.id);
          launchConfetti(40);
        }
        saveJSON(STORAGE_KEYS.CLAIMED_COUPONS, [...current]);
        renderCoupons();
      });

      card.appendChild(info);
      card.appendChild(btn);
      grid.appendChild(card);
    });
  }

  // ---------------------------------------------------------------------------
  // Interactive Birthday Cake & Wishes
  // ---------------------------------------------------------------------------
  function renderWishTexts() {
    $("wish-prompt").textContent =
      config.wishPrompt || "Close your eyes, make a wish, and tap all 5 candles to blow them out.";
    $("wish-granted-title").textContent = config.wishGrantedTitle || "Happy Birthday, My Love!";
    $("wish-granted-message").textContent = config.wishGrantedMessage || "";
  }

  function blowCandle(index) {
    if (candlesBlown[index]) return;
    candlesBlown[index] = true;
    const group = document.querySelector(`.candle-group[data-candle="${index}"]`);
    if (group) group.classList.add("blown-out");

    if (candlesBlown.every(Boolean)) {
      $("wish-granted-banner").classList.remove("hidden");
      $("relight-btn").classList.remove("hidden");
      $("blow-all-btn").classList.add("hidden");
      launchConfetti(140);
    }
  }

  function relightCandles() {
    candlesBlown = [false, false, false, false, false];
    document.querySelectorAll(".candle-group").forEach((g) => g.classList.remove("blown-out"));
    $("wish-granted-banner").classList.add("hidden");
    $("relight-btn").classList.add("hidden");
    $("blow-all-btn").classList.remove("hidden");
  }

  // ---------------------------------------------------------------------------
  // Active Navbar Highlight (Click + Scroll Spy)
  // ---------------------------------------------------------------------------
  function initActiveNav() {
    const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"], .mobile-drawer a[href^="#"]'));
    const sectionIds = [...new Set(navLinks.map((a) => a.getAttribute("href").slice(1)).filter(Boolean))];
    const sections = sectionIds.map((id) => $(id)).filter(Boolean);
    if (!navLinks.length || !sections.length) return;

    let clickLockUntil = 0;

    function setActiveNav(activeId) {
      navLinks.forEach((link) => {
        const match = activeId && link.getAttribute("href") === `#${activeId}`;
        link.classList.toggle("active", Boolean(match));
        if (match) {
          link.setAttribute("aria-current", "page");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }

    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        const targetId = link.getAttribute("href").slice(1);
        clickLockUntil = Date.now() + 750;
        setActiveNav(targetId);
      });
    });

    document.querySelectorAll('a[href="#top"]').forEach((link) => {
      link.addEventListener("click", () => {
        clickLockUntil = Date.now() + 750;
        setActiveNav("");
      });
    });

    let ticking = false;
    function updateActiveFromScroll() {
      ticking = false;
      if (Date.now() < clickLockUntil) return;

      const offset = 150;
      const scrollPos = window.scrollY + offset;

      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
        setActiveNav(sections[sections.length - 1].id);
        return;
      }

      let currentId = "";
      for (const section of sections) {
        if (section.offsetTop <= scrollPos) {
          currentId = section.id;
        }
      }
      setActiveNav(currentId);
    }

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateActiveFromScroll);
        }
      },
      { passive: true }
    );

    if (window.location.hash) {
      const hashId = window.location.hash.slice(1);
      if (sectionIds.includes(hashId)) {
        setActiveNav(hashId);
        return;
      }
    }
    updateActiveFromScroll();
  }

  // ---------------------------------------------------------------------------
  // Scroll Reveal Observer
  // ---------------------------------------------------------------------------
  function initScrollReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("in-view"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    items.forEach((el) => observer.observe(el));
  }

  // ---------------------------------------------------------------------------
  // Full Screen Zoom Toggle
  // ---------------------------------------------------------------------------
  function initFullscreen() {
    const introBtn = $("intro-fullscreen-btn");
    const introLabel = $("intro-fullscreen-label");
    const navBtn = $("nav-fullscreen-btn");
    if (!introBtn && !navBtn) return;

    const expandPath = "M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7";
    const compressPath = "M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7";

    function getFullscreenEl() {
      return document.fullscreenElement || document.webkitFullscreenElement || null;
    }

    function syncFullscreenUI() {
      const isFull = Boolean(getFullscreenEl());
      const pathData = isFull ? compressPath : expandPath;

      if (introBtn) {
        introBtn.classList.toggle("is-fullscreen", isFull);
        introBtn.setAttribute("aria-pressed", String(isFull));
        introBtn.title = isFull ? "Exit full screen" : "View website in full screen";
        const path = introBtn.querySelector(".fs-icon path");
        if (path) path.setAttribute("d", pathData);
      }
      if (introLabel) {
        introLabel.textContent = isFull ? "Exit Full Screen" : "Full Screen";
      }
      if (navBtn) {
        navBtn.classList.toggle("is-fullscreen", isFull);
        navBtn.setAttribute("aria-pressed", String(isFull));
        navBtn.title = isFull ? "Exit Full Screen" : "Full Screen";
        const path = navBtn.querySelector(".fs-icon path");
        if (path) path.setAttribute("d", pathData);
      }
    }

    function toggleFullscreen() {
      const fsEl = getFullscreenEl();
      if (!fsEl) {
        const root = document.documentElement;
        const req = root.requestFullscreen || root.webkitRequestFullscreen;
        if (req) {
          Promise.resolve(req.call(root)).catch(() => {});
        }
      } else {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) {
          Promise.resolve(exit.call(document)).catch(() => {});
        }
      }
    }

    if (introBtn) introBtn.addEventListener("click", toggleFullscreen);
    if (navBtn) navBtn.addEventListener("click", toggleFullscreen);

    document.addEventListener("fullscreenchange", syncFullscreenUI);
    document.addEventListener("webkitfullscreenchange", syncFullscreenUI);
    syncFullscreenUI();
  }

  // ---------------------------------------------------------------------------
  // Event Wiring & Bootstrap
  // ---------------------------------------------------------------------------
  function initEvents() {
    initFullscreen();

    // Envelope Intro
    const overlay = $("intro-overlay");
    $("open-envelope-btn").addEventListener("click", () => {
      overlay.classList.add("is-opening");
      launchConfetti(110);
      if (!musicPlaying && (!config.music || config.music.autoPlayOnOpen !== false)) {
        startMusic();
      }
      window.setTimeout(() => {
        overlay.classList.add("is-opened");
        renderLetter(true);
      }, 520);
    });

    // Music Toggle
    $("music-toggle-btn").addEventListener("click", () => {
      if (musicPlaying) {
        stopMusic();
      } else {
        startMusic();
      }
    });

    // Mobile Menu
    const menuBtn = $("mobile-menu-btn");
    const drawer = $("mobile-drawer");
    menuBtn.addEventListener("click", () => {
      const open = drawer.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        drawer.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });

    // Hero Heart Reaction
    const savedHearts = loadJSON(STORAGE_KEYS.HEART_COUNT, 99);
    $("hero-heart-count").textContent = String(savedHearts);
    $("hero-heart-btn").addEventListener("click", (e) => {
      const btn = e.currentTarget;
      const next = Number($("hero-heart-count").textContent || 99) + 1;
      $("hero-heart-count").textContent = String(next);
      saveJSON(STORAGE_KEYS.HEART_COUNT, next);
      btn.classList.remove("pop");
      void btn.offsetWidth;
      btn.classList.add("pop");
    });

    // Letter Replay
    $("typewriter-replay-btn").addEventListener("click", () => renderLetter(true));

    // Jar of Notes
    $("draw-note-btn").addEventListener("click", () => {
      currentNoteIndex += 1;
      renderNote(true);
    });

    // Lightbox Controls
    $("lightbox-close").addEventListener("click", closeLightbox);
    $("lightbox-prev").addEventListener("click", () => {
      currentLightboxIndex =
        (currentLightboxIndex - 1 + filteredPhotosCache.length) % filteredPhotosCache.length;
      updateLightboxView();
    });
    $("lightbox-next").addEventListener("click", () => {
      currentLightboxIndex = (currentLightboxIndex + 1) % filteredPhotosCache.length;
      updateLightboxView();
    });
    $("lightbox-modal").addEventListener("click", (e) => {
      if (e.target === $("lightbox-modal")) closeLightbox();
    });
    $("lightbox-heart-btn").addEventListener("click", () => {
      const photo = filteredPhotosCache[currentLightboxIndex];
      if (!photo) return;
      const liked = new Set(loadJSON(STORAGE_KEYS.LIKED_PHOTOS, []));
      if (liked.has(photo.id)) {
        liked.delete(photo.id);
      } else {
        liked.add(photo.id);
      }
      saveJSON(STORAGE_KEYS.LIKED_PHOTOS, [...liked]);
      updateLightboxView();
    });

    document.addEventListener("keydown", (e) => {
      if ($("lightbox-modal").classList.contains("hidden")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") $("lightbox-prev").click();
      if (e.key === "ArrowRight") $("lightbox-next").click();
    });

    // Demo Video Play/Pause
    $("demo-play-btn").addEventListener("click", () => {
      if (demoRunning) {
        stopDemoReel();
      } else {
        const vdo = (config.videos || [])[activeVideoIndex] || {};
        startDemoReel(vdo.demoSlides);
      }
    });

    // Birthday Cake Candles
    document.querySelectorAll(".candle-group").forEach((group) => {
      const idx = Number(group.dataset.candle);
      group.addEventListener("click", () => blowCandle(idx));
      group.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          blowCandle(idx);
        }
      });
    });

    $("blow-all-btn").addEventListener("click", () => {
      [0, 1, 2, 3, 4].forEach((idx, i) => {
        window.setTimeout(() => blowCandle(idx), i * 140);
      });
    });

    $("relight-btn").addEventListener("click", relightCandles);
  }

  function init() {
    renderBindings();
    renderLetter(false);
    renderNote(false);
    renderPhotoFilters();
    renderPhotos();
    selectVideo(0);
    renderCoupons();
    renderWishTexts();
    initAmbientCanvas();
    initScrollReveal();
    initActiveNav();
    initEvents();
    updateMusicButton();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
