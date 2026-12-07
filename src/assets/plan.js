/* Oasis Women Center · THE PLAN. One moment of motion, everything else rests:
   the hero loader (the home washes in from the gold line, --split 100% -> 50%), then the line eases a little as you scroll.
   De-cluttered 2026-12-07: the pinned frame scrub (96 frames) and the pinned close are gone, so nothing heavy loads
   and nothing pins. Photos below the fold stay lazy and are decoded just ahead of the scroll.

   Performance rule (KAR's Mac is a 2015 Intel MacBook Pro): no frame loop. A scroll event schedules at most one frame,
   the frame does arithmetic only, and it writes a CSS variable only when the value changed. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };

  /* ---------- chrome + menu ---------- */
  var chrome = document.querySelector("[data-chrome]");
  var toggle = document.querySelector("[data-menu-toggle]");
  var menu = document.querySelector("[data-menu]");
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      menu.hidden = open;
      document.body.style.overflow = open ? "" : "hidden";
    });
    menu.addEventListener("click", function (e) { if (e.target.tagName === "A") { toggle.click(); } });
  }

  /* ---------- hero loader ---------- */
  var hero = document.querySelector("[data-hero]");
  var heroImg = hero && hero.querySelector(".hero-drawing img");
  var heroHome = hero && hero.querySelector("[data-hero-home]");
  var heroLine = hero && hero.querySelector("[data-line]");
  var lastSplit = 50;
  function setSplit(pct) { if (!hero) return; heroHome.style.setProperty("--split", pct + "%"); heroLine.style.setProperty("--split", pct + "%"); }
  function startHero() {
    if (!hero) return;
    if (reduce) { setSplit(50); hero.classList.add("is-ready"); hero.dataset.loaded = "1"; return; }
    setSplit(100);
    var t0 = null, dur = 1500;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = clamp((ts - t0) / dur, 0, 1);
      setSplit(100 - 50 * ease(p));
      if (p < 1) requestAnimationFrame(step); else { hero.dataset.loaded = "1"; lastSplit = 50; request(); }
    }
    setTimeout(function () { requestAnimationFrame(step); hero.classList.add("is-ready"); }, 450);
  }
  if (heroImg && !heroImg.complete) { heroImg.addEventListener("load", startHero, { once: true }); heroImg.addEventListener("error", startHero, { once: true }); }
  else { startHero(); }

  /* ---------- photos: load and decode ahead of the scroll, not as they arrive ---------- */
  var lazy = document.querySelectorAll('img[loading="lazy"]');
  if ("IntersectionObserver" in window && lazy.length) {
    var pre = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var im = e.target; pre.unobserve(im);
        im.loading = "eager";
        if (im.decode) im.decode().catch(function () {});
      });
    }, { rootMargin: "150% 0px" });
    lazy.forEach(function (im) { pre.observe(im); });
  }

  /* ---------- one frame, scheduled by scroll ---------- */
  var heroH = hero ? hero.offsetHeight : 0, lastScrolled = null, ticking = false;
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }
  function tick() {
    ticking = false;
    var y = window.scrollY;
    var sc = y > 40;
    if (chrome && sc !== lastScrolled) { lastScrolled = sc; chrome.classList.toggle("is-scrolled", sc); }
    if (hero && hero.dataset.loaded && !reduce && heroH && y < heroH + 80) {
      var sp = 50 - 14 * ease(clamp(y / heroH, 0, 1));
      if (Math.abs(sp - lastSplit) > 0.05) { lastSplit = sp; setSplit(sp.toFixed(2)); }
    }
  }
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", function () { heroH = hero ? hero.offsetHeight : 0; request(); }, { passive: true });
  request();
})();

/* testimonial videos: a still with one play button; the native controls (and captions) take over on play.
   Without JS each video keeps its native controls. Starting one pauses the others. */
(function () {
  var boxes = document.querySelectorAll("[data-voice]");
  if (!boxes.length) return;
  var all = [];
  Array.prototype.forEach.call(boxes, function (box) {
    var v = box.querySelector("video"), b = box.querySelector(".print-play"), print = box.closest(".print");
    if (!v || !b) return;
    all.push(v);
    v.removeAttribute("controls");
    b.hidden = false;
    b.addEventListener("click", function () {
      v.setAttribute("controls", "");
      b.hidden = true;
      if (print) print.classList.add("is-playing");
      var p = v.play();
      if (p && p.catch) p.catch(function () { v.removeAttribute("controls"); b.hidden = false; });
    });
    v.addEventListener("play", function () {
      all.forEach(function (o) { if (o !== v && !o.paused) o.pause(); });
    });
  });
})();
