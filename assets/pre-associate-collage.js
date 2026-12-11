"use strict";
const STUFF = [
  { k: "notebook", label: "Learning", x: 0.29, y: -0.22, w: 0.4032, r: 16, d: 0.4 },
  { k: "pencil", label: "New habits", x: 0.18, y: -0.18, w: 0.2688, r: 85, d: 0.5 },
  { k: "brain", label: "Awareness", x: -0.14, y: -0.1, w: 0.5712, r: -8, d: 0.6 },
  { k: "mic", label: "Communication", x: -0.42, y: -0.24, w: 0.336, r: -20, d: 0.8 }
];
const shcClamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const shcSpan = (p, a, b) => shcClamp((p - a) / (b - a));
const shcEaseOut = (t) => 1 - Math.pow(1 - shcClamp(t), 3);
const shcEaseInOut = (t) => {
  const x = shcClamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const shcBack = (t) => {
  const x = shcClamp(t), c = 1.5;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};
const SHC_BEATS = {
  nameOut: [0.02, 0.2],
  stuffDown: [0.18, 0.32],
  doubleTake: 0.26,
  peel: [0.33, 0.62],
  titleIn: [0.62, 0.72],
  tvIn: [0.64, 0.78],
  dropsIn: [0.7, 0.92]
};
const shcDamp = (dt, tau) => 1 - Math.exp(-dt / tau);
function shcFold(cx, cy, dx, dy, s) {
  const len = Math.hypot(dx, dy) || 1;
  const nx = dx / len, ny = dy / len;
  const fx = cx + nx * s * 0.5, fy = cy + ny * s * 0.5;
  const a = 1 - 2 * nx * nx, b = -2 * nx * ny, d = 1 - 2 * ny * ny;
  const e = 2 * nx * (fx * nx + fy * ny), f = 2 * ny * (fx * nx + fy * ny);
  return { nx, ny, fx, fy, m: [a, b, b, d, e, f] };
}
(() => {
  const assets = "assets/pre-associate-collage/";
  const setOn = () => document.querySelector(".shc-root").classList.add("shc-on");
  const rootRef = { current: document.querySelector(".shc-root") };
  const scrollRef = { current: document.querySelector(".shc-scroll") };
  const trackRef = { current: document.querySelector(".shc-track") };
  const stageRef = { current: document.querySelector(".shc-stage") };
  const nameRef = { current: document.querySelector(".shc-name") };
  const canvasRef = { current: document.querySelector(".shc-face") };
  const titleRef = { current: document.querySelector(".shc-title") };
  const clipRef = { current: document.querySelector(".shc-clip") };
  const lineRef = { current: document.querySelector(".shc-line") };
  const stuffRefs = { current: [...document.querySelectorAll(".shc-stuff")] };
  const root = rootRef.current, scroller = scrollRef.current, track = trackRef.current, stage = stageRef.current;
  const nameEl = nameRef.current, cv = canvasRef.current, title = titleRef.current;
  const clip = clipRef.current;
  if (!root || !scroller || !track || !stage || !nameEl || !cv || !title || !clip) return;
  const g = cv.getContext("2d");
  if (!g) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const flap = document.createElement("canvas");
  const fg = flap.getContext("2d");
  if (!fg) return;
  const load = (src) => {
    const im = new Image();
    im.decoding = "async";
    im.src = src;
    return im;
  };
  const calm = load(assets + "face-calm.webp");
  const wow = load(assets + "face-wow.webp");
  const ready = (im) => im.complete && im.naturalWidth > 0;
  let W = 0, H = 0, dpr = 1, G = 24;
  let head = { x: 0, y: 0, w: 0, h: 0 };
  const compact = window.matchMedia("(max-width: 800px)");
  const layout = () => {
    const section = title.closest(".shc-sec");
    section.classList.toggle("shc-mobile-transformation", compact.matches);
    if (compact.matches && section.parentElement === stage) root.after(section);
    if (!compact.matches && section.parentElement !== stage) stage.prepend(section);
    W = stage.clientWidth;
    H = stage.clientHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.width = W + "px";
    cv.style.height = H + "px";
    flap.width = cv.width;
    flap.height = cv.height;
    G = W < 640 ? 18 : 32;
    root.style.setProperty("--shc-g", G + "px");
    root.style.height = H * (compact.matches ? 2 : 3.2) + "px";
    track.style.height = "100%";
    const portrait = W < H * 0.9;
    const ratio = ready(calm) ? calm.naturalHeight / calm.naturalWidth : 0.936;
    nameEl.style.fontSize = "100px";
    const first = nameEl.firstElementChild, lastCh = nameEl.lastElementChild;
    const nw = first && lastCh ? lastCh.getBoundingClientRect().right - first.getBoundingClientRect().left : 300;
    const fs = Math.min(100 * (W - G * 2) * 0.94 / Math.max(1, nw), H * (portrait ? 0.2 : 0.4));
    nameEl.style.fontSize = fs + "px";
    const nameTop = Math.max(70, H * 0.08);
    const titleBottom = nameTop + fs + 48;
    const bottomGap = 35;
    const contentGap = portrait ? 150 : 36;
    const hwFit = Math.max(80, (H - bottomGap - titleBottom - contentGap) / (ratio + 0.75));
    let hw = Math.min(W * (portrait ? 0.62 : 0.32), H * 0.43 / ratio, hwFit);
    if (compact.matches) {
      const lineBottom = nameTop + fs * 0.95 + 64 + lineRef.current.offsetHeight;
      hw = Math.min(W * 0.62, Math.max(80, (H - lineBottom - 50) / (ratio + 0.9)));
    }
    const hh = hw * ratio;
    head = { w: hw, h: hh, x: (W - hw) / 2, y: H - hh - bottomGap };
    const lineW = Math.min(420, Math.max(190, (W - hw) / 2 - G - 24));
    nameEl.style.top = nameTop + "px";
    const byline = root.querySelector(".shc-byline");
    if (byline) byline.style.top = nameTop + fs * 0.86 + 16 + "px";
    const lineEl = lineRef.current;
    if (lineEl) {
      if (portrait) {
        lineEl.style.top = nameTop + fs * 0.95 + 64 + "px";
        lineEl.style.bottom = "auto";
        lineEl.style.right = G + "px";
        lineEl.style.maxWidth = "none";
        lineEl.style.textAlign = "center";
      } else {
        lineEl.style.top = "";
        lineEl.style.bottom = "";
        lineEl.style.right = "";
        lineEl.style.maxWidth = lineW + "px";
        lineEl.style.textAlign = "";
      }
    }
    const ts = Math.min(W * (portrait ? 0.1 : 0.062), H * 0.085);
    title.style.fontSize = ts + "px";
    title.style.top = "";
    stuffRefs.current.forEach((el, i) => {
      if (el) el.style.width = hw * STUFF[i].w + "px";
    });
  };
  let target = 0, p = still ? 0 : 0, px = 0, py = 0, tx = 0, ty = 0;
  let jolt = 0, wasWow = false, intro = still ? 1 : 0;
  const onScroll = () => {
    const max = root.offsetHeight - stage.clientHeight;
    target = max > 0 ? shcClamp(-root.getBoundingClientRect().top / max) : 0;
  };
  const onMove = (e) => {
    const r = root.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  };
  const onLeave = () => {
    tx = 0;
    ty = 0;
  };
  const drawPeel = (face, q, punch) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    if (!ready(face)) return;
    const s = dpr;
    const fw = head.w * (1 + punch), fh = head.w * face.naturalHeight / face.naturalWidth * (1 + punch);
    const fx = head.x - (fw - head.w) / 2, fy = head.y - (fh - head.h) * 0.7;
    if (q <= 0) {
      g.setTransform(s, 0, 0, s, 0, 0);
      g.shadowColor = "rgba(0,0,0,0.28)";
      g.shadowBlur = 24 * s;
      g.shadowOffsetY = 10 * s;
      g.drawImage(face, fx, fy, fw, fh);
      g.shadowColor = "transparent";
      return;
    }
    const cx = fx + fw, cy = fy + fh;
    const L = Math.hypot(fw, fh) * 1.08;
    const span = q * L * 2.05;
    const fold = shcFold(cx, cy, -fw, -fh * 0.82, span);
    const { nx, ny, fx: lx, fy: ly, m } = fold;
    const big = 4 * (W + H);
    g.save();
    g.setTransform(s, 0, 0, s, 0, 0);
    g.beginPath();
    const tx1 = -ny, ty1 = nx;
    g.moveTo(lx + tx1 * big, ly + ty1 * big);
    g.lineTo(lx - tx1 * big, ly - ty1 * big);
    g.lineTo(lx - tx1 * big + nx * big, ly - ty1 * big + ny * big);
    g.lineTo(lx + tx1 * big + nx * big, ly + ty1 * big + ny * big);
    g.closePath();
    g.clip();
    g.shadowColor = "rgba(0,0,0,0.28)";
    g.shadowBlur = 24 * s;
    g.shadowOffsetY = 10 * s;
    g.drawImage(face, fx, fy, fw, fh);
    g.restore();
    fg.setTransform(1, 0, 0, 1, 0, 0);
    fg.clearRect(0, 0, flap.width, flap.height);
    fg.save();
    fg.setTransform(s * m[0], s * m[1], s * m[2], s * m[3], s * m[4], s * m[5]);
    fg.beginPath();
    fg.moveTo(lx + tx1 * big, ly + ty1 * big);
    fg.lineTo(lx - tx1 * big, ly - ty1 * big);
    fg.lineTo(lx - tx1 * big - nx * big, ly - ty1 * big - ny * big);
    fg.lineTo(lx + tx1 * big - nx * big, ly + ty1 * big - ny * big);
    fg.closePath();
    fg.clip();
    fg.drawImage(face, fx, fy, fw, fh);
    fg.restore();
    fg.setTransform(s, 0, 0, s, 0, 0);
    fg.globalCompositeOperation = "source-atop";
    const gr = fg.createLinearGradient(lx, ly, lx + nx * span * 0.5, ly + ny * span * 0.5);
    gr.addColorStop(0, "#d9d2c6");
    gr.addColorStop(0.18, "#f3eee6");
    gr.addColorStop(0.6, "#fffdf9");
    gr.addColorStop(1, "#ece6dc");
    fg.fillStyle = gr;
    fg.fillRect(0, 0, W, H);
    fg.globalCompositeOperation = "source-over";
    const off = shcEaseInOut(shcSpan(q, 0.84, 1));
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.translate(-off * W * 0.35, -off * H * 1.1);
    g.shadowColor = "rgba(0,0,0,0.32)";
    g.shadowBlur = 30 * s;
    g.shadowOffsetX = -8 * s;
    g.shadowOffsetY = 14 * s;
    g.drawImage(flap, 0, 0);
    g.restore();
  };
  let raf = 0, last = performance.now(), t0 = last;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1e3);
    last = now;
    if (!still) {
      p += (target - p) * shcDamp(dt, 0.16);
      px += (tx - px) * shcDamp(dt, 0.5);
      py += (ty - py) * shcDamp(dt, 0.5);
      intro = shcClamp((now - t0) / 1e3 / 2.4);
    } else {
      p = target;
    }
    const B = SHC_BEATS;
    const chars = nameEl.children;
    const ni = shcEaseInOut(shcSpan(p, B.nameOut[0], B.nameOut[1]));
    for (let i = 0; i < chars.length; i++) {
      const el = chars[i];
      const n = chars.length;
      const inT = shcBack(shcSpan(intro * 2.4, 0.15 + i * 0.07, 0.75 + i * 0.07));
      const outT = shcClamp(ni * 1.6 - i / n * 0.6);
      const y = (1 - inT) * 0.9 - outT * 1.5;
      el.style.transform = "translate3d(" + (-px * (6 + i)).toFixed(2) + "px," + (y * 100).toFixed(2) + "%,0) rotate(" + ((1 - inT) * (i % 2 ? 6 : -6) - outT * (i % 2 ? 9 : -9)).toFixed(2) + "deg)";
      el.style.opacity = String(shcClamp(inT * 1.4) * (1 - outT));
    }
    const down = shcEaseInOut(shcSpan(p, B.stuffDown[0], B.stuffDown[1]));
    stuffRefs.current.forEach((el, i) => {
      if (!el) return;
      const it = STUFF[i];
      const pop = shcBack(shcSpan(intro * 2.4, 0.55 + i * 0.1, 1.05 + i * 0.1));
      const bob = still ? 0 : Math.sin(now / 1e3 * (1.1 + i * 0.17) + i * 1.7) * 0.012;
      const w = head.w * it.w;
      const h = el.offsetHeight || w;
      const rot = it.r * (0.6 + 0.4 * pop) + down * (i % 2 ? 14 : -14);
      const ra = Math.abs(rot) * Math.PI / 180;
      const ext = (w * Math.cos(ra) + h * Math.sin(ra)) / 2 + 0.3 * h * Math.sin(ra);
      const cx = shcClamp(head.x + head.w / 2 + it.x * head.w + px * it.d * 10, ext + 8, W - ext - 8);
      const sink = (1 - pop) * 0.55 + down * (0.62 + it.d * 0.12);
      const cy = head.y + (it.y + bob + sink) * head.w + py * it.d * 6;
      el.style.transform = "translate3d(" + (cx - w / 2).toFixed(1) + "px," + (cy - h / 2).toFixed(1) + "px,0) rotate(" + rot.toFixed(2) + "deg)";
      const gone = shcSpan(down, 0.35, 0.85);
      el.style.opacity = String(1 - gone);
      const vis = pop > 0.01 && gone < 0.99;
      el.style.visibility = vis ? "visible" : "hidden";
      el.tabIndex = vis && down < 0.5 ? 0 : -1;
    });
    const isWow = p >= B.doubleTake;
    if (isWow !== wasWow) {
      jolt = 1;
      wasWow = isWow;
    }
    jolt = Math.max(0, jolt - dt * 2.6);
    const punch = still ? 0 : Math.sin((1 - jolt) * Math.PI) * 0.045 * (jolt > 0 ? 1 : 0);
    const rise = still ? 1 : shcEaseOut(shcSpan(intro * 2.4, 0.3, 1.2));
    const savedY = head.y;
    head.y = savedY + (1 - rise) * head.h * 0.6 + py * 4;
    const savedX = head.x;
    head.x = savedX + px * 5;
    drawPeel(isWow ? wow : calm, shcSpan(p, B.peel[0], B.peel[1]), punch);
    head.y = savedY;
    head.x = savedX;
    const mobileByline = root.querySelector(".shc-byline");
    if (mobileByline) mobileByline.style.opacity = compact.matches ? String(1 - ni) : "";
    const lineEl = lineRef.current;
    if (lineEl) {
      const lo = 1 - shcSpan(p, B.stuffDown[1], B.peel[0] + 0.06);
      lineEl.style.opacity = lo < 1 ? String(lo) : "";
      lineEl.style.visibility = lo > 0.01 ? "visible" : "hidden";
    }
    const ti = shcEaseOut(shcSpan(p, B.titleIn[0], B.titleIn[1]));
    title.style.opacity = String(ti);
    root.classList.toggle("show-transformation", !compact.matches && p > B.titleIn[0]);
    title.style.transform = "translate3d(0," + ((1 - ti) * 40).toFixed(1) + "px,0)";
    raf = requestAnimationFrame(frame);
  };
  const ro = new ResizeObserver(() => {
    layout();
    onScroll();
  });
  ro.observe(stage);
  compact.addEventListener("change", () => {
    layout();
    onScroll();
    if (!raf) raf = requestAnimationFrame(frame);
  });
  calm.onload = () => layout();
  layout();
  window.addEventListener("scroll", onScroll, { passive: true });
  root.addEventListener("pointermove", onMove);
  root.addEventListener("pointerleave", onLeave);
  raf = requestAnimationFrame(frame);
  const onT = window.setTimeout(() => setOn(true), still ? 0 : 900);
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    window.clearTimeout(onT);
    window.removeEventListener("scroll", onScroll);
    root.removeEventListener("pointermove", onMove);
    root.removeEventListener("pointerleave", onLeave);
  };
})();
