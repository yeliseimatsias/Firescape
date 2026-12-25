export default function ClosedRankedPlaque({ onTrain }) {
  return (
    <div className="plaque" role="dialog" aria-modal="true" aria-labelledby="plaque-title">
      <div className="panel stack plaque-card">
        <p id="plaque-title">Вы уже прошли все карты! Сейчас вы можете перепройти их вне зачёта</p>
        <button type="button" onClick={onTrain}>К тренировке</button>
      </div>
    </div>
  );
}
