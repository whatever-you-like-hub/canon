# commands

**Parent context:** `../AGENTS.md`
**Generated:** 2026-11-22 · **Updated:** 2026-11-28

## Purpose
`canon` 명령의 구현이다. 각 파일은 명령 하나를 export한다. `init`과 `eject`는 소비 프로젝트(`process.cwd()`)에 파일을 쓰고, 검사 명령은 읽기만 한다.

## Key Files

| File | Description |
|------|-------------|
| `init.ts` | `canon.css`를 만든다. 내용은 `@import '@canon/tokens/css';`와 `:root` 오버라이드 주석이다. `canon.config.json`은 만들지 않는다 |
| `eject.ts` | `canon/tokens/*.json`을 복사하고 `canon/build.mjs`를 만든다. 다음 단계 안내에 `style-dictionary@<버전>`을 출력한다 |
| `check-contrast.ts` | 앱 CSS의 `:root` `--brand-*` 재정의를 설치된 `@canon/tokens` CSS에 얹어 Light·Dark 대비를 확인한다. 계산은 `packages/tokens/scripts/contrast.js`를 빌드에 포함해 토큰 테스트와 같이 쓴다. 읽지 못한 값은 `unverified`이고 종료 코드 1이다. 검증은 `scripts/cli-check-contrast.test.js` |
| `check-buttons.ts` | 같은 JSX 요소·fragment의 직접 자식인 `variant="primary"` Button이 둘 이상이면 실패한다. 소비 프로젝트의 `typescript`로 읽는다. 검증은 `scripts/cli-check-buttons.test.js` |

## For AI Agents

### Working In This Directory
- `init`은 `canon.css`가 있으면 `wx` 플래그의 `EEXIST`를 잡아 건너뛰고 종료 코드는 0이다. 다른 오류는 다시 던진다.
- `eject`는 `createRequire(path.join(cwd, 'package.json'))`로 `@canon/tokens/tokens/color.json`을 해석해 원본 JSON 디렉터리를 찾는다. JSON 파일은 `COPYFILE_EXCL`로 복사하고 이미 있으면 건너뛴다. `build.mjs`도 `wx`로 쓴다.
- `eject`의 style-dictionary 버전은 소비 프로젝트의 `@canon/tokens/package.json`의 `peerDependencies['style-dictionary']`에서 읽는다. 버전을 하드코딩하지 않는다.
- 예상된 실패(`@canon/tokens` 미설치 또는 비호환, 원본 JSON 없음)는 `fail()`이 `✗` 메시지를 출력하고 `process.exitCode = 1`로 둔다. 예상하지 못한 오류는 스택을 그대로 던진다.
- `eject`가 만드는 빌드 스크립트와 소비자 CSS 연결은 [eject 구현](eject.ts)에서 확인한다. 템플릿을 바꾸면 [패키지 소비 테스트](../../../../scripts/package-consumption.test.mjs)의 eject 검증을 확인한다.
- 출력은 `picocolors`로 성공 `✓`(green), 건너뜀 `!`(yellow), 실패 `✗`(red)를 구분한다.

## Manual Notes

이 제목 아래의 내용은 사람이 작성하며 재생성 시 보존된다.
