"use client";

// Glow Button, adapted from Louis Studios (https://studios.lou15.com).
// Pill button whose rim carries a soft white light plus two tints that sweep
// round and settle. Ported to JS, styled with theme tokens (see .glow-btn in
// app/globals.css), and able to render as a Next.js Link via `href`.
//
// Props:
//   trigger  "always" loops on its own; "hover" holds a still glow and plays
//            while hovered or focused.
//   duration seconds per loop.
//   colors   [lead tint, core tint] as hex. Defaults to the --color-silver and
//            --color-wine theme tokens.
//   href     render as a Link instead of a <button>.

import * as React from "react";
import Link from "next/link";

// Motion, measured from the reference at 30 fps: 163 frames per loop.
// Each light is placed at a conic angle around the centre (0 = top, clockwise).
const FRAMES = 163;

// prettier-ignore
const TRACKS = {
  // White light: rests at the top, eases into a lap, whips over the top corner, lingers, laps again, settles.
  white: [[0, 10], [12, 15], [20, 33], [30, 87], [40, 166], [48, 206], [56, 274], [62, 351], [66, 363], [70, 381],
          [80, 513], [88, 567], [96, 630], [104, 689], [110, 707], [124, 716], [140, 722], [152, 727]],
  // How far the coloured light runs ahead of the white one, in degrees.
  lead: [[0, 89], [16, 91], [24, 88], [32, 76], [40, 64], [48, 60], [56, 56], [64, 49], [72, 47], [80, 46], [88, 38],
         [96, 26], [110, 30], [140, 42], [148, 46], [152, 62], [156, 80], [160, 90]],
  // Coloured light fades into the white one for the hold, then splits off again.
  tint: [[0, 1], [30, 1], [50, 0.85], [54, 0.7], [57, 0.9], [62, 0.5], [68, 0.45], [76, 0.7], [84, 0.22], [94, 0.1],
         [100, 0], [142, 0], [148, 0.3], [154, 0.75], [160, 1]],
  // White light lengthens and picks up fringes once it gets going, and keeps them through the hold.
  bright: [[0, 0], [14, 0.05], [24, 0.5], [36, 1], [140, 1], [150, 0.6], [158, 0.15], [162, 0]],
};

// Light along the rim. Rows are [distance in button heights, white, lead tint, core tint].
// prettier-ignore
const REST = [
  [0, 1, 0, 0], [0.165, 1, 0, 0], [0.22, 0.8, 0.15, 0], [0.27, 0.62, 0.18, 0], [0.32, 0.48, 0.15, 0.05],
  [0.37, 0.38, 0.15, 0.07], [0.42, 0.28, 0.2, 0.1], [0.47, 0.2, 0.2, 0.1], [0.52, 0.15, 0.2, 0.08],
  [0.62, 0.1, 0.2, 0.05], [0.72, 0.07, 0.17, 0.03], [0.87, 0.03, 0.15, 0.02], [1.03, 0, 0.14, 0.01],
  [1.2, 0, 0.08, 0], [1.32, 0, 0, 0],
];
// prettier-ignore
const BRIGHT = [
  [0, 1.2, 0, 0], [0.31, 1.2, 0, 0], [0.37, 0.85, 0.05, 0.2], [0.42, 0.55, 0.05, 0.45], [0.47, 0.32, 0.15, 0.5],
  [0.52, 0.18, 0.3, 0.45], [0.57, 0.1, 0.4, 0.35], [0.62, 0.06, 0.55, 0.2], [0.67, 0.05, 0.45, 0.12],
  [0.72, 0.06, 0.25, 0.08], [0.77, 0.08, 0.1, 0.03], [0.82, 0.06, 0.07, 0.02], [0.88, 0.04, 0.05, 0],
  [0.99, 0.015, 0.01, 0], [1.07, 0, 0, 0],
];
// Lead-in, hot core, trail, long faint tail.
// prettier-ignore
const TINT = [
  [-1.1, 0, 0, 0], [-0.96, 0, 0.27, 0], [-0.83, 0, 0.6, 0], [-0.69, 0, 0.95, 0], [-0.56, 0, 1, 0],
  [-0.43, 0, 1, 0.12], [-0.36, 0, 0.9, 0.3], [-0.3, 0, 0.5, 0.6], [-0.23, 0, 0.3, 0.8], [-0.165, 0.03, 0.05, 1],
  [0.23, 0.03, 0.05, 1], [0.3, 0, 0.15, 0.8], [0.36, 0, 0.3, 0.6], [0.43, 0, 0.45, 0.35], [0.5, 0, 0.55, 0.22],
  [0.56, 0, 0.45, 0.18], [0.69, 0, 0.37, 0.17], [0.83, 0, 0.33, 0.15], [0.96, 0, 0.17, 0.15], [1.09, 0, 0.17, 0.1],
  [1.36, 0, 0.12, 0.07], [1.62, 0, 0.07, 0.04], [2.15, 0, 0, 0],
];

// Frame where the coloured light starts to move; hover playback begins here.
const HOVER_START = 8;

// Fallback tints (RGB) if the theme tokens can't be read: silver and wine.
const FALLBACK_LEAD = [184, 196, 214];
const FALLBACK_CORE = [194, 56, 79];

// Fritsch–Carlson monotone cubic over one periodic loop: smooth, no overshoot, no seam.
function periodic(points, lap = 0) {
  const p = [
    ...points.slice(-2).map(([x, y]) => [x - FRAMES, y - lap]),
    ...points,
    ...points.slice(0, 2).map(([x, y]) => [x + FRAMES, y + lap]),
  ];
  const n = p.length;
  const h = p.slice(0, -1).map((q, i) => p[i + 1][0] - q[0]);
  const d = p.slice(0, -1).map((q, i) => (p[i + 1][1] - q[1]) / h[i]);
  const m = p.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    if (d[i - 1] * d[i] <= 0) return 0;
    return (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  });
  return (x) => {
    let i = 0;
    while (i < n - 2 && p[i + 1][0] <= x) i++;
    const t = (x - p[i][0]) / h[i];
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * p[i][1] +
      (t3 - 2 * t2 + t) * h[i] * m[i] +
      (-2 * t3 + 3 * t2) * p[i + 1][1] +
      (t3 - t2) * h[i] * m[i + 1]
    );
  };
}

const CURVES = {
  white: periodic(TRACKS.white, 720),
  lead: periodic(TRACKS.lead),
  tint: periodic(TRACKS.tint),
  bright: periodic(TRACKS.bright),
};

// Linear lookup in a light table; zero outside it.
function light(table, d, out, k) {
  if (d <= table[0][0] || d >= table[table.length - 1][0]) return;
  let i = 1;
  while (table[i][0] < d) i++;
  const a = table[i - 1];
  const b = table[i];
  const t = (d - a[0]) / (b[0] - a[0]);
  for (let c = 1; c < 4; c++) out[c - 1] += k * (a[c] + (b[c] - a[c]) * t);
}

// Pill rim of a w × h box: arc length (clockwise from top centre) ↔ point, conic angle → arc length.
function pill(w, h) {
  const r = h / 2;
  const L = Math.max(w - h, 0);
  const P = 2 * L + 2 * Math.PI * r;

  function point(s) {
    s = ((s % P) + P) % P;
    if (s < L / 2) return [s, -r];
    s -= L / 2;
    if (s < Math.PI * r) return [L / 2 + r * Math.sin(s / r), -r * Math.cos(s / r)];
    s -= Math.PI * r;
    if (s < L) return [L / 2 - s, r];
    s -= L;
    if (s < Math.PI * r) return [-L / 2 - r * Math.sin(s / r), r * Math.cos(s / r)];
    return [-L / 2 + s - Math.PI * r, -r];
  }

  // Where the ray from the centre at `deg` meets the rim.
  function along(deg) {
    const lap = Math.floor(deg / 360);
    const th = ((deg - lap * 360) * Math.PI) / 180;
    const dx = Math.sin(th);
    const dy = -Math.cos(th);
    const t = Math.abs(dy) > 1e-9 ? r / Math.abs(dy) : Infinity;
    let s;
    if (Math.abs(t * dx) <= L / 2) {
      const x = t * dx;
      s = dy < 0 ? (x >= 0 ? x : P + x) : L / 2 + Math.PI * r + (L / 2 - x);
    } else {
      const ox = dx > 0 ? L / 2 : -L / 2;
      const k = dx * ox;
      const u = k + Math.sqrt(k * k - ox * ox + r * r);
      const px = u * dx - ox;
      const py = u * dy;
      s = dx > 0 ? L / 2 + r * Math.atan2(px, -py) : 1.5 * L + Math.PI * r + r * Math.atan2(-px, py);
    }
    return s + lap * P;
  }

  return { P, point, along };
}

function parseHex(c, fallback) {
  const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec((c || "").trim());
  if (!m) return fallback;
  const v = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1];
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
}

// Where a light sits on the rim at frame f, and how it is drawn there.
function shape(rim, h, f, which) {
  const deg = (t) => CURVES.white(t) + (which ? CURVES.lead(t) : 0);
  const a = deg(f);
  const v = Math.abs(rim.along(deg(f + 0.5)) - rim.along(deg(f - 0.5))) / h;
  const ends = 0.65 + 0.35 * Math.abs(Math.cos((a * Math.PI) / 180));
  return { s: rim.along(a), scale: ends * (1 + 1.6 * v), gain: 1 / (1 + (v / 0.5) ** 4) };
}

// One frame of the glow as a conic-gradient sampled evenly along the rim.
function paint(rim, h, f, lead, core) {
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const bright = clamp(CURVES.bright(f));
  const tint = clamp(CURVES.tint(f));
  const A = shape(rim, h, f, 0);
  const B = shape(rim, h, f, 1);
  const n = Math.ceil(rim.P / (h / 20));
  const wrap = (d) => ((((d + rim.P / 2) % rim.P) + rim.P) % rim.P) - rim.P / 2;
  const colors = [];
  const lit = [];
  const deg = [];
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * rim.P;
    const [x, y] = rim.point(s);
    deg.push(i === n ? 360 : ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360);
    const c = [0, 0, 0];
    const dA = Math.abs(wrap(s - A.s)) / (h * A.scale);
    light(REST, dA, c, (1 - bright) * A.gain);
    light(BRIGHT, dA, c, bright * A.gain);
    light(TINT, wrap(s - B.s) / (h * B.scale), c, tint * B.gain);
    const rgb = [0, 1, 2].map((k) => Math.min(255, 255 * c[0] + lead[k] * c[1] + core[k] * c[2]));
    const a = Math.max(...rgb) / 255;
    lit.push(a > 0.004);
    colors.push(a > 0.004 ? `rgb(${rgb.map((v) => Math.round(v / a)).join(" ")} / ${a.toFixed(3)})` : "transparent");
  }
  const stops = [];
  for (let i = 0; i <= n; i++) {
    if (i === 0 || i === n || lit[i] || lit[i - 1] || lit[i + 1]) stops.push(`${colors[i]} ${deg[i].toFixed(2)}deg`);
  }
  return `conic-gradient(${stops.join(",")})`;
}

export const GlowButton = React.forwardRef(function GlowButton(
  { trigger = "always", duration = 5.4, colors, href, type = "button", className, children, ...props },
  ref,
) {
  const local = React.useRef(null);
  React.useImperativeHandle(ref, () => local.current);
  const [leadColor, coreColor] = colors || [];
  const disabled = !!props.disabled;

  React.useEffect(() => {
    const el = local.current;
    if (!el) return undefined;
    const theme = getComputedStyle(document.documentElement);
    const tints = [
      parseHex(leadColor || theme.getPropertyValue("--color-silver"), FALLBACK_LEAD),
      parseHex(coreColor || theme.getPropertyValue("--color-wine"), FALLBACK_CORE),
    ];
    const fps = FRAMES / Math.max(duration, 0.5);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rim = pill(1, 1);
    let h = 1;
    let frame = 0;
    let from = 0;
    let start = 0;
    let raf = 0;
    let hovered = false;
    let visible = true;
    let stopAt = Infinity;

    const draw = () => el.style.setProperty("--glow-arcs", paint(rim, h, frame % FRAMES, tints[0], tints[1]));

    function tick(now) {
      raf = 0;
      frame = from + (now - start) * 0.001 * fps;
      if (frame >= stopAt) {
        frame = 0;
        stopAt = Infinity;
        draw();
        return;
      }
      draw();
      raf = requestAnimationFrame(tick);
    }

    function sync() {
      const still = motion.matches || !!el.disabled;
      const play = !still && visible && (trigger === "always" || hovered || stopAt < Infinity);
      if (still) frame = 0;
      if (play && !raf) {
        from = frame;
        start = performance.now();
        raf = requestAnimationFrame(tick);
      }
      if (!play && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      if (!raf) draw();
    }

    // Hover mode starts from rest and, on leave, finishes the loop so the glow settles home.
    const enter = () => {
      hovered = true;
      if (trigger === "hover" && frame % FRAMES === 0) frame = HOVER_START;
      stopAt = Infinity;
      sync();
    };
    const leave = () => {
      hovered = el.matches(":hover") || el.matches(":focus-visible");
      if (!hovered && trigger === "hover" && raf) stopAt = Math.ceil(frame / FRAMES) * FRAMES;
      sync();
    };

    const resize = () => {
      h = el.offsetHeight || 1;
      rim = pill(el.offsetWidth || 1, h);
      if (!raf) draw();
    };

    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("focus", enter);
    el.addEventListener("blur", leave);
    motion.addEventListener("change", sync);
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    io.observe(el);
    resize();
    sync();

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("focus", enter);
      el.removeEventListener("blur", leave);
      motion.removeEventListener("change", sync);
      ro.disconnect();
      io.disconnect();
    };
  }, [trigger, duration, leadColor, coreColor, disabled]);

  const classes = className ? `glow-btn ${className}` : "glow-btn";
  const inner = (
    <>
      <span className="glow-fx" data-layer="haze" aria-hidden="true">
        <span className="glow-ring" />
      </span>
      <span className="glow-fx" data-layer="bloom" aria-hidden="true">
        <span className="glow-ring" />
      </span>
      <span className="glow-fx" aria-hidden="true">
        <span className="glow-ring" />
      </span>
      <span className="glow-label">{children}</span>
    </>
  );

  if (href) {
    return (
      <Link ref={local} href={href} className={classes} {...props}>
        {inner}
      </Link>
    );
  }

  return (
    <button ref={local} type={type} className={classes} {...props}>
      {inner}
    </button>
  );
});

GlowButton.displayName = "GlowButton";

export default GlowButton;
