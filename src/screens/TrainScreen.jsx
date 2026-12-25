import { IconArrowLeft, IconMap } from "../components/Icon.jsx";
import MenuShell from "../components/MenuShell.jsx";

export default function TrainScreen({ maps, onPick, onBack, menu, busy }) {
  return (
    <MenuShell wide menu={menu}>
      <div className="menu-pane">
        <div className="stack">
          <h1 className="screen-title title-with-icon">
            <IconMap size={28} />
            Тренировка
          </h1>
          <p className="muted">Будут даны уже доступные карты. Рейтинг не начисляется, можно перепройти.</p>
        </div>
        <button type="button" className="train-back" onClick={onBack} disabled={busy}>
          <IconArrowLeft />
          В лобби
        </button>
      </div>
      <div className="menu-pane">
        {maps.length === 0 && <p>Пока нет карт для тренировки.</p>}
        <div className="train-maps">
          {maps.map((item) => (
            <button key={item.id} type="button" className="secondary" onClick={() => onPick(item)} disabled={busy}>
              <IconMap />
              {item.title}
            </button>
          ))}
        </div>
      </div>
    </MenuShell>
  );
}
