import { IconUser } from "../components/Icon.jsx";
import LobbyPreview from "../components/LobbyPreview.jsx";
import MenuShell from "../components/MenuShell.jsx";

export default function LobbyScreen({
  nickname,
  rankedLeft,
  canTrain,
  onPlay,
  onProfile,
  busy,
  error,
  menu,
}) {
  const rankedOpen = rankedLeft > 0;
  const heroLabel = rankedOpen ? "Играть на рейтинг" : "Рейтинговые карты закрыты · Тренировка";
  const heroDisabled = busy || (!rankedOpen && !canTrain);

  return (
    <MenuShell menu={menu}>
      <div className="lobby">
        <div className="lobby-hero">
          <div className="lobby-brand">
            <h1 className="brand">Firescape</h1>
            <button type="button" className="nick-link" onClick={onProfile}>
              <IconUser size={18} />
              {nickname}
            </button>
            {!canTrain && <p className="muted">Тренировка откроется после туториала.</p>}
            {error && <p className="error" role="alert">{error}</p>}
          </div>
          <button
            type="button"
            className="lobby-play"
            onClick={onPlay}
            disabled={heroDisabled}
          >
            <LobbyPreview />
            <span className="lobby-play-label">{heroLabel}</span>
          </button>
        </div>
      </div>
    </MenuShell>
  );
}
