import { useRef, useState } from "react";
import { IconArrowLeft, IconTrophy, IconUser } from "../components/Icon.jsx";
import MenuShell from "../components/MenuShell.jsx";

const NARROW_PX = 859;

function sameRow(row, currentUserId) {
  return Boolean(currentUserId) && row.user_id === currentUserId;
}

function scrollBehavior() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

export default function LeaderboardScreen({ rows, currentUserId, onBack, onProfile, error, menu }) {
  const selfRow = rows.find((row) => sameRow(row, currentUserId)) || null;
  const [selected, setSelected] = useState(selfRow || rows[0] || null);
  const listRef = useRef(null);
  const profileRef = useRef(null);

  function selectRow(row) {
    setSelected(row);
    if (window.innerWidth <= NARROW_PX) {
      requestAnimationFrame(() => {
        profileRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
      });
    }
  }

  function backToBoard() {
    listRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  }

  return (
    <MenuShell wide menu={menu}>
      <div className="menu-pane" ref={listRef}>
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
                  onClick={() => selectRow(row)}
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
        <section className={`panel menu-pane board-profile${sameRow(selected, currentUserId) ? " is-self" : ""}`} ref={profileRef}>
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
          <button type="button" className="secondary board-back" onClick={backToBoard}>
            <IconArrowLeft />
            В лидерборд
          </button>
        </section>
      ) : (
        <section className="panel menu-pane board-profile" ref={profileRef}>
          <p className="muted">Выберите участника.</p>
        </section>
      )}
    </MenuShell>
  );
}
