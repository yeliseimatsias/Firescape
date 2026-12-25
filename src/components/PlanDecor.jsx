import { useEffect, useLayoutEffect, useRef, useState } from "react";

const HOLE_PAD = 14;
const SYMBOL = 30;

const LEGEND = [
  { kind: "exit", label: "Эвакуационный выход" },
  { kind: "dir", label: "Направление движения" },
  { kind: "aid", label: "Аптечка" },
  { kind: "ext", label: "Огнетушитель" },
  { kind: "hose", label: "Пожарный кран" },
  { kind: "phone", label: "Телефон" },
  { kind: "alarm", label: "Ручной извещатель" },
  { kind: "power", label: "Электрический щит" },
  { kind: "here", label: "Вы находитесь здесь" },
];

const FIELD_KINDS = ["exit", "dir", "aid", "ext", "hose", "phone", "alarm", "power", "here", "dir", "exit", "ext", "aid", "hose"];

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function hitsAny(rect, holes) {
  return holes.some((hole) => overlaps(rect, hole));
}

function collectHoles() {
  const main = document.getElementById("main");
  if (!main) return [];
  const nodes = main.querySelectorAll("h1, h2, p, button, input, label, a, form, .panel, .board, .score, .facts, .train-maps, .menu-pane, .lobby-preview, .lobby-menu, .lobby-play, .app-menu, .plaque-card");
  return [...nodes]
    .map((node) => {
      const box = node.getBoundingClientRect();
      return {
        x: box.left - HOLE_PAD,
        y: box.top - HOLE_PAD,
        w: box.width + HOLE_PAD * 2,
        h: box.height + HOLE_PAD * 2,
      };
    })
    .filter((hole) => hole.w > HOLE_PAD * 2 && hole.h > HOLE_PAD * 2);
}

function placeBox(candidates, size, holes, width, height) {
  for (const point of candidates) {
    const rect = { x: point.x, y: point.y, w: size.w, h: size.h };
    if (rect.x < 12 || rect.y < 12 || rect.x + rect.w > width - 12 || rect.y + rect.h > height - 12) continue;
    if (!hitsAny(rect, holes)) return rect;
  }
  return null;
}

function clampSpeed(mark) {
  const speed = Math.hypot(mark.vx, mark.vy) || 1;
  const next = Math.min(22, Math.max(10, speed));
  mark.vx = (mark.vx / speed) * next;
  mark.vy = (mark.vy / speed) * next;
}

function spawnMarks(width, height) {
  const count = width < 860 ? 16 : 26;
  return Array.from({ length: count }, (_, index) => {
    const mark = {
      kind: FIELD_KINDS[index % FIELD_KINDS.length],
      x: 12 + Math.random() * Math.max(1, width - SYMBOL - 24),
      y: 12 + Math.random() * Math.max(1, height - SYMBOL - 24),
      vx: (Math.random() - 0.5) * 28,
      vy: (Math.random() - 0.5) * 28,
      wander: 0.8 + Math.random() * 2.2,
    };
    clampSpeed(mark);
    return mark;
  });
}

function NeonRect({ color, size }) {
  return (
    <>
      <rect width={size} height={size} fill="none" stroke={color} strokeOpacity="0.28" strokeWidth="5" />
      <rect width={size} height={size} fill="rgba(0,0,0,0.45)" stroke={color} strokeWidth="1.5" />
    </>
  );
}

function SymbolMark({ kind, x, y, size = SYMBOL }) {
  const s = size;
  if (kind === "exit") {
    return (
      <g transform={`translate(${x} ${y})`}>
        <NeonRect color="#3dff7a" size={s} />
        <circle cx={s * 0.36} cy={s * 0.28} r={s * 0.08} fill="#3dff7a" />
        <path d={`M${s * 0.32} ${s * 0.4}h${s * 0.16}l${s * 0.1} ${s * 0.22}M${s * 0.4} ${s * 0.46}l-${s * 0.1} ${s * 0.22}M${s * 0.48} ${s * 0.5}l${s * 0.16} ${s * 0.04}`} fill="none" stroke="#3dff7a" strokeWidth="1.6" strokeLinecap="round" />
        <path d={`M${s * 0.68} ${s * 0.34}h${s * 0.16}v${s * 0.32}h-${s * 0.16}`} fill="none" stroke="#3dff7a" strokeWidth="1.6" />
      </g>
    );
  }
  if (kind === "dir") {
    return (
      <g transform={`translate(${x} ${y})`}>
        <NeonRect color="#3dff7a" size={s} />
        <path d={`M${s * 0.22} ${s * 0.5}h${s * 0.4}M${s * 0.5} ${s * 0.32}l${s * 0.22} ${s * 0.18}-${s * 0.22} ${s * 0.18}`} fill="none" stroke="#3dff7a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  }
  if (kind === "aid") {
    return (
      <g transform={`translate(${x} ${y})`}>
        <NeonRect color="#3dff7a" size={s} />
        <path d={`M${s * 0.5} ${s * 0.24}v${s * 0.52}M${s * 0.24} ${s * 0.5}h${s * 0.52}`} stroke="#3dff7a" strokeWidth="3" strokeLinecap="round" />
      </g>
    );
  }
  if (kind === "ext") {
    return (
      <g transform={`translate(${x} ${y})`}>
        <rect x={s * 0.34} y={s * 0.3} width={s * 0.32} height={s * 0.5} fill="none" stroke="#ff3b5c" strokeOpacity="0.3" strokeWidth="5" />
        <rect x={s * 0.34} y={s * 0.3} width={s * 0.32} height={s * 0.5} fill="none" stroke="#ff3b5c" strokeWidth="1.6" />
        <path d={`M${s * 0.42} ${s * 0.3}v-${s * 0.1}h${s * 0.18}M${s * 0.66} ${s * 0.42}h${s * 0.12}v${s * 0.14}`} fill="none" stroke="#ff3b5c" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    );
  }
  if (kind === "hose") {
    return (
      <g transform={`translate(${x} ${y})`}>
        <circle cx={s * 0.5} cy={s * 0.5} r={s * 0.28} fill="none" stroke="#ff3b5c" strokeOpacity="0.3" strokeWidth="5" />
        <circle cx={s * 0.5} cy={s * 0.5} r={s * 0.28} fill="none" stroke="#ff3b5c" strokeWidth="1.6" />
        <circle cx={s * 0.5} cy={s * 0.5} r={s * 0.1} fill="none" stroke="#ff3b5c" strokeWidth="1.6" />
      </g>
    );
  }
  if (kind === "phone") {
    return (
      <g transform={`translate(${x} ${y})`}>
        <path d={`M${s * 0.3} ${s * 0.22}h${s * 0.16}l${s * 0.06} ${s * 0.16}-${s * 0.1} ${s * 0.08}c${s * 0.06} ${s * 0.12} ${s * 0.14} ${s * 0.2} ${s * 0.26} ${s * 0.26}l${s * 0.08}-${s * 0.1} ${s * 0.16} ${s * 0.06}v${s * 0.16}c-${s * 0.28} ${s * 0.08}-${s * 0.62}-${s * 0.22}-${s * 0.62}-${s * 0.62}z`} fill="none" stroke="#ff3b5c" strokeWidth="1.7" strokeLinejoin="round" />
      </g>
    );
  }
  if (kind === "alarm") {
    return (
      <g transform={`translate(${x} ${y})`}>
        <rect x={s * 0.22} y={s * 0.22} width={s * 0.56} height={s * 0.56} fill="none" stroke="#ff3b5c" strokeOpacity="0.3" strokeWidth="5" />
        <rect x={s * 0.22} y={s * 0.22} width={s * 0.56} height={s * 0.56} fill="none" stroke="#ff3b5c" strokeWidth="1.6" />
        <circle cx={s * 0.5} cy={s * 0.5} r={s * 0.13} fill="none" stroke="#ff3b5c" strokeWidth="1.6" />
      </g>
    );
  }
  if (kind === "power") {
    return (
      <g transform={`translate(${x} ${y})`}>
        <path d={`M${s * 0.5} ${s * 0.12}L${s * 0.9} ${s * 0.86}H${s * 0.1}Z`} fill="none" stroke="#ffe14a" strokeOpacity="0.3" strokeWidth="5" strokeLinejoin="round" />
        <path d={`M${s * 0.5} ${s * 0.12}L${s * 0.9} ${s * 0.86}H${s * 0.1}Z`} fill="none" stroke="#ffe14a" strokeWidth="1.6" strokeLinejoin="round" />
        <path d={`M${s * 0.54} ${s * 0.4}l-${s * 0.12} ${s * 0.16}h${s * 0.14}l-${s * 0.1} ${s * 0.16}`} fill="none" stroke="#ffe14a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx={s * 0.5} cy={s * 0.5} r={s * 0.28} fill="none" stroke="#3dff7a" strokeOpacity="0.3" strokeWidth="5" />
      <circle cx={s * 0.5} cy={s * 0.5} r={s * 0.28} fill="none" stroke="#3dff7a" strokeWidth="1.6" />
      <circle cx={s * 0.5} cy={s * 0.5} r={s * 0.08} fill="#3dff7a" />
    </g>
  );
}

export default function PlanDecor() {
  const [layout, setLayout] = useState({ width: 0, height: 0, holes: [] });
  const [marks, setMarks] = useState([]);
  const marksRef = useRef([]);
  const nodesRef = useRef([]);

  useLayoutEffect(() => {
    function measure() {
      setLayout({
        width: window.innerWidth,
        height: window.innerHeight,
        holes: collectHoles(),
      });
    }

    measure();
    const main = document.getElementById("main");
    const observer = new MutationObserver(measure);
    if (main) observer.observe(main, { childList: true, subtree: true, characterData: true });
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    if (!layout.width || !layout.height) return undefined;
    const next = spawnMarks(layout.width, layout.height);
    marksRef.current = next;
    setMarks(next);
    return undefined;
  }, [layout.width, layout.height]);

  useEffect(() => {
    if (!layout.width || !layout.height) return undefined;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = performance.now();

    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!motion.matches) {
        for (const mark of marksRef.current) {
          mark.wander -= dt;
          if (mark.wander <= 0) {
            mark.vx += (Math.random() - 0.5) * 14;
            mark.vy += (Math.random() - 0.5) * 14;
            clampSpeed(mark);
            mark.wander = 1.1 + Math.random() * 2.6;
          }
          mark.x += mark.vx * dt;
          mark.y += mark.vy * dt;
          if (mark.x < 8) {
            mark.x = 8;
            mark.vx = Math.abs(mark.vx);
          } else if (mark.x > layout.width - SYMBOL - 8) {
            mark.x = layout.width - SYMBOL - 8;
            mark.vx = -Math.abs(mark.vx);
          }
          if (mark.y < 8) {
            mark.y = 8;
            mark.vy = Math.abs(mark.vy);
          } else if (mark.y > layout.height - SYMBOL - 8) {
            mark.y = layout.height - SYMBOL - 8;
            mark.vy = -Math.abs(mark.vy);
          }
        }
      }
      marksRef.current.forEach((mark, index) => {
        const node = nodesRef.current[index];
        if (node) node.setAttribute("transform", `translate(${mark.x} ${mark.y})`);
      });
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [layout.width, layout.height]);

  const { width, height, holes } = layout;
  if (!width || !height) return null;

  const compact = width < 860;
  const legendSize = compact ? { w: Math.min(358, width - 32), h: 72 } : { w: 228, h: 268 };
  const legend = placeBox(
    compact
      ? [
          { x: 16, y: height - legendSize.h - 20 },
          { x: 16, y: 20 },
        ]
      : [
          { x: 24, y: height - legendSize.h - 28 },
          { x: 24, y: 28 },
          { x: width - legendSize.w - 24, y: height - legendSize.h - 28 },
          { x: width - legendSize.w - 24, y: 28 },
        ],
    legendSize,
    holes,
    width,
    height,
  );
  const maskHoles = legend ? [...holes, legend] : holes;

  return (
    <svg className="plan-decor" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <mask id="plan-safe" maskUnits="userSpaceOnUse">
          <rect width={width} height={height} fill="#ffffff" />
          {maskHoles.map((hole, index) => (
            <rect key={index} x={hole.x} y={hole.y} width={hole.w} height={hole.h} fill="#000000" />
          ))}
        </mask>
      </defs>
      <g mask="url(#plan-safe)">
        {marks.map((mark, index) => (
          <g
            key={`${mark.kind}-${index}`}
            ref={(node) => {
              nodesRef.current[index] = node;
            }}
            transform={`translate(${mark.x} ${mark.y})`}
          >
            <SymbolMark kind={mark.kind} x={0} y={0} />
          </g>
        ))}
      </g>
        {legend && compact && (
          <g transform={`translate(${legend.x} ${legend.y})`}>
            <rect width={legend.w} height={legend.h} fill="rgba(0,0,0,0.78)" stroke="#3dff7a" strokeOpacity="0.7" strokeWidth="1.2" />
            <text x="10" y="18" fill="#3dff7a" fontFamily="Manrope, sans-serif" fontSize="11" fontWeight="700">
              УСЛОВНЫЕ ОБОЗНАЧЕНИЯ
            </text>
            {LEGEND.map((item, index) => (
              <SymbolMark key={item.kind} kind={item.kind} x={10 + index * 38} y={30} size={22} />
            ))}
          </g>
        )}
        {legend && !compact && (
          <g transform={`translate(${legend.x} ${legend.y})`}>
            <rect width={legend.w} height={legend.h} fill="rgba(0,0,0,0.78)" stroke="#3dff7a" strokeOpacity="0.7" strokeWidth="1.2" />
            <text x="12" y="22" fill="#3dff7a" fontFamily="Manrope, sans-serif" fontSize="12" fontWeight="700">
              УСЛОВНЫЕ ОБОЗНАЧЕНИЯ
            </text>
            {LEGEND.map((item, index) => (
              <g key={item.kind} transform={`translate(12 ${36 + index * 24})`}>
                <SymbolMark kind={item.kind} x={0} y={0} size={18} />
                <text x="26" y="14" fill="#d8ffe6" fontFamily="Manrope, sans-serif" fontSize="11">
                  {item.label}
                </text>
              </g>
            ))}
          </g>
        )}
    </svg>
  );
}
