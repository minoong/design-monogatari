---
paths:
  - 'packages/ui/**/*.{ts,tsx}'
  - 'apps/**/*.{ts,tsx}'
---

# Animation

| Use case                                    | Tool                                                                                          | Skill                                       |
| ------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Hover, enter/exit, layout UI motion         | Motion (`motion/react-client` for components, `motion/react` for hooks and `AnimatePresence`) | `motion-react`, `fixing-motion-performance` |
| Scroll-linked, pin, scrub, complex timeline | GSAP + ScrollTrigger                                                                          | `gsap-scrolltrigger`, `gsap-timeline`       |
| React integration                           | GSAP in components                                                                            | `gsap-react`                                |
| Performance                                 | transforms, avoid layout thrash                                                               | `gsap-performance`                          |
| 3D vehicle (rotate, zoom, paint)            | Three `OrbitControls`, no page-scroll coupling                                                | `packages/vehicle-3d/AGENTS.md`             |

## Motion budget

Tokens: `@repo/ui/motion` (`DURATION`, `EASE`, `SPRING`, `STAGGER`, `reducedTransition`) and the CSS `animate-select-pop` / `animate-select-out` (driven by `useCheckPhase` from `./lib/check-phase`, so first paint stays still). Use them instead of ad-hoc numbers; the table and rationale are in DESIGN.md "Motion" and docs 파운데이션 > 모션.

- Motion marks a **state change** (select, enter, move, load). No ambient/looping decoration, no cursor-following effects on the estimate flow.
- Animate `opacity` and `transform` only. One large flourish (`DURATION.hero`, `SPRING.bouncy`) per screen.
- Read `useReducedMotion()` live (not once at mount): drop translation, keep a `DURATION.instant` fade. CSS animations carry `motion-reduce:animate-none`.
- Anything that loops must pause off-screen. New animated components get a story that shows the motion plus a replay control.
- **랜딩 예외 (사용자 결정):** 문서 앱 랜딩(`apps/docs/src/_pages/home/ui/landing/`)의 WebGL SUV는 빛 띠가 스크롤·커서와 상관없이 계속 돌고 커서에 반응한다. 이 규칙의 "상시 장식·커서 추적 금지"에 어긋나지만 **랜딩 히어로·색 고르기 장면·닫는 구역 한정**으로 허용한다. 견적 흐름(`apps/web`)과 `@repo/ui` 컴포넌트에는 적용하지 않는다. 화면 밖·감소 모션에서는 그리기를 멈추고, 정지 수단이 없다는 점(WCAG 2.2.2)은 알고 받아들인 한계다. 같은 랜딩의 스크롤 연출(`.lp-*`)은 스크롤에 묶인 CSS 타임라인이다.
- **도형 물결 예외 (사용자 결정, 2026-11-30):** 견적 앱의 `ShapeWaves`(`apps/web/src/shared/ui/shape-waves.tsx`, canvas 2D)는 견적 무대의 차 뒤(바깥 시점만)와 인트로 첫 장면의 차 뒤에서 무늬가 계속 천천히 변하고 커서에 물결로 반응한다. "상시 장식·커서 추적 금지"와 아래 인트로 문단의 "시간에 따라 돌거나 커서를 따르는 것 없음"에 어긋나지만 **이 두 자리 한정**으로 허용한다. 사용자가 시안(ASCII·도형 물결, 정지형·원본 동작)을 비교한 뒤 원본 동작을 골랐다. React Bits `ShapeWaves` 코드(WebGPU, `vgpu`)는 가져오지 않고 다시 만들었다. 화면 밖·숨긴 탭에서는 그리지 않고, 감소 모션에서는 한 장면만 그린다. 다른 화면이나 `@repo/ui`로 넓히지 않는다.
- **마우스 패럴렉스 예외 (사용자 결정, 2026-12-06):** 견적 앱 인트로 히어로와 문서 앱 랜딩 히어로는 `@repo/ui/parallax`로 마우스 위치에 따라 층이 다른 거리(±6~20px)로 커서를 따른다. "커서 추적 금지"에 어긋나지만 **이 두 히어로와 문서 앱 랜딩의 컴포넌트 카드·스테이지 창 한정**이다(카드·창은 `tilt={4}`로 최대 4° 기울고 안의 점 장면만 층으로 움직인다. 안의 컨트롤은 층에 넣지 않지만 카드와 함께 기운다, 사용자 선택 2026-12-11). 마우스·펜이 영역 안에 있을 때만, 나가면 가운데로 돌아오고, 터치·감소 모션에서는 움직이지 않으며, 버튼은 층에 넣지 않는다. 견적 진행 화면(`/estimate`)과 다른 화면으로 넓히지 않는다.
- Do not copy third-party animation component code (React Bits is MIT + Commons Clause and forbids redistribution, which our shadcn registry would be). Re-implement against our tokens instead. The intro page tried React Bits components and they were removed again (user decision, 2026-11-25): build with our own components (`@repo/ui`).

Before implementing Motion APIs, invoke the `motion-react` skill and fetch official docs via `https://motion.dev/llms.txt`.

Same-element and WebGL-canvas restrictions: see "Rules that are easy to violate" in `CLAUDE.md`. Do not drive the 3D vehicle from page scroll. The estimate app intro (`apps/web/src/_pages/intro`) uses no live WebGL: its car is pre-rendered frames of the 3D model (`public/intro/`) pinned and scrubbed by GSAP through `ScrollImageSequence`, with overlay copy tied to `--sequence-progress` in CSS; first-screen copy rises once by CSS (`intro-rise`) and later copy once in view (`Reveal`). Off under reduced motion. Apart from the `ShapeWaves` background behind the hero car (exception above) and the pointer parallax of the hero (`@repo/ui/parallax`, exception above), nothing loops by time or follows the cursor, and the estimate wizard (`/estimate`) uses none of the scroll machinery. If unclear, use AskUserQuestion.

Register GSAP plugins before use; cleanup in `useEffect` / `useGSAP`.
