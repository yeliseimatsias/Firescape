export const MAPS = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({
  id: `plan-${n}`,
  n,
  title: `Plan_${n}`,
  preview: `/maps/plan-${n}/preview.jpg`,
  map: `/maps/plan-${n}/map.jpg`,
  mask: `/maps/plan-${n}/mask.png`,
  ranked: n !== 1,
  collisionRadius: n === 1 || n === 6 || n === 9 ? 1 : 2,
}));

export const TUTORIAL_MAP = MAPS[0];
export const RANKED_MAPS = MAPS.filter((item) => item.ranked);

export function mapById(id) {
  return MAPS.find((item) => item.id === id) || null;
}
