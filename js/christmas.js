/* Havenora Subtle Christmas Enhancement Module
 *
 * How to disable or customize:
 * Edit window.HAVENORA_CHRISTMAS_CONFIG below (or set it before loading this script).
 * Set enabled: false to turn off all Christmas features cleanly across every page.
 *
 * Audio License Note:
 * ./assets/audio/winter-waltz-christmas.mp3 is "Winter Waltz" by Scott Buckley (scottbuckley.com.au),
 * licensed under Creative Commons: By Attribution 4.0 (http://creativecommons.org/licenses/by/4.0/).
 */
(function () {
  "use strict";

  var DEFAULT_CONFIG = {
    enabled: true,
    enableSnow: true,
    snowDesktopCount: 30,
    snowMobileCount: 18,
    enableSantaHat: true,
    enablePineDecor: true,
    enableAnnouncement: true,
    announcementText: "Discover Our Christmas Picks",
    enableChristmasPickBadge: true,
    enableMusicPlayer: true,
    enableMusicControls: false,
    // Licensed CC BY 4.0 orchestral holiday track ("Winter Waltz"), autoplayed continuously at medium volume.
    // Browsers that block unmuted autoplay start playback automatically on the first user gesture (no control bar).
    // Set to "" or change path to swap tracks; set enableMusicPlayer: false to disable music entirely.
    musicSrc: "./assets/audio/winter-waltz-christmas.mp3",
    musicCreditHtml:
      'Holiday music: &ldquo;Winter Waltz&rdquo; by Scott Buckley (scottbuckley.com.au) &middot; <a href="http://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>',
    enableClickSound: true,
    clickSoundVolume: 0.14,
    defaultMusicVolume: 0.5
  };

  var userCfg = window.HAVENORA_CHRISTMAS_CONFIG || {};
  var config = {};
  Object.keys(DEFAULT_CONFIG).forEach(function (key) {
    config[key] = Object.prototype.hasOwnProperty.call(userCfg, key)
      ? userCfg[key]
      : DEFAULT_CONFIG[key];
  });
  window.HAVENORA_CHRISTMAS_CONFIG = config;

  if (!config.enabled) return;

  var PREFS_KEY = "havenora_xmas_prefs_v2";

  function loadPrefs() {
    var fallback = {
      volume: config.defaultMusicVolume,
      muted: false,
      sfxEnabled: true
    };
    try {
      var raw = window.localStorage.getItem(PREFS_KEY);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return {
        volume:
          typeof parsed.volume === "number" && parsed.volume >= 0 && parsed.volume <= 1
            ? parsed.volume
            : fallback.volume,
        muted: Boolean(parsed.muted),
        sfxEnabled:
          typeof parsed.sfxEnabled === "boolean" ? parsed.sfxEnabled : fallback.sfxEnabled
      };
    } catch (_) {
      return fallback;
    }
  }

  function savePrefs(prefs) {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (_) {
      // Ignore storage errors in restricted browsing modes
    }
  }

  /* ------------------------------------------------------------------
   * 1. Contrast-Aware Snowfall (Visible on Light/White Backgrounds)
   * ------------------------------------------------------------------ */
  function createDotSprite() {
    var c = document.createElement("canvas");
    c.width = 24;
    c.height = 24;
    var g = c.getContext("2d");
    if (g) {
      var grad = g.createRadialGradient(12, 12, 1, 12, 12, 10.5);
      grad.addColorStop(0, "rgba(226, 236, 245, 0.98)");
      grad.addColorStop(0.5, "rgba(182, 202, 224, 0.92)");
      grad.addColorStop(0.84, "rgba(96, 126, 156, 0.52)");
      grad.addColorStop(1, "rgba(96, 126, 156, 0)");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(12, 12, 10.5, 0, Math.PI * 2);
      g.fill();
    }
    return c;
  }

  function createCrystalSprite(armWidth) {
    var c = document.createElement("canvas");
    c.width = 36;
    c.height = 36;
    var g = c.getContext("2d");
    if (g) {
      g.translate(18, 18);
      g.strokeStyle = "#9FB7CE";
      g.lineWidth = armWidth || 1.65;
      g.lineCap = "round";
      g.shadowColor = "rgba(84, 110, 138, 0.48)";
      g.shadowBlur = 1.8;
      for (var i = 0; i < 6; i++) {
        g.save();
        g.rotate((Math.PI / 3) * i);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -12.5);
        g.moveTo(0, -7.2);
        g.lineTo(-3.1, -9.8);
        g.moveTo(0, -7.2);
        g.lineTo(3.1, -9.8);
        g.stroke();
        g.restore();
      }
      g.fillStyle = "#E4EEF7";
      g.beginPath();
      g.arc(0, 0, 1.8, 0, Math.PI * 2);
      g.fill();
    }
    return c;
  }

  function initSnow() {
    if (!config.enableSnow) return;

    var reducedMotionQuery = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
    if (reducedMotionQuery && reducedMotionQuery.matches) return;

    var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn && conn.saveData) return;

    var lowCores = typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 2;
    var lowMem = typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 2;
    if (lowCores || lowMem) return;

    var canvas = document.createElement("canvas");
    canvas.className = "hv-xmas-snow";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);

    var ctx = canvas.getContext("2d");
    if (!ctx) {
      canvas.remove();
      return;
    }

    var dotSprite = createDotSprite();
    var crystalSprite = createCrystalSprite(1.65);
    var fineCrystalSprite = createCrystalSprite(1.3);

    var width = 0;
    var height = 0;
    var flakes = [];
    var rafId = null;
    var lastTime = 0;
    var active = true;

    function targetCount() {
      return window.innerWidth < 768 ? config.snowMobileCount : config.snowDesktopCount;
    }

    function makeFlake(randomY) {
      var kindRoll = Math.random();
      var kind = kindRoll < 0.22 ? 2 : kindRoll < 0.4 ? 1 : 0;
      var size = kind === 0 ? 5.5 + Math.random() * 4.2 : 12.5 + Math.random() * 6.0;
      return {
        x: Math.random() * Math.max(width, 320),
        y: randomY ? Math.random() * Math.max(height, 480) : -18 - Math.random() * 44,
        size: size,
        kind: kind,
        speedY: kind === 0 ? 16 + Math.random() * 19 : 14 + Math.random() * 15,
        swayAmp: 7 + Math.random() * 11,
        swaySpeed: 0.55 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.5,
        alpha: kind === 0 ? 0.62 + Math.random() * 0.28 : 0.68 + Math.random() * 0.24
      };
    }

    function resize() {
      width = window.innerWidth || document.documentElement.clientWidth || 360;
      height = window.innerHeight || document.documentElement.clientHeight || 640;
      canvas.width = width;
      canvas.height = height;

      var count = targetCount();
      while (flakes.length < count) flakes.push(makeFlake(true));
      if (flakes.length > count) flakes.length = count;
    }

    function drawFrame(now) {
      if (!active) return;
      if (!lastTime) lastTime = now;
      var dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      var timeSec = now / 1000;

      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.speedY * dt;
        f.rot += f.rotSpeed * dt;
        var drawX = f.x + Math.sin(timeSec * f.swaySpeed + f.phase) * f.swayAmp;

        if (f.y > height + 20) {
          flakes[i] = makeFlake(false);
          continue;
        }

        ctx.globalAlpha = f.alpha;
        if (f.kind > 0) {
          ctx.save();
          ctx.translate(drawX, f.y);
          ctx.rotate(f.rot);
          ctx.drawImage(
            f.kind === 2 ? crystalSprite : fineCrystalSprite,
            -f.size / 2,
            -f.size / 2,
            f.size,
            f.size
          );
          ctx.restore();
        } else {
          ctx.drawImage(dotSprite, drawX - f.size / 2, f.y - f.size / 2, f.size, f.size);
        }
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(drawFrame);
    }

    function stop() {
      active = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function start() {
      if (active) return;
      active = true;
      lastTime = 0;
      rafId = window.requestAnimationFrame(drawFrame);
    }

    resize();
    rafId = window.requestAnimationFrame(drawFrame);

    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stop();
      } else if (!reducedMotionQuery || !reducedMotionQuery.matches) {
        start();
      }
    });

    if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
      reducedMotionQuery.addEventListener("change", function (e) {
        if (e.matches) {
          stop();
          ctx.clearRect(0, 0, width, height);
          canvas.style.display = "none";
        } else {
          canvas.style.display = "block";
          start();
        }
      });
    }
  }

  /* ------------------------------------------------------------------
   * 2. Small Santa Hat on Logo, Pine Sprig & Subtle Announcement
   * ------------------------------------------------------------------ */
  function initSantaHat() {
    if (!config.enableSantaHat) return;
    var brand = document.querySelector(".site-header .brand");
    if (!brand || brand.querySelector(".hv-xmas-santa-hat")) return;

    brand.classList.add("hv-xmas-has-hat");
    var hatWrap = document.createElement("span");
    hatWrap.className = "hv-xmas-santa-hat";
    hatWrap.setAttribute("aria-hidden", "true");
    hatWrap.innerHTML =
      '<svg viewBox="0 0 36 30" width="25" height="21" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><linearGradient id="hvHatRed" x1="5" y1="3" x2="27" y2="23" gradientUnits="userSpaceOnUse">' +
      '<stop offset="0%" stop-color="#b83232"/><stop offset="100%" stop-color="#801c1c"/>' +
      "</linearGradient></defs>" +
      '<path d="M4 21C6.2 10.2 14.2 4.5 23.2 5.4C26.5 5.8 29.5 7.4 31.3 10.6C28.8 11.4 26.8 12.6 25.4 14.5C24.5 15.8 25.1 19.6 25.6 21H4Z" fill="url(#hvHatRed)" stroke="#681515" stroke-width="0.9" stroke-linejoin="round"/>' +
      '<rect x="2.2" y="19.8" width="25.2" height="6.2" rx="3.1" fill="#fdfbf7" stroke="#cfc6b7" stroke-width="0.95"/>' +
      '<circle cx="31.5" cy="11.2" r="3.4" fill="#fdfbf7" stroke="#cfc6b7" stroke-width="0.95"/>' +
      "</svg>";
    brand.appendChild(hatWrap);
  }

  function initPineDecor() {
    if (!config.enablePineDecor) return;
    var footerWrap = document.querySelector(".site-footer .footer-wrap");
    if (!footerWrap || footerWrap.querySelector(".hv-xmas-pine-sprig")) return;

    var copySpan = footerWrap.querySelector("span");
    if (!copySpan) return;

    var holder = document.createElement("span");
    holder.className = "hv-xmas-footer-brand";

    var svg = document.createElement("span");
    svg.className = "hv-xmas-pine-sprig";
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML =
      '<svg viewBox="0 0 44 22" width="34" height="18" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M3 16C12 14 23 11 36 8" stroke="#163727" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M10 14.5L6 8.5M10 14.5L13 8.5M17 12.8L14 6.2M17 12.8L21 6.5M24 11L22 4.5M24 11L28.5 5.2M31 9.4L30 3.5M31 9.4L36.5 4.8" stroke="#1f4c36" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M11 15L14 19.5M19 13.3L22 18.2M27 11.5L30.5 16.5" stroke="#163727" stroke-width="1.35" stroke-linecap="round"/>' +
      '<circle cx="15.5" cy="13" r="2.2" fill="#9b2929"/>' +
      '<circle cx="19.5" cy="14.5" r="1.9" fill="#b88b32"/>' +
      '<circle cx="18.2" cy="11.2" r="1.7" fill="#9b2929"/>' +
      "</svg>";

    copySpan.parentNode.insertBefore(holder, copySpan);
    holder.appendChild(svg);
    holder.appendChild(copySpan);
  }

  function initAnnouncement() {
    if (!config.enableAnnouncement) return;
    if (document.body.getAttribute("data-page") !== "home") return;

    var eyebrow = document.querySelector(".hero .eyebrow");
    if (!eyebrow || document.querySelector(".hv-xmas-announcement")) return;

    var row = document.createElement("div");
    row.className = "hv-xmas-hero-row";

    var note = document.createElement("span");
    note.className = "hv-xmas-announcement";
    note.innerHTML =
      '<span class="hv-xmas-announcement-dot" aria-hidden="true"></span>' +
      "<span></span>";
    note.lastElementChild.textContent = config.announcementText;

    eyebrow.parentNode.insertBefore(row, eyebrow);
    row.appendChild(eyebrow);
    row.appendChild(note);
  }

  function initMusicCredit() {
    if (!config.enableMusicPlayer || !config.musicSrc || !config.musicCreditHtml) return;
    var footerContainer = document.querySelector(".site-footer .container");
    if (!footerContainer || footerContainer.querySelector(".hv-xmas-music-credit")) return;

    var credit = document.createElement("p");
    credit.className = "hv-xmas-music-credit";
    credit.innerHTML = config.musicCreditHtml;
    footerContainer.appendChild(credit);
  }

  /* ------------------------------------------------------------------
   * 3. Licensed Background Music (Autoplay, No Controls) & Product Bell Chime
   * ------------------------------------------------------------------ */
  function initAudio() {
    if (!config.enableMusicPlayer && !config.enableClickSound) return;

    var musicVolume = Math.max(
      0,
      Math.min(1, typeof config.defaultMusicVolume === "number" ? config.defaultMusicVolume : 0.5)
    );
    var prefs = config.enableMusicControls
      ? loadPrefs()
      : { volume: musicVolume, muted: false, sfxEnabled: true };
    var POSITION_KEY = "havenora_xmas_track_pos_v1";
    var POSITION_TTL_MS = 30 * 60 * 1000;
    var sfxCtx = null;
    var htmlAudio = null;
    var isPlaying = false;
    var loadFailed = false;
    var playInFlight = false;
    var userLeft = false;
    var unlockBound = false;
    var pendingRestoreTime = null;
    var lastSavedAt = 0;
    var UNLOCK_EVENTS = ["pointerdown", "pointerup", "touchend", "click", "keydown"];

    function loadSavedTrackPosition() {
      try {
        var raw = window.sessionStorage.getItem(POSITION_KEY);
        if (!raw) return null;
        var parsed = JSON.parse(raw);
        if (!parsed || parsed.src !== config.musicSrc) return null;
        if (typeof parsed.time !== "number" || !isFinite(parsed.time) || parsed.time <= 0.4) {
          return null;
        }
        if (typeof parsed.savedAt === "number" && Date.now() - parsed.savedAt > POSITION_TTL_MS) {
          return null;
        }
        return parsed.time;
      } catch (_) {
        return null;
      }
    }

    function saveTrackPosition(force) {
      if (!htmlAudio || !config.musicSrc) return;
      var now = Date.now();
      if (!force && now - lastSavedAt < 750) return;
      var t = Number(htmlAudio.currentTime);
      if (!isFinite(t) || t < 0) return;
      lastSavedAt = now;
      try {
        window.sessionStorage.setItem(
          POSITION_KEY,
          JSON.stringify({ src: config.musicSrc, time: t, savedAt: now })
        );
      } catch (_) {
        // Ignore storage errors in restricted browsing modes
      }
    }

    function applyPendingRestore(audio) {
      if (pendingRestoreTime === null) return;
      try {
        if (audio.readyState >= 1) {
          var target = pendingRestoreTime;
          if (isFinite(audio.duration) && audio.duration > 1) {
            target = target % audio.duration;
          }
          if (target > 0.25 && Math.abs(audio.currentTime - target) > 0.5) {
            audio.currentTime = target;
          }
          pendingRestoreTime = null;
        }
      } catch (_) {
        pendingRestoreTime = null;
      }
    }

    function ensureSfxContext() {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!sfxCtx) sfxCtx = new Ctx();
      if (sfxCtx.state === "suspended") {
        sfxCtx.resume().catch(function () {});
      }
      return sfxCtx;
    }

    function stopMusic(resetPosition) {
      isPlaying = false;
      if (htmlAudio) {
        try {
          htmlAudio.pause();
          if (resetPosition) {
            htmlAudio.currentTime = 0;
          }
        } catch (_) {}
      }
    }

    function applyVolume() {
      if (htmlAudio) {
        htmlAudio.muted = config.enableMusicControls ? prefs.muted : false;
        htmlAudio.volume = config.enableMusicControls ? prefs.volume : musicVolume;
      }
    }

    function playProductBell() {
      if (!config.enableClickSound || !prefs.sfxEnabled || prefs.muted) return;
      try {
        var ctx = ensureSfxContext();
        if (!ctx) return;

        var now = ctx.currentTime;
        var bellVol =
          Math.max(0.03, Math.min(0.22, config.clickSoundVolume)) *
          Math.max(0.35, config.enableMusicControls ? prefs.volume : musicVolume);
        var notes = [
          { freq: 1318.51, delay: 0.0, decay: 0.36, gain: bellVol },
          { freq: 1661.22, delay: 0.035, decay: 0.36, gain: bellVol * 0.7 },
          { freq: 1975.53, delay: 0.07, decay: 0.42, gain: bellVol * 0.82 }
        ];

        notes.forEach(function (n) {
          var osc = ctx.createOscillator();
          var g = ctx.createGain();
          var t0 = now + n.delay;

          osc.type = "sine";
          osc.frequency.setValueAtTime(n.freq, t0);

          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(n.gain, t0 + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.decay);

          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + n.decay + 0.03);
        });
      } catch (_) {
        // Audio failures must never block or delay Amazon navigation
      }
    }

    // Non-blocking delegated handler exclusively for product Amazon CTA buttons
    if (config.enableClickSound) {
      document.addEventListener("click", function (event) {
        var link =
          event.target && event.target.closest
            ? event.target.closest('.product-footer a.btn-primary[target="_blank"], a.btn-primary[rel*="sponsored"]')
            : null;
        if (!link) return;
        playProductBell();
      });
    }

    if (!config.enableMusicPlayer || !config.musicSrc) return;

    function ensureAudioElement() {
      if (!htmlAudio) {
        pendingRestoreTime = loadSavedTrackPosition();
        htmlAudio = new window.Audio(config.musicSrc);
        htmlAudio.loop = true;
        htmlAudio.preload = "auto";
        htmlAudio.autoplay = true;
        htmlAudio.muted = false;
        htmlAudio.volume = config.enableMusicControls ? prefs.volume : musicVolume;
        htmlAudio.addEventListener("loadedmetadata", function () {
          applyPendingRestore(htmlAudio);
        });
        htmlAudio.addEventListener("timeupdate", function () {
          saveTrackPosition(false);
        });
        htmlAudio.addEventListener("playing", function () {
          isPlaying = true;
          playInFlight = false;
          applyPendingRestore(htmlAudio);
          removeUnlockListeners();
        });
        htmlAudio.addEventListener("pause", function () {
          isPlaying = false;
          saveTrackPosition(true);
        });
        htmlAudio.addEventListener("error", function () {
          loadFailed = true;
          isPlaying = false;
          playInFlight = false;
          removeUnlockListeners();
          if (syncUI) syncUI();
        });
      }
      return htmlAudio;
    }

    function handleUnlockGesture() {
      if (loadFailed || userLeft || document.hidden) return;
      attemptAutoplay();
    }

    function addUnlockListeners() {
      if (unlockBound || loadFailed) return;
      unlockBound = true;
      for (var i = 0; i < UNLOCK_EVENTS.length; i++) {
        document.addEventListener(UNLOCK_EVENTS[i], handleUnlockGesture, {
          capture: true,
          passive: true
        });
      }
    }

    function removeUnlockListeners() {
      if (!unlockBound) return;
      unlockBound = false;
      for (var i = 0; i < UNLOCK_EVENTS.length; i++) {
        document.removeEventListener(UNLOCK_EVENTS[i], handleUnlockGesture, {
          capture: true
        });
      }
    }

    var syncUI = null;

    function attemptAutoplay() {
      if (!config.musicSrc || loadFailed || userLeft || document.hidden) return;
      if (playInFlight) return;
      try {
        var audio = ensureAudioElement();
        if (!audio.paused) {
          isPlaying = true;
          removeUnlockListeners();
          if (syncUI) syncUI();
          return;
        }
        applyVolume();
        applyPendingRestore(audio);
        playInFlight = true;
        var p = audio.play();
        if (p && typeof p.then === "function") {
          p.then(
            function () {
              playInFlight = false;
              isPlaying = true;
              loadFailed = false;
              removeUnlockListeners();
              if (syncUI) syncUI();
            },
            function () {
              playInFlight = false;
              isPlaying = false;
              addUnlockListeners();
              if (syncUI) syncUI();
            }
          );
        } else {
          playInFlight = false;
          isPlaying = !audio.paused;
          if (isPlaying) removeUnlockListeners();
          else addUnlockListeners();
          if (syncUI) syncUI();
        }
      } catch (_) {
        playInFlight = false;
        isPlaying = false;
        addUnlockListeners();
        if (syncUI) syncUI();
      }
    }

    if (!config.enableMusicControls) {
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
          saveTrackPosition(true);
          stopMusic(false);
        } else {
          userLeft = false;
          attemptAutoplay();
        }
      });

      window.addEventListener("pagehide", function () {
        userLeft = true;
        saveTrackPosition(true);
        stopMusic(false);
      });

      window.addEventListener("beforeunload", function () {
        userLeft = true;
        saveTrackPosition(true);
        stopMusic(false);
      });

      window.addEventListener("pageshow", function () {
        userLeft = false;
        if (!document.hidden) attemptAutoplay();
      });

      // Attempt immediate playback on entry; silently fall back to first user gesture if blocked by browser policy.
      attemptAutoplay();
      return;
    }

    var ICON_PLAY =
      '<svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M4 2.8v10.4L13 8 4 2.8z"/></svg>';
    var ICON_PAUSE =
      '<svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true"><rect x="3.5" y="2.8" width="3" height="10.4" rx="0.8"/><rect x="9.5" y="2.8" width="3" height="10.4" rx="0.8"/></svg>';
    var ICON_VOL_ON =
      '<svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7v4h3.5L11 14.5V3.5L6.5 7H3z"/><path d="M13.8 6.2a4 4 0 0 1 0 5.6"/></svg>';
    var ICON_VOL_OFF =
      '<svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7v4h3.5L11 14.5V3.5L6.5 7H3z"/><path d="M13.5 6.8l3.2 4.4M16.7 6.8l-3.2 4.4"/></svg>';
    var ICON_BELL_ON =
      '<svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 7a4.5 4.5 0 1 0-9 0c0 4.5-1.8 6-1.8 6h12.6s-1.8-1.5-1.8-6"/><path d="M7.6 15.2a1.6 1.6 0 0 0 2.8 0"/></svg>';
    var ICON_BELL_OFF =
      '<svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 7a4.5 4.5 0 0 0-7.7-3.2M4.5 7c0 4.5-1.8 6-1.8 6h10.5"/><path d="M7.6 15.2a1.6 1.6 0 0 0 2.8 0"/><path d="M2.8 2.8l12.4 12.4"/></svg>';

    var bar = document.createElement("aside");
    bar.className = "hv-xmas-audio";
    bar.setAttribute("aria-label", "Christmas audio controls");

    var playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "hv-xmas-btn hv-xmas-btn-play";
    playBtn.setAttribute("aria-pressed", "false");

    var muteBtn = document.createElement("button");
    muteBtn.type = "button";
    muteBtn.className = "hv-xmas-btn hv-xmas-btn-icon";
    muteBtn.setAttribute("title", "Mute or unmute all seasonal audio");

    var volSlider = document.createElement("input");
    volSlider.type = "range";
    volSlider.className = "hv-xmas-volume";
    volSlider.min = "0";
    volSlider.max = "100";
    volSlider.value = String(Math.round(prefs.volume * 100));
    volSlider.setAttribute("aria-label", "Music volume");

    var sfxBtn = document.createElement("button");
    sfxBtn.type = "button";
    sfxBtn.className = "hv-xmas-btn hv-xmas-btn-icon";
    sfxBtn.setAttribute("title", "Toggle soft button chime");

    function startMusic() {
      attemptAutoplay();
    }

    syncUI = function () {
      var hasSource = Boolean(config.musicSrc) && !loadFailed;
      playBtn.disabled = !hasSource;
      playBtn.classList.toggle("is-playing", isPlaying);
      playBtn.classList.toggle("is-off", !hasSource);
      playBtn.setAttribute("aria-pressed", isPlaying ? "true" : "false");
      if (!hasSource) {
        playBtn.setAttribute("aria-label", "Christmas music track unavailable");
        playBtn.setAttribute("title", "Configure a licensed audio file in musicSrc");
        playBtn.innerHTML = ICON_PLAY + '<span class="hv-xmas-play-label">No Track</span>';
      } else {
        playBtn.removeAttribute("title");
        playBtn.setAttribute(
          "aria-label",
          isPlaying ? "Pause Christmas music" : "Play warm Christmas instrumental"
        );
        playBtn.innerHTML = isPlaying
          ? ICON_PAUSE + '<span class="hv-xmas-play-label">Pause</span>'
          : ICON_PLAY + '<span class="hv-xmas-play-label">Holiday Music</span>';
      }

      muteBtn.classList.toggle("is-off", prefs.muted);
      muteBtn.setAttribute("aria-pressed", prefs.muted ? "true" : "false");
      muteBtn.setAttribute("aria-label", prefs.muted ? "Unmute seasonal audio" : "Mute seasonal audio");
      muteBtn.innerHTML = prefs.muted ? ICON_VOL_OFF : ICON_VOL_ON;

      sfxBtn.classList.toggle("is-off", !prefs.sfxEnabled || prefs.muted);
      sfxBtn.setAttribute("aria-pressed", prefs.sfxEnabled ? "true" : "false");
      sfxBtn.setAttribute(
        "aria-label",
        prefs.sfxEnabled ? "Turn off product button chime" : "Turn on product button chime"
      );
      sfxBtn.innerHTML = prefs.sfxEnabled ? ICON_BELL_ON : ICON_BELL_OFF;
      sfxBtn.hidden = !config.enableClickSound;
    };

    playBtn.addEventListener("click", function () {
      if (isPlaying) {
        stopMusic();
      } else {
        if (prefs.muted) {
          prefs.muted = false;
          savePrefs(prefs);
        }
        startMusic();
      }
      syncUI();
    });

    muteBtn.addEventListener("click", function () {
      prefs.muted = !prefs.muted;
      savePrefs(prefs);
      applyVolume();
      if (prefs.muted && isPlaying) {
        stopMusic();
      }
      syncUI();
    });

    volSlider.addEventListener("input", function () {
      var val = Number(volSlider.value);
      prefs.volume = isNaN(val) ? config.defaultMusicVolume : Math.max(0, Math.min(1, val / 100));
      if (prefs.volume > 0 && prefs.muted) {
        prefs.muted = false;
      }
      savePrefs(prefs);
      applyVolume();
      syncUI();
    });

    sfxBtn.addEventListener("click", function () {
      prefs.sfxEnabled = !prefs.sfxEnabled;
      savePrefs(prefs);
      syncUI();
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden && isPlaying) {
        stopMusic(false);
        syncUI();
      }
    });

    function handleLeaveStop() {
      userLeft = true;
      stopMusic(true);
      syncUI();
    }

    window.addEventListener("pagehide", handleLeaveStop);
    window.addEventListener("beforeunload", handleLeaveStop);

    bar.appendChild(playBtn);
    bar.appendChild(muteBtn);
    bar.appendChild(volSlider);
    if (config.enableClickSound) bar.appendChild(sfxBtn);

    document.body.appendChild(bar);
    syncUI();
  }

  /* ------------------------------------------------------------------
   * 3. Amazon Product Button Snow-Push Animation
   * ------------------------------------------------------------------ */
  function initButtonSnowPush() {
    if (!config.enableSnow) return;
    var reducedMotionQuery = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
    if (reducedMotionQuery && reducedMotionQuery.matches) return;

    var AMAZON_BTN_SEL = '.product-footer a.btn-primary[target="_blank"], .product-footer a.btn-primary[rel*="sponsored"]';

    var CRYSTAL_SVG =
      '<svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">' +
      '<line x1="8" y1="1.5" x2="8" y2="14.5"/><line x1="2.4" y1="4.7" x2="13.6" y2="11.3"/><line x1="13.6" y1="4.7" x2="2.4" y2="11.3"/>' +
      "</svg>";

    function decorateButtons() {
      var btns = document.querySelectorAll(AMAZON_BTN_SEL);
      for (var i = 0; i < btns.length; i++) {
        var btn = btns[i];
        var footer = btn.parentElement;
        if (!footer || footer.querySelector(".hv-btn-snow-layer")) continue;

        var layer = document.createElement("span");
        layer.className = "hv-btn-snow-layer";
        layer.setAttribute("aria-hidden", "true");
        layer.innerHTML =
          '<span class="hv-btn-flake f1"></span>' +
          '<span class="hv-btn-crystal f2">' + CRYSTAL_SVG + "</span>" +
          '<span class="hv-btn-flake f3"></span>' +
          '<span class="hv-btn-flake f4"></span>' +
          '<span class="hv-btn-crystal f5">' + CRYSTAL_SVG + "</span>" +
          '<span class="hv-btn-flake f6"></span>' +
          '<span class="hv-btn-flake f7"></span>' +
          '<span class="hv-btn-flake f8"></span>';
        footer.appendChild(layer);
      }
    }

    function triggerSnowPush(btn) {
      try {
        var footer = btn && btn.parentElement;
        var layer = footer && footer.querySelector ? footer.querySelector(".hv-btn-snow-layer") : null;
        if (!layer) return;

        if (layer._resetTimer) {
          window.clearTimeout(layer._resetTimer);
        }
        layer.classList.remove("is-pushed");
        void layer.offsetWidth;
        layer.classList.add("is-pushed");
        layer._resetTimer = window.setTimeout(function () {
          layer.classList.remove("is-pushed");
          layer._resetTimer = null;
        }, 1900);
      } catch (_) {
        // Animation errors must never interfere with Amazon redirect
      }
    }

    decorateButtons();

    var gridObservers = [];
    function observeProductGrids() {
      if (typeof window.MutationObserver !== "function") return;
      for (var o = 0; o < gridObservers.length; o++) {
        gridObservers[o].disconnect();
      }
      gridObservers = [];
      var grids = document.querySelectorAll("#home-featured-products, #shop-grid, #guide-product-grid");
      for (var g = 0; g < grids.length; g++) {
        var observer = new window.MutationObserver(decorateButtons);
        observer.observe(grids[g], { childList: true });
        gridObservers.push(observer);
      }
    }

    observeProductGrids();
    window.addEventListener("havenora:pagechange", function () {
      observeProductGrids();
      decorateButtons();
    });

    // Immediate non-blocking snow displacement on mouse click or mobile touch
    document.addEventListener(
      "pointerdown",
      function (event) {
        var btn = event.target && event.target.closest ? event.target.closest(AMAZON_BTN_SEL) : null;
        if (btn) triggerSnowPush(btn);
      },
      { passive: true }
    );

    document.addEventListener("click", function (event) {
      var btn = event.target && event.target.closest ? event.target.closest(AMAZON_BTN_SEL) : null;
      if (btn) triggerSnowPush(btn);
    });
  }

  /* ------------------------------------------------------------------
   * 4. Seamless Same-Origin Page Navigation (Keeps Music Uninterrupted)
   * ------------------------------------------------------------------ */
  function initSeamlessNavigation() {
    if (
      !window.history ||
      typeof window.history.pushState !== "function" ||
      typeof window.fetch !== "function" ||
      typeof window.DOMParser !== "function" ||
      window.location.protocol === "file:"
    ) {
      return;
    }

    var activeController = null;

    function syncBodyAttr(targetBody, attrName) {
      var val = targetBody.getAttribute(attrName);
      if (val !== null) {
        document.body.setAttribute(attrName, val);
      } else {
        document.body.removeAttribute(attrName);
      }
    }

    function syncNavLinks(doc) {
      var liveLinks = document.querySelectorAll("#nav-links a[href]");
      var nextLinks = doc.querySelectorAll("#nav-links a[href]");
      var activeMap = {};
      for (var i = 0; i < nextLinks.length; i++) {
        var href = nextLinks[i].getAttribute("href");
        if (href) activeMap[href] = nextLinks[i].classList.contains("is-active");
      }
      for (var j = 0; j < liveLinks.length; j++) {
        var lHref = liveLinks[j].getAttribute("href");
        if (lHref && Object.prototype.hasOwnProperty.call(activeMap, lHref)) {
          liveLinks[j].classList.toggle("is-active", Boolean(activeMap[lHref]));
        }
      }
      var liveCatList = document.getElementById("nav-cat-list");
      var nextCatList = doc.getElementById("nav-cat-list");
      var liveCatToggle = document.getElementById("nav-cat-toggle");
      var nextCatToggle = doc.getElementById("nav-cat-toggle");
      if (liveCatList && nextCatList) {
        liveCatList.hidden = nextCatList.hasAttribute("hidden");
      }
      if (liveCatToggle && nextCatToggle) {
        liveCatToggle.setAttribute(
          "aria-expanded",
          nextCatToggle.getAttribute("aria-expanded") || "false"
        );
      }
    }

    function scrollToHashOrTop(hash) {
      if (hash) {
        var id = hash.replace(/^#/, "");
        var el = id ? document.getElementById(id) : null;
        if (el && el.scrollIntoView) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
      }
      window.scrollTo(0, 0);
    }

    function navigateTo(urlStr, opts) {
      opts = opts || {};
      var targetUrl;
      try {
        targetUrl = new URL(urlStr, window.location.href);
      } catch (_) {
        window.location.href = urlStr;
        return;
      }

      if (activeController && typeof activeController.abort === "function") {
        activeController.abort();
      }
      var controller = typeof window.AbortController === "function" ? new window.AbortController() : null;
      activeController = controller;

      window
        .fetch(targetUrl.href, {
          credentials: "same-origin",
          signal: controller ? controller.signal : undefined
        })
        .then(function (res) {
          var ctype = res.headers.get("content-type") || "";
          if (!res.ok || (ctype && ctype.indexOf("text/html") === -1)) {
            throw new Error("Non-HTML response");
          }
          return res.text();
        })
        .then(function (htmlText) {
          if (controller && activeController !== controller) return;
          activeController = null;

          var parser = new window.DOMParser();
          var doc = parser.parseFromString(htmlText, "text/html");
          var nextMain = doc.querySelector("main");
          var liveMain = document.querySelector("main");
          if (!nextMain || !liveMain) {
            window.location.href = targetUrl.href;
            return;
          }

          if (doc.title) document.title = doc.title;
          var liveMeta = document.querySelector('meta[name="description"]');
          var nextMeta = doc.querySelector('meta[name="description"]');
          if (liveMeta && nextMeta) {
            liveMeta.setAttribute("content", nextMeta.getAttribute("content") || "");
          }

          if (doc.body) {
            syncBodyAttr(doc.body, "data-page");
            syncBodyAttr(doc.body, "data-guide-id");
          }

          liveMain.className = nextMain.className || "";
          var nextStyle = nextMain.getAttribute("style");
          if (nextStyle !== null) liveMain.setAttribute("style", nextStyle);
          else liveMain.removeAttribute("style");
          liveMain.innerHTML = nextMain.innerHTML;

          syncNavLinks(doc);

          if (opts.push !== false) {
            window.history.pushState({ url: targetUrl.href }, "", targetUrl.href);
          }

          var renderDone =
            typeof window.HAVENORA_RENDER_PAGE === "function"
              ? Promise.resolve(window.HAVENORA_RENDER_PAGE())
              : Promise.resolve();

          return renderDone.then(function () {
            initAnnouncement();
            window.dispatchEvent(new window.CustomEvent("havenora:pagechange"));
            scrollToHashOrTop(targetUrl.hash);
          });
        })
        .catch(function (err) {
          if (err && err.name === "AbortError") return;
          window.location.href = targetUrl.href;
        });
    }

    window.HAVENORA_NAVIGATE = function (url) {
      navigateTo(url, { push: true });
    };

    document.addEventListener("click", function (event) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      var anchor = event.target && event.target.closest ? event.target.closest("a[href]") : null;
      if (!anchor) return;
      if (anchor.hasAttribute("download")) return;
      var targetAttr = anchor.getAttribute("target");
      if (targetAttr && targetAttr !== "_self") return;

      var rawHref = (anchor.getAttribute("href") || "").trim();
      if (
        !rawHref ||
        rawHref.charAt(0) === "#" ||
        rawHref.indexOf("mailto:") === 0 ||
        rawHref.indexOf("tel:") === 0 ||
        rawHref.indexOf("javascript:") === 0
      ) {
        return;
      }

      var targetUrl;
      try {
        targetUrl = new URL(anchor.href, window.location.href);
      } catch (_) {
        return;
      }
      if (targetUrl.origin !== window.location.origin) return;

      var path = targetUrl.pathname || "";
      if (path !== "/" && !/\.html$/i.test(path) && path.charAt(path.length - 1) !== "/") {
        return;
      }

      if (
        targetUrl.pathname === window.location.pathname &&
        targetUrl.search === window.location.search
      ) {
        event.preventDefault();
        if (typeof window.HAVENORA_SYNC_NAV === "function") {
          window.HAVENORA_SYNC_NAV();
        }
        scrollToHashOrTop(targetUrl.hash);
        return;
      }

      event.preventDefault();
      navigateTo(targetUrl.href, { push: true });
    });

    window.addEventListener("popstate", function () {
      navigateTo(window.location.href, { push: false });
    });
  }

  /* ------------------------------------------------------------------
   * Boot
   * ------------------------------------------------------------------ */
  function boot() {
    var root = document.documentElement;
    root.classList.add("hv-xmas-active");
    if (config.enableChristmasPickBadge) {
      root.classList.add("hv-xmas-picks-on");
    }

    initSantaHat();
    initPineDecor();
    initAnnouncement();
    initMusicCredit();
    initSnow();
    initButtonSnowPush();
    initSeamlessNavigation();
    initAudio();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
