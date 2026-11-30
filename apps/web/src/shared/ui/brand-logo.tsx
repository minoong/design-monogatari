import { cn } from '@repo/ui/cn';
import Link from 'next/link';

/**
 * 앱 로고 마크. 멀어질수록 좁아지는 도로(양쪽 가장자리와 가운데 점선)를 Action Blue 사각형에 그린다.
 * 선은 `currentColor`라 색은 토큰(`bg-primary` / `text-primary-foreground`)만 쓴다.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'bg-primary text-primary-foreground inline-flex size-8 shrink-0 items-center justify-center rounded-md',
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth={2}
        className="size-5"
      >
        <path d="M6.5 20 10.5 4.5M17.5 20 13.5 4.5" />
        <path d="M12 19.5v-3M12 12.75v-2M12 7.5v-1" strokeWidth={1.75} />
      </svg>
    </span>
  );
}

/**
 * 마크와 이름을 묶은 홈(`/`) 링크. 머리 제목(`h1`) 안에 두므로 접근 이름은 보이는 이름 그대로 둔다.
 */
export function BrandLogo({ label, className }: { label: string; className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        'focus-visible:ring-ring focus-visible:ring-offset-background inline-flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
        className,
      )}
    >
      <BrandMark />
      <span className="font-semibold tracking-tight">{label}</span>
    </Link>
  );
}
