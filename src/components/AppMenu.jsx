import { IconBookOpen, IconMap, IconPlay, IconTrophy, IconUser } from "./Icon.jsx";

export default function AppMenu({
  current,
  rankedOpen,
  canTrain,
  busy,
  onPlay,
  onTrain,
  onBoard,
  onProfile,
  onTutorial,
}) {
  return (
    <nav className="app-menu" aria-label="Меню">
      <button
        type="button"
        className={current === "play" ? "is-current" : ""}
        onClick={onPlay}
        disabled={busy || (!rankedOpen && !canTrain)}
      >
        <IconPlay />
        Играть
      </button>
      <button
        type="button"
        className={`secondary${current === "train" ? " is-current" : ""}`}
        onClick={onTrain}
        disabled={busy || !canTrain}
      >
        <IconMap />
        Тренировка
      </button>
      <button
        type="button"
        className={`secondary${current === "board" ? " is-current" : ""}`}
        onClick={onBoard}
        disabled={busy}
      >
        <IconTrophy />
        Лидерборд
      </button>
      <button
        type="button"
        className={`secondary${current === "profile" ? " is-current" : ""}`}
        onClick={onProfile}
        disabled={busy}
      >
        <IconUser />
        Профиль
      </button>
      <button
        type="button"
        className={`secondary${current === "tutorial" ? " is-current" : ""}`}
        onClick={onTutorial}
        disabled={busy}
      >
        <IconBookOpen />
        Туториал
      </button>
    </nav>
  );
}
