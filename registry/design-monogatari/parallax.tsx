'use client';

import { Slot } from '@radix-ui/react-slot';
import { useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import {
  type ComponentProps,
  type CSSProperties,
  type PointerEvent,
  useEffect,
  useRef,
} from 'react';

import { cn } from '@/lib/utils';
import { SPRING } from '@/lib/motion';

export type ParallaxProps = ComponentProps<'div'> & {
  /** 자식 요소(예: `section`)로 렌더한다. */
  asChild?: boolean;
  /** 커서에 반응하지 않는다(층은 제자리). */
  disabled?: boolean;
};

/**
 * 마우스 위치에 따라 안의 층(`ParallaxLayer`)이 서로 다른 거리만큼 커서를 따라 움직이는 영역입니다. 영역 가운데에서 커서가 떨어진
 * 비율(-0.5–0.5)을 스프링으로 부드럽게 따라가 CSS 변수 `--parallax-x`, `--parallax-y`로 적고, 층은 그 값에 자기 깊이를 곱해
 * `transform`으로 움직입니다. 계산은 영역 한 곳에서만 하므로 층이 많아도 가볍고, 층의 `translate`(스크롤 연출 등)와 겹치지 않습니다.
 *
 * 마우스(와 펜)가 영역 안에 있을 때만 반응하고, 나가면 같은 스프링으로 가운데로 돌아옵니다. 터치와 감소 모션에서는 움직이지 않습니다
 * (감소 모션은 층의 CSS로도 끄므로 보는 도중 설정을 바꿔도 바로 멈춘다).
 */
export function Parallax({
  asChild = false,
  disabled = false,
  className,
  ref: forwardedRef,
  onPointerMove,
  onPointerLeave,
  ...props
}: ParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const off = disabled || Boolean(reduceMotion);
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  // Aceternity UI의 Parallax Hero Images를 브라우저로 잰 따라오기에 맞춘 스프링(코드는 가져오지 않았다).
  const x = useSpring(targetX, SPRING.follow);
  const y = useSpring(targetY, SPRING.follow);

  // 스프링 값을 영역의 CSS 변수로 적는다. 층은 CSS만으로 따라온다.
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const write = () => {
      node.style.setProperty('--parallax-x', x.get().toFixed(4));
      node.style.setProperty('--parallax-y', y.get().toFixed(4));
    };
    write();
    const stopX = x.on('change', write);
    const stopY = y.on('change', write);
    return () => {
      stopX();
      stopY();
    };
  }, [x, y]);

  // 꺼지면 가운데로 돌아간다.
  useEffect(() => {
    if (!off) return;
    targetX.set(0);
    targetY.set(0);
  }, [off, targetX, targetY]);

  const Component = asChild ? Slot : 'div';

  return (
    <Component
      {...props}
      ref={(node: HTMLDivElement | null) => {
        ref.current = node;
        // 쓰는 쪽이 넘긴 ref도 함께 채운다.
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      }}
      className={cn(className)}
      onPointerMove={(event: PointerEvent<HTMLDivElement>) => {
        onPointerMove?.(event);
        if (off || event.pointerType === 'touch') return;
        const rect = event.currentTarget.getBoundingClientRect();
        targetX.set((event.clientX - rect.left) / rect.width - 0.5);
        targetY.set((event.clientY - rect.top) / rect.height - 0.5);
      }}
      onPointerLeave={(event: PointerEvent<HTMLDivElement>) => {
        onPointerLeave?.(event);
        targetX.set(0);
        targetY.set(0);
      }}
    />
  );
}

/**
 * 층의 이동 클래스. `ParallaxLayer`로 감쌀 수 없고 클래스만 받는 안쪽 요소(예: `ScrollImageSequence`의 `canvasClassName`,
 * 다른 컴포넌트의 `className`)에 이 클래스와 깊이 `[--parallax-depth:40]`을 함께 준다.
 */
// 감소 모션은 CSS로도 끈다: Motion의 `useReducedMotion`은 처음 한 번만 읽어서, 보는 도중 설정을 켜면 계속 움직였다.
// `will-change`는 두지 않는다(움직이지 않는 터치·감소 모션에서도 큰 층이 GPU 메모리를 잡았다. 움직이는 동안에는 브라우저가 알아서 층을 만든다).
export const parallaxLayerClass =
  'transform-[translate3d(calc(var(--parallax-x,0)*var(--parallax-depth)*1px),calc(var(--parallax-y,0)*var(--parallax-depth)*1px),0)] motion-reduce:transform-none';

export type ParallaxLayerProps = ComponentProps<'div'> & {
  /**
   * 커서를 따라 움직이는 거리(px). 커서가 영역 끝에 있을 때 이 값의 절반만큼 움직인다(가운데 기준 ±절반). 클수록 앞에 있는 것처럼
   * 보인다. 0이면 움직이지 않는다.
   */
  depth: number;
  /** 자식 요소로 렌더한다(이미 배치된 요소를 감싸지 않고 층으로 만든다). */
  asChild?: boolean;
};

/**
 * `Parallax` 안의 층. 영역의 `--parallax-x/y`에 `depth`를 곱해 CSS `transform`으로 움직인다(Motion을 층에 걸지 않으므로 캔버스나
 * 스크롤 연출 요소에도 쓸 수 있다). 누르는 대상(버튼)은 층에 넣지 마십시오.
 */
export function ParallaxLayer({
  depth,
  asChild = false,
  className,
  style,
  ...props
}: ParallaxLayerProps) {
  const Component = asChild ? Slot : 'div';
  return (
    <Component
      {...props}
      className={cn(parallaxLayerClass, className)}
      style={{ ...style, '--parallax-depth': depth } as CSSProperties}
    />
  );
}
