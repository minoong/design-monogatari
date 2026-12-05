'use client';

import { cn } from '@repo/ui/cn';
import { CarSideIcon } from '@repo/ui/icons/car-side';
import Link from 'next/link';
import { type FocusEvent, useState } from 'react';

/**
 * 앱 로고 마크. 차 옆모습을 한 줄로 그린 `CarSideIcon`을 Action Blue 사각형에 얹는다.
 * 처음 나타날 때 한 번 선이 그려지고(`drawOnMount`), 부모가 넘긴 `active`가 켜질 때 다시 그려진다.
 * 색은 토큰(`bg-primary` / `text-primary-foreground`)만 쓴다.
 */
export function BrandMark({ active, className }: { active?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'bg-primary text-primary-foreground inline-flex size-8 shrink-0 items-center justify-center rounded-md',
        className,
      )}
    >
      <CarSideIcon drawOnMount isHovered={active} size={24} />
    </span>
  );
}

/**
 * 마크와 이름을 묶은 홈(`/`) 링크. 견적 헤더에서는 머리 제목(`h1`) 안에, 안내 화면(`FallbackScreen`)에서는 제목 밖에 둔다. 어느 쪽이든 접근 이름은 보이는 이름 그대로다.
 * 마우스를 올리거나 키보드로 초점이 오면 마크가 한 번 다시 그려진다(Button 안 아이콘과 같은 규칙).
 */
export function BrandLogo({ label, className }: { label: string; className?: string }) {
  const [active, setActive] = useState(false);
  const onFocus = (event: FocusEvent<HTMLAnchorElement>) => {
    if (event.currentTarget.matches(':focus-visible')) setActive(true);
  };

  return (
    <Link
      href="/"
      className={cn(
        'focus-visible:ring-ring focus-visible:ring-offset-background inline-flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
        className,
      )}
      onBlur={() => setActive(false)}
      onFocus={onFocus}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
    >
      <BrandMark active={active} />
      <span className="font-semibold tracking-tight">{label}</span>
    </Link>
  );
}
