// 직접 그린 아이콘이다(lucide-animated 원본 없음). 견적 앱 로고 마크에 쓴다. 다른 아이콘과 같은 IconFrame + useAnimatedIcon 구조를 따른다.
'use client';

import { motion, useReducedMotion, type Variants } from 'motion/react';
import { forwardRef, type HTMLAttributes, useEffect, useImperativeHandle, useState } from 'react';

import { IconFrame } from './icon-frame';
import { useAnimatedIcon } from './use-animated-icon';

export type CarSideIconHandle = {
  startAnimation: () => void;
  stopAnimation: () => void;
};

type CarSideIconProps = {
  isHovered?: boolean;
  size?: number;
  /** 처음 나타날 때 빈 상태에서 한 번 그려진다. 감소 모션이면 처음부터 완성된 모양이다. */
  drawOnMount?: boolean;
} & HTMLAttributes<HTMLSpanElement>;

// 차체 옆선을 한 붓으로 그린 뒤 바퀴 두 개가 0.18초 늦게 그려진다. pathLength 0에서도 둥근 끝이 점으로 남아서 투명도를 함께 올린다.
const DRAW_VARIANTS: Variants = {
  normal: { pathLength: 1, opacity: 1, transition: { duration: 0 } },
  hidden: { pathLength: 0, opacity: 0, transition: { duration: 0 } },
  animate: (index: number) => ({
    pathLength: [0, 1],
    opacity: [0, 1],
    transition: {
      duration: 0.8,
      ease: [0.22, 1, 0.36, 1],
      delay: index * 0.18,
      opacity: { duration: 0.05, delay: index * 0.18 },
    },
  }),
};

export const CarSideIcon = forwardRef<CarSideIconHandle, CarSideIconProps>(function CarSideIcon(
  { onMouseEnter, onMouseLeave, className, isHovered, size = 24, drawOnMount = false, ...props },
  ref,
) {
  // 처음 그리기를 시작하기 전에는 부모의 `isHovered`를 훅에 넘기지 않는다. 넘기면 훅이 마운트 때 `normal`(완성 모양)을
  // 먼저 적용해 그리기 직전에 차가 한 프레임 보였다. 그리기를 시작한 뒤에 넘기면 훅은 그리기가 끝난 뒤에 `normal`로 둔다.
  const [mountDrawStarted, setMountDrawStarted] = useState(!drawOnMount);
  const { controls, handleMouseEnter, handleMouseLeave, play, stop } = useAnimatedIcon(
    mountDrawStarted ? isHovered : undefined,
    onMouseEnter,
    onMouseLeave,
  );
  const reducedMotion = useReducedMotion();

  useImperativeHandle(ref, () => ({
    startAnimation: play,
    stopAnimation: stop,
  }));

  // 처음 한 번만 그린다. 감소 모션이면 숨겨 둔 모양을 곧바로 보인다.
  useEffect(() => {
    if (!drawOnMount) return;
    if (reducedMotion) void controls.start('normal');
    else play();
    setMountDrawStarted(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 마운트 때 한 번만 재생한다
  }, []);

  const initial = drawOnMount ? 'hidden' : 'normal';

  return (
    <IconFrame
      className={className}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      {...props}
    >
      <svg
        focusable="false"
        fill="none"
        height={size}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.9"
        viewBox="0 0 32 32"
        width={size}
        xmlns="http://www.w3.org/2000/svg"
      >
        <motion.path
          animate={controls}
          custom={0}
          d="M6.9 21.5H4.6c-.5 0-.8-.4-.8-.8v-3.3c0-.9.6-1.6 1.5-1.8l3.4-.8 3.1-3.7c.4-.5 1-.8 1.7-.8h7.4c.7 0 1.3.3 1.7.8l2.7 3.5 2 .5c.9.2 1.5 1 1.5 1.9v2.7c0 .5-.4.8-.8.8h-2.1M12.4 21.5h7.3"
          initial={initial}
          variants={DRAW_VARIANTS}
        />
        <motion.circle
          animate={controls}
          custom={1}
          cx="9.6"
          cy="21.5"
          initial={initial}
          r="2.6"
          variants={DRAW_VARIANTS}
        />
        <motion.circle
          animate={controls}
          custom={1}
          cx="22.6"
          cy="21.5"
          initial={initial}
          r="2.6"
          variants={DRAW_VARIANTS}
        />
      </svg>
    </IconFrame>
  );
});
