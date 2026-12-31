"use strict";
const SAMPLE = `// Fibonacci with memo
const memo = new Map();

function fib(n) {
  if (n < 2) return n;
  if (memo.has(n)) return memo.get(n);
  const value = fib(n - 1) + fib(n - 2);
  memo.set(n, value);
  return value;
}

// print the first numbers
for (let i = 0; i < 15; i++) {
  console.log(fib(i));
}

const squares = [1, 2, 3].map(x => x * x);
if (squares.length) console.log(squares);
`;
const $ = (id) => document.getElementById(id);
const canvas = $("canvas"),
  ctx = canvas.getContext("2d");

/* ۱) تحلیل ساده‌ی کد (تجزیه‌گر کامل نیست) */
function analyze(code) {
  let comments = 0;
  // رشته‌ها و کامنت‌ها با هم پیدا می‌شوند تا «//» داخل رشته کامنت حساب نشود
  const clean = code.replace(
    /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\/.*|\/\*[\s\S]*?\*\//g,
    (match, str) => {
      if (str) return '""';
      comments++;
      return " ";
    },
  );
  const count = (re) => (clean.match(re) || []).length;
  let depth = 0,
    maxDepth = 0;
  for (const ch of clean) {
    if (ch === "{") maxDepth = Math.max(maxDepth, ++depth);
    if (ch === "}") depth = Math.max(0, depth - 1);
  }
  return {
    lines: code.split("\n").filter((l) => l.trim()).length,
    functions: count(/\bfunction\b|=>/g),
    loops: count(/\b(for|while)\s*\(|\.(forEach|map|filter|reduce)\s*\(/g),
    conditions: count(/\bif\s*\(|\bswitch\s*\(|\s\?\s/g),
    comments,
    depth: maxDepth,
  };
}

/* ۲) عدد تصادفی قابل تکرار: یک کد همیشه یک گیاه می‌سازد */
function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++)
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ۳) ساختن شکل گیاه */
function build(stats, rnd) {
  const branches = [],
    tips = [];
  const levels = Math.min(8, 4 + stats.depth);
  const spread = 0.28 + Math.min(stats.conditions, 12) * 0.025;
  const curl = Math.min(stats.loops, 10) * 0.022;
  (function branch(x, y, angle, len, level) {
    const bend = (rnd() - 0.5) * 0.3 + curl * (rnd() < 0.5 ? -1 : 1);
    const ex = x + Math.cos(angle + bend) * len,
      ey = y + Math.sin(angle + bend) * len;
    branches.push({
      x,
      y,
      cx: x + Math.cos(angle) * len * 0.55,
      cy: y + Math.sin(angle) * len * 0.55,
      ex,
      ey,
      level,
    });
    if (level >= levels) {
      tips.push({ x: ex, y: ey, angle: angle + bend });
      return;
    }
    const kids =
      level < 3 && rnd() < Math.min(0.7, stats.functions * 0.08) ? 3 : 2;
    for (let i = 0; i < kids; i++) {
      const offset = ((i - (kids - 1) / 2) * spread * 2) / (kids - 1);
      branch(
        ex,
        ey,
        angle + bend + offset + (rnd() - 0.5) * 0.25,
        len * (0.72 + rnd() * 0.1),
        level + 1,
      );
    }
  })(0, 0, -Math.PI / 2, 100, 0);
  return { branches, tips };
}

/* ۴) نقاشی */
function draw(code) {
  const stats = analyze(code),
    seed = hash(code),
    rnd = random(seed);
  const { branches, tips } = build(stats, rnd);
  const W = canvas.width,
    H = canvas.height,
    ground = H - 90;
  ctx.fillStyle = "#f3f7ee";
  ctx.fillRect(0, 0, W, H);

  const xs = branches.flatMap((b) => [b.ex, b.cx]),
    ys = branches.map((b) => b.ey);
  const scale = Math.min(
    (W - 100) / 2 / Math.max(1, ...xs.map(Math.abs)),
    (ground - 60) / Math.max(1, -Math.min(...ys)),
  );
  ctx.save();
  ctx.translate(W / 2, ground);
  ctx.scale(scale, scale);
  ctx.lineCap = "round";
  for (const b of branches) {
    ctx.strokeStyle = b.level < 3 ? "#4b3b2f" : "#2f6b4f";
    ctx.lineWidth = Math.max(0.8, 13 * Math.pow(0.68, b.level));
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.quadraticCurveTo(b.cx, b.cy, b.ex, b.ey);
    ctx.stroke();
  }
  const hue = seed % 360;
  const flowerChance = Math.min(
    0.8,
    (stats.comments / Math.max(1, stats.lines)) * 3,
  );
  for (const tip of tips) {
    ctx.save();
    ctx.translate(tip.x, tip.y);
    if (rnd() < flowerChance) {
      // کامنت‌ها گل می‌دهند
      const r = (5 + rnd() * 3) / Math.max(0.8, scale * 0.7);
      ctx.fillStyle = `hsl(${hue} 75% 62%)`;
      for (let i = 0; i < 5; i++) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(r, 0, r, r * 0.55, 0, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = "#ffd23f";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.45, 0, 7);
      ctx.fill();
    } else {
      ctx.rotate(tip.angle + (rnd() - 0.5));
      ctx.fillStyle = `hsl(${95 + rnd() * 55} 48% ${38 + rnd() * 20}%)`;
      ctx.beginPath();
      ctx.ellipse(6, 0, 7, 3.2, 0, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();

  const first = ["Arbor", "Flora", "Silva", "Herba", "Rosa", "Salix"],
    second = [
      "asynchrona",
      "recursiva",
      "lambda",
      "iterata",
      "modularis",
      "nullifera",
    ];
  const name = `${first[seed % 6]} ${second[(seed >>> 8) % 6]}`;
  ctx.fillStyle = "#12312c";
  ctx.textAlign = "center";
  ctx.font = "italic 34px Georgia, serif";
  ctx.fillText(name, W / 2, H - 42);
  ctx.font = "18px monospace";
  ctx.fillText("CodeBloom #" + seed.toString(16), W / 2, H - 14);
  $("name").textContent = name;

  const labels = {
    lines: "خط",
    functions: "تابع",
    loops: "حلقه",
    conditions: "شرط",
    comments: "کامنت",
    depth: "عمق",
  };
  $("stats").replaceChildren(
    ...Object.entries(labels).map(([key, label]) => {
      const div = document.createElement("div"),
        dt = document.createElement("dt"),
        dd = document.createElement("dd");
      dt.textContent = label;
      dd.textContent = stats[key].toLocaleString("fa-IR");
      div.append(dt, dd);
      return div;
    }),
  );
}

/* ۵) اشتراک‌گذاری: کد داخل آدرس (بعد از #) ذخیره می‌شود */
const encode = (text) =>
  btoa(
    Array.from(new TextEncoder().encode(text), (b) =>
      String.fromCharCode(b),
    ).join(""),
  )
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const decode = (data) =>
  new TextDecoder().decode(
    Uint8Array.from(atob(data.replace(/-/g, "+").replace(/_/g, "/")), (c) =>
      c.charCodeAt(0),
    ),
  );
const say = (text) => ($("status").textContent = text);
let planted = "";
function grow() {
  const code = $("code").value.replace(/\r\n/g, "\n");
  if (!code.trim()) return say("اول کمی کد وارد کن.");
  planted = code;
  draw(code);
  say("گیاهت رویید.");
}

$("grow").onclick = grow;
$("sample").onclick = () => {
  $("code").value = SAMPLE;
  grow();
};
$("file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 20000) say("فایل باید کمتر از ۲۰ کیلوبایت باشد.");
  else {
    $("code").value = await file.text();
    grow();
  }
  e.target.value = "";
};
$("save").onclick = () => {
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = "codebloom.png";
  a.click();
};
$("share").onclick = async () => {
  if (planted.length > 4000)
    return say("کد برای لینک خیلی بلند است؛ تصویر را دانلود کن.");
  history.replaceState(null, "", "#" + encode(planted));
  try {
    await navigator.clipboard.writeText(location.href);
    say("لینک کپی شد.");
  } catch {
    say("لینک در نوار آدرس است؛ خودت کپی‌اش کن.");
  }
};

let start = SAMPLE;
try {
  if (location.hash.length > 1) start = decode(location.hash.slice(1));
} catch {
  say("لینک خراب بود؛ کد نمونه بارگذاری شد.");
}
$("code").value = start;
grow();
