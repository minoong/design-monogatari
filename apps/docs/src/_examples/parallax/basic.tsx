import { Button } from '@repo/ui/button';
import { Parallax, ParallaxLayer } from '@repo/ui/parallax';

export default function ParallaxBasic() {
  return (
    <Parallax className="bg-background text-foreground relative flex h-80 w-full items-center justify-center overflow-hidden rounded-lg">
      <ParallaxLayer
        depth={12}
        aria-hidden
        className="text-foreground/15 absolute inset-0 bg-[radial-gradient(circle_closest-side,currentColor_55%,transparent_60%)] bg-size-[18px_18px]"
      />
      <ParallaxLayer
        depth={36}
        aria-hidden
        className="border-border bg-muted absolute h-40 w-80 rounded-lg border"
      />
      <ParallaxLayer depth={56} className="absolute top-[8%] right-[8%]">
        <span className="border-border bg-background/80 rounded-full border px-3 py-1 font-mono text-xs">
          20인치 알로이 휠
        </span>
      </ParallaxLayer>
      <div className="relative flex flex-col items-center gap-3 text-center">
        <ParallaxLayer asChild depth={12}>
          <p className="m-0 text-xl font-semibold tracking-tight">마우스를 움직여 보십시오</p>
        </ParallaxLayer>
        <Button variant="primary" radius="pill" size="small">
          견적 시작
        </Button>
      </div>
    </Parallax>
  );
}
