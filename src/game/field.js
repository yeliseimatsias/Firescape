const WALL = 0;
const EXIT = 3;
const START = 2;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Не загрузилась картинка ${src}`));
    image.src = src;
  });
}

function roleOf(red, green, blue) {
  if (green >= 80 && green > red * 1.4 && green > blue * 1.4) return EXIT;
  if (blue >= 80 && blue > red * 1.4 && blue > green * 1.4) return START;
  if ((red + green + blue) / 3 >= 128) return 1;
  return WALL;
}

export function fitRect(srcW, srcH, boxW, boxH) {
  const scale = Math.min(boxW / srcW, boxH / srcH);
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));
  return {
    x: Math.round((boxW - w) / 2),
    y: Math.round((boxH - h) / 2),
    w,
    h,
  };
}

export async function loadField({ preview, map, mask, collisionRadius = 2 }) {
  const [previewImage, mapImage, maskImage] = await Promise.all([
    loadImage(preview),
    loadImage(map),
    loadImage(mask),
  ]);
  const width = mapImage.width;
  const height = mapImage.height;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(maskImage, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;
  const roles = new Uint8Array(width * height);
  let startX = 0;
  let startY = 0;
  let startCount = 0;
  const exits = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      const pixel = index * 4;
      const role = roleOf(pixels[pixel], pixels[pixel + 1], pixels[pixel + 2]);
      roles[index] = role;
      if (role === START) {
        startX += x;
        startY += y;
        startCount += 1;
      }
      if (role === EXIT && x % 3 === 0 && y % 3 === 0) exits.push({ x, y });
    }
  }
  if (startCount === 0) throw new Error("На маске нет синей точки старта");
  if (exits.length === 0) throw new Error("На маске нет зелёной зоны выхода");
  return {
    previewImage,
    mapImage,
    width,
    height,
    roles,
    start: { x: startX / startCount, y: startY / startCount },
    exits,
    collisionRadius,
  };
}

export function screenToSource(point, rect, field) {
  const u = (point.x - rect.x) / Math.max(1, rect.w - 1);
  const v = (point.y - rect.y) / Math.max(1, rect.h - 1);
  const x = Math.min(field.width - 1, Math.max(0, Math.round(u * (field.width - 1))));
  const y = Math.min(field.height - 1, Math.max(0, Math.round(v * (field.height - 1))));
  return { x, y };
}

export function sourceToScreen(point, rect, field) {
  return {
    x: rect.x + (point.x / Math.max(1, field.width - 1)) * Math.max(1, rect.w - 1),
    y: rect.y + (point.y / Math.max(1, field.height - 1)) * Math.max(1, rect.h - 1),
  };
}

function roleAt(point, rect, field) {
  if (point.x < rect.x || point.y < rect.y || point.x > rect.x + rect.w || point.y > rect.y + rect.h) {
    return WALL;
  }
  const source = screenToSource(point, rect, field);
  return field.roles[source.y * field.width + source.x];
}

function offsets(field) {
  const radius = field.collisionRadius ?? 2;
  return [
    [0, 0],
    [radius, 0],
    [-radius, 0],
    [0, radius],
    [0, -radius],
  ];
}

export function isWalkable(point, rect, field) {
  return offsets(field).every(([ox, oy]) => roleAt({ x: point.x + ox, y: point.y + oy }, rect, field) !== WALL);
}

export function isExit(point, rect, field) {
  return offsets(field).some(([ox, oy]) => roleAt({ x: point.x + ox, y: point.y + oy }, rect, field) === EXIT);
}

export function nearestExit(point, rect, field) {
  const here = screenToSource(point, rect, field);
  let best = field.exits[0];
  let bestDistance = Infinity;
  for (const exit of field.exits) {
    const distance = (exit.x - here.x) ** 2 + (exit.y - here.y) ** 2;
    if (distance < bestDistance) {
      best = exit;
      bestDistance = distance;
    }
  }
  return sourceToScreen(best, rect, field);
}

export function sightPolygon(player, radius, rect, field) {
  const points = [];
  const rays = 180;
  for (let index = 0; index < rays; index += 1) {
    const angle = (Math.PI * 2 * index) / rays;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let hitX = player.x + dx * radius;
    let hitY = player.y + dy * radius;
    const steps = Math.max(1, Math.round(radius));
    for (let step = 1; step <= steps; step += 1) {
      const x = player.x + dx * step;
      const y = player.y + dy * step;
      if (roleAt({ x, y }, rect, field) === WALL) {
        hitX = x;
        hitY = y;
        break;
      }
      hitX = x;
      hitY = y;
    }
    points.push({ x: hitX, y: hitY });
  }
  return points;
}
