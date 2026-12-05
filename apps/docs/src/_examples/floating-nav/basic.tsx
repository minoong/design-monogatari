'use client';

import { Button } from '@repo/ui/button';
import { FloatingNav, FloatingNavLink, FloatingNavLinks } from '@repo/ui/floating-nav';
import { Segmented, SegmentedItem } from '@repo/ui/segmented';
import { useState } from 'react';

const SECTIONS = [
  { id: 'design', label: '디자인' },
  { id: 'specs', label: '사양' },
  { id: 'build', label: '구성' },
  { id: 'price', label: '가격' },
];

export default function FloatingNavBasic() {
  const [state, setState] = useState('top');
  const [current, setCurrent] = useState('specs');

  return (
    <div className="flex w-full flex-col gap-4">
      <Segmented aria-label="스크롤 위치" value={state} onValueChange={setState}>
        <SegmentedItem value="top">맨 위</SegmentedItem>
        <SegmentedItem value="scrolled">내린 뒤</SegmentedItem>
      </Segmented>
      {/* 문서 안에서 보이도록 흐름 그대로(static) 두고, 바탕이 보이게 옅은 판 위에 놓았습니다. */}
      <div className="bg-muted w-full rounded-lg pb-6">
        <FloatingNav position="static" filled={state === 'scrolled'}>
          <span className="font-semibold">X5</span>
          <FloatingNavLinks aria-label="구역 바로가기" value={current}>
            {SECTIONS.map((section) => (
              <FloatingNavLink
                key={section.id}
                value={section.id}
                href={`#${section.id}`}
                onClick={(event) => {
                  event.preventDefault();
                  setCurrent(section.id);
                }}
              >
                {section.label}
              </FloatingNavLink>
            ))}
          </FloatingNavLinks>
          <Button size="small" radius="pill" className="ml-auto">
            견적 시작
          </Button>
        </FloatingNav>
      </div>
    </div>
  );
}
