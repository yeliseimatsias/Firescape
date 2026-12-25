import { useEffect, useRef, useState } from "react";
import { IconClock, IconEye, IconLightbulb, IconLogOut } from "../components/Icon.jsx";
import MultiplierMeter from "../components/MultiplierMeter.jsx";
import VirtualPad from "../components/VirtualPad.jsx";
import {
  fitRect,
  isExit,
  isWalkable,
  loadField,
  nearestExit,
  screenToSource,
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
  const navStartedRef = useRef(0);
  const previewMultiplierRef = useRef(2);
  const hintsRef = useRef(0);
  const hintUntilRef = useRef(0);
  const playerRef = useRef(null);
  const rectRef = useRef(null);
  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const padRef = useRef({ up: false, down: false, left: false, right: false });
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  const onPreviewReadyRef = useRef(onPreviewReady);
  const onPreviewEndRef = useRef(onPreviewEnd);
  onFinishRef.current = onFinish;
  onPreviewReadyRef.current = onPreviewReady;
  onPreviewEndRef.current = onPreviewEnd;
  const [pad, setPad] = useState({ up: false, down: false, left: false, right: false });
  const [phase, setPhase] = useState("loading");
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
      .then(async (field) => {
        if (cancelled) return;
        fieldRef.current = field;
        if (mode === "tutorial" && tutorialStepRef.current === 0) {
          phaseRef.current = "intro";
          setPhase("intro");
          return;
        }
        if (onPreviewReadyRef.current) await onPreviewReadyRef.current();
        if (cancelled) return;
        previewStartedRef.current = performance.now();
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
    let cancelled = false;
    (async () => {
      try {
        if (onPreviewReadyRef.current) await onPreviewReadyRef.current();
        if (cancelled) return;
        previewStartedRef.current = performance.now();
        phaseRef.current = "preview";
        setPhase("preview");
      } catch (previewError) {
        if (!cancelled) setError(previewError.message);
      }
    })();
    return () => {
      cancelled = true;
    };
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
    const context = canvas.getContext("2d");
    let frame = 0;
    let last = performance.now();
    let hudAt = 0;

    function tick(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const field = fieldRef.current;
      const image = phaseRef.current === "nav" ? field.mapImage : field.previewImage;
      const rect = layout(canvas, stage, image);
      if (phaseRef.current === "intro" || phaseRef.current === "preview") {
        drawImage(context, canvas, field.previewImage, rect);
        if (phaseRef.current === "preview") {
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
        playerRef.current = keepOnMap(playerRef.current, rectRef.current, rect, field);
        rectRef.current = rect;
        playerRef.current = movePlayer(playerRef.current, input, dt, rect, field);
        if (coachActionRef.current === "move" && playerRef.current) {
          if (!moveOriginRef.current) moveOriginRef.current = { ...playerRef.current };
          const moved = Math.hypot(
            playerRef.current.x - moveOriginRef.current.x,
            playerRef.current.y - moveOriginRef.current.y,
          );
          if (moved > 10 && !movedRef.current) {
            movedRef.current = true;
            onTutorialNextRef.current?.();
          }
        } else {
          moveOriginRef.current = null;
          movedRef.current = false;
        }
        drawNavigation(context, canvas, field, rect, playerRef.current, now < hintUntilRef.current);
        if (!finishedRef.current && isExit(playerRef.current, rect, field)) finish(now);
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
    return () => cancelAnimationFrame(frame);
  }, [phase, error]);

  async function endPreview() {
    if (phaseRef.current !== "preview" || !fieldRef.current) return;
    if (mode === "tutorial" && coachActionRef.current !== "end-preview") return;
    if (onPreviewEndRef.current) {
      try {
        await onPreviewEndRef.current();
      } catch (previewError) {
        setError(previewError.message);
        return;
      }
    }
    const field = fieldRef.current;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const rect = layout(canvas, stage, field.mapImage);
    let start = sourceToScreen(field.start, rect, field);
    if (!isWalkable(start, rect, field)) {
      for (let radius = 2; radius <= 40 && !isWalkable(start, rect, field); radius += 2) {
        const candidates = [
          { x: start.x + radius, y: start.y },
          { x: start.x - radius, y: start.y },
          { x: start.x, y: start.y + radius },
          { x: start.x, y: start.y - radius },
        ];
        const found = candidates.find((candidate) => isWalkable(candidate, rect, field));
        if (found) start = found;
      }
    }
    playerRef.current = start;
    rectRef.current = rect;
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

  function finish(now) {
    finishedRef.current = true;
    phaseRef.current = "done";
    playVictory();
    const navSeconds = (now - navStartedRef.current) / 1000;
    onFinishRef.current({
      mapId: plan.id,
      hintsUsed: hintsRef.current,
      previewMultiplier: previewMultiplierRef.current,
      navMultiplier: navigationMultiplier(navSeconds, hintsRef.current),
      navSeconds,
    });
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
        {error && <p className="error" role="alert">{error}</p>}
      </div>
      {phase === "preview" && (
        <footer className="run-controls preview-bar">
          <button
            type="button"
            data-coach="end"
            onClick={endPreview}
            disabled={mode === "tutorial" && coachAction !== "end-preview"}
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

function layout(canvas, stage, image) {
  const width = Math.max(1, stage.clientWidth);
  const height = Math.max(1, stage.clientHeight);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  return fitRect(image.width, image.height, width, height);
}

function drawImage(context, canvas, image, rect) {
  context.fillStyle = "#000";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, rect.x, rect.y, rect.w, rect.h);
}

function keepOnMap(player, previous, rect, field) {
  if (!player || !previous) return player;
  if (previous.x === rect.x && previous.y === rect.y && previous.w === rect.w && previous.h === rect.h) {
    return player;
  }
  return sourceToScreen(screenToSource(player, previous, field), rect, field);
}

function movePlayer(player, input, dt, rect, field) {
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const length = Math.hypot(dx, dy);
  if (!length || !player) return player;
  dx /= length;
  dy /= length;
  const travelX = dx * MOVE_SPEED * dt;
  const travelY = dy * MOVE_SPEED * dt;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(travelX), Math.abs(travelY)) / 0.5));
  let next = player;
  for (let step = 0; step < steps; step += 1) {
    const candidateX = { x: next.x + travelX / steps, y: next.y };
    if (isWalkable(candidateX, rect, field)) next = candidateX;
    const candidateY = { x: next.x, y: next.y + travelY / steps };
    if (isWalkable(candidateY, rect, field)) next = candidateY;
  }
  return next;
}

function drawNavigation(context, canvas, field, rect, player, showHint) {
  drawImage(context, canvas, field.mapImage, rect);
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
  context.arc(player.x, player.y, VIEW_RADIUS, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = "#0046ff";
  context.beginPath();
  context.arc(player.x, player.y, 5, 0, Math.PI * 2);
  context.fill();
}
