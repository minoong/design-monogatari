'use client';

import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { animate, type AnimationPlaybackControls, motion, useReducedMotion } from 'motion/react';
import {
  type ButtonHTMLAttributes,
  Children,
  cloneElement,
  type CSSProperties,
  type FocusEvent,
  forwardRef,
  Fragment,
  isValidElement,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { cn } from '@/lib/utils';
import { SPRING } from '@/lib/motion';

export const buttonVariants = cva(
  'focus-visible:ring-ring relative box-border cursor-pointer appearance-none items-center justify-center border border-transparent font-sans text-base leading-5 font-medium whitespace-nowrap outline-hidden select-none focus-visible:ring-2 disabled:pointer-events-none aria-disabled:cursor-not-allowed **:data-icon:inline-flex **:data-icon:shrink-0 **:data-icon:items-center **:data-icon:justify-center forced-colors:aria-disabled:border-dashed forced-colors:aria-disabled:border-[GrayText] forced-colors:aria-disabled:text-[GrayText] [&_svg]:pointer-events-none [&_svg]:block [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary:
          'bg-primary text-primary-foreground hover:not-aria-disabled:bg-primary-hover focus-visible:ring-offset-background disabled:bg-muted disabled:text-muted-foreground aria-disabled:bg-muted aria-disabled:text-muted-foreground focus-visible:ring-offset-2',
        // 토글로 쓰면(`aria-pressed`) 켜진 상태를 선택 행과 같은 프라이머리 테두리와 링으로 보인다. 켜진 채로 키보드 포커스가 오면
        // 포커스 링(2px)에 배경색 간격(2px)을 두어 켜짐 링(1px)과 한눈에 구분되게 한다(다크에서 둘 다 파랑이라 두께만으로는 구분이 약했다).
        secondary:
          'border-border text-foreground hover:not-aria-disabled:bg-secondary-hover disabled:bg-muted disabled:text-muted-foreground aria-disabled:bg-muted aria-disabled:text-muted-foreground aria-pressed:border-primary aria-pressed:ring-primary aria-pressed:focus-visible:ring-ring aria-pressed:focus-visible:ring-offset-background bg-transparent aria-pressed:ring-1 aria-pressed:focus-visible:ring-2 aria-pressed:focus-visible:ring-offset-2',
        clear:
          'text-foreground hover:not-aria-disabled:bg-secondary-hover disabled:text-muted-foreground aria-disabled:text-muted-foreground bg-transparent',
      },
      size: {
        small:
          'h-8 gap-1.5 px-3 text-sm leading-4 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5 [&_svg:not([class*="size-"])]:size-4',
        medium:
          'h-10 gap-1.5 px-4 text-sm leading-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3 [&_svg:not([class*="size-"])]:size-4',
        large:
          'h-12 gap-2 px-5 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4 [&_svg:not([class*="size-"])]:size-5',
        xlarge:
          'h-14 gap-2 px-6 has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5 [&_svg:not([class*="size-"])]:size-6',
      },
      display: {
        inline: 'inline-flex',
        block: 'flex w-full',
        full: 'flex w-full grow',
      },
      radius: {
        md: 'rounded-md',
        lg: 'rounded-lg',
        pill: 'rounded-pill',
      },
      icon: {
        false: '',
        true: 'shrink-0 p-0',
      },
    },
    compoundVariants: [
      { size: 'small', icon: true, class: 'size-8' },
      { size: 'medium', icon: true, class: 'size-10' },
      { size: 'large', icon: true, class: 'size-12' },
      { size: 'xlarge', icon: true, class: 'size-14' },
    ],
    defaultVariants: {
      variant: 'secondary',
      size: 'large',
      display: 'inline',
      radius: 'lg',
      icon: false,
    },
  },
);

/** 아이콘이 재생될 동안 올려 둔 상태를 유지하는 시간(ms): 터치로 누른 뒤, `iconMotion="mount"`로 나타난 뒤. 가장 긴 아이콘 동작보다 길다. */
const TOUCH_HOVER_HOLD = 1200;

const BUTTON_PRESS = {
  rest: { scale: 1 },
  pressed: { scale: 0.96 },
};

const ICON_PRESS = {
  rest: { scale: 1 },
  pressed: { scale: 0.9 },
};

const SOLID_DIMMER = {
  rest: { opacity: 0 },
  pressed: { opacity: 0.26 },
};

const GHOST_DIMMER = {
  rest: { opacity: 0 },
  pressed: { opacity: 0.08 },
};

const PRESS_SPRING = SPRING.snappy;

type ButtonVariantProps = VariantProps<typeof buttonVariants>;

export type ButtonProps = {
  asChild?: boolean;
  loading?: boolean;
  /**
   * 로딩 표시의 모양. `dots`(기본)는 글자를 가리고 점 세 개가 깜박인다. `halo`는 글자를 그대로 두고(로딩 문구로 바꿔 넣는다)
   * 버튼 아래 가장자리에 밝은 빛이 흐른다. 계산처럼 잠깐 기다리게 하는 큰 다음 단계 버튼에 쓴다. 감소 모션이면 빛을 그리지 않는다.
   */
  loader?: 'dots' | 'halo';
  /**
   * 버튼 안의 움직이는 아이콘이 움직이는 때. `hover`(기본)는 마우스를 올리거나 키보드 포커스가 올 때이고, `mount`는
   * 버튼이 화면에 나타날 때 한 번뿐이다. 다이얼로그 푸터나 안내처럼 마우스를 올릴 때마다 움직일 이유가 없는 자리에 쓴다.
   */
  iconMotion?: 'hover' | 'mount';
  /**
   * 채운 버튼(`primary`) 위를 흰빛 띠가 한 번 훑는다. `hover`는 마우스를 올릴 때(0.7초), `enter`는 그에 더해 처음 나타날 때 한 번
   * (0.8초 ease-in-out, 기본 1.1초 뒤: 첫 화면의 글자가 다 올라온 다음. 여럿이면 `[--sheen-delay:…]`로 차례를 둔다). 뒤의 아이콘(`data-icon="inline-end"`)은 마우스를 올리면 4px 앞으로 밀린다.
   * 상태가 바뀔 때만 움직이고 반복하지 않는다. 감소 모션이면 없다. 첫 화면의 주요 행동 버튼에만 쓴다.
   */
  sheen?: 'hover' | 'enter';
} & ButtonVariantProps &
  Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'onAnimationStart' | 'onAnimationEnd' | 'onDrag' | 'onDragStart' | 'onDragEnd'
  >;

/**
 * `sheen`: 버튼 안에서 흰빛 띠(`primary-foreground` 50%, 105°, 35~65% 구간)가 왼쪽 밖에서 오른쪽 밖으로 지나간다. 호버는 전환(`transition`)이라
 * 마우스를 떼면 전환 없이 제자리(왼쪽 밖, 보이지 않음)로 돌아가 거꾸로 훑지 않는다. 처음 한 번은 애니메이션(`animate-button-sheen`)이고
 * 끝난 뒤 값을 붙들지 않아 호버 전환과 겹치지 않는다. 모두 CSS라서 `asChild`(링크)에서도 같다.
 */
const SHEEN_CLASSES = cn(
  'overflow-hidden',
  'after:pointer-events-none after:absolute after:inset-0 after:-translate-x-full after:content-[""]',
  'after:via-primary-foreground/50 after:bg-linear-105 after:from-transparent after:from-35% after:to-transparent after:to-65%',
  'motion-safe:hover:after:translate-x-full motion-safe:hover:after:transition-transform motion-safe:hover:after:duration-700 motion-safe:hover:after:ease-out',
  'motion-reduce:after:hidden forced-colors:after:hidden',
  '**:data-[icon=inline-end]:transition-transform **:data-[icon=inline-end]:duration-200 motion-safe:hover:**:data-[icon=inline-end]:translate-x-1',
);

function flattenButtonChildren(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child) => {
    if (isValidElement(child) && child.type === Fragment) {
      return flattenButtonChildren((child.props as { children?: ReactNode }).children);
    }

    if (typeof child === 'string' || typeof child === 'number') {
      return String(child).trim() ? [child] : [];
    }

    return [child];
  });
}

function withIconHover(children: ReactNode, hovered: boolean): ReactNode {
  return flattenButtonChildren(children).map((child) => {
    if (!isValidElement(child) || typeof child.type === 'string') {
      return child;
    }

    return cloneElement(child as ReactElement<{ isHovered?: boolean }>, {
      isHovered: hovered,
    });
  });
}

/**
 * `loader="halo"`의 빛. 버튼 모양으로 잘린 층에 흐린 빛 덩어리 셋이 아래 가장자리를 서로 다른 주기로 오간다.
 * 채운 버튼(`primary`) 위에서 보이도록 바탕보다 밝은 흰 `primary-foreground`(앞)와 `primary-on-dark`를 쓴다.
 * 층은 아래쪽 약 1/3에서만 보이도록 마스크로 잘라 글자와 겹치지 않는다(빛 위의 흰 글자는 대비가 3:1까지 떨어졌다).
 * 감소 모션과 강제 색상 모드에서는 그리지 않는다.
 */
function ButtonHalo() {
  return (
    <span
      aria-hidden
      className="animate-button-halo-in pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit] mask-[linear-gradient(to_top,black_12%,transparent_34%)] motion-reduce:hidden forced-colors:hidden"
    >
      <span className="via-primary-foreground animate-button-halo-a absolute -bottom-3 left-0 h-6 w-1/2 rounded-full bg-linear-to-r from-transparent to-transparent opacity-90 blur-md" />
      <span className="via-primary-on-dark animate-button-halo-b absolute -bottom-3 left-0 h-6 w-2/3 rounded-full bg-linear-to-r from-transparent to-transparent blur-md" />
      <span className="via-primary-foreground animate-button-halo-c absolute -bottom-2 left-0 h-4 w-1/3 rounded-full bg-linear-to-r from-transparent to-transparent opacity-80 blur-sm" />
    </span>
  );
}

/** 원본(Cult UI Halo Button)에서 잰 글자 등장 값. 글자 하나 0.22초, 0.028초 간격(토큰 대신 잰 값을 그대로 쓴다). */
const HALO_CHAR_SECONDS = 0.22;
const HALO_STAGGER_SECONDS = 0.028;

/**
 * 글자가 바뀔 때 새 글자가 왼쪽부터 한 글자씩 나타난다(투명도만 0→1, 이동 없음, ease-out). 바뀌기 전 글자는 사라지는 연출 없이
 * 바로 바뀐다. 화면 읽기에는 문장을 한 번에 준다. 처음 그릴 때는 움직이지 않는다(`animate` 거짓). 감소 모션이면 바로 보인다.
 */
function StaggerText({
  text,
  animate,
  reduce,
}: {
  text: string;
  animate: boolean;
  reduce: boolean;
}) {
  const chars = Array.from(text);
  return (
    <span className="inline-flex">
      <span className="sr-only">{text}</span>
      {chars.map((char, index) => (
        <motion.span
          // 글자 위치와 글자로 열쇠를 삼아, 문장이 바뀌면 바뀐 글자만 새로 나타난다.
          key={`${index}-${char}`}
          aria-hidden
          className="inline-block whitespace-pre"
          initial={animate && !reduce ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={{
            delay: index * HALO_STAGGER_SECONDS,
            duration: HALO_CHAR_SECONDS,
            ease: 'easeOut',
          }}
        >
          {char}
        </motion.span>
      ))}
    </span>
  );
}

/**
 * 빛 로딩 동안 글자 뒤에 붙는 스피너(원본과 같은 자리·모양). 28px 둥근 판 안에 14px 스피너(옅은 원 + 1/4 원호)가 1초에 한 바퀴 돈다.
 * 판과 스피너는 글자가 한 글자씩 다 나온 뒤(`delay`, 마지막 글자가 끝나는 때) 0.25초에 걸쳐 투명도와 크기(0.88→1)로 들어온다.
 * 자리는 처음부터 잡혀 있어 폭은 한 번만 바뀐다. 원본은 스피너가 처음부터 있지만 어두운 판 위의 회색이라 거의 보이지 않고 판이 글자 뒤에
 * 들어와서, 보는 사람에게는 글자 → 아이콘 순서로 보인다. 흰 스피너는 바로 보이므로 통째로 미룬다. 감소 모션이면 돌지 않고 바로 보인다.
 * `data-icon="inline-end"`라서 평소 글자 뒤 화살표와 같은 오른쪽 여백을 쓴다(로딩에 들어갈 때 여백이 바뀌지 않는다).
 */
function HaloSpinner({ delay }: { delay: number }) {
  return (
    <span
      aria-hidden
      data-icon="inline-end"
      className="animate-button-halo-icon relative inline-flex size-7 shrink-0 items-center justify-center motion-reduce:animate-none"
      style={{ '--halo-icon-delay': `${delay}s` } as CSSProperties}
    >
      <span className="bg-primary-foreground/15 ring-primary-foreground/20 absolute inset-0 rounded-full ring-1 ring-inset" />
      <svg
        className="relative size-3.5 animate-spin motion-reduce:animate-none"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="9" opacity={0.22} />
        <circle cx="12" cy="12" r="9" strokeDasharray="14 42" />
      </svg>
    </span>
  );
}

/**
 * `loader="halo"` 버튼의 글자 상자. 글자가 바뀌어 안쪽 폭이 달라지면 바깥 폭을 바뀌기 전 폭에서 새 폭으로 `SPRING.settle`로 잇는다
 * (원본은 약 0.19초에 95%, 0.5%만 넘친다). 렌더마다 레이아웃 효과에서 직접 재서 시작 폭을 놓치지 않는다. 글꼴이 늦게 와서 바뀌는 폭은
 * 움직이지 않고 맞춘다. 문자열 자식은 `StaggerText`로 그리고, 로딩 중이면 글자 뒤에 `HaloSpinner`를 붙인다.
 */
function HaloLabel({ children, loading }: { children: ReactNode; loading: boolean }) {
  const reduce = useReducedMotion() ?? false;
  const outer = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const shown = useRef<number | undefined>(undefined);
  const running = useRef<AnimationPlaybackControls | null>(null);
  // 처음 폭을 잰 뒤부터 글자 바뀜을 움직인다(첫 화면의 글자는 가만히 있다).
  const [settled, setSettled] = useState(false);

  useLayoutEffect(() => {
    const box = outer.current;
    const content = inner.current;
    if (!box || !content) return;
    const to = content.offsetWidth;
    const from = shown.current;
    shown.current = to;
    // 폭이 그대로인 렌더(예: 애니메이션 도중 호버가 바뀜)는 아무것도 쓰지 않는다. 여기서 최종 폭을 쓰면 진행 중인 애니메이션 위로
    // 한 프레임 동안 최종 폭이 보였다(로딩에서 돌아올 때 120 → 125 → 120.3).
    if (from !== undefined && Math.abs(from - to) < 0.5) return;
    if (from === undefined || reduce) {
      running.current?.stop();
      box.style.width = `${to}px`;
      return;
    }
    running.current?.stop();
    running.current = animate(
      box,
      { width: [box.getBoundingClientRect().width, to] },
      SPRING.settle,
    );
  });

  useEffect(() => {
    const box = outer.current;
    const content = inner.current;
    if (!box || !content) return;
    const observer = new ResizeObserver(() => {
      setSettled(true);
      const width = content.offsetWidth;
      if (shown.current !== undefined && Math.abs(shown.current - width) >= 0.5) {
        shown.current = width;
        box.style.width = `${width}px`;
      }
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  // 아이콘은 마지막 글자가 다 나온 뒤에 들어온다(글자 수 × 간격 + 글자 하나의 시간). 문구 길이가 달라도 늘 글자 뒤다.
  const letters = flattenButtonChildren(children).reduce<number>(
    (count, child) =>
      typeof child === 'string' || typeof child === 'number'
        ? count + Array.from(String(child)).length
        : count,
    0,
  );
  const iconDelay = Math.max(0, letters - 1) * HALO_STAGGER_SECONDS + HALO_CHAR_SECONDS;

  return (
    // 버튼의 `gap`을 두 겹을 거쳐 글자와 스피너 사이까지 물려준다(한 겹만 이으면 간격이 0이었다).
    <span
      ref={outer}
      className="relative z-10 inline-flex justify-center gap-[inherit] overflow-hidden"
    >
      <span
        ref={inner}
        className="inline-flex shrink-0 items-center justify-center gap-[inherit] whitespace-nowrap"
      >
        {flattenButtonChildren(children).map((child, index) =>
          typeof child === 'string' || typeof child === 'number' ? (
            <StaggerText
              key={`text-${index}-${String(child)}`}
              text={String(child)}
              animate={settled}
              reduce={reduce}
            />
          ) : (
            child
          ),
        )}
        {loading ? <HaloSpinner delay={iconDelay} /> : null}
      </span>
    </span>
  );
}

function ButtonLoader() {
  return (
    <span className="absolute inset-0 z-10 flex items-center justify-center gap-1" aria-hidden>
      <span className="animate-button-loader-dot size-1.5 rounded-full bg-current" />
      <span className="animate-button-loader-dot size-1.5 rounded-full bg-current [animation-delay:0.15s]" />
      <span className="animate-button-loader-dot size-1.5 rounded-full bg-current [animation-delay:0.3s]" />
    </span>
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    'aria-disabled': ariaDisabled,
    asChild = false,
    children,
    className,
    disabled,
    display,
    icon = false,
    iconMotion = 'hover',
    sheen,
    loader = 'dots',
    loading = false,
    onBlur,
    onClick,
    onFocus,
    onPointerEnter,
    onPointerLeave,
    radius,
    size,
    type = 'button',
    variant,
    ...props
  },
  ref,
) {
  const shouldReduceMotion = useReducedMotion();
  const [focusVisible, setFocusVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  // `mount`일 때 버튼이 나타난 직후에만 켜 두는 상태. 아이콘은 이것을 올린 상태(isHovered)로 받아 한 번 재생한다.
  const [intro, setIntro] = useState(iconMotion === 'mount');
  useEffect(() => {
    if (iconMotion !== 'mount') return;
    const timer = setTimeout(() => {
      setIntro(false);
    }, TOUCH_HOVER_HOLD);
    return () => {
      clearTimeout(timer);
    };
  }, [iconMotion]);
  const releaseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (releaseTimer.current) clearTimeout(releaseTimer.current);
    },
    [],
  );
  const classes = cn(
    buttonVariants({
      variant,
      size,
      display: icon ? 'inline' : display,
      radius,
      icon,
    }),
    sheen ? SHEEN_CLASSES : null,
    sheen === 'enter' ? 'motion-safe:after:animate-button-sheen' : null,
    className,
  );
  // `aria-disabled`는 `disabled`와 달리 포커스와 포인터를 받는다(툴팁으로 이유를 알려 줄 수 있다). 모양은 비활성과 같고
  // 눌러도 아무 일도 하지 않으며(폼 제출 포함) 누름 효과도 없다.
  const notActionable = ariaDisabled === true || ariaDisabled === 'true';
  const canPress = !disabled && !notActionable && !loading;
  const isSolidPress = variant === 'primary';
  const pressVariants = shouldReduceMotion
    ? { rest: { scale: 1 }, pressed: { scale: 1 } }
    : icon
      ? ICON_PRESS
      : BUTTON_PRESS;

  // 키보드로 포커스가 왔을 때도 아이콘이 마우스를 올린 것과 같이 움직인다(마우스로 누른 포커스는 해당하지 않는다).
  // 로딩 중과 `aria-disabled`일 때는 클릭을 무시한다(키보드 Enter·Space와 폼의 기본 제출 버튼 클릭도 `preventDefault`로 막는다).
  // `asChild`의 자식(예: `<a href>`)에도 같은 처리기가 붙어 이동하지 않는다.
  function handleClick(event: MouseEvent<HTMLElement>) {
    if (notActionable || loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event as MouseEvent<HTMLButtonElement>);
  }

  function handleFocus(event: FocusEvent<HTMLButtonElement>) {
    onFocus?.(event);
    if (event.currentTarget.matches(':focus-visible')) setFocusVisible(true);
  }

  function handleBlur(event: FocusEvent<HTMLButtonElement>) {
    onBlur?.(event);
    setFocusVisible(false);
  }

  function handlePointerEnter(event: PointerEvent<HTMLButtonElement>) {
    onPointerEnter?.(event);
    if (releaseTimer.current) clearTimeout(releaseTimer.current);
    setHovered(true);
  }

  function handlePointerLeave(event: PointerEvent<HTMLButtonElement>) {
    onPointerLeave?.(event);
    if (event.pointerType === 'mouse') {
      setHovered(false);
      return;
    }
    // 터치와 펜은 누르는 순간 올림과 뗌(pointerenter, pointerleave)이 거의 동시에 와서, 바로 풀면 아이콘이 움직일 틈이
    // 없다. 손가락을 뗀 뒤에도 아이콘이 한 번 재생될 시간만큼 올려 둔 상태로 둔다.
    if (releaseTimer.current) clearTimeout(releaseTimer.current);
    releaseTimer.current = setTimeout(() => {
      setHovered(false);
    }, TOUCH_HOVER_HOLD);
  }

  if (asChild) {
    return (
      <Slot
        aria-disabled={ariaDisabled}
        className={classes}
        ref={ref}
        onBlur={onBlur}
        onClick={handleClick}
        onFocus={onFocus}
        {...props}
      >
        {children}
      </Slot>
    );
  }

  return (
    <motion.button
      ref={ref}
      aria-busy={loading || undefined}
      aria-disabled={ariaDisabled}
      className={cn(classes, loading && 'pointer-events-none')}
      disabled={disabled}
      type={type}
      variants={pressVariants}
      initial="rest"
      animate="rest"
      whileTap={canPress ? 'pressed' : undefined}
      transition={PRESS_SPRING}
      {...props}
      onBlur={handleBlur}
      onClick={handleClick}
      onFocus={handleFocus}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      {loading && loader === 'halo' ? <ButtonHalo /> : null}
      {loader === 'halo' ? (
        <HaloLabel loading={loading}>
          {withIconHover(
            children,
            iconMotion === 'mount' ? intro : (hovered || focusVisible) && !notActionable,
          )}
        </HaloLabel>
      ) : (
        <span
          className={
            loading ? 'invisible inline-flex items-center justify-center gap-[inherit]' : 'contents'
          }
        >
          {withIconHover(
            children,
            iconMotion === 'mount' ? intro : (hovered || focusVisible) && !notActionable,
          )}
        </span>
      )}
      {canPress ? (
        <motion.span
          aria-hidden
          className={
            isSolidPress
              ? 'bg-dimmer pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]'
              : 'bg-foreground pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]'
          }
          variants={isSolidPress ? SOLID_DIMMER : GHOST_DIMMER}
        />
      ) : null}
      {loading && loader === 'dots' ? <ButtonLoader /> : null}
    </motion.button>
  );
});
