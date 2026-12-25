import { useLayoutEffect, useRef, useState } from "react";

const STEPS = [
  {
    title: "Как играть в Firescape? Сейчас покажем!",
    text: "",
    spot: "",
    action: "next",
  },
  {
    title: "Осмотр плана",
    text: "Сначала изучите план эвакуации. Найдите ближайший к вам выход.",
    spot: "preview",
    action: "next",
  },
  {
    title: "Шкала множителя",
    text: "За прохождение карт вы получаете очки - это скор. Чем больше изучаете план, тем меньше очков получите.",
    spot: "meter",
    action: "next",
  },
  {
    title: "Конец осмотра",
    text: "Когда будете готовы проходить карту в темноте, закончите осмотр кнопкой или пробелом.",
    spot: "end",
    action: "end-preview",
    wait: "Нажмите «Закончить осмотр».",
  },
  {
    title: "Окно обзора",
    text: "В реальной экстренной ситуации вы не будете видеть всё здание, а только какую-то его часть рядом с вами. Это ваше окно обзора",
    spot: "view",
    action: "next",
  },
  {
    title: "Управление",
    text: "На компьютере — управляйте стрелками на клавиатуре. На телефоне — четыре кнопки-стрелочки. Попробуйте подвигаться",
    spot: "pad",
    action: "move",
    wait: "Сделайте шаг стрелкой или кнопкой.",
  },
  {
    title: "Подсказка",
    text: "Подсказка на 3 секунды обводит ближайший выход, но вы теряете часть очков за прохождение. Используйте её, если совсем забыли, куда идти",
    spot: "hint",
    action: "next",
  },
  {
    title: "Выход",
    text: "Дойдите до зелёного выхода. Касание выхода заканчивает обучение.",
    spot: "exit",
    action: "exit",
    wait: "Идите к выходу.",
  },
  {
    title: "Поздравляем, вы прошли обучение! Приятной игры)",
    text: "",
    spot: "",
    action: "next",
    wait: "Нажмите «Закончить обучение».",
  },
];
  
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function overlaps(card, hole) {
  return !(
    card.left + card.width <= hole.left
    || card.left >= hole.left + hole.width
    || card.top + card.height <= hole.top
    || card.top >= hole.top + hole.height
  );
}

function placeCard(hole, cardW, cardH) {
  const gap = 12;
  const width = Math.min(cardW, window.innerWidth - 24);
  const height = cardH;
  const maxTop = window.innerHeight - height - 12;
  const maxLeft = window.innerWidth - width - 12;
  const spots = [
    { top: hole.bottom + gap, left: clamp(hole.left, 12, maxLeft) },
    { top: hole.top - height - gap, left: clamp(hole.left, 12, maxLeft) },
    { top: clamp(hole.top, 12, maxTop), left: hole.left + hole.width + gap },
    { top: clamp(hole.top, 12, maxTop), left: hole.left - width - gap },
  ];
  const outside = spots.find((spot) => (
    spot.top >= 12
    && spot.left >= 12
    && spot.top <= maxTop
    && spot.left <= maxLeft
    && !overlaps({ ...spot, width, height }, hole)
  ));
  if (outside) return { ...outside, width };
  return {
    top: clamp(window.innerHeight - height - 12, 12, maxTop),
    left: clamp(hole.left, 12, maxLeft),
    width,
  };
}

export default function TutorialOverlay({ step, onNext, onSkip }) {
  const current = STEPS[step];
  const cardRef = useRef(null);
  const [hole, setHole] = useState(null);
  const [cardSize, setCardSize] = useState({ width: 340, height: 240 });

  useLayoutEffect(() => {
    if (!current) return undefined;
    function measure() {
      const node = current.spot ? document.querySelector(`[data-coach="${current.spot}"]`) : null;
      if (!node) {
        setHole(null);
      } else {
        const box = node.getBoundingClientRect();
        const top = Math.max(8, box.top - 8);
        const left = Math.max(8, box.left - 8);
        const width = Math.min(window.innerWidth - 16, box.width + 16);
        const height = Math.min(window.innerHeight - 16, box.height + 16);
        setHole({ top, left, width, height, bottom: top + height });
      }
      if (cardRef.current) {
        const card = cardRef.current.getBoundingClientRect();
        setCardSize({ width: card.width, height: card.height });
      }
    }
    measure();
    const frame = window.setInterval(measure, 120);
    window.addEventListener("resize", measure);
    return () => {
      window.clearInterval(frame);
      window.removeEventListener("resize", measure);
    };
  }, [current]);

  if (!current) return null;
  const card = hole
    ? placeCard(hole, cardSize.width, cardSize.height)
    : { width: Math.min(340, window.innerWidth - 24) };

  return (
    <div className="coach" role="dialog" aria-modal="true" aria-labelledby="coach-title">
      {hole ? (
        <div
          className="coach-hole"
          style={{ top: hole.top, left: hole.left, width: hole.width, height: hole.height }}
        />
      ) : (
        <div className="coach-dim" />
      )}
      <div
        ref={cardRef}
        className={`panel stack coach-card${hole ? "" : " coach-card-center"}`}
        style={hole ? { top: card.top, left: card.left, width: card.width } : { width: card.width }}
      >
        <p className="muted">Обучение · шаг {step + 1} из {STEPS.length}</p>
        <h2 className="screen-title" id="coach-title">{current.title}</h2>
        {current.text && <p>{current.text}</p>}
        {current.wait && <p className="muted">{current.wait}</p>}
        <div className="row">
          <button type="button" className="secondary" onClick={onSkip}>Пропустить</button>
          {current.action === "next" && (
            <button type="button" onClick={onNext}>Дальше</button>
          )}
        </div>
      </div>
    </div>
  );
}

export function tutorialSpot(step) {
  return STEPS[step]?.spot || "";
}

export function tutorialAction(step) {
  return STEPS[step]?.action || "";
}

export const TUTORIAL_STEPS = STEPS.length;
