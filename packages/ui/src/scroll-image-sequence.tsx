'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { type CSSProperties, type ReactNode, useRef } from 'react';

import { cn } from './lib/cn';

gsap.registerPlugin(useGSAP, ScrollTrigger);
// 휴대폰에서 주소창이 접히고 펴질 때마다 높이가 수십 px 바뀐다. 그때마다 다시 계산하면 고정 구간 길이(화면 높이의 배수)가
// 바뀌어 같은 스크롤 위치에서 내용이 수백 px 튄다. 폭이 바뀌는 진짜 크기 변경만 다시 계산한다.
ScrollTrigger.config({ ignoreMobileResize: true });

export type ScrollImageSequenceProps = {
  /** 프레임 이미지 URL. 순서가 곧 재생 순서다. */
  frames: readonly string[];
  /** 좁은 화면(`smallQuery`)에서 쓸 프레임. 없으면 `frames`를 쓴다. 개수는 `frames`와 달라도 된다. */
  smallFrames?: readonly string[];
  /** `smallFrames`를 쓰는 미디어 쿼리. 기본 `(max-width: 47.999rem)` */
  smallQuery?: string;
  /** 화면에 그리는 이름(스크린 리더용). 캔버스 자체는 `aria-hidden`이다. */
  alt?: string;
  /**
   * `scroll`(기본): 패널을 고정하고 스크롤 진행도로 프레임을 넘긴다.
   * `play`: 고정하지 않고, 처음 화면에 들어올 때 `playSeconds` 동안 한 번 재생한다(히어로용).
   */
  mode?: 'scroll' | 'play';
  /** 고정 구간의 길이(화면 높이의 배수, `svh`). `scroll`에서만 쓴다. 고정은 CSS `sticky`라 이만큼 루트가 길어진다. */
  pinDistance?: number;
  /** 위에 붙은 요소(머리말 등)의 높이(px). 패널이 그 아래에 고정되고 높이도 그만큼 줄어든다. */
  pinOffset?: number;
  /** 고정 구간 중 프레임이 넘어가는 진행도 범위. 기본 `[0, 1]`. 앞뒤에 여유를 두면 글자가 들어오고 나갈 틈이 생긴다. */
  frameRange?: readonly [number, number];
  /** `play`의 재생 시간(초). 기본 2.4 */
  playSeconds?: number;
  /** 감소 모션에서 보일 진행도(0–1). 기본 0(첫 프레임). 마지막 장면에 글이 붙으면 1로 둔다. */
  restingProgress?: number;
  /** 이미지를 칸에 맞추는 방식. 기본 `contain` */
  fit?: 'contain' | 'cover';
  /**
   * 칸이 세로로 길 때(폭 < 높이) 맞춘 이미지를 이만큼 더 키운다. 가로로 긴 장면을 휴대폰에서 `contain`으로 그리면 주인공이 작아지는데,
   * 양옆 여백을 잘라 크게 보이게 한다. 기본 1
   */
  portraitZoom?: number;
  /** 확대의 세로 기준점(0 위 – 1 아래). 주인공이 이미지 아래쪽에 있으면 크게 둔다. 기본 0.5 */
  focusY?: number;
  /**
   * 오버레이 모양. `card`(기본): 아래쪽 반투명 카드에 `children`을 담는다. `none`: 패널 전체를 덮는 빈 층에 그대로 둔다
   * (배치와 배경은 소비자가 정한다). 오버레이는 `--sequence-progress`(0–1)를 읽어 스크롤에 맞춰 움직일 수 있다. 이 변수는 감소
   * 모션과 스크립트 실행 전에는 비어 있으므로 `var(--sequence-progress, …)`에 기본값을 줘서 그때 보일 모습을 정한다.
   */
  overlay?: 'card' | 'none';
  children?: ReactNode;
  className?: string;
  /** 캔버스에 붙일 클래스(예: 마우스 패럴렉스 층으로 움직일 때). */
  canvasClassName?: string;
};

const DEFAULT_SMALL_QUERY = '(max-width: 47.999rem)';

/** `play`가 프레임을 기다리는 최대 시간(초). 넘으면 재생하지 않고 마지막 장면을 보인다. */
const PLAY_WAIT_SECONDS = 3;
/** 이 거리(화면 높이의 배수) 안에 들어온 시퀀스는 나머지 프레임도 대기열에 넣는다. */
const NEAR_MARGIN = '300% 0px';
/** 동시에 받는 프레임 수. 적게 둬야 대기열의 순서가 실제 도착 순서가 된다(한꺼번에 요청하면 대역폭을 나눠 쓴다). */
const MAX_ACTIVE = 6;
/** 굵게 → 촘촘하게 받는 간격. 앞 간격의 프레임을 먼저 받아, 다 받기 전에도 스크롤하면 가까운 프레임이 늘 있다. */
const STRIDES = [16, 8, 4, 2] as const;

type FrameJob = {
  /** 받을 프레임. 단계(`pass`)가 낮은 것부터, 같은 단계면 앞 프레임부터 정렬돼 있다. */
  pending: { index: number; pass: number }[];
  /** 화면에서 떨어진 거리(px). 보이면 0, 이미 지나간 시퀀스는 한 화면만큼 더 멀게 본다. */
  distance: () => number;
  start: (index: number, done: () => void) => void;
};

// 페이지의 모든 시퀀스가 함께 쓰는 받기 대기열. 시퀀스마다 따로 한꺼번에 요청하면 첫 장면과 바로 아래 장면이 대역폭을
// 나눠 써서, 느린 회선에서 첫 장면이 재생 시간 안에 오지 못하고 아래 장면도 비어 있었다(인트로 측정, 2026-12-05).
// 고를 때마다 (단계, 화면과의 거리)가 가장 작은 프레임을 고른다. 굵은 단계가 먼저라 모든 장면이 고르게 채워지고, 같은
// 단계면 지금 보이는 장면이 먼저다.
const frameJobs = new Set<FrameJob>();
let activeFrames = 0;

function pumpFrames() {
  while (activeFrames < MAX_ACTIVE) {
    let best: FrameJob | null = null;
    let bestPass = Infinity;
    let bestDistance = Infinity;
    for (const job of frameJobs) {
      const next = job.pending[0];
      if (!next) continue;
      if (next.pass > bestPass) continue;
      const distance = job.distance();
      if (next.pass < bestPass || distance < bestDistance) {
        best = job;
        bestPass = next.pass;
        bestDistance = distance;
      }
    }
    const item = best?.pending.shift();
    if (!best || !item) return;
    activeFrames += 1;
    best.start(item.index, () => {
      activeFrames -= 1;
      pumpFrames();
    });
  }
}

/** 프레임의 받기 단계. 처음·끝·쉬는 프레임과 16장마다 하나가 0, 그다음 8·4·2장 간격, 나머지가 4다. */
function framePass(index: number, count: number, resting: number) {
  if (index === 0 || index === count - 1 || index === resting) return 0;
  const pass = STRIDES.findIndex((stride) => index % stride === 0);
  return pass === -1 ? STRIDES.length : pass;
}

/**
 * 스크롤(또는 한 번 재생)에 맞춰 이미지 프레임을 캔버스에 그린다. 진행도는 루트의 CSS 변수 `--sequence-progress`로도 내보내므로
 * 오버레이 글자를 `calc()`로 스크롤에 묶을 수 있다(상태를 프레임마다 바꾸지 않는다). 프레임은 페이지의 모든 시퀀스가 함께 쓰는
 * 대기열로 받는다: 처음에는 처음·끝·쉬는 프레임과 16장마다 하나만, 화면 3개 거리 안에 오면 나머지를 굵게 → 촘촘하게 받는다.
 * `play`는 프레임이 다 오면 재생한다. 감소 모션에서는 고정·재생 없이 `restingProgress`의 한 장면만 보인다.
 */
export function ScrollImageSequence({
  frames,
  smallFrames,
  smallQuery = DEFAULT_SMALL_QUERY,
  alt,
  mode = 'scroll',
  pinDistance = 2.4,
  pinOffset = 0,
  frameRange = [0, 1],
  playSeconds = 2.4,
  restingProgress = 0,
  fit = 'contain',
  portraitZoom = 1,
  focusY = 0.5,
  overlay = 'card',
  children,
  className,
  canvasClassName,
}: ScrollImageSequenceProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const framesKey = frames.join('\0');
  const smallKey = smallFrames?.join('\0') ?? '';
  const [rangeStart, rangeEnd] = frameRange;

  useGSAP(
    () => {
      const root = rootRef.current;
      const canvas = canvasRef.current;
      if (!root || !canvas || frames.length === 0) {
        return;
      }

      const small = smallFrames && smallFrames.length > 0 ? window.matchMedia(smallQuery) : null;
      const sources = small?.matches && smallFrames ? smallFrames : frames;
      const images: HTMLImageElement[] = sources.map(() => new Image());
      const count = images.length;
      const restingIndex = Math.round(frameProgress(restingProgress) * (count - 1));
      let loadedCount = 0;
      let queuedAll = false;
      let onAllLoaded: (() => void) | null = null;

      let lastIndex = -1;
      let progress = 0;

      const job: FrameJob = {
        pending: [],
        distance: () => {
          const rect = root.getBoundingClientRect();
          const viewport = window.innerHeight;
          if (rect.bottom < 0) return viewport - rect.bottom;
          return Math.max(0, rect.top - viewport);
        },
        start: (index, done) => {
          const image = images[index];
          const src = sources[index];
          if (!image || !src || image.src) {
            done();
            return;
          }
          image.decoding = 'async';
          const finish = (event: Event) => {
            image.removeEventListener('load', finish);
            image.removeEventListener('error', finish);
            done();
            if (event.type !== 'load') return;
            loadedCount += 1;
            // 지금 보여야 할 프레임이 막 도착했으면 다시 그린다.
            lastIndex = -1;
            draw(progress);
            if (loadedCount === count) onAllLoaded?.();
          };
          image.addEventListener('load', finish);
          image.addEventListener('error', finish);
          image.src = src;
        },
      };

      /** 프레임을 대기열에 넣는다. `play`는 앞 프레임부터 차례로, `scroll`은 굵게 → 촘촘하게. */
      const enqueue = (indexes: number[]) => {
        const queued = new Set(job.pending.map((item) => item.index));
        for (const index of indexes) {
          if (queued.has(index) || images[index]?.src) continue;
          // `play`(첫 화면)는 모든 프레임이 단계 0이라 다른 시퀀스보다 먼저 온다.
          const pass = mode === 'play' ? 0 : framePass(index, count, restingIndex);
          job.pending.push({ index, pass });
        }
        job.pending.sort((a, b) => a.pass - b.pass || a.index - b.index);
        pumpFrames();
      };

      const enqueueAll = () => {
        if (queuedAll) return;
        queuedAll = true;
        enqueue(images.map((_, index) => index));
      };

      function resize() {
        const node = canvasRef.current;
        if (!node) {
          return;
        }

        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const rect = node.getBoundingClientRect();
        node.width = Math.max(1, Math.round(rect.width * dpr));
        node.height = Math.max(1, Math.round(rect.height * dpr));
        lastIndex = -1;
      }

      /** 고정 진행도 → 프레임 진행도(`frameRange` 밖은 처음·끝 프레임에 머문다) */
      function frameProgress(value: number) {
        const span = Math.max(0.0001, rangeEnd - rangeStart);
        return Math.min(1, Math.max(0, (value - rangeStart) / span));
      }

      function draw(nextProgress: number) {
        const node = canvasRef.current;
        const ctx = node?.getContext('2d');
        if (!node || !ctx) {
          return;
        }

        const index = Math.round(frameProgress(nextProgress) * (images.length - 1));
        // 아직 도착하지 않은 프레임이면 가장 가까운 도착한 프레임을 그린다.
        let image: HTMLImageElement | null = null;
        for (let offset = 0; offset < images.length; offset += 1) {
          const before = images[index - offset];
          const after = images[index + offset];
          if (before?.complete && before.naturalWidth > 0) {
            image = before;
            break;
          }
          if (after?.complete && after.naturalWidth > 0) {
            image = after;
            break;
          }
        }

        if (!image || (index === lastIndex && node.width > 1)) {
          return;
        }

        lastIndex = index;
        const { width, height } = node;
        ctx.clearRect(0, 0, width, height);
        const pick = fit === 'cover' ? Math.max : Math.min;
        const zoom = width < height ? portraitZoom : 1;
        const scale = pick(width / image.naturalWidth, height / image.naturalHeight) * zoom;
        const drawWidth = image.naturalWidth * scale;
        const drawHeight = image.naturalHeight * scale;
        // 확대한 만큼은 `focusY` 높이를 칸의 같은 높이에 두고 키운다(주인공이 칸 밖으로 밀려나지 않게).
        const baseHeight = drawHeight / zoom;
        const top = (height - baseHeight) / 2 + focusY * baseHeight - focusY * drawHeight;
        ctx.drawImage(image, (width - drawWidth) / 2, top, drawWidth, drawHeight);
      }

      function setProgress(value: number, expose = true) {
        progress = value;
        if (expose) root?.style.setProperty('--sequence-progress', value.toFixed(4));
        else root?.style.removeProperty('--sequence-progress');
        draw(value);
      }

      function paint() {
        resize();
        draw(progress);
      }

      // 처음에는 받기 단계 0(처음·끝·쉬는 프레임과 16장마다 하나)만, 나머지는 패널이 화면 3개 거리 안에 오면 대기열에 넣는다.
      // 감소 모션은 쉬는 프레임 한 장만 보이므로 나머지를 받지 않는다.
      frameJobs.add(job);
      enqueue(
        images
          .map((_, index) => index)
          .filter((index) => framePass(index, count, restingIndex) === 0),
      );
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      const near = new IntersectionObserver(
        (entries) => {
          if (reduced.matches || !entries.some((entry) => entry.isIntersecting)) return;
          enqueueAll();
          near.disconnect();
        },
        { rootMargin: NEAR_MARGIN },
      );
      near.observe(root);

      paint();

      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        setProgress(0);
        if (mode === 'play') {
          const state = { value: 0 };
          const tween = gsap.to(state, {
            value: 1,
            duration: playSeconds,
            ease: 'power2.out',
            paused: true,
            onUpdate: () => setProgress(state.value),
          });
          // `ScrollTrigger.create`가 이미 지난 시작점이면 만들면서 바로 `onEnter`를 부르므로 먼저 만든다.
          const wait = gsap
            .delayedCall(PLAY_WAIT_SECONDS, () => {
              onAllLoaded = null;
              // 재생하지 않으니 남은 프레임은 필요 없다. 대기열에서 빼서 아래 장면이 대역폭을 쓰게 한다(느린 4G에서
              // 남은 첫 장면 프레임을 계속 받느라 바로 아래 장면이 고정될 때까지 비어 있었다).
              job.pending = [];
              setProgress(1);
              pumpFrames();
            })
            .pause();
          const trigger = ScrollTrigger.create({
            trigger: root,
            start: 'top 80%',
            once: true,
            onEnter: () => {
              enqueueAll();
              // 프레임이 다 오기 전에 재생하면 빈 프레임을 건너뛰며 끊겨 보인다. 다 오면 재생하고, `PLAY_WAIT_SECONDS`가
              // 지나도 다 오지 않으면 재생하지 않고 마지막 장면(쉬는 프레임은 먼저 받는다)을 보인다.
              if (loadedCount === count) {
                tween.play();
                return;
              }
              onAllLoaded = () => {
                onAllLoaded = null;
                wait.kill();
                tween.play();
              };
              wait.restart(true);
            },
          });
          return () => {
            onAllLoaded = null;
            wait.kill();
            trigger.kill();
            tween.kill();
          };
        }

        // 고정은 CSS `position: sticky`가 맡고(아래 마크업), 여기서는 진행도만 읽는다. GSAP의 `pin`은 스크롤 이벤트에서
        // 요소를 `fixed`로 바꾸므로, 실제 휠·트랙패드 스크롤에서는 한 프레임 늦게 걸리고 풀리며 장면 경계마다 튀었다. sticky는
        // 브라우저가 스크롤과 같은 프레임에 처리한다(Apple·Polestar 제품 페이지도 sticky다).
        const panel = root.firstElementChild as HTMLElement | null;
        const trigger = ScrollTrigger.create({
          trigger: root,
          start: `top top+=${pinOffset}`,
          end: () => `+=${Math.max(1, root.offsetHeight - (panel?.offsetHeight ?? 0))}`,
          scrub: 0.4,
          invalidateOnRefresh: true,
          onUpdate: (self) => setProgress(self.progress),
          onRefresh: (self) => {
            setProgress(self.progress);
            paint();
          },
        });

        return () => {
          trigger.kill();
        };
      });

      media.add('(prefers-reduced-motion: reduce)', () => {
        // 감소 모션: 한 장면만 보이고, 오버레이는 진행도 변수 없이(기본값으로) 완성된 모습이다.
        setProgress(restingProgress, false);
      });

      // 캔버스 크기만 다시 맞춘다. 고정 구간은 ScrollTrigger가 크기 변경 때 스스로 다시 계산한다(위 `ignoreMobileResize`).
      const onResize = () => {
        paint();
      };
      window.addEventListener('resize', onResize);

      return () => {
        window.removeEventListener('resize', onResize);
        near.disconnect();
        frameJobs.delete(job);
        job.pending = [];
        media.revert();
      };
    },
    {
      scope: rootRef,
      dependencies: [
        framesKey,
        smallKey,
        smallQuery,
        mode,
        pinDistance,
        pinOffset,
        rangeStart,
        rangeEnd,
        playSeconds,
        restingProgress,
        fit,
        portraitZoom,
        focusY,
      ],
      revertOnUpdate: true,
    },
  );

  if (frames.length === 0) {
    return null;
  }

  const scroll = mode === 'scroll';
  return (
    <div
      ref={rootRef}
      className={cn(
        'bg-background relative',
        // 스크롤 길이: 패널 높이 + 고정 구간. 감소 모션에서는 패널 하나만큼이라 sticky가 걸리지 않는다.
        scroll && 'motion-safe:h-[calc(100svh-var(--pin-offset)+var(--pin-distance)*100svh)]',
        className,
      )}
      style={
        scroll
          ? ({ '--pin-offset': `${pinOffset}px`, '--pin-distance': pinDistance } as CSSProperties)
          : undefined
      }
    >
      <div
        className={cn(
          'relative w-full overflow-hidden',
          scroll && 'motion-safe:sticky motion-safe:top-(--pin-offset)',
        )}
        style={{ height: scroll ? `calc(100svh - ${pinOffset}px)` : '100svh' }}
      >
        <canvas
          ref={canvasRef}
          aria-hidden
          className={cn('absolute inset-0 size-full', canvasClassName)}
        />
        {alt ? <p className="sr-only">{alt}</p> : null}
        {children && overlay === 'card' ? (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-end p-6 pb-12 sm:p-10">
            <div className="bg-background/80 max-w-xl rounded-lg p-5">{children}</div>
          </div>
        ) : null}
        {children && overlay === 'none' ? (
          <div className="absolute inset-0 z-10">{children}</div>
        ) : null}
      </div>
    </div>
  );
}
