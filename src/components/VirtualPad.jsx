const KEYS = [
  { id: "up", label: "Вверх", style: { gridColumn: 2, gridRow: 1 }, path: "M12 5 L19 16 H5 Z" },
  { id: "left", label: "Влево", style: { gridColumn: 1, gridRow: 2 }, path: "M5 12 L16 5 V19 Z" },
  { id: "down", label: "Вниз", style: { gridColumn: 2, gridRow: 2 }, path: "M12 19 L5 8 H19 Z" },
  { id: "right", label: "Вправо", style: { gridColumn: 3, gridRow: 2 }, path: "M19 12 L8 19 V5 Z" },
];

export default function VirtualPad({ onChange }) {
  function set(id, pressed) {
    onChange((current) => ({ ...current, [id]: pressed }));
  }

  return (
    <div className="pad" aria-label="Управление">
      {KEYS.map((key) => (
        <button
          key={key.id}
          type="button"
          className="pad-key"
          style={key.style}
          aria-label={key.label}
          onPointerDown={() => set(key.id, true)}
          onPointerUp={() => set(key.id, false)}
          onPointerLeave={() => set(key.id, false)}
          onPointerCancel={() => set(key.id, false)}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d={key.path} fill="currentColor" />
          </svg>
        </button>
      ))}
    </div>
  );
}
