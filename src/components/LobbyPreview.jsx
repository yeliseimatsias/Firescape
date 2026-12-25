import { useEffect, useRef } from "react";

const PLAN_W = 320;
const PLAN_H = 200;
const GAZE_MS = 7000;
const RUN_MS = 6500;
const LOOP_MS = GAZE_MS + RUN_MS;
const VIEW_RADIUS = 34;

const FLOOR = [
  { x: 18, y: 78, w: 284, h: 36 },
  { x: 78, y: 22, w: 36, h: 156 },
  { x: 206, y: 22, w: 36, h: 156 },
  { x: 18, y: 22, w: 96, h: 36 },
  { x: 206, y: 142, w: 96, h: 36 },
];

const EXITS = [
  { x: 292, y: 96 },
  { x: 96, y: 28 },
];

const START = { x: 96, y: 160 };

const GAZE_PATH = [
  { x: 96, y: 160, pause: 0 },
  { x: 96, y: 96, pause: 0 },
  { x: 160, y: 96, pause: 280 },
  { x: 224, y: 96, pause: 0 },
  { x: 292, y: 96, pause: 700 },
  { x: 224, y: 96, pause: 0 },
  { x: 224, y: 40, pause: 0 },
  { x: 96, y: 40, pause: 0 },
  { x: 96, y: 28, pause: 700 },
];

const WALK_PATH = [
  { x: 96, y: 160 },
  { x: 96, y: 96 },
  { x: 224, y: 96 },
  { x: 292, y: 96 },
];

function pointOnPath(path, t) {
  const lengths = [];
  let total = 0;
  for (let i = 1; i < path.length; i += 1) {
    const length = Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    lengths.push(length);
    total += length;
  }
  let left = Math.max(0, Math.min(1, t)) * total;
  for (let i = 0; i < lengths.length; i += 1) {
    if (left <= lengths[i] || i === lengths.length - 1) {
      const u = lengths[i] ? left / lengths[i] : 1;
      return {
        x: path[i].x + (path[i + 1].x - path[i].x) * u,
        y: path[i].y + (path[i + 1].y - path[i].y) * u,
      };
    }
    left -= lengths[i];
  }
  return path[path.length - 1];
}

function gazeAt(elapsed) {
  const hops = [];
  let total = 0;
  for (let i = 1; i < GAZE_PATH.length; i += 1) {
    const travel = Math.hypot(GAZE_PATH[i].x - GAZE_PATH[i - 1].x, GAZE_PATH[i].y - GAZE_PATH[i - 1].y) * 8;
    hops.push({ travel, pause: GAZE_PATH[i].pause || 0 });
    total += travel + (GAZE_PATH[i].pause || 0);
  }
  let left = (elapsed / GAZE_MS) * total;
  let from = GAZE_PATH[0];
  for (let i = 0; i < hops.length; i += 1) {
    const to = GAZE_PATH[i + 1];
    if (left <= hops[i].travel) {
      const u = hops[i].travel ? left / hops[i].travel : 1;
      return { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u };
    }
    left -= hops[i].travel;
    if (left <= hops[i].pause) return { x: to.x, y: to.y };
    left -= hops[i].pause;
    from = to;
  }
  return GAZE_PATH[GAZE_PATH.length - 1];
}

function drawPlan(context, dark) {
  context.fillStyle = dark ? "#050505" : "#ececec";
  context.fillRect(0, 0, PLAN_W, PLAN_H);
  context.fillStyle = dark ? "#1a1a1a" : "#f7f7f7";
  FLOOR.forEach((room) => context.fillRect(room.x, room.y, room.w, room.h));
  context.strokeStyle = dark ? "#3a3a3a" : "#111111";
  context.lineWidth = 3;
  FLOOR.forEach((room) => context.strokeRect(room.x, room.y, room.w, room.h));
  context.fillStyle = "#1f8a3a";
  EXITS.forEach((exit) => {
    context.fillRect(exit.x - 10, exit.y - 7, 20, 14);
  });
  context.fillStyle = "#0046ff";
  context.beginPath();
  context.arc(START.x, START.y, 4, 0, Math.PI * 2);
  context.fill();
}

function drawGaze(context, gaze) {
  context.fillStyle = "#ffffff";
  context.strokeStyle = "#ff5a00";
  context.lineWidth = 2;
  context.beginPath();
  context.arc(gaze.x, gaze.y, 6, 0, Math.PI * 2);
  context.fill();
  context.stroke();
}

function drawRun(context, player) {
  context.save();
  context.beginPath();
  context.arc(player.x, player.y, VIEW_RADIUS, 0, Math.PI * 2);
  context.clip();
  drawPlan(context, false);
  context.restore();
  context.strokeStyle = "#f4f1ea";
  context.lineWidth = 2;
  context.beginPath();
  context.arc(player.x, player.y, VIEW_RADIUS, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = "#0046ff";
  context.beginPath();
  context.arc(player.x, player.y, 5, 0, Math.PI * 2);
  context.fill();
}

export default function LobbyPreview() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const context = canvas.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let started = performance.now();

    function resize() {
      const box = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(box.width));
      const height = Math.max(1, Math.round(box.height));
      const ratio = window.devicePixelRatio || 1;
      const pixelWidth = Math.max(1, Math.round(width * ratio));
      const pixelHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      return { width, height, ratio };
    }

    function paint(now) {
      const view = resize();
      const scale = Math.min(view.width / PLAN_W, view.height / PLAN_H);
      const ox = (view.width - PLAN_W * scale) / 2;
      const oy = (view.height - PLAN_H * scale) / 2;
      context.setTransform(view.ratio, 0, 0, view.ratio, 0, 0);
      context.fillStyle = "#000000";
      context.fillRect(0, 0, view.width, view.height);
      context.setTransform(scale * view.ratio, 0, 0, scale * view.ratio, ox * view.ratio, oy * view.ratio);

      if (reduce.matches) {
        drawPlan(context, false);
        drawGaze(context, EXITS[0]);
        return;
      }

      const elapsed = (now - started) % LOOP_MS;
      if (elapsed < GAZE_MS) {
        drawPlan(context, false);
        drawGaze(context, gazeAt(elapsed));
      } else {
        drawPlan(context, true);
        drawRun(context, pointOnPath(WALK_PATH, (elapsed - GAZE_MS) / RUN_MS));
      }
    }

    function tick(now) {
      paint(now);
      if (!reduce.matches) frame = requestAnimationFrame(tick);
    }

    function onResize() {
      resize();
      if (reduce.matches) paint(performance.now());
    }

    function onReduce() {
      cancelAnimationFrame(frame);
      started = performance.now();
      if (reduce.matches) paint(performance.now());
      else frame = requestAnimationFrame(tick);
    }

    resize();
    frame = requestAnimationFrame(tick);
    window.addEventListener("resize", onResize);
    reduce.addEventListener("change", onReduce);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      reduce.removeEventListener("change", onReduce);
    };
  }, []);

  return <canvas ref={canvasRef} className="lobby-preview" aria-hidden="true" />;
}
