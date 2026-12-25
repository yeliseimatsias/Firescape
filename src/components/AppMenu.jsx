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
      >
        <IconTrophy />
        Лидерборд
      </button>
      <button
        type="button"
        className={`secondary${current === "profile" ? " is-current" : ""}`}
        onClick={onProfile}
      >
        <IconUser />
        Профиль
      </button>
      <button
        type="button"
        className={`secondary${current === "tutorial" ? " is-current" : ""}`}
        onClick={onTutorial}
      >
        <IconBookOpen />
        Туториал
      </button>
    </nav>
  );
}
