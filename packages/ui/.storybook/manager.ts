import { addons } from 'storybook/manager-api';
import { create, getPreferredColorScheme } from 'storybook/theming';

/*
 * Storybook 바깥 틀(사이드바·툴바·패널)의 테마. 색은 DESIGN.md 토큰과 같은 값이다(매니저는 앱 CSS 변수를 읽지 못해 값을 옮겨 적는다).
 * 커스텀 테마는 밝기가 고정되므로 처음 열 때 OS 설정을 보고 둘 중 하나를 고른다. 미리보기의 테마는 툴바(라이트/다크)로 따로 바꾼다.
 */
const FONT_BASE =
  "-apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Segoe UI', system-ui, sans-serif";
const FONT_CODE = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

const brand = {
  brandTitle: 'design-monogatari',
  brandUrl: './?path=/story/파운데이션-소개--가이드',
  brandTarget: '_self',
};

const light = create({
  base: 'light',
  ...brand,
  brandImage: './brand-light.svg',
  colorPrimary: '#0066cc',
  colorSecondary: '#0066cc',
  appBg: '#f5f5f7',
  appContentBg: '#ffffff',
  appPreviewBg: '#ffffff',
  appHoverBg: '#e3e3e7',
  appBorderColor: '#d2d2d7',
  appBorderRadius: 11,
  fontBase: FONT_BASE,
  fontCode: FONT_CODE,
  textColor: '#1d1d1f',
  textInverseColor: '#ffffff',
  textMutedColor: '#6e6e73',
  barBg: '#ffffff',
  barTextColor: '#6e6e73',
  barHoverColor: '#0066cc',
  barSelectedColor: '#0066cc',
  buttonBg: '#f5f5f7',
  buttonBorder: '#d2d2d7',
  booleanBg: '#f5f5f7',
  booleanSelectedBg: '#ffffff',
  inputBg: '#ffffff',
  inputBorder: '#d2d2d7',
  inputTextColor: '#1d1d1f',
  inputBorderRadius: 11,
});

const dark = create({
  base: 'dark',
  ...brand,
  brandImage: './brand-dark.svg',
  colorPrimary: '#8ab5ff',
  colorSecondary: '#003cff',
  appBg: '#121315',
  appContentBg: '#000000',
  appPreviewBg: '#000000',
  appHoverBg: '#1f1f22',
  appBorderColor: '#393a3f',
  appBorderRadius: 11,
  fontBase: FONT_BASE,
  fontCode: FONT_CODE,
  textColor: '#eeeef0',
  textInverseColor: '#000000',
  textMutedColor: '#b2b3bd',
  barBg: '#121315',
  barTextColor: '#b2b3bd',
  barHoverColor: '#8ab5ff',
  barSelectedColor: '#8ab5ff',
  buttonBg: '#1f1f22',
  buttonBorder: '#393a3f',
  booleanBg: '#1f1f22',
  booleanSelectedBg: '#393a3f',
  inputBg: '#121315',
  inputBorder: '#393a3f',
  inputTextColor: '#eeeef0',
  inputBorderRadius: 11,
});

addons.setConfig({
  theme: getPreferredColorScheme() === 'dark' ? dark : light,
  sidebar: { showRoots: true },
  layoutCustomisations: {
    // 파운데이션 페이지는 읽는 문서라 조작할 인자가 없다. 빈 Controls 패널 대신 화면을 넓게 쓴다.
    showPanel(state, defaultValue) {
      return state.storyId?.startsWith('파운데이션-') ? false : defaultValue;
    },
  },
});
