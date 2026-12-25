import { useMemo, useState } from "react";
import { IconArrowLeft, IconLogOut, IconUser } from "../components/Icon.jsx";
import MenuShell from "../components/MenuShell.jsx";
import { RANKED_MAPS, MAPS, mapById } from "../game/maps.js";

function num(value, digits = 0) {
  if (value == null || Number.isNaN(Number(value))) return "—";
  return Number(value).toFixed(digits);
}

function lastByMap(rows) {
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.map_id)) map.set(row.map_id, row);
  }
  return map;
}

function overallFromClears(clears) {
  const played = clears.length;
  const score = clears.reduce((sum, row) => sum + Number(row.score || 0), 0);
  const exits = clears.filter((row) => row.reached_exit).length;
  const bestPreview = played ? Math.max(...clears.map((row) => Number(row.preview_multiplier || 0))) : null;
  const bestNav = played ? Math.max(...clears.map((row) => Number(row.nav_multiplier || 0))) : null;
  const avgPreview = played ? clears.reduce((sum, row) => sum + Number(row.preview_multiplier || 0), 0) / played : null;
  const avgNav = played ? clears.reduce((sum, row) => sum + Number(row.nav_multiplier || 0), 0) / played : null;
  const avgTime = played ? clears.reduce((sum, row) => sum + Number(row.nav_seconds || 0), 0) / played : null;
  const last = [...clears].sort((a, b) => String(b.closed_at).localeCompare(String(a.closed_at)))[0];
  return { played, score, exits, bestPreview, bestNav, avgPreview, avgNav, avgTime, lastMap: last?.map_id || null };
}

function MapFacts({ row, emptyText }) {
  if (!row) return <p className="muted">{emptyText}</p>;
  return (
    <dl className="facts">
      <div>
        <dt>Очки</dt>
        <dd>{num(row.score)}</dd>
      </div>
      <div>
        <dt>Множитель осмотра</dt>
        <dd>{num(row.preview_multiplier, 2)}</dd>
      </div>
      <div>
        <dt>Множитель навигации</dt>
        <dd>{num(row.nav_multiplier, 2)}</dd>
      </div>
      <div>
        <dt>Время навигации</dt>
        <dd>{num(row.nav_seconds, 1)} с</dd>
      </div>
      <div>
        <dt>Выход</dt>
        <dd>{row.reached_exit ? "достигнут" : "нет"}</dd>
      </div>
    </dl>
  );
}

export default function ProfileScreen({
  nickname,
  self,
  clears,
  training,
  onBack,
  onSignOut,
  menu,
}) {
  const rankedClears = useMemo(
    () => clears.filter((row) => RANKED_MAPS.some((map) => map.id === row.map_id)),
    [clears],
  );
  const clearByMap = useMemo(() => new Map(rankedClears.map((row) => [row.map_id, row])), [rankedClears]);
  const trainingByMap = useMemo(() => lastByMap(training || []), [training]);
  const stats = useMemo(() => overallFromClears(rankedClears), [rankedClears]);
  const [mapId, setMapId] = useState(RANKED_MAPS[0].id);
  const [trainId, setTrainId] = useState(MAPS[0].id);
  const selectedClear = clearByMap.get(mapId) || null;
  const selectedTrain = trainingByMap.get(trainId) || null;

  return (
    <MenuShell wide menu={menu}>
      <div className="menu-pane profile-side">
        <div className="stack">
          <h1 className="screen-title title-with-icon">
            <IconUser size={28} />
            {self ? "Профиль" : nickname}
          </h1>
          {self && <p className="lead">{nickname}</p>}
          <dl className="facts">
            <div>
              <dt>Суммарный скор</dt>
              <dd>{num(stats.score)}</dd>
            </div>
            <div>
              <dt>Пройдено карт</dt>
              <dd>{stats.played}</dd>
            </div>
            <div>
              <dt>Лучший множитель осмотра</dt>
              <dd>{num(stats.bestPreview, 2)}</dd>
            </div>
            <div>
              <dt>Лучший множитель навигации</dt>
              <dd>{num(stats.bestNav, 2)}</dd>
            </div>
            <div>
              <dt>Средний множитель осмотра</dt>
              <dd>{num(stats.avgPreview, 2)}</dd>
            </div>
            <div>
              <dt>Средний множитель навигации</dt>
              <dd>{num(stats.avgNav, 2)}</dd>
            </div>
            <div>
              <dt>Среднее время навигации</dt>
              <dd>{stats.avgTime == null ? "—" : `${num(stats.avgTime, 1)} с`}</dd>
            </div>
            <div>
              <dt>Дошёл до выхода</dt>
              <dd>{stats.exits}</dd>
            </div>
            <div>
              <dt>Последняя карта</dt>
              <dd>{stats.lastMap || "—"}</dd>
            </div>
          </dl>
        </div>
        <button type="button" onClick={onBack}>
          <IconArrowLeft />
          В лобби
        </button>
        {self && onSignOut && (
          <button type="button" className="secondary" onClick={onSignOut}>
            <IconLogOut />
            Выйти из аккаунта
          </button>
        )}
      </div>
      <div className="menu-pane">
        <section className="panel stack">
          <h2 className="screen-title">Карты рейтинга</h2>
          <div className="map-stats">
            {RANKED_MAPS.map((map) => {
              const row = clearByMap.get(map.id);
              return (
                <button
                  key={map.id}
                  type="button"
                  className={`secondary${mapId === map.id ? " is-selected" : ""}`}
                  aria-pressed={mapId === map.id}
                  onClick={() => setMapId(map.id)}
                >
                  <span>{map.title}</span>
                  <span>{row ? num(row.score) : "—"}</span>
                </button>
              );
            })}
          </div>
          <h3 className="profile-map-title">{mapById(mapId)?.title}</h3>
          <MapFacts row={selectedClear} emptyText="Эта карта ещё не закрыта." />
        </section>
        {self && (
          <section className="panel stack">
            <h2 className="screen-title">Тренировки</h2>
            <p className="muted">Последняя попытка по каждой карте. Рейтинг не меняется.</p>
            <div className="map-stats">
              {MAPS.map((map) => {
                const row = trainingByMap.get(map.id);
                return (
                  <button
                    key={map.id}
                    type="button"
                    className={`secondary${trainId === map.id ? " is-selected" : ""}`}
                    aria-pressed={trainId === map.id}
                    onClick={() => setTrainId(map.id)}
                  >
                    <span>{map.title}</span>
                    <span>{row ? num(row.score) : "—"}</span>
                  </button>
                );
              })}
            </div>
            <h3 className="profile-map-title">{mapById(trainId)?.title}</h3>
            <MapFacts row={selectedTrain} emptyText="Тренировок на этой карте ещё не было." />
          </section>
        )}
      </div>
    </MenuShell>
  );
}
