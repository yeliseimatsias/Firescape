import { MULTIPLIER_FLOOR } from "../game/scoring.js";

const PREVIEW_MARKS = [0.5, 1, 1.5, 2];
const NAV_MARKS = [0, 0.5, 1, 1.5, 2];

export default function MultiplierMeter({ multiplier, phase }) {
  const nav = phase === "nav";
  const min = nav ? 0 : MULTIPLIER_FLOOR;
  const marks = nav ? NAV_MARKS : PREVIEW_MARKS;
  const fill = Math.max(0, Math.min(100, ((multiplier - min) / (2 - min)) * 100));
  const label = nav ? "Навигация" : "Осмотр";

  return (
    <div className="hud-meter" data-coach="meter">
      <div className="hud-meter-top">
        <span className="hud-phase">{label}</span>
        <span className="hud-mult">×{multiplier.toFixed(2)}</span>
      </div>
      <div
        className="meter"
        role="meter"
        aria-label="Множитель"
        aria-valuemin={min}
        aria-valuemax={2}
        aria-valuenow={Number(multiplier.toFixed(2))}
      >
        <span className="meter-fill" style={{ width: `${fill}%` }} />
      </div>
      <div className="meter-scale" aria-hidden="true">
        {marks.map((mark) => (
          <span key={mark}>{mark.toFixed(1)}</span>
        ))}
      </div>
    </div>
  );
}
