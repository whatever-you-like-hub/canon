---
navigation: recipe
navigationOrder: 2
---
# 생산성, 협업

이 레시피는 외부 사례를 근거로 미리 쓴 제안이다. Canon 제품에서 관측한 사용 사례가 아니므로 Canon이 채택한 규칙으로 읽지 않는다.

- [서비스별 레시피](./README.md)
- [서비스 종류별 시작 구조 결정](../decisions/service-starting-structure.md) 4절에서 근거 표기를 설명한다.

## 1. 화면의 성격

- 명령을 키보드로 실행하는 길이 화면마다 있다.
  - 근거: Linear 2019 변경 기록은 몇 번의 키 입력으로 명령을 실행할 수 있다고 설명한다.
  - 근거: Linear 2021 변경 기록은 단축키를 더 쓰게 하려고 단축키 도움말 화면을 다시 만들었다고 적는다.
- 사람, 권한, 초대 상태가 화면의 기본 자료다.
  - 근거: Notion 도움말은 멤버 목록에서 권한을 바꾸는 방법과 기간이 정해진 멤버의 대기 초대를 설명한다. Slack 도움말은 대기 중인 초대를 따로 관리하는 절차를 설명한다.
- 같은 화면에 오래 머물고 한 화면에 많은 줄을 본다.
  - 근거 없음. 이 레시피의 판단이다. 직접 읽은 사례에 체류 시간이나 밀도를 다룬 내용은 없었다.

## 2. 표현 축 기본값 제안

축의 뜻과 기준 문서는 [표현 축](../expression/README.md)에 있다.
아래 값은 모두 이 레시피의 판단이다. 외부 사례에 표현 값의 근거는 없었다.

| 축 | 제안 | 이유 |
| --- | --- | --- |
| `tint` | `cool` | 기본값 유지. |
| `shape` | `default` | 기본값 유지. |
| light·dark | 시스템 설정을 따름 | 오래 쓰는 화면이라 사용자의 설정을 따른다. |
| `brand` | 제품 색으로 `--brand-*` 재정의 | 강조 버튼에 제품 색이 쓰인다. |
| 밀도 (축 없음) | 목록과 도구 영역의 Button, IconButton은 `size="sm"` | Canon Button 문서가 `sm` 과 `xs` 를 밀도가 높은 도구 영역에 쓴다고 적는다. 화면의 대표 동작은 기본값 `lg` 를 유지한다. |
| 모션 성격 (축 없음) | 제안 없음 | 명령 창이 열리고 닫히는 속도를 고르는 축이 없다. |

## 3. 레시피: 팀원 초대하고 권한 바꾸기

팀의 관리자가 사람을 이메일로 초대하고, 이미 있는 사람의 권한을 바꾼다.
[Canon 시안 예시](https://github.com/whatever-you-like-hub/canon/blob/main/apps/drafts/drafts/team-members/brief.md)(연습용)가 같은 과업을 다룬다.

**흐름** (Notion, Slack 도움말에서 확인한 단계)
1. Notion의 멤버 목록에서 누가 있고 어떤 권한인지 본다.
2. Notion에서 이메일을 입력하고 권한을 골라 초대를 보낸다.
3. Notion에서 기간이 정해진 멤버의 초대는 상대가 수락할 때까지 대기로 보인다.
4. Slack의 대기 중인 초대 목록에서 해당 초대를 다시 보내거나 삭제한다.
5. Notion의 멤버 줄에서 권한 목록을 열어 다른 권한을 고른다.
6. Notion의 멤버 줄에서 권한 목록을 열어 워크스페이스에서 제거를 고른다.

**이 레시피의 제안**
- 초대 취소와 멤버 내보내기는 실행 전에 Dialog로 대상을 확인한다.
- Slack과 Notion 도움말 본문은 각각 초대 삭제와 멤버 제거를 고르는 단계까지 설명한다. 확인 창은 [Overlay selection guide](../patterns/overlays.md)의 문서 삭제 예시를 응용한 제안이다.

**쓰는 컴포넌트**

| 할 일 | Canon 컴포넌트 | 비고 |
| --- | --- | --- |
| 멤버 목록 | Table | 이름, 이메일, 권한을 줄마다 비교한다. 정렬은 데이터를 넘기는 쪽에서 처리한다 |
| 사람 표시 | Avatar | |
| 초대 창 | Dialog, FormLayout | 이메일과 권한을 한 열에 둔다 |
| 초대할 이메일 | TextField `type="email"` | 형식이 틀리면 `invalid` 와 `errorMessage` |
| 초대할 때 권한 고르기 | Select | 화면에 보이는 `label`을 둔다. 권한마다 설명이 길면 RadioGroup |
| 줄에서 권한 바꾸기 | [Select](../components/select.md) | 화면에 보이는 `label`은 표 안에서도 필수다. 누구의 권한인지 레이블에서 알 수 있게 쓴다 |
| 권한을 바꿀 수 없는 줄 | Select `disabled` | 이유는 `description` 에 적는다 |
| 수락 전 초대 | Badge | 대상 옆의 짧은 상태 |
| 초대 다시 보내기, 초대 취소 | Menu, MenuItem | 줄의 더보기 버튼으로 연다. 취소를 선택했을 때 Dialog를 여는 것은 이 레시피의 제안이다 |
| 내보내기 | Button `variant="destructive"` 와 Dialog | [Dialog](../components/dialog.md)의 「삭제 확인」 예시를 응용한 제안이다 |
| 초대를 보낸 결과 | ToastProvider | 방금 실행한 동작의 결과 |
| 즉시 권한 변경 실패 | Banner `tone="negative"` | 바꾸기 전 값으로 되돌리고 실패 이유를 보여 주는 것은 이 레시피의 제안이다 |

**Canon에 없는 것**
- 여러 이메일을 한 번에 넣는 입력(주소마다 조각으로 나뉘는 입력): 없음. TextField는 한 줄 텍스트이고 Tag는 표시용이다.
- 줄을 여러 개 골라 한 번에 처리하는 표: 없음. Table의 prop은 `caption`, `columns`, `rows` 뿐이다.
- 표 머리말을 눌러 정렬하는 기능: 없음.
- 초대 링크의 남은 기간을 스스로 갱신해 보여 주는 표시: 없음.

**화면 상태**
- 멤버 여러 명
- 혼자 쓰는 팀 (Canon 시안 예시의 상태)
- 수락 전 초대가 있음
- 이메일 형식이 틀림
- 이미 멤버이거나 이미 초대한 이메일 (외부 사례에서 확인하지 못함. 이 레시피의 판단)
- 권한 변경을 적용하는 중
- 권한 바꾸기 실패
- 자기 자신의 줄 (Canon 시안 예시의 가정. 사용자에게 확인받지 않았다고 적혀 있다)
- 초대가 만료됨. Slack은 초대가 30일 동안 유효하다고 적는다

## 4. 레시피: 키보드로 명령 찾아 실행하기

마우스로 메뉴를 찾는 대신 명령 창(command palette, 이름을 입력해 명령을 찾아 실행하는 창)을 연다.

**흐름** (직접 읽은 Superhuman 글과 Linear 변경 기록 기준)
1. 어느 화면에서든 같은 단축키로 명령 창을 연다. 같은 키를 다시 누르면 닫힌다.
2. 명령 이름을 입력해 목록을 좁힌다. 오타가 있어도 찾는다.
3. 지금 보고 있는 화면에 맞는 명령 묶음이 먼저 나온다.
4. 방향키로 고르고 Enter로 실행한다.
5. 명령 옆의 단축키를 보고 다음에는 바로 누른다. Linear 2019 변경 기록에 실린 화면에서 항목 옆 키 표기를 확인할 수 있다.
6. `?` 를 눌러 단축키 목록을 열고 검색한다.

**쓰는 컴포넌트**

| 할 일 | Canon 컴포넌트 | 비고 |
| --- | --- | --- |
| 단축키 표기 | Kbd | 키마다 Kbd를 쓰고 사이에 `+` 를 글자로 적는다 |
| 단축키 목록 창 | Dialog | |
| 단축키 목록의 한 줄 | List, ListItem | 명령 이름을 주 글자로, Kbd를 `trailing` 에 둔다 |
| 단축키 목록 안 검색 | TextField `type="search"` | |
| 버튼에 단축키 알려 주기 | Tooltip | `children` 은 문자열이라 Kbd를 넣을 수 없다. 단축키를 글자로 적는다 |
| 같은 명령을 마우스로 실행 | Menu, MenuItem | 더보기 버튼에 같은 명령을 둔다 |
| 명령 실행 결과 | ToastProvider | 되돌리기는 `action` 으로 둔다. 동작이 있으면 자동으로 닫히지 않는다 |
| 찾는 단축키가 없음 | EmptyState | 단축키 목록의 검색 결과가 없을 때 |

**Canon에 없는 것**
- 명령 창: 없음. [Components](../components/README.md)의 예정 후보(CommandPalette).
  - ComboBox 문서는 명령을 실행하는 목록에 Menu를 쓰라고 한다.
  - [Menu](../components/menu.md)의 「선택」은 명령 목록에 검색 입력과 보조 버튼이 있으면 [Popover](../components/popover.md)를 쓰도록 안내한다.
  - [Overlay selection guide](../patterns/overlays.md)는 Popover를 여는 위치와 Dialog가 필요한 경우를 설명한다. Popover는 버튼 옆의 작은 패널이다. 화면 가운데에 여는 명령 창을 기존 컴포넌트의 조합으로 대신할 수 있는지 확인하지 못했다.
- 화면 전체에 단축키를 등록하고 겹치는 키를 막는 기능: 없음.
- 오타를 허용하는 검색: 없음. ComboBox가 후보를 어떤 방식으로 좁히는지는 문서에 없다.
- 메뉴 항목 옆의 단축키 표시: 없음. MenuItem의 `children` 은 문자열이다.

**화면 상태**
- 명령 창이 닫혀 있음
- 열림, 입력 전(지금 화면에 맞는 명령이 먼저)
- 입력 중, 결과 있음
- 결과 없음
- 명령을 실행하는 중 (외부 사례에서 확인하지 못함. 이 레시피의 판단)
- 실행한 결과
- 지금 화면에서는 쓸 수 없는 명령. Superhuman 글은 지금 쓸 수 있는 것에 맞춰 명령을 보이거나 숨긴다고 적는다
- 편집기처럼 같은 키를 이미 다른 일에 쓰는 곳. Superhuman 글은 이때 같은 키를 한 번 더 누르면 명령 창이 열리게 하라고 제안한다

## 5. 하지 말 것

| 하지 말 것 | 근거 | 수준 |
| --- | --- | --- |
| 명령 창을 일부 화면에서만 열리게 두지 않는다. | Superhuman 글은 앱 어디서든 같은 단축키로 명령 창을 열도록 제안한다. | 직접 읽음 |
| 명령 창에 일부 명령만 넣지 않는다. | Superhuman 글은 모든 명령을 한곳에서 찾을 수 있게 하라고 제안한다. | 직접 읽음 |
| 이름을 정확히 입력해야만 찾게 하지 않는다. | Superhuman 글은 오타를 허용하는 문자열 검색을 제안한다. | 직접 읽음 |
| 수락 전 초대를 멤버와 같은 모양으로 두지 않는다. | Slack은 대기 초대를 따로 관리한다. Notion의 대기 표시는 기간이 정해진 멤버의 초대에 해당한다. 초대의 상태가 보이도록 모양을 구분하는 것은 이 레시피의 제안이다. | 이 레시피의 판단 |
| 권한 선택을 Menu로 만들지 않는다. | Canon Menu 문서: 정해진 선택지 중 하나를 골라 값으로 저장할 때는 Select를 쓴다. | Canon 문서 |
| 내보내기를 아이콘만 있는 버튼으로 두지 않는다. | Canon IconButton 문서: 되돌리기 어려운 동작이면 label이 있는 Button의 `variant="destructive"` 를 쓴다. | Canon 문서 |
| 단축키 조합을 Kbd 하나에 몰아 쓰지 않는다. | Canon Kbd 문서: 키 조합은 키마다 Kbd를 쓴다. | Canon 문서 |
| 단축키를 Tooltip에서만 알려 주지 않는다. | Canon Tooltip 문서: 중요한 안내는 화면에 보이는 텍스트로 둔다. 비활성 버튼에서는 열리지 않는다. | Canon 문서 |
| 수락 전 상태를 점의 색만으로 구분하지 않는다. | Canon StatusDot 문서: 옆 글자나 문맥 없이 점만 두지 않는다. | Canon 문서 |
| 꼭 알아야 하는 실패를 저절로 사라지는 Toast에 담지 않는다. | Canon ToastProvider 문서: 자동으로 사라지는 메시지에는 중요한 정보나 보조 동작을 담지 않는다. | Canon 문서 |
| 자기 자신의 권한을 줄에서 바로 바꾸게 두지 않는다. | Canon 시안 예시(연습용)의 가정이다. 외부 사례에서는 확인하지 못했다. | 이 레시피의 판단 |

## 6. 함께 보는 패턴

- 초대 양식을 구성할 때는 [Settings screen example](../patterns/settings-screen.md)의 입력과 저장 예시를 참고한다.
- [Save feedback guide](../patterns/save-failure.md)의 승인 범위는 저장 버튼으로 제출하는 폼이다. 줄에서 권한을 즉시 바꾸는 흐름의 실패 표시는 미정이다.
- 초대 창이나 별도 확인을 어디에서 열지는 확정 전인 [Overlay selection guide](../patterns/overlays.md)를 참고한다.

## 7. 근거 사례

**직접 읽음** (2027-01-02 확인)
- [Superhuman: How to build a remarkable command palette](https://blog.superhuman.com/how-to-build-a-remarkable-command-palette/) · 2021-10-12. 어디서나 같은 단축키, 모든 명령, 오타 허용 검색, 화면에 맞는 명령.
- [Linear Changelog: New command menu](https://linear.app/changelog/2019-12-18-new-command-menu) · 2019-12-19. 본문은 명령 묶음과 순서를 설명한다. 게시물의 화면은 명령 항목 옆 단축키를 보여 준다.
- [Linear: Building contextual menus](https://linear.app/now/invisible-details) · 명령 창을 여는 조합을 `Cmd + K` 또는 `Ctrl + K`로 설명한다.
- [Linear Changelog: Keyboard shortcuts help](https://linear.app/changelog/2021-03-25-keyboard-shortcuts-help) · 2021-03-25. `?` 로 여는 단축키 도움말과 검색.
- [Notion Help: Manage members, admins & guests in Notion](https://www.notion.com/help/add-members-admins-guests-and-groups) · 이메일로 추가, 추가할 때 권한 고르기, 줄의 목록에서 권한 바꾸기와 멤버 제거. 수락 전 대기는 기간이 정해진 멤버의 초대에서 설명한다. 게시일 없음.
- [Slack Help: Invite new members to your workspace](https://slack.com/help/articles/201330256-Invite-new-members-to-your-workspace) · 멤버와 게스트 고르기, 대기 중인 초대 다시 보내기, 30일 유효. 게시일 없음.
- [Slack Help: Manage pending invitations and invitation links for your workspace](https://slack.com/intl/en-gb/help/articles/360060363633-Manage-pending-invitations-and-invitation-links-for-your-workspace) · 대기 중인 초대 목록에서 재전송 또는 삭제를 고르는 방법. 게시일 없음.

**확인 못 함**
- 마지막 관리자의 권한을 바꾸거나 내보낼 때의 처리. Notion 도움말에 없었다.
- 자기 자신의 권한 바꾸기를 막는지. 읽은 도움말에 없었다.
- 체류 시간, 화면 밀도를 다룬 공개 글.
- 함께 편집 중인 사람 표시(presence), 댓글과 멘션 사례. 찾지 않았다.

## 8. 정하지 않은 것

- 명령 창을 Canon이 제공할지, 스타터가 직접 그릴지.
- 표의 줄 안에서 화면에 보이는 Select 레이블의 문구와 배치.
- 초대 만료와 재전송, 마지막 관리자의 처리. Canon 시안 예시도 정하지 않은 것으로 남겼다.
- 혼자 쓰는 팀에서 초대를 어떻게 권할지. 표에 자기 줄이 남으므로 EmptyState의 쓰임(표시할 내용이 없는 영역)과 맞는지 정하지 않았다.
