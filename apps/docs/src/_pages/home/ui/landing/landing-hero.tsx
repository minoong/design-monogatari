'use client';

import { Button } from '@repo/ui/button';
import { Parallax, ParallaxLayer } from '@repo/ui/parallax';
import Link from 'next/link';
import type { CSSProperties } from 'react';

import { Accent } from './landing-section';
import { SuvWebgl } from './suv-webgl';

/** 스크롤 속도를 겹마다 다르게 주는 값. 양수는 천천히(뒤로), 음수는 빠르게(앞으로) 움직인다. */
function shift(px: number): CSSProperties {
  return { '--lp-shift': `${px}px` } as CSSProperties;
}

function Callout({
  className,
  label,
  leader,
  below = false,
}: {
  className: string;
  label: string;
  /** 표지선 길이(컨테이너 높이 대비 %) */
  leader: number;
  /** 점을 위에 두고 이름표를 아래에 단다(차체 아래쪽을 가리킬 때) */
  below?: boolean;
}) {
  return (
    <li
      className={`absolute m-0 flex -translate-x-1/2 items-center ${below ? 'flex-col-reverse' : 'flex-col'} ${className}`}
    >
      <span className="border-border bg-background/80 text-foreground rounded-full border px-3 py-1 font-mono text-xs whitespace-nowrap backdrop-blur-sm">
        {label}
      </span>
      <span
        aria-hidden
        className="border-foreground/40 block w-0 border-l border-dotted"
        style={{ height: `${leader}cqh` }}
      />
      <span aria-hidden className="bg-primary block size-2 rounded-full" />
    </li>
  );
}

/**
 * 랜딩 히어로. 점으로 그린 가상의 SUV와, 겹마다 속도가 다른 스크롤 패럴렉스.
 * 겹은 뒤에서 앞으로: 점 바탕(+60px) → SUV(+34px) → 바닥 점선(+12px) → 설명 표지(−46px).
 */
export function LandingHero() {
  return (
    // 마우스 위치에 따라 겹이 다른 거리로 커서를 따른다(사용자 요청, Aceternity Parallax Hero를 잰 값). 스크롤 패럴렉스(`lp-drift`,
    // CSS `translate`)와는 다른 속성(`transform`)이라 둘이 더해진다. 점 바탕 ±6~10px, SUV·바닥·이름표 ±18px, 제목 ±6px.
    // 설명과 버튼은 고정. 터치·감소 모션에서는 움직이지 않는다.
    <Parallax asChild>
      <section
        aria-labelledby="landing-hero-title"
        className="relative isolate scroll-mt-20 overflow-clip"
        id="hero"
      >
        <ParallaxLayer asChild depth={12}>
          <div
            aria-hidden
            className="lp-drift text-foreground/15 pointer-events-none absolute inset-x-0 top-0 -z-10 h-[130%] bg-[radial-gradient(circle_closest-side,currentColor_55%,transparent_60%)] mask-[radial-gradient(75%_55%_at_50%_35%,black,transparent)] bg-size-[18px_18px]"
            style={shift(60)}
          />
        </ParallaxLayer>
        <ParallaxLayer asChild depth={20}>
          <div
            aria-hidden
            className="lp-drift text-primary/40 dark:text-primary-on-dark/40 pointer-events-none absolute top-[6%] right-[5%] -z-10 hidden size-72 rounded-full bg-[radial-gradient(circle_closest-side,currentColor_55%,transparent_60%)] mask-[radial-gradient(circle,black_62%,transparent_70%)] bg-size-[14px_14px] md:block lg:size-96"
            style={shift(96)}
          />
        </ParallaxLayer>
        <ParallaxLayer asChild depth={12}>
          <div
            aria-hidden
            className="lp-drift text-foreground/30 pointer-events-none absolute top-[58%] left-[3%] -z-10 hidden size-28 bg-[radial-gradient(circle_closest-side,currentColor_50%,transparent_60%)] mask-[radial-gradient(closest-side,black,transparent)] bg-size-[10px_10px] md:block"
            style={shift(-30)}
          />
        </ParallaxLayer>
        <ParallaxLayer asChild depth={16}>
          <div
            aria-hidden
            className="lp-drift text-foreground/30 pointer-events-none absolute right-[22%] bottom-[14%] -z-10 hidden size-20 bg-[radial-gradient(circle_closest-side,currentColor_50%,transparent_60%)] mask-[radial-gradient(closest-side,black,transparent)] bg-size-[8px_8px] md:block"
            style={shift(28)}
          />
        </ParallaxLayer>

        <div className="mx-auto w-full max-w-6xl px-4 pt-14 md:px-6 md:pt-24">
          <div className="flex max-w-3xl flex-col items-start gap-6 break-keep">
            <ParallaxLayer asChild depth={12}>
              <h1
                className="m-0 text-4xl font-medium tracking-tight text-balance md:text-6xl"
                id="landing-hero-title"
              >
                차분한 화면, <Accent>정확한</Accent> 견적.
              </h1>
            </ParallaxLayer>
            <p className="text-muted-foreground m-0 text-base leading-7 text-pretty md:text-lg">
              가상의 SUV 한 대를 점으로 그렸습니다. 스크롤하면 겹마다 다른 속도로 움직이고, 아래로
              내려갈수록 구역마다 다른 장면이 이어집니다.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild radius="pill" variant="primary">
                <Link href="/docs">시작하기</Link>
              </Button>
              <Button asChild radius="pill" variant="secondary">
                <Link href="/docs/components/button">컴포넌트 보기</Link>
              </Button>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-20 w-full max-w-6xl px-4 md:px-6">
          <div className="relative mx-auto max-w-5xl" data-lp-stage>
            <ParallaxLayer asChild depth={36}>
              <div className="lp-drift" style={shift(34)}>
                <div aria-label="점으로 그린 가상의 SUV 옆모습" className="relative" role="img">
                  <SuvWebgl />
                </div>
              </div>
            </ParallaxLayer>

            <ParallaxLayer asChild depth={36}>
              <div
                aria-hidden
                className="lp-drift text-foreground/40 pointer-events-none absolute inset-x-0 bottom-[2%] h-2 bg-[radial-gradient(circle_closest-side,currentColor_50%,transparent_60%)] mask-[linear-gradient(to_right,transparent,black_15%,black_85%,transparent)] bg-size-[12px_8px]"
                style={shift(12)}
              />
            </ParallaxLayer>

            {/* 이름표는 차의 부위를 가리키므로 차와 같은 깊이로 움직인다(56이면 끝에서 바퀴 점이 바퀴에서 10px 벗어났다). */}
            <ParallaxLayer asChild depth={36}>
              <ul
                aria-label="차량 주요 사양"
                className="lp-drift @container-size pointer-events-none absolute inset-0 m-0 hidden list-none p-0 lg:block"
                style={shift(-46)}
              >
                <Callout
                  className="top-[-16%] left-[42%]"
                  label="파노라마 글라스 루프"
                  leader={35}
                />
                <Callout
                  below
                  className="top-[75%] left-[75%]"
                  label="20인치 알로이 휠"
                  leader={22}
                />
                <Callout
                  className="top-[8%] left-[90%]"
                  label="어댑티브 LED 헤드라이트"
                  leader={40}
                />
              </ul>
            </ParallaxLayer>
          </div>
        </div>
      </section>
    </Parallax>
  );
}
