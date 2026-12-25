import { useState } from "react";
import { IconArrowLeft, IconTrophy, IconUser } from "../components/Icon.jsx";
import MenuShell from "../components/MenuShell.jsx";

function sameRow(row, currentUserId) {
  return Boolean(currentUserId) && row.user_id === currentUserId;
}

export default function LeaderboardScreen({ rows, currentUserId, onBack, onProfile, error, menu }) {
  const selfRow = rows.find((row) => sameRow(row, currentUserId)) || null;
  const [selected, setSelected] = useState(selfRow || rows[0] || null);

  return (
    <MenuShell wide menu={menu}>
      <div className="menu-pane">
        <div className="stack">
        <h1 className="screen-title title-with-icon">
          <IconTrophy size={28} />
          Лидерборд
        </h1>
        <p className="muted">Суммарный скор по рейтинговым картам.</p>
        {error && <p className="error" role="alert">{error}</p>}
        {rows.length === 0 && <p>Пока нет засчитанных проходов.</p>}
        <ol className="board">
          {rows.map((row, index) => {
            const selectedRow = selected && (selected.user_id === row.user_id || selected.nickname === row.nickname);
            const self = sameRow(row, currentUserId);
            return (
              <li key={row.user_id || row.nickname}>
                <button
                  type="button"
                  className={`secondary board-row${selectedRow ? " is-selected" : ""}${self ? " is-self" : ""}`}
                  aria-pressed={selectedRow}
                  onClick={() => setSelected(row)}
                >
                  <span className="board-who">
                    <span className="board-rank">{index + 1}</span>
                    {self ? <IconUser size={18} /> : null}
                    <span>{row.nickname}</span>
                    {self ? <span className="board-you">вы</span> : null}
                  </span>
                  <span>{Number(row.score).toFixed(0)}</span>
                </button>
              </li>
            );
          })}
        </ol>
        </div>
        <button type="button" onClick={onBack}>
          <IconArrowLeft />
          В лобби
        </button>
      </div>
      {selected ? (
        <section className={`panel menu-pane${sameRow(selected, currentUserId) ? " is-self" : ""}`}>
          <h2 className="screen-title">{selected.nickname}</h2>
          <dl className="facts">
            <div>
              <dt>Суммарный скор</dt>
              <dd>{Number(selected.score).toFixed(0)}</dd>
            </div>
            <div>
              <dt>Пройдено карт</dt>
              <dd>{selected.maps}</dd>
            </div>
            <div>
              <dt>Лучший множитель осмотра</dt>
              <dd>{Number(selected.best_preview).toFixed(2)}</dd>
            </div>
            <div>
              <dt>Лучший множитель навигации</dt>
              <dd>{Number(selected.best_nav).toFixed(2)}</dd>
            </div>
            <div>
              <dt>Последняя карта</dt>
              <dd>{selected.last_map || "—"}</dd>
            </div>
          </dl>
          <button type="button" className="secondary" onClick={() => onProfile(selected)}>
            <IconUser />
            Профиль
          </button>
        </section>
      ) : (
        <section className="panel menu-pane">
          <p className="muted">Выберите участника слева.</p>
        </section>
      )}
    </MenuShell>
  );
}
