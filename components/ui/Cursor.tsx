'use client';
import { useEffect, useRef } from 'react';

/** Glowing orb cursor with a faint light trail that magnetizes to interactive elements. */
export function Cursor() {
  const orb = useRef<HTMLDivElement>(null);
  const trail = useRef<HTMLDivElement[]>([]);
  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const pts = Array.from({ length: 8 }, () => ({ x: -100, y: -100 }));
    let mx = -100;
    let my = -100;
    let raf = 0;
    const move = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      const t = (e.target as HTMLElement)?.closest?.('button, [data-magnet], a, input');
      orb.current?.classList.toggle('magnet', !!t);
    };
    const loop = () => {
      pts[0].x += (mx - pts[0].x) * 0.5;
      pts[0].y += (my - pts[0].y) * 0.5;
      for (let i = 1; i < pts.length; i++) {
        pts[i].x += (pts[i - 1].x - pts[i].x) * 0.45;
        pts[i].y += (pts[i - 1].y - pts[i].y) * 0.45;
      }
      if (orb.current) orb.current.style.transform = `translate(${pts[0].x}px, ${pts[0].y}px)`;
      trail.current.forEach((el, i) => {
        if (!el) return;
        el.style.transform = `translate(${pts[i + 1]?.x ?? 0}px, ${pts[i + 1]?.y ?? 0}px)`;
        el.style.opacity = String(0.5 - i * 0.07);
      });
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', move);
    raf = requestAnimationFrame(loop);
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, []);
  return (
    <>
      <div ref={orb} className="cursor-orb" style={{ left: 0, top: 0 }} />
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} ref={(el) => { if (el) trail.current[i] = el; }} className="cursor-trail" style={{ left: 0, top: 0 }} />
      ))}
    </>
  );
}
