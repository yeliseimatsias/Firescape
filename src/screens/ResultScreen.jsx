import { IconArrowLeft, IconTrophy } from "../components/Icon.jsx";
import MenuShell from "../components/MenuShell.jsx";
import { BASE_POINTS } from "../game/scoring.js";

export default function ResultScreen({ run, onLobby, onBoard }) {
  const scored = !run.aborted;
  return (
    <MenuShell wide>
      {scored && <div className="flash" aria-hidden="true" />}
      <div className="menu-pane">
        <h1 className="screen-title">{run.counted ? "Проход засчитан" : "Проход без рейтинга"}</h1>
        <p className="score">{Number(run.score).toFixed(0)}</p>
        {run.aborted && <p>Попытка оборвана. Карта закрыта с 0 очков.</p>}
        {!run.counted && !run.aborted && <p className="muted">Тренировка. Рейтинг не меняется.</p>}
        <div className="row">
          <button type="button" onClick={onBoard}>
            <IconTrophy />
            Лидерборд
          </button>
          <button type="button" className="secondary" onClick={onLobby}>
            <IconArrowLeft />
            В лобби
          </button>
        </div>
      </div>
      <section className="panel menu-pane">
        <dl className="facts">
          <div>
            <dt>Карта</dt>
            <dd>{run.mapId}</dd>
          </div>
          <div>
            <dt>Время навигации</dt>
            <dd>{Number(run.navSeconds).toFixed(1)} с</dd>
          </div>
          <div>
            <dt>Множитель осмотра</dt>
            <dd>{Number(run.previewMultiplier).toFixed(2)}</dd>
          </div>
          <div>
            <dt>Множитель навигации</dt>
            <dd>{Number(run.navMultiplier).toFixed(2)}</dd>
          </div>
          <div>
            <dt>Формула</dt>
            <dd>
              {BASE_POINTS} × {Number(run.previewMultiplier).toFixed(2)} × {Number(run.navMultiplier).toFixed(2)}
            </dd>
          </div>
        </dl>
      </section>
    </MenuShell>
  );
}
