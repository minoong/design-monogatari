'use client';

import { Slot } from '@radix-ui/react-slot';
import { animate, type MotionValue, useMotionValue, useReducedMotion } from 'motion/react';
import * as motion from 'motion/react-client';
import {
  type AriaAttributes,
  type ComponentProps,
  createContext,
  type FocusEvent,
  type PointerEvent,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { cn } from '@/lib/utils';
import { DURATION, SPRING } from '@/lib/motion';

/** 이만큼(px) 내리면 캡슐이 좁아지고 바탕이 깔린다(`filled`를 넘기지 않을 때). */
const DEFAULT_FILL_AT = 48;

const POSITION_CLASSES = {
  fixed: 'fixed inset-x-0 top-0 z-50',
  sticky: 'sticky top-0 z-50',
  static: 'relative',
} as const;

export type FloatingNavProps = ComponentProps<'header'> & {
  /**
   * 바탕을 깔고 본문 폭으로 좁힌 상태. 넘기지 않으면 창이 `fillAt`(px)보다 내려갔을 때 저절로 켜진다.
   * 문서 예시처럼 창 스크롤과 상관없이 보일 때는 직접 넘기십시오.
   */
  filled?: boolean;
  /** `filled`를 넘기지 않을 때 켜지는 스크롤 위치(px). 기본 48 */
  fillAt?: number;
  /** 헤더의 자리. `fixed`(기본): 화면 위에 떠 있다. `sticky`: 문서 흐름 안에서 위에 붙는다. `static`: 흐름 그대로(미리보기용). */
  position?: keyof typeof POSITION_CLASSES;
  /** 캡슐 안쪽 상자의 클래스(높이·간격 조정). 바깥 `header`의 클래스는 `className`이다. */
  barClassName?: string;
};

/**
 * 화면 위에 떠 있는 캡슐 모양의 헤더입니다. 맨 위에서는 여백 안 전체 폭에 바탕이 투명하고, 내려가면 0.45초(`DURATION.slow`)에 걸쳐 본문 폭(`max-w-6xl`)으로
 * 좁아지며 반투명 바탕·흐림·헤어라인 테두리가 깔립니다. 그림자는 쓰지 않습니다. 감소 모션이면 바로 바뀝니다.
 * 바깥 `header`는 포인터를 통과시키므로 캡슐 옆 여백 아래의 내용도 누를 수 있습니다.
 */
export function FloatingNav({
  filled,
  fillAt = DEFAULT_FILL_AT,
  position = 'fixed',
  className,
  barClassName,
  children,
  ...props
}: FloatingNavProps) {
  const [scrolled, setScrolled] = useState(false);
  const controlled = filled !== undefined;

  useEffect(() => {
    if (controlled) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > fillAt);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
    };
  }, [controlled, fillAt]);

  const on = controlled ? filled : scrolled;

  return (
    <header
      {...props}
      data-filled={on ? '' : undefined}
      className={cn(
        POSITION_CLASSES[position],
        'pointer-events-none px-4 pt-3 sm:px-6 sm:pt-5',
        className,
      )}
    >
      <div
        className={cn(
          'text-foreground ease-out-expo pointer-events-auto mx-auto flex h-14 items-center gap-4 rounded-lg border pr-2 pl-4 font-sans transition-[max-width,background-color,border-color,color] duration-450 motion-reduce:transition-none',
          on
            ? 'border-border bg-background/75 max-w-6xl backdrop-blur-xl backdrop-saturate-150'
            : 'max-w-full border-transparent bg-transparent',
          barClassName,
        )}
      >
        {children}
      </div>
    </header>
  );
}

type LinksContextValue = {
  current: string | undefined;
  currentType: NonNullable<AriaAttributes['aria-current']>;
  register: (value: string, node: HTMLElement | null) => void;
  point: (value: string | undefined) => void;
  focus: (value: string | undefined) => void;
};

const LinksContext = createContext<LinksContextValue | null>(null);

export type FloatingNavLinksProps = ComponentProps<'nav'> & {
  /** 지금 위치의 링크 `value`. 알약이 이 링크에 놓이고, 링크에 `aria-current`와 아래 2px 막대가 붙는다. 없으면 알약은 호버·키보드 초점 때만 보인다. */
  value?: string;
  /** 지금 링크의 `aria-current` 값. 한 페이지 안의 구역이면 `true`(기본), 페이지 이동 메뉴면 `page`. */
  currentType?: NonNullable<AriaAttributes['aria-current']>;
};

/**
 * 링크 묶음과 미끄러지는 알약. 알약은 묶음에 하나만 두고 지금 링크(`value`)에 놓였다가, 포인터가 올라가거나 키보드 초점이 간 링크로
 * 미끄러집니다(`SPRING.settle`). 마우스로 누른 초점은 알약을 붙잡지 않습니다. 숨어 있다가 처음 나타날 때는 그 자리에서 나타나고, 감소 모션이면 미끄러지지 않고 바로 옮겨 갑니다.
 * `nav`이므로 `aria-label`로 이름을 주십시오.
 */
export function FloatingNavLinks({
  value,
  currentType = 'true',
  className,
  children,
  onPointerLeave,
  ...props
}: FloatingNavLinksProps) {
  const navRef = useRef<HTMLElement>(null);
  const items = useRef(new Map<string, HTMLElement>());
  const [pointed, setPointed] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const target = focused ?? pointed ?? value;
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const width = useMotionValue(0);
  const height = useMotionValue(0);
  const [shown, setShown] = useState(false);
  const placed = useRef(false);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const item = target === undefined ? undefined : items.current.get(target);
    if (!nav || !item) {
      setShown(false);
      // 다음에 나타날 때는 미끄러지지 않고 그 자리에서 나타난다.
      placed.current = false;
      return;
    }
    const measure = () => {
      const box = nav.getBoundingClientRect();
      const at = item.getBoundingClientRect();
      return { x: at.left - box.left, y: at.top - box.top, w: at.width, h: at.height };
    };
    const next = measure();
    if (!placed.current || reduceMotion) {
      x.jump(next.x);
      y.jump(next.y);
      width.jump(next.w);
      height.jump(next.h);
      placed.current = true;
    } else {
      const move = (motionValue: MotionValue<number>, to: number) => {
        if (Math.abs(motionValue.get() - to) > 0.01) void animate(motionValue, to, SPRING.settle);
      };
      move(x, next.x);
      move(y, next.y);
      move(width, next.w);
      move(height, next.h);
    }
    setShown(true);
    // 글꼴이 늦게 오거나 창 크기가 바뀌어 링크 폭이 바뀌면 애니메이션 없이 따라간다(목표가 바뀐 때만).
    let goal = next;
    const observer = new ResizeObserver(() => {
      const resized = measure();
      if (Math.abs(resized.x - goal.x) < 0.5 && Math.abs(resized.w - goal.w) < 0.5) return;
      goal = resized;
      x.jump(resized.x);
      y.jump(resized.y);
      width.jump(resized.w);
      height.jump(resized.h);
    });
    observer.observe(item);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [target, reduceMotion, x, y, width, height]);

  return (
    <LinksContext.Provider
      value={{
        current: value,
        currentType,
        register: (key, node) => {
          if (node) items.current.set(key, node);
          else items.current.delete(key);
        },
        point: setPointed,
        focus: setFocused,
      }}
    >
      <nav
        {...props}
        ref={navRef}
        className={cn('relative', className)}
        onPointerLeave={(event) => {
          setPointed(undefined);
          onPointerLeave?.(event);
        }}
      >
        {/* 알약은 링크보다 앞(DOM)에 있어서 링크 글자와 포커스 링이 항상 위에 그려진다. 색은 글자색을 옅게 깐 판이다(`Segmented` 호버와 같다).
            `secondary-hover`는 라이트에서 `muted`와 같은 색이라 회색 바탕 위에서 사라졌다. */}
        <motion.span
          aria-hidden
          className="bg-foreground/8 dark:bg-foreground/14 pointer-events-none absolute top-0 left-0 rounded-md forced-colors:border forced-colors:border-[Highlight]"
          style={{ x, y, width, height }}
          initial={false}
          animate={{ opacity: shown ? 1 : 0 }}
          transition={{ duration: reduceMotion ? DURATION.instant : DURATION.fast }}
        />
        {/* `list-none`이면 사파리·VoiceOver가 목록 의미를 지워서 `role="list"`로 되살린다(중복 역할이 아니라 의도한 것). */}
        {/* eslint-disable-next-line jsx-a11y/no-redundant-roles -- 사파리의 list-none 목록 의미 손실 대응 */}
        <ul role="list" className="relative m-0 flex list-none items-center gap-1 p-0">
          {children}
        </ul>
      </nav>
    </LinksContext.Provider>
  );
}

export type FloatingNavLinkProps = ComponentProps<'a'> & {
  /** 묶음 안에서 이 링크를 가리키는 값. `FloatingNavLinks`의 `value`와 같으면 지금 링크다. */
  value: string;
  /** 자식 요소(예: Next `Link`)로 렌더한다. */
  asChild?: boolean;
};

/** 묶음 안의 링크 하나. `li`로 감싸 렌더하고, 지금 링크면 `aria-current`가 붙는다. */
export function FloatingNavLink({
  value,
  asChild = false,
  className,
  ref,
  'aria-current': ariaCurrent,
  onPointerEnter,
  onFocus,
  onBlur,
  ...props
}: FloatingNavLinkProps) {
  const links = useContext(LinksContext);
  if (!links) throw new Error('FloatingNavLink는 FloatingNavLinks 안에서 쓰십시오.');
  const Component = asChild ? Slot : 'a';

  return (
    <li>
      <Component
        {...props}
        ref={(node: HTMLAnchorElement | null) => {
          links.register(value, node);
          // 소비자가 넘긴 ref도 함께 채운다.
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        aria-current={links.current === value ? links.currentType : ariaCurrent}
        className={cn(
          // 지금 링크는 알약(대비가 낮은 장식) 말고도 아래 2px 막대로 보인다(WCAG 1.4.11).
          'focus-visible:ring-ring relative block rounded-md px-3 py-1.5 text-sm font-medium outline-hidden focus-visible:ring-2',
          'aria-[current]:after:bg-foreground after:pointer-events-none after:absolute after:inset-x-3 after:bottom-0.5 after:h-0.5 after:rounded-full aria-[current]:after:content-[""]',
          className,
        )}
        onPointerEnter={(event: PointerEvent<HTMLAnchorElement>) => {
          links.point(value);
          onPointerEnter?.(event);
        }}
        onFocus={(event: FocusEvent<HTMLAnchorElement>) => {
          // 키보드 초점만 알약을 붙잡는다. 마우스로 누른 뒤 초점이 남으면 그 뒤의 호버가 알약을 옮기지 못했다.
          if (event.currentTarget.matches(':focus-visible')) links.focus(value);
          onFocus?.(event);
        }}
        onBlur={(event: FocusEvent<HTMLAnchorElement>) => {
          links.focus(undefined);
          onBlur?.(event);
        }}
      />
    </li>
  );
}
