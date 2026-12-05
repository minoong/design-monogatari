'use client';

import { Button } from '@repo/ui/button';
import { ArrowRightIcon } from '@repo/ui/icons/arrow-right';
import { useEffect, useRef, useState } from 'react';

export default function ButtonLoadingHalo() {
  const [computing, setComputing] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <>
      <Button
        variant="primary"
        loading={computing}
        loader="halo"
        onClick={() => {
          setComputing(true);
          timer.current = window.setTimeout(() => setComputing(false), 1200);
        }}
      >
        {computing ? (
          '계산 중'
        ) : (
          <>
            견적 보기
            <ArrowRightIcon data-icon="inline-end" />
          </>
        )}
      </Button>
      {/* 버튼 글자 바뀜은 화면 읽기에 알려지지 않으므로 상태 줄로 알립니다. */}
      <span role="status" className="sr-only">
        {computing ? '견적을 계산하고 있습니다' : ''}
      </span>
    </>
  );
}
