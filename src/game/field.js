const WALL = 0;
const EXIT = 3;
const START = 2;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const ready = image.decode ? image.decode() : Promise.resolve();
      ready.then(() => resolve(image)).catch(() => resolve(image));
    };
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
  context.imageSmoothingEnabled = false;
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
  const source = screenToSourceFloat(point, rect, field);
  return {
    x: Math.min(field.width - 1, Math.max(0, Math.round(source.x))),
    y: Math.min(field.height - 1, Math.max(0, Math.round(source.y))),
  };
}

export function screenToSourceFloat(point, rect, field) {
  const u = (point.x - rect.x) / Math.max(1, rect.w - 1);
  const v = (point.y - rect.y) / Math.max(1, rect.h - 1);
  return {
    x: u * (field.width - 1),
    y: v * (field.height - 1),
  };
}

export function sourceToScreen(point, rect, field) {
  return {
    x: rect.x + (point.x / Math.max(1, field.width - 1)) * Math.max(1, rect.w - 1),
    y: rect.y + (point.y / Math.max(1, field.height - 1)) * Math.max(1, rect.h - 1),
  };
}

function roleAtSource(field, x, y) {
  if (x < 0 || y < 0 || x > field.width - 1 || y > field.height - 1) return WALL;
  const ix = Math.min(field.width - 1, Math.max(0, Math.round(x)));
  const iy = Math.min(field.height - 1, Math.max(0, Math.round(y)));
  return field.roles[iy * field.width + ix];
}

function offsets(field) {
  const radius = field.collisionRadius ?? 2;
  const diagonal = radius * 0.7;
  return [
    [0, 0],
    [radius, 0],
    [-radius, 0],
    [0, radius],
    [0, -radius],
    [diagonal, diagonal],
    [diagonal, -diagonal],
    [-diagonal, diagonal],
    [-diagonal, -diagonal],
  ];
}

export function isWalkable(point, field) {
  return offsets(field).every(([ox, oy]) => roleAtSource(field, point.x + ox, point.y + oy) !== WALL);
}

export function isExit(point, field) {
  return offsets(field).some(([ox, oy]) => roleAtSource(field, point.x + ox, point.y + oy) === EXIT);
}

export function nearestExit(point, rect, field) {
  let best = field.exits[0];
  let bestDistance = Infinity;
  for (const exit of field.exits) {
    const distance = (exit.x - point.x) ** 2 + (exit.y - point.y) ** 2;
    if (distance < bestDistance) {
      best = exit;
      bestDistance = distance;
    }
  }
  return sourceToScreen(best, rect, field);
}

function cellRole(field, ix, iy) {
  if (ix < 0 || iy < 0 || ix >= field.width || iy >= field.height) return WALL;
  return field.roles[iy * field.width + ix];
}

function castRay(player, angle, screenRadius, rect, field) {
  const origin = sourceToScreen(player, rect, field);
  const target = {
    x: origin.x + Math.cos(angle) * screenRadius,
    y: origin.y + Math.sin(angle) * screenRadius,
  };
  const end = screenToSourceFloat(target, rect, field);
  const dx = end.x - player.x;
  const dy = end.y - player.y;
  const length = Math.hypot(dx, dy);
  if (length < 1e-6) return origin;

  let x = player.x;
  let y = player.y;
  let ix = Math.floor(x);
  let iy = Math.floor(y);
  const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0;
  const stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0;
  const tDeltaX = stepX === 0 ? Infinity : Math.abs(1 / dx);
  const tDeltaY = stepY === 0 ? Infinity : Math.abs(1 / dy);
  let tMaxX = stepX === 0 ? Infinity : ((stepX > 0 ? ix + 1 - x : x - ix) / Math.abs(dx));
  let tMaxY = stepY === 0 ? Infinity : ((stepY > 0 ? iy + 1 - y : y - iy) / Math.abs(dy));
  let t = 0;

  while (t <= 1) {
    if (cellRole(field, ix, iy) === WALL) {
      const hit = {
        x: player.x + dx * t,
        y: player.y + dy * t,
      };
      return sourceToScreen(hit, rect, field);
    }
    if (tMaxX < tMaxY) {
      t = tMaxX;
      tMaxX += tDeltaX;
      ix += stepX;
    } else {
      t = tMaxY;
      tMaxY += tDeltaY;
      iy += stepY;
    }
  }
  return target;
}

function cornerAngles(player, screenRadius, rect, field) {
  const origin = sourceToScreen(player, rect, field);
  const reach = screenToSourceFloat(
    { x: origin.x + screenRadius, y: origin.y + screenRadius },
    rect,
    field,
  );
  const radius = Math.hypot(reach.x - player.x, reach.y - player.y) + 2;
  const minX = Math.max(0, Math.floor(player.x - radius));
  const maxX = Math.min(field.width - 1, Math.ceil(player.x + radius));
  const minY = Math.max(0, Math.floor(player.y - radius));
  const maxY = Math.min(field.height - 1, Math.ceil(player.y + radius));
  const angles = [];
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      if (cellRole(field, x, y) !== WALL) continue;
      const open = cellRole(field, x + 1, y) !== WALL
        || cellRole(field, x - 1, y) !== WALL
        || cellRole(field, x, y + 1) !== WALL
        || cellRole(field, x, y - 1) !== WALL;
      if (!open) continue;
      for (const [cx, cy] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]) {
        const angle = Math.atan2(cy - player.y, cx - player.x);
        angles.push(angle - 0.0001, angle, angle + 0.0001);
      }
    }
  }
  return angles;
}

export function sightPolygon(player, radius, rect, field) {
  const angles = [];
  const rays = 180;
  for (let index = 0; index < rays; index += 1) {
    angles.push((Math.PI * 2 * index) / rays);
  }
  angles.push(...cornerAngles(player, radius, rect, field));
  angles.sort((left, right) => left - right);
  const points = [];
  let previous = null;
  for (const angle of angles) {
    if (previous !== null && Math.abs(angle - previous) < 1e-8) continue;
    previous = angle;
    points.push(castRay(player, angle, radius, rect, field));
  }
  return points;
}
