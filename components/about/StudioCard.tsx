"use client";

import { useEffect, useRef } from "react";

const R = 80;
const C = 100;
const TILT = -0.38;

// Orthographic projection of (lat, lon) for a globe turned by `rot` radians.
function project(lat: number, lon: number, rot: number): [number, number, number] {
  const la = (lat * Math.PI) / 180;
  const lo = (lon * Math.PI) / 180 + rot;
  const x = Math.cos(la) * Math.sin(lo);
  const y = Math.sin(la);
  const z = Math.cos(la) * Math.cos(lo);
  const y2 = y * Math.cos(TILT) - z * Math.sin(TILT);
  const z2 = y * Math.sin(TILT) + z * Math.cos(TILT);
  return [C + x * R, C - y2 * R, z2];
}

// Path through the visible (front-facing) points only.
function frontPath(points: [number, number, number][]) {
  let d = "";
  let on = false;
  for (const [x, y, z] of points) {
    if (z < 0) {
      on = false;
      continue;
    }
    d += `${on ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    on = true;
  }
  return d;
}

function globe(rot: number) {
  let h = `<circle class="g-o" cx="${C}" cy="${C}" r="${R}"/>`;
  for (let lon = 0; lon < 360; lon += 30) {
    const pts: [number, number, number][] = [];
    for (let lat = -90; lat <= 90; lat += 6) pts.push(project(lat, lon, rot));
    h += `<path d="${frontPath(pts)}"/>`;
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const pts: [number, number, number][] = [];
    for (let lon = 0; lon <= 360; lon += 6) pts.push(project(lat, lon, rot));
    h += `<path d="${frontPath(pts)}"/>`;
  }
  return h;
}

const BASE = 0.6;

// Hero side card: a slowly swaying wireframe globe and how CodTK works with clients anywhere. No
// location is pinned or named (founder, 2026-12-23); reduced motion keeps the globe still.
export function StudioCard() {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const draw = (rot: number) => {
      if (svg.current) svg.current.innerHTML = globe(rot);
    };
    draw(BASE);
    let raf = 0;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const spin = (t: number) => {
        draw(BASE + Math.sin(t / 4200) * 0.55);
        raf = requestAnimationFrame(spin);
      };
      raf = requestAnimationFrame(spin);
    }
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <aside className="ab-local" data-theme="dark" aria-label="Where we work">
      <div className="ab-local__globe" aria-hidden="true">
        <svg viewBox="0 0 200 200" ref={svg} />
      </div>
      <p className="ab-local__k">Where we work</p>
      <p className="ab-local__time">
        Worldwide
        <small>Remote team</small>
      </p>
      <ul className="ab-local__facts">
        <li>
          <span className="ab-dot ab-dot--loc" />
          Calls booked in your time zone
        </li>
        <li>
          <span className="ab-dot" />
          Replies within 24 hours, Monday to Saturday
        </li>
      </ul>
    </aside>
  );
}
