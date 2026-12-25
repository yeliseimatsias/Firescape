import { useEffect, useRef } from "react";

export default function AmbientField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const context = canvas.getContext("2d");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = { x: 0.5, y: 0.48, active: false };
    const light = { x: 0.5, y: 0.48 };
    let frame = 0;
    let running = true;

    function size() {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function drawPlan(width, height, shiftX, shiftY) {
      context.save();
      context.strokeStyle = "rgba(255,255,255,0.08)";
      context.lineWidth = 1;
      const left = width * 0.08 + shiftX;
      const top = height * 0.12 + shiftY;
      const planW = width * 0.84;
      const planH = height * 0.76;
      context.strokeRect(left, top, planW, planH);
      context.beginPath();
      context.moveTo(left + planW * 0.28, top);
      context.lineTo(left + planW * 0.28, top + planH * 0.62);
      context.moveTo(left + planW * 0.28, top + planH * 0.38);
      context.lineTo(left + planW * 0.72, top + planH * 0.38);
      context.moveTo(left + planW * 0.72, top + planH * 0.38);
      context.lineTo(left + planW * 0.72, top + planH);
      context.moveTo(left, top + planH * 0.7);
      context.lineTo(left + planW * 0.46, top + planH * 0.7);
      context.stroke();
      context.restore();
    }

    function paint(now) {
      const width = window.innerWidth;
      const height = window.innerHeight;
      context.fillStyle = "#000000";
      context.fillRect(0, 0, width, height);

      const t = motion.matches ? 0.35 : now / 1000;
      const idleX = 0.5 + Math.sin(t * 0.23) * 0.28;
      const idleY = 0.48 + Math.cos(t * 0.17) * 0.22;
      const targetX = pointer.active && !motion.matches ? pointer.x : idleX;
      const targetY = pointer.active && !motion.matches ? pointer.y : idleY;
      const ease = motion.matches ? 1 : 0.08;
      light.x += (targetX - light.x) * ease;
      light.y += (targetY - light.y) * ease;

      const shiftX = motion.matches ? 0 : (light.x - 0.5) * -18;
      const shiftY = motion.matches ? 0 : (light.y - 0.48) * -14;
      drawPlan(width, height, shiftX, shiftY);

      const x = width * light.x;
      const y = height * light.y;
      const glow = context.createRadialGradient(x, y, 20, x, y, Math.max(width, height) * 0.42);
      glow.addColorStop(0, "rgba(255,90,0,0.28)");
      glow.addColorStop(0.45, "rgba(255,90,0,0.08)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);
    }

    function tick(now) {
      if (!running) return;
      paint(now);
      if (!motion.matches) frame = requestAnimationFrame(tick);
    }

    function onPointer(event) {
      pointer.x = event.clientX / Math.max(window.innerWidth, 1);
      pointer.y = event.clientY / Math.max(window.innerHeight, 1);
      pointer.active = true;
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    size();
    paint(performance.now());
    if (!motion.matches) frame = requestAnimationFrame(tick);

    function onResize() {
      size();
      paint(performance.now());
    }
    function onMotion() {
      cancelAnimationFrame(frame);
      pointer.active = false;
      paint(performance.now());
      if (!motion.matches) frame = requestAnimationFrame(tick);
    }

    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointer);
    window.addEventListener("pointerleave", onPointerLeave);
    motion.addEventListener("change", onMotion);
    return () => {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerleave", onPointerLeave);
      motion.removeEventListener("change", onMotion);
    };
  }, []);

  return <canvas className="ambient" ref={canvasRef} aria-hidden="true" />;
}
