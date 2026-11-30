'use client';

import { Stepper, StepperItem } from '@repo/ui/stepper';
import type { Dispatch, ReactNode } from 'react';

import { BrandLogo } from '@/shared/ui/brand-logo';
import { ThemeToggle } from '@/shared/ui/theme-toggle';

import { type StepId, STEPS } from '../model/steps';
import type { WizardAction } from '../model/wizard';

/**
 * 위쪽 고정 막대. 큰 화면에서는 한 줄(브랜드, 단계, 요약·테마)이고, 좁은 화면에서는 두 줄(브랜드와 도구, 그 아래 단계)이다.
 * 가운데 폭 제한 없이 화면 끝까지 쓴다.
 */
export function EstimateHeader({
  step,
  stepIndex,
  query,
  dispatch,
  summary,
}: {
  step: StepId;
  stepIndex: number;
  query: string;
  dispatch: Dispatch<WizardAction>;
  /** 견적 요약을 여는 버튼(시트 트리거) */
  summary: ReactNode;
}) {
  return (
    <header className="estimate-enter border-border bg-background split:h-16 split:flex-nowrap sticky top-0 z-30 flex shrink-0 flex-wrap items-center gap-x-4 border-b px-4 [--enter-duration:0.6s] [--enter-y:-14px] lg:px-6 print:hidden">
      <div className="split:h-auto split:flex-none flex h-14 min-w-0 flex-1 items-center">
        <h1 className="text-body flex shrink-0">
          <BrandLogo label="X5 견적" />
        </h1>
      </div>

      <div className="split:order-0 split:mx-0 split:w-auto split:flex-1 order-3 -mx-4 w-[calc(100%+2rem)] min-w-0">
        <Stepper aria-label="견적 단계" value={step} className="split:mx-auto split:max-w-4xl">
          {STEPS.map((item, index) => (
            <StepperItem
              key={item.id}
              value={item.id}
              className="px-2 xl:px-3"
              completed={index < stepIndex}
              href={`?${query}&step=${item.id}`}
              onClick={(event) => {
                event.preventDefault();
                dispatch({ type: 'go', step: item.id });
              }}
            >
              {item.label}
            </StepperItem>
          ))}
        </Stepper>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {summary}
        <ThemeToggle />
      </div>
    </header>
  );
}
