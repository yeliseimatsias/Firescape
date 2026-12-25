import { useEffect, useRef, useState } from "react";
import { IconClock, IconEye, IconLightbulb, IconLogOut } from "../components/Icon.jsx";
import Loader from "../components/Loader.jsx";
import MultiplierMeter from "../components/MultiplierMeter.jsx";
import VirtualPad from "../components/VirtualPad.jsx";
import {
  fitRect,
  isExit,
  isWalkable,
  loadField,
  nearestExit,
  sightPolygon,
  sourceToScreen,
} from "../game/field.js";
import {
  HINT_PENALTY,
  MAX_HINTS,
  MOVE_SPEED,
  VIEW_RADIUS,
  curveMultiplier,
  navigationMultiplier,
} from "../game/scoring.js";
import { playHint, playPreviewEnd, playVictory } from "../game/sound.js";
import TutorialOverlay, { tutorialAction, tutorialSpot } from "./TutorialScreen.jsx";

export default function GameScreen({
  plan,
  playerName,
  mode,
  tutorialStep,
  onTutorialNext,
  onTutorialSkip,
  onPreviewReady,
  onPreviewEnd,
  onFinish,
  onQuit,
}) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const fieldRef = useRef(null);
  const phaseRef = useRef("preview");
  const previewStartedRef = useRef(0);
  const previewArmingRef = useRef(false);
  const endingPreviewRef = useRef(false);
  const navStartedRef = useRef(0);
  const previewMultiplierRef = useRef(2);
  const hintsRef = useRef(0);
  const hintUntilRef = useRef(0);
  const playerRef = useRef(null);
  const cameraRef = useRef({ x: 0, y: 0, zoom: 1, dragging: false, lockZoom: false });
  const pointersRef = useRef(new Map());
  const pinchRef = useRef(null);
  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const padRef = useRef({ up: false, down: false, left: false, right: false });
  const finishedRef = useRef(false);
  const lastFinishRef = useRef(null);
  const onFinishRef = useRef(onFinish);
  const onPreviewReadyRef = useRef(onPreviewReady);
  const onPreviewEndRef = useRef(onPreviewEnd);
  onFinishRef.current = onFinish;
  onPreviewReadyRef.current = onPreviewReady;
  onPreviewEndRef.current = onPreviewEnd;
  const [pad, setPad] = useState({ up: false, down: false, left: false, right: false });
  const [phase, setPhase] = useState("loading");
  const [previewLive, setPreviewLive] = useState(false);
  const [error, setError] = useState("");
  const [hud, setHud] = useState({ multiplier: 2, hintsLeft: MAX_HINTS, elapsed: 0 });
  const spot = tutorialSpot(tutorialStep);
  const coachAction = tutorialAction(tutorialStep);
  const coachActionRef = useRef(coachAction);
  const onTutorialNextRef = useRef(onTutorialNext);
  const tutorialStepRef = useRef(tutorialStep);
  const moveOriginRef = useRef(null);
  const movedRef = useRef(false);
  coachActionRef.current = coachAction;
  onTutorialNextRef.current = onTutorialNext;
  tutorialStepRef.current = tutorialStep;

  useEffect(() => {
    padRef.current = pad;
  }, [pad]);

  useEffect(() => {
    let cancelled = false;
    loadField(plan)
      .then((field) => {
        if (cancelled) return;
        fieldRef.current = field;
        resetCamera(cameraRef.current);
        cameraRef.current.lockZoom = false;
        previewStartedRef.current = 0;
        previewArmingRef.current = false;
        setPreviewLive(false);
        if (mode === "tutorial" && tutorialStepRef.current === 0) {
          phaseRef.current = "intro";
          setPhase("intro");
          return;
        }
        phaseRef.current = "preview";
        setPhase("preview");
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError.message);
      });
    return () => {
      cancelled = true;
    };
  }, [plan, mode]);

  useEffect(() => {
    if (mode !== "tutorial" || tutorialStep === 0) return undefined;
    if (phaseRef.current !== "intro" || !fieldRef.current) return undefined;
    resetCamera(cameraRef.current);
    cameraRef.current.lockZoom = false;
    previewStartedRef.current = 0;
    previewArmingRef.current = false;
    endingPreviewRef.current = false;
    setPreviewLive(false);
    phaseRef.current = "preview";
    setPhase("preview");
    return undefined;
  }, [mode, tutorialStep]);

  useEffect(() => {
    function down(event) {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
        event.preventDefault();
      }
      if (event.key === " " && phaseRef.current === "preview") endPreview();
      if (event.key === "ArrowUp") keysRef.current.up = true;
      if (event.key === "ArrowDown") keysRef.current.down = true;
      if (event.key === "ArrowLeft") keysRef.current.left = true;
      if (event.key === "ArrowRight") keysRef.current.right = true;
    }
    function up(event) {
      if (event.key === "ArrowUp") keysRef.current.up = false;
      if (event.key === "ArrowDown") keysRef.current.down = false;
      if (event.key === "ArrowLeft") keysRef.current.left = false;
      if (event.key === "ArrowRight") keysRef.current.right = false;
    }
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage || phase === "loading" || error) return undefined;

    function pointOf(event) {
      const box = canvas.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    }

    function down(event) {
      if (!isNarrow() || phaseRef.current === "nav") return;
      canvas.setPointerCapture(event.pointerId);
      pointersRef.current.set(event.pointerId, pointOf(event));
      cameraRef.current.dragging = true;
      if (pointersRef.current.size === 2) {
        const [a, b] = [...pointersRef.current.values()];
        pinchRef.current = {
          distance: Math.hypot(a.x - b.x, a.y - b.y),
          zoom: cameraRef.current.zoom,
        };
      }
    }

    function move(event) {
      if (phaseRef.current === "nav") return;
      if (!pointersRef.current.has(event.pointerId) || !fieldRef.current) return;
      const previous = pointersRef.current.get(event.pointerId);
      const next = pointOf(event);
      pointersRef.current.set(event.pointerId, next);
      const field = fieldRef.current;
      const image = phaseRef.current === "nav" ? field.mapImage : field.previewImage;
      const view = layout(canvas, stage, image, cameraRef.current);
      if (pointersRef.current.size === 2 && pinchRef.current) {
        const [a, b] = [...pointersRef.current.values()];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const nextZoom = clampZoom(pinchRef.current.zoom * (distance / Math.max(1, pinchRef.current.distance)), image, view);
        zoomAt(cameraRef.current, image, view, center, nextZoom);
        return;
      }
      if (pointersRef.current.size !== 1 || !previous) return;
      panCamera(cameraRef.current, view, next.x - previous.x, next.y - previous.y);
    }

    function up(event) {
      pointersRef.current.delete(event.pointerId);
      if (pointersRef.current.size < 2) pinchRef.current = null;
      if (pointersRef.current.size === 0) cameraRef.current.dragging = false;
    }

    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    };
  }, [phase, error]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage || phase === "loading" || error) return undefined;
    const context = canvas.getContext("2d");
    let frame = 0;
    let last = performance.now();
    let hudAt = 0;
    let cancelled = false;

    async function armPreviewClock() {
      try {
        if (onPreviewReadyRef.current) await onPreviewReadyRef.current();
        if (cancelled || phaseRef.current !== "preview") return;
        previewStartedRef.current = performance.now();
        setPreviewLive(true);
      } catch (previewError) {
        if (!cancelled) setError(previewError.message);
      }
    }

    function tick(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const field = fieldRef.current;
      const image = phaseRef.current === "nav" ? field.mapImage : field.previewImage;
      const view = layout(canvas, stage, image, cameraRef.current);
      const rect = view.rect;
      context.setTransform(view.ratio, 0, 0, view.ratio, 0, 0);
      if (phaseRef.current === "intro" || phaseRef.current === "preview") {
        drawImage(context, view, field.previewImage, rect);
        if (phaseRef.current === "preview" && !previewStartedRef.current && !previewArmingRef.current) {
          previewArmingRef.current = true;
          armPreviewClock();
        }
        if (phaseRef.current === "preview" && previewStartedRef.current) {
          const elapsed = (now - previewStartedRef.current) / 1000;
          previewMultiplierRef.current = curveMultiplier(elapsed);
        }
      } else if (phaseRef.current === "nav") {
        const input = {
          up: keysRef.current.up || padRef.current.up,
          down: keysRef.current.down || padRef.current.down,
          left: keysRef.current.left || padRef.current.left,
          right: keysRef.current.right || padRef.current.right,
        };
        const beforeMove = playerRef.current ? { ...playerRef.current } : null;
        playerRef.current = movePlayer(playerRef.current, input, dt, rect, field);
        if (view.narrow) {
          followPlayer(cameraRef.current, view, playerRef.current, field);
        }
        const drawn = layout(canvas, stage, image, cameraRef.current);
        const drawnRect = drawn.rect;
        context.setTransform(drawn.ratio, 0, 0, drawn.ratio, 0, 0);
        if (coachActionRef.current === "move" && playerRef.current && beforeMove) {
          if (!moveOriginRef.current) moveOriginRef.current = beforeMove;
          const moved = Math.hypot(
            playerRef.current.x - moveOriginRef.current.x,
            playerRef.current.y - moveOriginRef.current.y,
          );
          const screenMoved = moved * Math.max(drawnRect.w / field.width, drawnRect.h / field.height);
          if (screenMoved > 10 && !movedRef.current) {
            movedRef.current = true;
            onTutorialNextRef.current?.();
          }
        } else {
          moveOriginRef.current = null;
          movedRef.current = false;
        }
        drawNavigation(context, drawn, field, drawnRect, playerRef.current, now < hintUntilRef.current);
        if (!finishedRef.current && isExit(playerRef.current, field)) finish(now);
      }
      if (now - hudAt > 100) {
        hudAt = now;
        const started = phaseRef.current === "nav" ? navStartedRef.current : previewStartedRef.current;
        const elapsed = phaseRef.current === "intro" || !started ? 0 : (now - started) / 1000;
        setHud({
          multiplier: phaseRef.current === "nav"
            ? navigationMultiplier(elapsed, hintsRef.current)
            : previewMultiplierRef.current,
          hintsLeft: MAX_HINTS - hintsRef.current,
          elapsed,
        });
      }
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [phase, error]);

  async function endPreview() {
    if (endingPreviewRef.current) return;
    if (phaseRef.current !== "preview" || !fieldRef.current || !previewStartedRef.current) return;
    if (mode === "tutorial" && coachActionRef.current !== "end-preview") return;
    endingPreviewRef.current = true;
    setPreviewLive(false);
    if (onPreviewEndRef.current) {
      try {
        await onPreviewEndRef.current();
      } catch (previewError) {
        endingPreviewRef.current = false;
        setPreviewLive(true);
        setError(previewError.message);
        return;
      }
    }
    const field = fieldRef.current;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    resetCamera(cameraRef.current);
    cameraRef.current.lockZoom = true;
    pointersRef.current.clear();
    pinchRef.current = null;
    const rect = layout(canvas, stage, field.mapImage, cameraRef.current).rect;
    let start = { x: field.start.x, y: field.start.y };
    if (!isWalkable(start, field)) {
      for (let radius = 2; radius <= 40 && !isWalkable(start, field); radius += 2) {
        const candidates = [
          { x: start.x + radius, y: start.y },
          { x: start.x - radius, y: start.y },
          { x: start.x, y: start.y + radius },
          { x: start.x, y: start.y - radius },
        ];
        const found = candidates.find((candidate) => isWalkable(candidate, field));
        if (found) start = found;
      }
    }
    playerRef.current = start;
    if (isNarrow()) {
      followPlayer(
        cameraRef.current,
        { width: stage.clientWidth, height: stage.clientHeight, rect },
        playerRef.current,
        field,
      );
    }
    navStartedRef.current = performance.now();
    phaseRef.current = "nav";
    playPreviewEnd();
    setPhase("nav");
    if (mode === "tutorial") onTutorialNextRef.current?.();
  }

  function useHint() {
    if (phaseRef.current !== "nav" || hintsRef.current >= MAX_HINTS) return;
    hintsRef.current += 1;
    hintUntilRef.current = performance.now() + 3000;
    playHint();
  }

  async function saveFinish() {
    if (!lastFinishRef.current) return;
    setError("");
    try {
      await onFinishRef.current(lastFinishRef.current);
    } catch (finishError) {
      setError(finishError.message);
    }
  }

  function finish(now) {
    finishedRef.current = true;
    phaseRef.current = "done";
    playVictory();
    const navSeconds = (now - navStartedRef.current) / 1000;
    lastFinishRef.current = {
      mapId: plan.id,
      hintsUsed: hintsRef.current,
      previewMultiplier: previewMultiplierRef.current,
      navMultiplier: navigationMultiplier(navSeconds, hintsRef.current),
      navSeconds,
    };
    saveFinish();
  }

  return (
    <main className="run">
      <header className="game-bar">
        <strong>{playerName}</strong>
        <MultiplierMeter multiplier={hud.multiplier} phase={phase} />
        <p className="hud-time">
          <IconClock size={18} />
          <span>Время</span>
          <strong>{hud.elapsed.toFixed(1)} с</strong>
        </p>
        <button type="button" className="secondary" onClick={onQuit}>
          <IconLogOut />
          Выйти
        </button>
      </header>
      <div
        className={`stage ${phase === "nav" ? "nav-on" : ""}`}
        ref={stageRef}
        data-coach={phase === "nav" ? (spot === "exit" ? "exit" : "view") : "preview"}
      >
        <canvas ref={canvasRef} />
        {phase === "loading" && !error && <Loader label="Загружаем карту…" />}
        {error && <p className="error" role="alert">{error}</p>}
        {error && lastFinishRef.current && phaseRef.current === "done" && (
          <button type="button" onClick={saveFinish}>
            Повторить сохранение
          </button>
        )}
      </div>
      {phase === "preview" && (
        <footer className="run-controls preview-bar">
          <button
            type="button"
            data-coach="end"
            onClick={endPreview}
            disabled={!previewLive || (mode === "tutorial" && coachAction !== "end-preview")}
          >
            <IconEye />
            Закончить осмотр
          </button>
        </footer>
      )}
      {phase === "nav" && (
        <footer className="run-controls">
          <button
            type="button"
            data-coach="hint"
            onClick={useHint}
            disabled={hud.hintsLeft === 0}
          >
            <IconLightbulb />
            Подсказка · −{HINT_PENALTY} · осталось {hud.hintsLeft}
          </button>
          <div data-coach="pad">
            <VirtualPad onChange={setPad} />
          </div>
        </footer>
      )}
      {mode === "tutorial" && tutorialStep >= 0 && (
        <TutorialOverlay step={tutorialStep} onNext={onTutorialNext} onSkip={onTutorialSkip} />
      )}
    </main>
  );
}

const REF_W = 960;
const REF_H = 540;
const NARROW_PX = 859;

function isNarrow() {
  return window.innerWidth <= NARROW_PX;
}

function resetCamera(camera) {
  camera.x = 0;
  camera.y = 0;
  camera.zoom = 1;
  camera.dragging = false;
  camera.placed = false;
  camera.lockZoom = false;
}

function baseWorld(image) {
  const scale = Math.min(REF_W / image.width, REF_H / image.height);
  return {
    w: Math.max(1, Math.round(image.width * scale)),
    h: Math.max(1, Math.round(image.height * scale)),
    scale,
  };
}

function worldSize(image, zoom) {
  const base = baseWorld(image);
  return {
    w: Math.max(1, Math.round(base.w * zoom)),
    h: Math.max(1, Math.round(base.h * zoom)),
  };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function snapCamera(camera) {
  camera.x = Math.round(camera.x);
  camera.y = Math.round(camera.y);
}

function clampCamera(camera, world, view) {
  if (world.w <= view.width) camera.x = (world.w - view.width) / 2;
  else camera.x = clamp(camera.x, 0, world.w - view.width);
  if (world.h <= view.height) camera.y = (world.h - view.height) / 2;
  else camera.y = clamp(camera.y, 0, world.h - view.height);
  snapCamera(camera);
}

function clampZoom(zoom, image, view) {
  const base = baseWorld(image);
  const fit = Math.min(view.width / image.width, view.height / image.height);
  const minZoom = Math.min(1, fit / base.scale);
  return clamp(zoom, minZoom, 3);
}

function layout(canvas, stage, image, camera) {
  const width = Math.max(1, stage.clientWidth);
  const height = Math.max(1, stage.clientHeight);
  const ratio = window.devicePixelRatio || 1;
  const pixelWidth = Math.max(1, Math.round(width * ratio));
  const pixelHeight = Math.max(1, Math.round(height * ratio));
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  const view = { width, height, ratio, narrow: isNarrow() };
  if (!view.narrow || !camera) {
    return { ...view, rect: fitRect(image.width, image.height, width, height) };
  }
  camera.zoom = camera.lockZoom ? 1 : clampZoom(camera.zoom, image, view);
  const world = worldSize(image, camera.zoom);
  if (!camera.placed) {
    camera.x = (world.w - width) / 2;
    camera.y = (world.h - height) / 2;
    camera.placed = true;
  }
  clampCamera(camera, world, view);
  return {
    ...view,
    rect: { x: -camera.x, y: -camera.y, w: world.w, h: world.h },
  };
}

function panCamera(camera, view, dx, dy) {
  camera.x -= dx;
  camera.y -= dy;
  camera.placed = true;
  clampCamera(camera, { w: view.rect.w, h: view.rect.h }, view);
}

function zoomAt(camera, image, view, center, nextZoom) {
  const previous = view.rect;
  const worldPoint = {
    x: center.x - previous.x,
    y: center.y - previous.y,
  };
  const scale = nextZoom / Math.max(0.001, camera.zoom);
  camera.zoom = nextZoom;
  const world = worldSize(image, camera.zoom);
  camera.x = worldPoint.x * scale - center.x;
  camera.y = worldPoint.y * scale - center.y;
  clampCamera(camera, world, view);
}

function followPlayer(camera, view, player, field) {
  if (!player) return;
  const screen = sourceToScreen(player, view.rect, field);
  const worldX = screen.x - view.rect.x;
  const worldY = screen.y - view.rect.y;
  camera.x = worldX - view.width / 2;
  camera.y = worldY - view.height / 2;
  clampCamera(camera, { w: view.rect.w, h: view.rect.h }, view);
  camera.placed = true;
}

function drawImage(context, view, image, rect) {
  context.fillStyle = "#000";
  context.fillRect(0, 0, view.width, view.height);
  context.drawImage(image, rect.x, rect.y, rect.w, rect.h);
}

function movePlayer(player, input, dt, rect, field) {
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const length = Math.hypot(dx, dy);
  if (!length || !player) return player;
  dx /= length;
  dy /= length;
  const scaleX = Math.max(1, rect.w - 1) / Math.max(1, field.width - 1);
  const scaleY = Math.max(1, rect.h - 1) / Math.max(1, field.height - 1);
  const travelX = (dx * MOVE_SPEED * dt) / scaleX;
  const travelY = (dy * MOVE_SPEED * dt) / scaleY;
  const stepLimit = 0.5 / Math.min(scaleX, scaleY);
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(travelX), Math.abs(travelY)) / stepLimit));
  let next = player;
  for (let step = 0; step < steps; step += 1) {
    const candidateX = { x: next.x + travelX / steps, y: next.y };
    if (isWalkable(candidateX, field)) next = candidateX;
    const candidateY = { x: next.x, y: next.y + travelY / steps };
    if (isWalkable(candidateY, field)) next = candidateY;
  }
  return next;
}

function drawNavigation(context, view, field, rect, player, showHint) {
  drawImage(context, view, field.mapImage, rect);
  const screenPlayer = sourceToScreen(player, rect, field);
  const polygon = sightPolygon(player, VIEW_RADIUS, rect, field);
  context.save();
  context.globalCompositeOperation = "destination-in";
  context.beginPath();
  polygon.forEach((point, index) => {
    if (index === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  });
  context.closePath();
  context.fill();
  context.restore();
  if (showHint) {
    const exit = nearestExit(player, rect, field);
    context.strokeStyle = "#ff5a00";
    context.lineWidth = 4;
    context.beginPath();
    context.arc(exit.x, exit.y, 18, 0, Math.PI * 2);
    context.stroke();
  }
  context.strokeStyle = "#f4f1ea";
  context.beginPath();
  context.arc(screenPlayer.x, screenPlayer.y, VIEW_RADIUS, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = "#0046ff";
  context.beginPath();
  context.arc(screenPlayer.x, screenPlayer.y, 5, 0, Math.PI * 2);
  context.fill();
}
