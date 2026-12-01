/* Studio GioR — scroll scenes. Needs gsap + ScrollTrigger (loaded before this file). */
(() => {
  const cfg = window.GIOR || {};
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* WhatsApp buttons */
  $$("[data-wa]").forEach((a) => {
    if (cfg.whatsappLink) a.href = cfg.whatsappLink;
    a.target = "_blank";
    a.rel = "noopener";
  });

  /* Mobile menu */
  const menuBtn = $(".menu-btn");
  if (menuBtn) {
    const setMenu = (open) => {
      document.body.classList.toggle("menu-open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
    };
    menuBtn.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
    $$(".nav a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  }

  /* Analytics: record the clicks that matter (needs Google Analytics on the page) */
  const where = (el) => el.closest(".fab") ? "floating_button" : el.closest(".site-header") ? "header"
    : el.closest(".hero") ? "hero" : el.closest(".cta-band") ? "booking_section" : el.closest("#visit") ? "visit_section"
    : el.closest(".site-footer") ? "footer" : "page";
  const page = (location.pathname.split("/").pop() || "index.html").replace(".html", "") || "index";
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a || typeof window.gtag !== "function") return;
    const href = a.getAttribute("href") || "";
    if (a.hasAttribute("data-wa") || href.includes("wa.me")) {
      gtag("event", "whatsapp_click", { page_name: page, link_location: where(a) });
    } else if (href.includes("instagram.com") || href.includes("facebook.com")) {
      gtag("event", "social_click", { network: href.includes("instagram") ? "instagram" : "facebook", page_name: page, link_location: where(a) });
    } else if (href.includes("google.com/maps")) {
      gtag("event", "map_click", { page_name: page, link_location: where(a) });
    } else if (a.classList.contains("card")) {
      gtag("event", "service_click", { service: href.replace(".html", ""), page_name: page });
    }
  });

  $$("[data-year]").forEach((e) => (e.textContent = new Date().getFullYear()));

  /* Header turns solid after the first scroll */
  const header = $(".site-header");
  const onScroll = () => header && header.classList.toggle("is-solid", window.scrollY > 24);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  gsap.to(".progress", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: true } });

  /* Gentle reveals */
  if (!reduce) {
    $$(".rv").forEach((el) => {
      gsap.from(el, { y: 32, opacity: 0, duration: 1, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 90%", once: true } });
    });
    gsap.from(".card", { y: 40, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.12,
      scrollTrigger: { trigger: ".cards", start: "top 85%", once: true } });
  }

  /* Home hero: slow push-in while scrolling away */
  const heroImg = $(".hero__img");
  if (heroImg && !reduce && window.matchMedia("(min-width: 821px)").matches) {
    gsap.to(heroImg, { scale: 1.12, yPercent: 5, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero__copy", { y: -60, opacity: 0, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "20% top", end: "bottom 20%", scrub: true } });
  }

  /* Shared helpers for pinned scenes */
  const pinConfig = (sc, length) => ({
    trigger: sc, start: "top top", end: "+=" + length + "%", pin: true, scrub: 0.5, anticipatePin: 1
  });
  const setSteps = (sc, p, bounds) => {
    const idx = bounds.filter((b) => p >= b).length - 1;
    $$(".step", sc).forEach((s, i) => s.classList.toggle("is-on", i === idx));
    $$(".dots i", sc).forEach((d, i) => d.classList.toggle("is-on", i <= idx));
  };
  const hint = (sc, p) => { const h = $(".hint", sc); if (h) h.classList.toggle("is-off", p > 0.03); };

  /* ---------- LASHES: the lash-by-lash fill ---------- */
  const lashScene = $("#lashScene");
  if (lashScene) {
    const cv = $("#lashCanvas");
    const ctx = cv.getContext("2d");
    const W = (cv.width = 1200), H = (cv.height = 600);
    const N = 240, sw = W / N;
    const count = $("#lashCount"), bar = $("#lashBar");
    const before = new Image(), after = new Image();
    let loaded = 0, current = reduce ? 1 : 0;
    // seeded jitter so the lashes appear in an organic, not mechanical, order
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const th = Array.from({ length: N }, (_, i) => (i / N) * 0.86 + rnd() * 0.06);

    const render = (p) => {
      current = p;
      if (loaded < 2) return;
      ctx.globalAlpha = 1;
      ctx.drawImage(before, 0, 0, W, H);
      const kx = after.naturalWidth / W, ky = after.naturalHeight / H;
      for (let i = 0; i < N; i++) {
        const a = clamp((p - th[i]) / 0.1);
        if (a <= 0) continue;
        ctx.globalAlpha = a;
        const x = Math.floor(i * sw);
        ctx.drawImage(after, x * kx, 0, (sw + 1) * kx, after.naturalHeight, x, 0, sw + 1, H);
      }
      ctx.globalAlpha = 1;
      if (p > 0.005 && p < 0.985) {
        const fx = (p * 0.9 + 0.02) * W;
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, "rgba(250,238,229,0)");
        g.addColorStop(0.5, "rgba(250,238,229,.75)");
        g.addColorStop(1, "rgba(250,238,229,0)");
        ctx.fillStyle = g;
        ctx.fillRect(fx, 0, 2, H);
      }
      count.textContent = Math.round(p * N);
      bar.style.transform = "scaleX(" + p + ")";
      setSteps(lashScene, p, [0, 0.06, 0.97]);
      hint(lashScene, p);
    };
    const ready = () => { loaded++; render(current); };
    before.onload = after.onload = ready;
    before.src = "img/lash-before.jpg";
    after.src = "img/lash-after.jpg";

    if (reduce) { render(1); } else {
      setSteps(lashScene, 0, [0, 0.06, 0.97]);
      const state = { p: 0 };
      gsap.to(state, { p: 1, ease: "none", onUpdate: () => render(state.p), scrollTrigger: pinConfig(lashScene, 240) });
    }
  }

  /* ---------- Before / after wipe (brows, lash lift, makeup) ---------- */
  const wipe = (id, length, bounds, zoom = 1.06) => {
    const sc = $(id);
    if (!sc) return;
    const after = $(".layer--after", sc), line = $(".divider", sc), img = $(".layer--after img", sc);
    const tl = gsap.timeline({ paused: reduce, defaults: { ease: "none" },
      onUpdate: () => { const p = tl.progress(); setSteps(sc, p, bounds); hint(sc, p); } });
    tl.fromTo(after, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1 }, 0.08)
      .fromTo(line, { left: "0%" }, { left: "100%", duration: 1 }, 0.08)
      .to(line, { opacity: 0, duration: 0.05 }, 1.03)
      .fromTo(img, { scale: zoom }, { scale: 1, duration: 1 }, 0.08)
      .to({}, { duration: 0.12 }, 1.08);
    if (reduce) tl.progress(1); else {
      setSteps(sc, 0, bounds);
      ScrollTrigger.create({ ...pinConfig(sc, length), animation: tl });
    }
  };
  wipe("#browScene", 220, [0, 0.1, 0.88], 1);
  wipe("#liftScene", 220, [0, 0.1, 0.88]);
  wipe("#makeupScene", 220, [0, 0.1, 0.88]);

  /* ---------- LIPS: before, healed, touch-up ---------- */
  const lipsScene = $("#lipsScene");
  if (lipsScene) {
    const l2 = $("#lips2"), l3 = $("#lips3");
    const tl = gsap.timeline({ paused: reduce, defaults: { ease: "none" },
      onUpdate: () => { const p = tl.progress(); setSteps(lipsScene, p, [0, 0.3, 0.8]); hint(lipsScene, p); } });
    tl.fromTo(l2, { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 0.5 }, 0.12)
      .fromTo(l3, { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 0.5 }, 0.62)
      .to({}, { duration: 0.1 }, 1.12);
    if (reduce) tl.progress(1); else {
      setSteps(lipsScene, 0, [0, 0.3, 0.8]);
      ScrollTrigger.create({ ...pinConfig(lipsScene, 260), animation: tl });
    }
  }
})();
