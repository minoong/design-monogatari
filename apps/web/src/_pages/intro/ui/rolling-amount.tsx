'use client';

import { AnimatedAmount } from '@repo/ui/animated-amount';
import { cn } from '@repo/ui/cn';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia(REDUCED_MOTION);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

/**
 * 첫 화면에서 ₩0부터 자릿수가 늘어나며 굴러 오르는 금액(히어로 시작가, 헤더 총액). `delayMs` 뒤에 `AnimatedAmount`가 목표 금액까지
 * 구르고, 그 뒤 금액이 바뀌면(사양 변경) 바뀐 금액으로 구른다.
 *
 * 숫자 상자의 레이아웃 폭은 한 번에 최종 폭이 되므로(숫자만 안에서 구른다), 감싼 칸이 그 폭을 0.6초에 걸쳐 따라가게 해 옆의 알약·버튼이
 * 튀지 않고 부드럽게 움직인다(한 프레임에 72px이 넓어지고 버튼이 36px 튀었다). 칸을 최종 폭으로 고정하면 ₩0 옆에 빈칸이 생겼다.
 * 좌우는 `clip-path`로만 자른다: `overflow-hidden`이면 칸의 기준선이 맨 아래로 바뀌어 옆 글자와 높이가 어긋났다.
 * 숫자는 장식이라 `aria-hidden`이다. 실제 금액은 쓰는 쪽이 따로 읽혀 준다. 감소 모션이면 바로 목표 금액이다.
 */
export function RollingAmount({
  value,
  delayMs,
  className,
}: {
  value: number;
  delayMs: number;
  className?: string;
}) {
  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
  const [rolled, setRolled] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);

  // 숫자 상자 폭이 바뀌면 칸의 폭을 새 값으로 적는다. 칸에는 폭 전환이 걸려 있어 이전 폭에서 이어진다.
  useEffect(() => {
    const outer = box.current;
    const content = inner.current;
    if (!outer || !content) return;
    const observer = new ResizeObserver(() => {
      outer.style.width = `${content.offsetWidth}px`;
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setRolled(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  return (
    <span
      ref={box}
      aria-hidden
      className={cn(
        'inline-block align-baseline whitespace-nowrap transition-[width] duration-600 ease-out [clip-path:inset(-50%_0)] motion-reduce:transition-none',
        className,
      )}
    >
      <span ref={inner} className="inline-block">
        <AnimatedAmount
          value={reduced || rolled ? value : 0}
          animate={!reduced}
          prefix="₩"
          // 폭은 감싼 칸이 맡으므로 숫자 상자는 최종 폭을 미리 잡지 않는다.
          reserveWidth={false}
        />
      </span>
    </span>
  );
}
