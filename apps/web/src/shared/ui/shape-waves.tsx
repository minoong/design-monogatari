'use client';

import { cn } from '@repo/ui/cn';
import { useEffect, useRef } from 'react';

/** 한 칸의 크기(CSS px). 칸마다 도형이 하나 놓인다. */
const CELL = 10;
/** 도형 크기(칸에 대한 비율). */
const DOT = 0.75;
/** 무늬 한 덩어리가 몇 칸에 걸치는지. 클수록 물결이 넓고 느긋하다. */
const NOISE_CELLS = 32;
/** 무늬가 변하는 빠르기(초당 잡음 좌표 이동량). */
const TIME_RATE = 0.1;
/** 가장자리로 흐려지는 정도(0이면 흐려지지 않는다). */
const EDGE_FADE = 0.45;
/** 처음 그릴 때 가운데에서 바깥으로 도형이 튀어나오는 시간(초). */
const INTRO_SECONDS = 1.6;
const INTRO_END = 1.66;
/** 커서 물결: 반경(CSS px), 세기, 물결 계산 상수. */
const SPLASH_RADIUS = 40;
const SPLASH_STRENGTH = 0.4;
const WAVE_SPEED = 0.42;
const WAVE_FRICTION = 0.94;
const WAVE_DECAY = 0.972;
const SIM_STEP = 1 / 60;
/** 물결이 없을 때는 초당 30번만 그린다(무늬가 천천히 변해서 차이가 보이지 않는다). */
const IDLE_FRAME_MS = 1000 / 30;
/** 같은 모양·밝기의 도형을 한 번에 칠하려고 투명도와 강조 정도를 이 단계로 나눈다. 투명도를 8단계로 나눴을 때는 가장자리 흐림이 동심원 띠로 보였다(32단계면 한 단계가 눈에 띄지 않는다). */
const ALPHA_STEPS = 32;
const MIX_STEPS = 6;

type Rgb = [number, number, number];

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const valueNoise = (x: number, y: number) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

const fbm = (x: number, y: number, t: number) =>
  (valueNoise(x + t, y - t * 0.7) + 0.5 * valueNoise(x * 2 - t, y * 2 + t)) / 1.5;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** CSS 색 문자열(토큰 값)을 1px 캔버스에 칠해 RGB로 읽는다. 형식(hex, rgb, oklch)에 상관없이 같은 값을 얻는다. */
function createColorReader() {
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const cache = new Map<string, Rgb>();
  return (value: string): Rgb => {
    const cached = cache.get(value);
    if (cached) return cached;
    // 칠하는 색이 아니라 읽기 실패 때의 대체값과 탐침 초기화용이다(토큰은 아래에서 읽는다).
    let rgb: Rgb = [128, 128, 128];
    if (probe) {
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = '#000';
      probe.fillStyle = value;
      probe.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0] = probe.getImageData(0, 0, 1, 1).data;
      rgb = [r, g, b];
    }
    cache.set(value, rgb);
    return rgb;
  };
}

/**
 * 차량 뒤에 까는 도형 물결 배경(canvas 2D). 잡음으로 만든 밝기를 세 단계로 나눠 어두운 곳은 세모, 중간은 동그라미,
 * 밝은 곳은 네모로 그린다. 무늬는 천천히 계속 변하고, 커서가 지나가면 물결이 퍼지며 도형이 바뀌고 밝아진다.
 *
 * - 색은 토큰에서 읽는다: 도형은 `muted-foreground`, 물결이 닿은 곳은 `--waves-hot`(라이트 `primary`, 다크 `foreground`).
 *   진하기는 `--waves-opacity`(라이트 0.25, 다크 0.48)이고 쓰는 곳에서 `dark:[--waves-opacity:…]`로 바꿀 수 있다.
 *   테마가 바뀌면 다음 프레임에 따라간다.
 * - 화면 밖이거나 탭이 숨겨지면 그리지 않는다. 감소 모션에서는 움직임·물결·등장 연출 없이 한 장면만 그린다.
 * - 장식이라 `aria-hidden`이고 포인터를 받지 않는다(커서 위치는 창에서 읽는다). 위에 놓인 차량 조작을 막지 않는다.
 * - 견적 흐름과 인트로 첫 장면에만 쓰는 사용자 결정(2026-11-30)이다. 규칙의 예외는 `.claude/rules/animation.md`에 있다.
 */
export function ShapeWaves({ className }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!host || !canvas || !ctx) return undefined;

    const readColor = createColorReader();
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduce = motionQuery.matches;

    let ratio = 1;
    let cell = CELL;
    let cols = 1;
    let rows = 1;
    let heights = new Float32Array(1);
    let previous = new Float32Array(1);
    let rippling = false;
    let backlog = 0;
    let time = 0;
    let introStart = performance.now();
    let raf = 0;
    let last = 0;
    let lastDraw = 0;
    let visible = true;
    let disposed = false;
    let bounds: DOMRect | null = null;
    const pointer = { x: 0, y: 0, at: 0, inside: false };

    const resize = () => {
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(host.clientWidth * ratio));
      canvas.height = Math.max(1, Math.round(host.clientHeight * ratio));
      cell = CELL * ratio;
      cols = Math.max(1, Math.ceil(canvas.width / cell));
      rows = Math.max(1, Math.ceil(canvas.height / cell));
      heights = new Float32Array(cols * rows);
      previous = new Float32Array(cols * rows);
      rippling = false;
      bounds = null;
      lastDraw = 0;
      wake();
    };

    const stepRipples = () => {
      let peak = 0;
      for (let r = 0; r < rows; r++) {
        const up = Math.max(0, r - 1) * cols;
        const down = Math.min(rows - 1, r + 1) * cols;
        const base = r * cols;
        for (let c = 0; c < cols; c++) {
          const i = base + c;
          const h = heights[i] ?? 0;
          const laplacian =
            (heights[base + Math.max(0, c - 1)] ?? 0) +
            (heights[base + Math.min(cols - 1, c + 1)] ?? 0) +
            (heights[up + c] ?? 0) +
            (heights[down + c] ?? 0) -
            4 * h;
          const next =
            (h + (h - (previous[i] ?? 0)) * WAVE_FRICTION + WAVE_SPEED * laplacian) * WAVE_DECAY;
          previous[i] = next;
          if (next > peak) peak = next;
        }
      }
      const swap = heights;
      heights = previous;
      previous = swap;
      if (peak < 0.01) {
        heights.fill(0);
        previous.fill(0);
        rippling = false;
      }
    };

    const draw = (introProgress: number) => {
      const style = getComputedStyle(host);
      const base = readColor(style.color);
      const hot = readColor(style.getPropertyValue('--waves-hot').trim() || style.color);
      const alphaScale = Number.parseFloat(style.getPropertyValue('--waves-opacity')) || 0.3;
      const width = canvas.width;
      const height = canvas.height;
      // 모양 × 투명도 단계 × 강조 단계마다 경로 하나에 모아 한 번에 칠한다.
      const buckets = new Map<number, Path2D>();
      const size0 = (DOT * cell) / 2;
      const introPlaying = introProgress < INTRO_END;

      for (let r = 0; r < rows; r++) {
        const cy = (r + 0.5) * cell;
        const uy = (cy / height) * 2 - 1;
        for (let c = 0; c < cols; c++) {
          const cx = (c + 0.5) * cell;
          const ux = (cx / width) * 2 - 1;
          const radius =
            Math.pow(Math.pow(Math.abs(ux), 2.5) + Math.pow(Math.abs(uy), 2.5), 0.4) /
            Math.pow(2, 0.4);
          const level = 1 - smoothstep(Math.max(0, 1 - EDGE_FADE * 2.2), 1, radius);
          if (level <= 0.02) continue;

          const tone = Math.min(
            0.9999,
            Math.max(
              0,
              (fbm(c / NOISE_CELLS + 3.1, r / NOISE_CELLS + 7.7, time) - 0.5) * 2.8 + 0.5,
            ),
          );
          const charge = rippling ? Math.min(0.999, Math.max(0, heights[r * cols + c] ?? 0)) : 0;
          const band = (Math.floor(tone * 3) + Math.floor(charge * 3)) % 3;

          let size = size0;
          let front = 0;
          if (introPlaying) {
            const radial =
              Math.hypot(cx - width / 2, cy - height / 2) / Math.hypot(width / 2, height / 2);
            const spread =
              radial + hash(c, r) * 0.16 + (valueNoise(c / 12, r / 12) - 0.5) * 0.3 + 0.3;
            const bandWidth = 0.2 * (0.6 + 0.8 * hash(c + 17, r + 9));
            const t = Math.min(1, Math.max(0, (introProgress - spread) / bandWidth));
            if (t <= 0) continue;
            const back = t - 1;
            size *= Math.max(0.02, 1 + 2.70158 * back * back * back + 1.70158 * back * back);
            front = 1 - smoothstep(0, 1, Math.abs(introProgress - spread) / bandWidth);
          }

          const mix = Math.max(smoothstep(0.15, 0.85, charge), front * 0.35);
          const alphaStep = Math.round(level * (ALPHA_STEPS - 1));
          const mixStep = Math.round(mix * (MIX_STEPS - 1));
          const key = (band * ALPHA_STEPS + alphaStep) * MIX_STEPS + mixStep;
          let path = buckets.get(key);
          if (!path) {
            path = new Path2D();
            buckets.set(key, path);
          }
          if (band === 2) {
            path.rect(cx - size, cy - size, size * 2, size * 2);
          } else if (band === 1) {
            path.moveTo(cx + size, cy);
            path.arc(cx, cy, size, 0, Math.PI * 2);
          } else {
            path.moveTo(cx, cy - size);
            path.lineTo(cx + size, cy + size);
            path.lineTo(cx - size, cy + size);
            path.closePath();
          }
        }
      }

      ctx.clearRect(0, 0, width, height);
      for (const [key, path] of buckets) {
        const mixStep = key % MIX_STEPS;
        const alphaStep = Math.floor(key / MIX_STEPS) % ALPHA_STEPS;
        const k = mixStep / (MIX_STEPS - 1);
        const r = Math.round(base[0] + (hot[0] - base[0]) * k);
        const g = Math.round(base[1] + (hot[1] - base[1]) * k);
        const b = Math.round(base[2] + (hot[2] - base[2]) * k);
        // 물결은 진하기는 그대로 두고 색만 강조색 쪽으로 바꾼다(시안 E와 같다).
        const alpha = (alphaStep / (ALPHA_STEPS - 1)) * alphaScale;
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        ctx.fill(path);
      }
    };

    const frame = (now: number) => {
      raf = 0;
      if (disposed || !visible || document.hidden) return;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (!reduce) time += dt * TIME_RATE;
      if (rippling) {
        backlog = Math.min(backlog + dt, SIM_STEP * 4);
        while (rippling && backlog >= SIM_STEP) {
          backlog -= SIM_STEP;
          stepRipples();
        }
      }
      const introProgress = reduce
        ? INTRO_END
        : Math.min(INTRO_END, ((now - introStart) / 1000 / INTRO_SECONDS) * INTRO_END);
      const busy = rippling || introProgress < INTRO_END;
      if (busy || now - lastDraw >= IDLE_FRAME_MS || !lastDraw) {
        lastDraw = now;
        draw(introProgress);
      }
      if (!reduce || busy) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    function wake() {
      if (!raf && !disposed && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }

    const onPointerMove = (event: PointerEvent) => {
      if (reduce) return;
      bounds ??= host.getBoundingClientRect();
      const now = performance.now();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      const inside = x >= 0 && y >= 0 && x <= bounds.width && y <= bounds.height;
      if (inside) {
        const elapsed = pointer.inside ? Math.max(8, now - pointer.at) : 16;
        const travelled = pointer.inside ? Math.hypot(x - pointer.x, y - pointer.y) : 0;
        const strength =
          Math.min(1, 0.22 + (travelled / elapsed) * 1000 * 0.0006) * SPLASH_STRENGTH;
        const sigma = Math.max(0.5, ((SPLASH_RADIUS * ratio) / cell) * 0.5);
        const reach = Math.ceil(sigma * 2.5);
        const centerCol = (x * ratio) / cell - 0.5;
        const centerRow = (y * ratio) / cell - 0.5;
        for (
          let r = Math.max(0, Math.floor(centerRow - reach));
          r <= Math.min(rows - 1, Math.ceil(centerRow + reach));
          r++
        ) {
          const dy = r - centerRow;
          for (
            let c = Math.max(0, Math.floor(centerCol - reach));
            c <= Math.min(cols - 1, Math.ceil(centerCol + reach));
            c++
          ) {
            const dx = c - centerCol;
            const i = r * cols + c;
            heights[i] = Math.min(
              1.2,
              (heights[i] ?? 0) + strength * Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma)),
            );
          }
        }
        rippling = true;
        wake();
      }
      pointer.x = x;
      pointer.y = y;
      pointer.at = now;
      pointer.inside = inside;
    };

    const invalidateBounds = () => {
      bounds = null;
    };
    const onVisibility = () => {
      last = 0;
      wake();
    };
    const onMotionChange = () => {
      reduce = motionQuery.matches;
      introStart = reduce ? 0 : performance.now();
      lastDraw = 0;
      wake();
    };
    // 감소 모션에서는 프레임을 돌리지 않으므로, 테마가 바뀌면 다시 그려 색을 따라가게 한다.
    const themeObserver = new MutationObserver(() => {
      lastDraw = 0;
      wake();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    const intersection = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) {
        last = 0;
        wake();
      }
    });
    intersection.observe(host);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', invalidateBounds, { capture: true, passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    motionQuery.addEventListener('change', onMotionChange);
    resize();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', invalidateBounds, { capture: true });
      document.removeEventListener('visibilitychange', onVisibility);
      motionQuery.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden
      className={cn(
        // 테마마다 진하기와 물결 색이 다르다: 라이트는 흰 바탕에서 옅은 회색과 파란 물결, 다크는 조금 진한 회색과 흰 물결.
        'text-muted-foreground pointer-events-none overflow-hidden [--waves-hot:var(--primary)] [--waves-opacity:0.25] dark:[--waves-hot:var(--foreground)] dark:[--waves-opacity:0.48]',
        className,
      )}
    >
      <canvas ref={canvasRef} className="block size-full" />
    </div>
  );
}
