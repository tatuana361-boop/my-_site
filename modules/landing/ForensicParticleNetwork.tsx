"use client";

import { useEffect, useRef } from "react";

type Particle = {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  phase: number;
};

function hash(index: number) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function loupeParticles(width: number, height: number, fine: boolean): Particle[] {
  const particles: Particle[] = [];
  const cx = width < 768 ? width * 0.78 : width * 0.74;
  const cy = height * 0.5;
  const radius = Math.min(height * 0.32, width * 0.16, 185);
  const ring = Math.max(8, radius * 0.11);
  const gap = width < 768 ? 4.4 : 3.1;
  const angle = Math.PI / 4;
  const handleStart = radius - ring * 0.35;
  const handleEnd = radius + radius * 0.62;
  const handleWidth = ring * 1.85;
  const hx = Math.cos(angle);
  const hy = Math.sin(angle);

  const left = cx - radius - gap;
  const top = cy - radius - gap;
  const right = cx + hx * handleEnd + handleWidth;
  const bottom = cy + hy * handleEnd + handleWidth;
  let index = 0;

  for (let y = top; y <= bottom; y += gap) {
    for (let x = left; x <= right; x += gap) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      const along = dx * hx + dy * hy;
      const across = Math.abs(dx * hy - dy * hx);
      const onRing = dist <= radius + 0.6 && dist >= radius - ring;
      const onHandle = along >= handleStart && along <= handleEnd && across <= handleWidth * 0.5;
      const inside = dist < radius - ring;
      const fill = inside && hash(index + 19) < 0.16;
      const highlight =
        inside &&
        dist > radius * 0.42 &&
        dist < radius * 0.72 &&
        Math.atan2(dy, dx) < -2.2 &&
        Math.atan2(dy, dx) > -2.9;

      if (!onRing && !onHandle && !fill && !highlight) {
        index += 1;
        continue;
      }

      const jitter = (hash(index) - 0.5) * gap * 0.7;
      const jitterY = (hash(index + 3) - 0.5) * gap * 0.7;
      const homeX = x + jitter;
      const homeY = y + jitterY;
      const edge = onRing || onHandle || highlight;
      particles.push({
        homeX,
        homeY,
        x: homeX,
        y: homeY,
        vx: 0,
        vy: 0,
        size: edge ? 1.15 + hash(index + 7) * 0.7 : 0.8 + hash(index + 7) * 0.45,
        opacity: edge ? 0.55 + hash(index + 11) * 0.4 : 0.16 + hash(index + 11) * 0.22,
        phase: hash(index + 13) * Math.PI * 2,
      });
      index += 1;
    }
  }

  if (!fine && particles.length > 900) {
    return particles.filter((_, particleIndex) => particleIndex % 2 === 0);
  }
  return particles;
}

export function ForensicParticleNetwork() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvasNode = canvasRef.current;
    const sectionNode = canvasNode?.parentElement;
    const contextNode = canvasNode?.getContext("2d");
    if (!canvasNode || !sectionNode || !contextNode) return;
    const canvas: HTMLCanvasElement = canvasNode;
    const section: HTMLElement = sectionNode;
    const context: CanvasRenderingContext2D = contextNode;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let particles: Particle[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let onScreen = true;
    let interactive = false;
    // На узких экранах лупа ложится под заголовок, поэтому там она служит фоном.
    let dim = 1;
    const mouse = { x: -9999, y: -9999, active: false };
    const radius = 130;

    function rebuild() {
      const rect = section.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const fine = window.matchMedia("(pointer: fine)").matches;
      interactive = fine && !reduced && width >= 768;
      dim = width < 768 ? 0.4 : 1;
      particles = loupeParticles(width, height, fine);
      if (reduced) draw(0);
    }

    function shouldAnimate() {
      return !reduced && onScreen && !document.hidden;
    }

    function start() {
      if (frame || !shouldAnimate()) return;
      frame = window.requestAnimationFrame(tick);
    }

    function stop() {
      window.cancelAnimationFrame(frame);
      frame = 0;
    }

    function tick(time: number) {
      frame = 0;
      if (!shouldAnimate()) return;
      draw(time);
      frame = window.requestAnimationFrame(tick);
    }

    function draw(time: number) {
      context.clearRect(0, 0, width, height);

      for (const particle of particles) {
        if (!reduced) {
          particle.vx += (particle.homeX - particle.x) * 0.055;
          particle.vy += (particle.homeY - particle.y) * 0.055;
          particle.vx += Math.sin(time * 0.0007 + particle.phase) * 0.018;
          particle.vy += Math.cos(time * 0.0009 + particle.phase) * 0.018;

          if (interactive && mouse.active) {
            const dx = particle.x - mouse.x;
            const dy = particle.y - mouse.y;
            const distance = Math.hypot(dx, dy);
            if (distance < radius && distance > 0.01) {
              const force = (1 - distance / radius) * 2.4;
              particle.vx += (dx / distance) * force;
              particle.vy += (dy / distance) * force;
            }
          }

          particle.vx *= 0.84;
          particle.vy *= 0.84;
          particle.x += particle.vx;
          particle.y += particle.vy;
        }

        context.fillStyle = `rgba(236, 242, 248, ${particle.opacity * dim})`;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        context.fill();
      }
    }

    function onPointerMove(event: PointerEvent) {
      if (!interactive) return;
      const rect = section.getBoundingClientRect();
      mouse.x = event.clientX - rect.left;
      mouse.y = event.clientY - rect.top;
      mouse.active = true;
    }

    function onPointerLeave() {
      mouse.active = false;
    }

    function onVisibility() {
      if (shouldAnimate()) start();
      else stop();
    }

    rebuild();
    start();
    const observer = new ResizeObserver(() => rebuild());
    observer.observe(section);
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      onVisibility();
    });
    visibility.observe(section);
    section.addEventListener("pointermove", onPointerMove);
    section.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      observer.disconnect();
      visibility.disconnect();
      section.removeEventListener("pointermove", onPointerMove);
      section.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-[1] h-full w-full" aria-hidden="true" />;
}
