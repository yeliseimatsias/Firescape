import { MULTIPLIER_FLOOR } from "../game/scoring.js";

const MARKS = [0.5, 1, 1.5, 2];

export default function MultiplierMeter({ multiplier, phase }) {
  const fill = Math.max(0, Math.min(100, ((multiplier - MULTIPLIER_FLOOR) / 1.5) * 100));
  const label = phase === "nav" ? "Навигация" : "Осмотр";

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
        aria-valuemin={MULTIPLIER_FLOOR}
        aria-valuemax={2}
        aria-valuenow={Number(multiplier.toFixed(2))}
      >
        <span className="meter-fill" style={{ width: `${fill}%` }} />
      </div>
      <div className="meter-scale" aria-hidden="true">
        {MARKS.map((mark) => (
          <span key={mark}>{mark.toFixed(1)}</span>
        ))}
      </div>
    </div>
  );
}
