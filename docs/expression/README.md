---
navigation: foundation
navigationOrder: 6
---
# 표현 축

표현(expression)은 같은 컴포넌트와 semantic 토큰을 두고 제품의 인상을 바꾸는 조절값입니다.

## 1. 지금 있는 축

| 축 | 값 | 바꾸는 것 | 웹에서 고르는 곳 | 기준 문서 |
| --- | --- | --- | --- | --- |
| `tint` | `cool`(기본), `warm` | 중립 면의 색조 | `html`의 `data-tint` | [Color](../foundations/color.md)의 「Theme axes」 |
| `brand` | `default` | 링크, 포커스, 강조 버튼에 쓰이는 `brand/50`에서 `brand/1000`까지의 색상 램프 | 전역 CSS의 `:root`에서 `--brand-*` 재정의 | [Color](../foundations/color.md)의 「Theme axes」 |
| `shape` | `default`(기본), `sharp` | 모서리 반경 단계 | `html`의 `data-shape` | [Color](../foundations/color.md)의 「4. Size tokens」 |
| light·dark | 시스템 설정을 따름 | semantic 색 전체 | `html`의 `data-theme`으로 고정 | [토큰 빌드 스크립트](../../packages/tokens/scripts/build.js)의 CSS 출력 |

**축마다 확인할 점**

- `tint`는 `background/low`, `surface/*`, `border/default`·`emphasis`·`disabled`, `control/neutral`, `control/disabled`에 영향을 줍니다.
  - 다크 모드에서는 `cool`과 `warm`이 같은 중립색을 씁니다. [Mobile tokens](../decisions/mobile-tokens.md)
- `brand`의 기본값은 회색 팔레트입니다.
  - 라이트의 링크와 포커스는 `--brand-600`을 씁니다. 강조 버튼은 라이트에서 `--brand-1000`, 다크에서 `--brand-400`을 씁니다.
  - 브랜드 모드를 추가할 때는 `data-brand="<mode>"`를 씁니다. 현재 제공하는 모드는 `default`입니다.
  - 브랜드 색을 재정의한 뒤 `canon check-contrast`로 대비를 확인합니다.
- `shape`의 단계별 반경은 [Color](../foundations/color.md)의 「4. Size tokens」에서 확인합니다.
  - 옛 값 `data-shape="soft"`는 기본 모서리를 씁니다.
- light·dark는 semantic 토큰의 두 모드입니다. `data-theme`을 생략하면 시스템 설정을 따르고 `data-theme="light"`로 밝은 모드에 고정할 수 있습니다.

**적용 위치**

- 웹은 테마 속성을 최상위 `html`에 둡니다. [토큰 사용 규칙](https://github.com/whatever-you-like-hub/canon/blob/main/packages/tokens/AGENTS.md)
- 모바일은 앱 루트에서 고릅니다. [Mobile tokens](../decisions/mobile-tokens.md)의 결정 7, 9, 10을 확인합니다.
- 현재 지원 범위는 화면 하나에 표현 값 한 벌입니다.

## 2. 없는 축

| 축 | 지금 있는 것 | 없는 것 |
| --- | --- | --- |
| 밀도 | 컴포넌트별 `size` prop, `control/height` 네 단계, 고정된 `spacing` 스케일 | 화면 전체의 밀도를 한 번에 바꾸는 축 |
| 대비 | 토큰 빌드의 WCAG 대비 검사, `canon check-contrast`, 일부 컴포넌트의 `forced-colors` 대응 | 더 높은 대비를 고르는 축. `prefers-contrast` 대응은 미확인 |
| 서체 조합 | 본문 Pretendard Variable, 모노 스택(JetBrains Mono, Orbit) | 제목과 본문의 서체 조합을 바꾸는 축 |
| 모션 성격 | 시간·곡선·쓰임을 정하는 모션 토큰과 모션 감소 대응 | 빠르게·차분하게 같은 성격을 고르는 축 |
| 이미지 톤 | Thumbnail, AspectRatio, Avatar의 틀과 비율 | 사진과 일러스트의 색감, 자르는 방식, 처리 기준 |

- `forced-colors` 대응을 확인한 컴포넌트는 AvatarGroup, ProgressBar, SegmentedControl, Slider, StatusDot, ToggleButton입니다.
- 제품별 브랜드 테마 묶음과 아트 디렉션 지침은 아직 정하지 않았습니다.

## 3. 밀도와 size

- 컴포넌트의 밀도는 각 컴포넌트의 `size`로 고릅니다. [Component Properties](../foundations/properties.md)의 「Shared contract」에서 확인합니다.
- 표현 축으로서의 밀도는 화면 전체에 적용되는 값이며 현재 제공하지 않습니다.
- 레시피의 밀도 칸은 해당 과업에서 쓸 컴포넌트별 `size` 제안입니다.
- 모바일 터치 영역 하한은 밀도와 관계없이 [Mobile foundation](../decisions/mobile-foundation.md)의 결정 6을 따릅니다.

## 4. 레시피에서 쓰는 법

- [레시피](../recipes/README.md)는 `tint`, `shape`, light·dark, `brand`의 값을 기본값 제안으로 적습니다.
- 제공하지 않는 축은 「축 없음」으로 표시합니다. 필요한 인상은 글로 남깁니다.
- 화면 하나에 표현 값 한 벌을 제안합니다.
