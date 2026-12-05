'use client';

import { Button } from '@repo/ui/button';
import { IconButton } from '@repo/ui/icon-button';
import { ArrowLeftIcon } from '@repo/ui/icons/arrow-left';
import { ArrowRightIcon } from '@repo/ui/icons/arrow-right';
import { ReceiptTextIcon } from '@repo/ui/icons/receipt-text';
import { PriceBar, PriceBarActions, PriceBarTotal } from '@repo/ui/price-bar';
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@repo/ui/sheet';
import { TextRoll } from '@repo/ui/text-roll';
import { ToastProvider } from '@repo/ui/toast';
import {
  type FocusEvent,
  type UIEvent,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { CATALOG } from '../model/catalog';
import { encodeEstimate } from '../model/codec';
import { calculateQuote } from '../model/quote';
import { hasSunroof } from '../model/roof-map';
import { neighborStep, type StepId, STEPS } from '../model/steps';
import { type WizardAction, wizardReducer, type WizardState } from '../model/wizard';
import { BlockedDialog, ConfirmChangeDialog, SuggestionDialog } from './change-dialogs';
import { EstimateHeader } from './estimate-header';
import { ResetUndoToast } from './reset-undo-toast';
import { RestoreIssueToast } from './restore-issue-toast';
import { ResultStep } from './result-step';
import {
  AccessoriesStep,
  ExteriorStep,
  InteriorStep,
  ModelStep,
  OptionsStep,
  SeatStep,
  WheelStep,
} from './step-panels';
import { SummaryList } from './summary';
import { StageNotes, VehicleStage } from './vehicle-stage';

const STEP_INTRO: Record<StepId, string> = {
  model: '파워트레인과 트림을 고릅니다. 트림에 따라 고를 수 있는 외장 색상과 휠이 달라집니다.',
  exterior: '외장 색상을 고릅니다. 무광과 일부 메탈릭은 가격이 더해집니다.',
  wheel: '휠을 고릅니다. 일부 휠은 트림이나 패키지 조건이 있습니다.',
  seat: '시트 구성을 고릅니다.',
  interior:
    '내장 색상과 가니쉬를 고릅니다. 내장 색상은 외장 색상과 어울리는 조합만 고를 수 있습니다.',
  options:
    '선택 품목을 고릅니다. 다른 품목이 필요하거나 함께 고를 수 없는 경우에는 이유를 알려 드립니다.',
  accessories: '액세서리를 고릅니다.',
  result: '선택한 구성의 견적입니다. 과세 구분과 등록 지역에 따라 취득세와 부대비용이 달라집니다.',
};

const subscribeNone = () => () => {};

/** 선택 전체를 주소에 담은 공유 링크. 서버에서는 주소를 알 수 없어 빈 문자열이다. */
function useShareUrl(query: string) {
  const origin = useSyncExternalStore(
    subscribeNone,
    () => `${window.location.origin}${window.location.pathname}`,
    () => '',
  );
  return origin ? `${origin}?${query}` : '';
}

/** "견적 보기" 뒤 결과로 넘어가기까지(ms). 견적을 모으는 순간을 보여 주려고 일부러 두는 잠깐이다. 감소 모션이면 문구만 짧게 보인다. */
const COMPUTE_MS = 1200;
const COMPUTE_MS_REDUCED = 500;

export function EstimateApp({
  initial,
  restoreIssueCount,
}: {
  initial: WizardState;
  restoreIssueCount: number;
}) {
  const [state, dispatch] = useReducer(wizardReducer, initial);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  // 좁은 화면에서 차량 영역의 크기. 패널을 아래로 내리면 줄고(compact), 맨 위로 돌아오면 다시 커진다.
  const [stageCompact, setStageCompact] = useState(false);
  // "견적 보기"를 누른 뒤 결과로 넘어가기 전 잠깐의 계산 중 상태.
  const [computing, setComputing] = useState(false);
  const computeTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(computeTimer.current), []);
  // 계산 중에 헤더 단계 링크로 다른 단계에 가면 결과로 끌고 가지 않는다(타이머가 끝날 때의 단계를 본다).
  const stepNow = useRef(state.step);
  useEffect(() => {
    stepNow.current = state.step;
  }, [state.step]);
  // 키보드 초점이 차량 영역 안에 있으면 줄이지 않는다. 줄이면 확대·회전 버튼이 빠져서, 옵션까지 내려갔다가
  // Shift+Tab으로 돌아온 키보드 사용자는 패널을 맨 위로 올리기 전까지 그 버튼에 갈 수 없었다(390px 측정).
  // 이 값으로 펼쳐 둔 동안 패널 높이가 바뀌며 생기는 스크롤 이벤트가 다시 줄이지 못하게, 줄임 상태와 따로 둔다.
  const [stageKeyboardFocus, setStageKeyboardFocus] = useState(false);
  // 초점이 차량 영역을 떠나도 바로 줄이지 않고 다음 패널 스크롤 때 줄인다. 바로 줄이면 마우스로 옵션 카드를 누르는
  // 사이(mousedown → blur → mouseup)에 카드가 16dvh 움직여 클릭이 빗나갈 수 있다.
  const stageFocusLeft = useRef(false);
  // 3D 차량이 다 그려지면 채워지는 "차량 이미지 만들기" 함수. 결과 화면의 저장 버튼이 쓴다.
  const [captureImage, setCaptureImage] = useState<(() => Promise<Blob | null>) | null>(null);
  const handleCaptureChange = useCallback((capture: (() => Promise<Blob | null>) | null) => {
    // 함수를 상태로 담으려면 갱신 함수로 감싸야 한다(그냥 넘기면 호출된다).
    setCaptureImage(() => capture);
  }, []);
  // 선택을 시도한 요소(눌렀던 라디오). 고를 수 없다는 안내 창이 닫히면 초점을 여기로 돌려보내, 방향키로 이어서 움직일 수 있게 한다.
  const openerRef = useRef<HTMLElement | null>(null);
  const shownStep = useRef(initial.step);
  const focusHeadingOnClose = useRef(false);

  const quote = useMemo(
    () => calculateQuote(state.selection, state.quoteOptions),
    [state.selection, state.quoteOptions],
  );
  const query = useMemo(
    () => encodeEstimate({ selection: state.selection, quoteOptions: state.quoteOptions }),
    [state.selection, state.quoteOptions],
  );
  const shareUrl = useShareUrl(`${query}&step=${state.step}`);

  // 선택 전체와 현재 단계를 주소에 담는다. 새로고침하거나 링크를 공유해도 같은 화면으로 돌아온다.
  useEffect(() => {
    window.history.replaceState(null, '', `?${query}&step=${state.step}`);
  }, [query, state.step]);

  // 단계가 바뀌면 제목으로 초점을 옮겨, 키보드와 스크린 리더 사용자가 새 단계의 시작을 알 수 있게 한다.
  useEffect(() => {
    // 처음 그릴 때가 아니라 단계가 실제로 바뀐 경우에만 옮긴다.
    if (shownStep.current === state.step) return;
    shownStep.current = state.step;
    // 새 단계는 늘 맨 위에서 시작한다. 패널만 스크롤하므로 스크롤 위치가 이전 단계에서 이어지지 않게 한다.
    scrollRef.current?.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [state.step]);

  const stepIndex = STEPS.findIndex((step) => step.id === state.step);
  // 단계 제목이 굴러가는 방향: 다음 단계로 가면 위로, 이전 단계로 돌아가면 아래로. 단계가 바뀐 그 렌더에서 정한다.
  const [titleRoll, setTitleRoll] = useState<{ index: number; direction: 'up' | 'down' }>({
    index: stepIndex,
    direction: 'up',
  });
  if (titleRoll.index !== stepIndex) {
    setTitleRoll({ index: stepIndex, direction: stepIndex > titleRoll.index ? 'up' : 'down' });
  }
  const previous = neighborStep(state.step, -1);
  const next = neighborStep(state.step, 1);
  const toResult = next === 'result';
  // 계산 중 표시는 결과로 가는 버튼에만 붙인다(계산 중에 헤더로 다른 단계에 가면 그 단계 버튼은 평소대로다).
  const busy = computing && toResult;
  // 이전 버튼은 폭에 따라 글자 버튼과 아이콘 버튼 둘 중 하나만 보인다. 같은 동작을 두 곳에 쓰지 않게 묶어 둔다.
  const previousProps = {
    disabled: previous === null || busy,
    variant: 'secondary',
    onClick: () => {
      if (previous) dispatch({ type: 'go', step: previous });
    },
  } as const;

  /**
   * 마지막 선택(액세서리)에서 결과로 갈 때만 "견적 보기"를 잠깐 계산 중으로 두고 넘어간다. 계산 자체는 바로 끝나지만, 고른 것을
   * 모아 견적을 낸다는 순간을 버튼의 빛(`loader="halo"`)으로 보여 준다(사용자 요청, 2026-12-05). 감소 모션이면 빛 없이 문구만 짧게.
   */
  function goToResult() {
    if (computing) return;
    setComputing(true);
    const wait = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? COMPUTE_MS_REDUCED
      : COMPUTE_MS;
    computeTimer.current = window.setTimeout(() => {
      computeTimer.current = undefined;
      setComputing(false);
      if (stepNow.current === 'accessories') dispatch({ type: 'go', step: 'result' });
    }, wait);
  }
  const currentLabel = STEPS[stepIndex]?.label ?? '';
  const panelProps = {
    state,
    dispatch: (action: WizardAction) => {
      if (action.type === 'intent') {
        openerRef.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
      }
      dispatch(action);
    },
  };

  const isSplit = useIsSplit();
  // 좌우로 나누는 화면으로 바뀌면 줄여 둔 상태를 푼다(스크롤이 없어 되돌릴 이벤트가 오지 않는다).
  if (isSplit && stageCompact) {
    setStageCompact(false);
  }

  /**
   * 좁은 화면에서 패널을 내리면 차량 영역을 줄이고, 맨 위로 돌아오면 다시 키운다. 줄이면 패널이 그만큼 커져서
   * 스크롤할 수 있는 길이가 짧아지는데, 그 길이가 남지 않으면 줄였다 늘렸다 하며 깜빡이므로 줄인 뒤에도
   * 충분히 남을 때만 줄인다. 줄이고 키우는 기준을 다르게 둬서(64px/8px) 경계에서 흔들리지 않게 한다.
   */
  function handleScroll(event: UIEvent<HTMLDivElement>) {
    if (isSplit) return;
    if (stageFocusLeft.current) {
      stageFocusLeft.current = false;
      setStageKeyboardFocus(false);
    }
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
    const gain = window.innerHeight * 0.18;
    setStageCompact((compact) =>
      compact ? scrollTop > 8 : scrollTop > 64 && scrollHeight - clientHeight - gain > 96,
    );
  }
  /** 키보드로 차량 영역에 들어오면 펼쳐 둔다. 터치·마우스로 누른 초점(`:focus-visible`이 아님)은 지금처럼 둔다. */
  function handleStageFocus(event: FocusEvent<HTMLDivElement>) {
    stageFocusLeft.current = false;
    if (event.target instanceof HTMLElement && event.target.matches(':focus-visible')) {
      setStageKeyboardFocus(true);
    }
  }

  /** 떠난 것만 표시하고, 실제로 줄이는 것은 다음 패널 스크롤(`handleScroll`)이 한다. */
  function handleStageBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      stageFocusLeft.current = true;
    }
  }

  /**
   * 키보드 초점이 옵션 카드로 가면 카드와 초점 테두리 전체가 보이게 스크롤한다. 카드의 입력은 화면에 보이지 않는 1px
   * (`sr-only`)이라 브라우저는 그 1px만 보이게 스크롤해서, 카드 아래쪽과 테두리가 가격 막대 경계에 잘렸다(390px 측정, 34px).
   * 카드는 테두리를 그리는 가장 바깥 조상이다(OptionRow는 `label`, PackageRow는 구성 보기까지 감싼 바깥 상자).
   * 보이는 범위는 실제 위치로 잰다: 패널이 스크롤되면 패널 안, 문서가 스크롤되는 낮은 화면(`tiny`)이면 붙어 있는 헤더 아래와
   * 가격 막대 위 사이다. 마우스·터치로 누른 초점은 건드리지 않는다(누르는 사이에 카드가 움직이면 클릭이 빗나간다).
   */
  function handlePanelFocus(event: FocusEvent<HTMLDivElement>) {
    const panel = event.currentTarget;
    const target = event.target;
    // 차량 영역을 떠난 키보드 초점이다. 다음 스크롤 때 차량 영역을 줄일 수 있게 한다(떠날 때 blur가 오지 않은 경우 대비).
    stageFocusLeft.current = true;
    if (!(target instanceof HTMLElement) || !target.matches(':focus-visible')) return;
    let card: HTMLElement | null = target.closest('label');
    for (let node = target.parentElement; node && node !== panel; node = node.parentElement) {
      if (getComputedStyle(node).outlineStyle !== 'none') card = node;
    }
    if (!card || !panel.contains(card)) return;

    const RING = 8; // 초점 테두리(outline 2px + 간격 최대 4px)와 여유
    const panelScrolls = panel.scrollHeight > panel.clientHeight;
    const panelRect = panel.getBoundingClientRect();
    const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
    const barTop = panel.nextElementSibling?.getBoundingClientRect().top ?? window.innerHeight;
    const top = Math.max(headerBottom, panelScrolls ? panelRect.top : -Infinity) + RING;
    const bottom = Math.min(barTop, panelScrolls ? panelRect.bottom : Infinity) - RING;
    const rect = card.getBoundingClientRect();
    const delta =
      rect.bottom > bottom
        ? Math.min(rect.bottom - bottom, rect.top - top)
        : rect.top < top
          ? rect.top - top
          : 0;
    if (delta === 0) return;
    if (panelScrolls) panel.scrollBy({ top: delta });
    else window.scrollBy({ top: delta });
  }
  usePrintLight();
  const colorLabel = CATALOG.color.find((item) => item.id === state.selection.color)!.label;

  const summaryTrigger = (
    <Sheet open={summaryOpen} onOpenChange={setSummaryOpen}>
      <SheetTrigger asChild>
        <Button size="small" variant="secondary">
          <ReceiptTextIcon data-icon="inline-start" />
          견적 요약
        </Button>
      </SheetTrigger>
      <SheetContent
        side={isSplit ? 'right' : 'bottom'}
        onCloseAutoFocus={(event) => {
          // 시트의 "변경"으로 단계를 옮겼으면 닫힌 뒤 초점이 트리거로 돌아가지 않고 새 단계 제목으로 간다.
          if (focusHeadingOnClose.current) {
            event.preventDefault();
            focusHeadingOnClose.current = false;
            headingRef.current?.focus({ preventScroll: true });
          }
        }}
      >
        <SheetHeader>
          <SheetTitle>견적 요약</SheetTitle>
          <SheetDescription>선택한 항목과 금액입니다.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <SummaryList
            autoChanges={state.notices}
            quote={quote}
            dispatch={dispatch}
            onNavigate={() => {
              focusHeadingOnClose.current = true;
              setSummaryOpen(false);
            }}
          />
        </SheetBody>
        {/* 모바일에는 Esc가 없고 바깥을 눌러야만 닫혔다. 눈에 보이는 닫기 버튼을 둔다. */}
        <SheetFooter>
          <SheetClose asChild>
            <Button variant="secondary">닫기</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );

  return (
    <ToastProvider viewportClassName="bottom-24 split:max-lg:bottom-36 lg:bottom-48">
      <RestoreIssueToast issueCount={restoreIssueCount} />
      <ResetUndoToast undo={state.undo} dispatch={dispatch} />
      <div className="bg-background text-foreground tiny:h-auto tiny:min-h-dvh tiny:overflow-visible flex h-dvh flex-col overflow-hidden font-sans print:block print:h-auto print:min-h-0 print:overflow-visible">
        <EstimateHeader
          dispatch={dispatch}
          query={query}
          step={state.step}
          stepIndex={stepIndex}
          summary={summaryTrigger}
        />

        <main className="split:flex-row tiny:min-h-auto flex min-h-0 flex-1 flex-col print:block">
          <div
            className="split:flex split:min-h-0 split:flex-1 split:flex-col split:overflow-hidden split:max-lg:p-3 min-w-0 shrink-0 lg:p-6 print:hidden!"
            onBlur={handleStageBlur}
            onFocus={handleStageFocus}
          >
            <VehicleStage
              caliper={state.selection.caliper}
              color={state.selection.color}
              colorLabel={colorLabel}
              interior={state.selection.interior}
              notices={state.notices}
              onCaptureChange={handleCaptureChange}
              compact={stageCompact && !stageKeyboardFocus}
              rimFinish={state.selection.rimFinish}
              step={state.step}
              sunroof={hasSunroof(state.selection.packages)}
              wheel={state.selection.wheel}
            />
          </div>

          <section
            aria-labelledby="step-title"
            className="border-border split:w-[min(30rem,56vw)] split:flex-none split:shrink-0 split:border-t-0 split:border-l tiny:min-h-auto flex min-h-0 min-w-0 flex-1 flex-col border-t 2xl:w-136"
          >
            <div
              ref={scrollRef}
              className="tiny:overflow-visible relative flex min-h-0 flex-1 scrollbar-gutter-stable flex-col overflow-y-auto overscroll-contain print:overflow-visible"
              onFocus={handlePanelFocus}
              onScroll={handleScroll}
            >
              <div className="flex-1 p-4 lg:p-8 print:p-0">
                <div className="flex flex-col gap-6">
                  {/* 처음 들어올 때 층마다 거리와 지연을 달리해 들어온다(`estimate-enter`, 앱 globals.css). 제목이 가장 멀리서 온다. */}
                  <div className="estimate-enter [--enter-delay:0.2s] [--enter-duration:0.9s] [--enter-y:36px]">
                    <h2
                      id="step-title"
                      ref={headingRef}
                      tabIndex={-1}
                      className="text-title focus-visible:ring-ring rounded-sm font-semibold tracking-tight outline-hidden focus-visible:ring-2"
                    >
                      <span className="sr-only">{stepIndex + 1}단계: </span>
                      <TextRoll direction={titleRoll.direction}>{currentLabel}</TextRoll>
                    </h2>
                    <p className="text-muted-foreground mt-1 text-sm">{STEP_INTRO[state.step]}</p>
                  </div>

                  <div className="estimate-enter flex flex-col gap-6 [--enter-delay:0.32s] [--enter-duration:0.9s] [--enter-y:22px]">
                    {state.step === 'model' ? <ModelStep {...panelProps} /> : null}
                    {state.step === 'exterior' ? <ExteriorStep {...panelProps} /> : null}
                    {state.step === 'wheel' ? <WheelStep {...panelProps} /> : null}
                    {state.step === 'seat' ? <SeatStep {...panelProps} /> : null}
                    {state.step === 'interior' ? <InteriorStep {...panelProps} /> : null}
                    {state.step === 'options' ? <OptionsStep {...panelProps} /> : null}
                    {state.step === 'accessories' ? <AccessoriesStep {...panelProps} /> : null}
                    {state.step === 'result' ? (
                      <ResultStep
                        {...panelProps}
                        captureImage={captureImage}
                        imageName={`X5-견적-${colorLabel}.png`}
                        quote={quote}
                        shareUrl={shareUrl}
                      />
                    ) : null}
                  </div>
                </div>
                {/* 좁은 화면에서는 차량 아래에 둘 자리가 없어 패널 맨 끝에 둔다(모델 출처 고지는 차량을 보여 주는 곳에 늘 있어야 한다). */}
                <StageNotes className="text-muted-foreground text-caption mt-8 flex flex-col gap-1 lg:hidden print:hidden" />
              </div>
            </div>

            {/* 막대는 스크롤 영역 밖, 패널 맨 아래에 둔다. 스크롤 영역 안에서 sticky로 붙이면 iOS 사파리가 관성·바운스 스크롤과
                차량 영역이 줄어드는 동안 한 프레임씩 늦게 따라붙어 막대가 떨리고 그 틈으로 뒤 내용이 비쳤다.
                문서 전체가 스크롤되는 낮은 가로 화면(`tiny`)에서만 화면 아래에 붙인다. */}
            {/* 버튼 글자가 바뀌는 것은 화면 읽기에 알려지지 않아서 계산 중임을 따로 알린다(늘 붙어 있는 상태 줄). */}
            <span role="status" className="sr-only">
              {busy ? '견적을 계산하고 있습니다' : ''}
            </span>
            <PriceBar
              aria-label="견적 금액과 단계 이동"
              className="estimate-enter tiny:sticky tiny:bottom-0 tiny:z-10 shrink-0 gap-x-3 gap-y-2 [--enter-delay:0.44s] [--enter-y:48px] lg:gap-y-4 lg:px-8 lg:py-5 print:hidden"
            >
              {state.step === 'result' ? (
                <PriceBarTotal
                  amount={quote.total}
                  label="예상 총 비용"
                  note={
                    <span className="hidden lg:inline">취득세와 부대비용을 포함한 금액입니다</span>
                  }
                />
              ) : (
                <PriceBarTotal
                  amount={quote.listPrice}
                  note={<span className="hidden lg:inline">취득세와 부대비용은 별도입니다</span>}
                />
              )}
              <PriceBarActions className="ml-auto flex-nowrap lg:ml-0 lg:w-full [&>button]:lg:flex-1">
                {/* 320px에서는 라벨 + 글자 두 버튼이 안쪽 폭을 1px 넘어 막대가 두 줄이 됐다. "다음"이 함께 있는 단계에서만 sm 미만에서 이전을 아이콘 버튼으로 줄인다(같은 단계 이동, 이름은 그대로 "이전"). 결과 단계는 버튼이 하나뿐이라 글자 버튼을 그대로 둔다. */}
                {next ? (
                  <IconButton
                    {...previousProps}
                    aria-label="이전"
                    className="sm:hidden"
                    radius="lg"
                    size="large"
                  >
                    <ArrowLeftIcon />
                  </IconButton>
                ) : null}
                <Button {...previousProps} className={next ? 'max-sm:hidden' : undefined}>
                  <ArrowLeftIcon data-icon="inline-start" />
                  이전
                </Button>
                {next ? (
                  <Button
                    variant="primary"
                    loading={busy}
                    loader="halo"
                    onClick={() => {
                      if (toResult) goToResult();
                      else dispatch({ type: 'go', step: next });
                    }}
                  >
                    {busy ? (
                      '계산 중'
                    ) : (
                      <>
                        {toResult ? '견적 보기' : '다음'}
                        <ArrowRightIcon data-icon="inline-end" />
                      </>
                    )}
                  </Button>
                ) : null}
              </PriceBarActions>
            </PriceBar>
          </section>
        </main>

        <ConfirmChangeDialog
          {...panelProps}
          fallbackFocusRef={headingRef}
          returnFocusRef={openerRef}
        />
        <BlockedDialog {...panelProps} fallbackFocusRef={headingRef} returnFocusRef={openerRef} />
        <SuggestionDialog
          {...panelProps}
          fallbackFocusRef={headingRef}
          returnFocusRef={openerRef}
        />
      </div>
    </ToastProvider>
  );
}

/**
 * 인쇄하는 동안만 다크 테마를 풀어 흰 바탕에 어두운 글자로 나오게 한다. 다크 토큰 그대로 인쇄하면 검은 배경이거나
 * (배경 인쇄를 끄면) 흰 종이에 연한 글자라 읽을 수 없다. 인쇄가 끝나면 원래 테마로 돌린다.
 */
function usePrintLight() {
  useEffect(() => {
    let wasDark = false;
    const before = () => {
      // beforeprint가 afterprint 없이 두 번 오면 두 번째에는 이미 클래스가 없으므로, 처음에 어두웠다는 기억을 덮어쓰지 않는다.
      if (document.documentElement.classList.contains('dark')) {
        wasDark = true;
        document.documentElement.classList.remove('dark');
      }
    };
    const after = () => {
      if (wasDark) document.documentElement.classList.add('dark');
      wasDark = false;
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);
}

/** 차량과 패널을 좌우로 나누는 조건. globals.css의 `split` 변형과 같은 값이다. */
const SPLIT_QUERY =
  '(min-width: 64rem), (orientation: landscape) and (min-width: 36rem) and (max-height: 32rem)';

function subscribeSplit(onChange: () => void) {
  const media = window.matchMedia(SPLIT_QUERY);
  media.addEventListener('change', onChange);
  return () => {
    media.removeEventListener('change', onChange);
  };
}

/** 차량과 패널을 좌우로 나누는 화면인지. 요약 시트가 오른쪽에서 열릴지 아래에서 열릴지, 차량 영역을 줄일지 정한다. 서버에서는 false다. */
function useIsSplit() {
  return useSyncExternalStore(
    subscribeSplit,
    () => window.matchMedia(SPLIT_QUERY).matches,
    () => false,
  );
}
