# @libitums/ui-lynx

libitum 디자인 시스템 토큰과 아이콘을 사용하는 ReactLynx 컴포넌트 패키지다. 현재 공개
컴포넌트는 `Button`, `BackHeader`, `StatusIndicator`, `RoundButton`, `ProgressHeader`,
`PageIndicator`, `BottomNavigator`, `StepIndicator`, `BottomSheet`, `CompactNumericInput`,
`Card`, `ChatBubble`, `VisualNovelDialog`, `TextField`, `AnswerLabel`, `Overlay`, `Fog`, `Tooltip`,
`Avatar`, `Dialog`, `OptionSelector`, `LearningUnit`, `SpecialUnit`, `SettingsCell`·`SettingsGroup` 등이 있다.

공통 타이핑 훅 `useTypewriter`는 `@libitums/ui-lynx/typewriter`에서 가져온다.
`text`, `intervalMs`(기본 `motion.duration.reveal` = 35ms — 같은 값이 `defaultRevealIntervalMs`로
export된다), `resetKey`, `enabled`, `reducedMotion`을 받고
`visibleText`, `visibleCharacterCount`, `isComplete`, `finish()`를 반환한다.
`text`나 `resetKey`가 바뀌면 재시작하고, 완료·언마운트 시 타이머를 정리한다.
`enabled={false}`, `reducedMotion={true}`, `intervalMs={0}`은 즉시 전체를 표시한다.
`reducedMotion`을 생략하면 감싸는 `MotionProvider`의 값을 따른다(Provider가 없으면 `standard` —
아래 「Motion」). 속도나 모션 옵션을 바꿔도 재시작한다. 글자 수는 Unicode code point 단위이므로
surrogate pair는 보존하지만 ZWJ 이모지·결합 문자는 여러 단계로 표시될 수 있다.

```tsx
import { useTypewriter } from "@libitums/ui-lynx/typewriter";

function TypedLine({ text }: { text: string }) {
  const typing = useTypewriter({ text });
  return (
    <text accessibility-label={text} bindtap={typing.finish}>
      {typing.visibleText || "\u200B"}
    </text>
  );
}
```

`VisualNovelDialog`에는 원문 `line`을 그대로 전달하고 `reveal="typewriter"`,
`status={typing.isComplete ? "ready" : "revealing"}`,
`visibleCharacterCount={typing.visibleCharacterCount}`를 연결한다. 그러면 접근성 이름은
전체 문장을 유지하고 번역과 계속 표시는 출력 완료 후 나타난다.

`ChatBubble`은 `reveal="typewriter"`를 지정하면 같은 훅으로 메시지를 출력한다.
`intervalMs`, `reducedMotion`(생략하면 `MotionProvider`의 값)을 지원하고 번역은 완료 후 표시한다. 기본은 즉시 표시이며,
새 상대 메시지에만 켜고 보낸 메시지·과거 대화는 기본값을 사용한다.
말풍선은 전체 문장·번역 공간을 처음부터 확보하고 글자만 표시하므로 타이핑 중 크기와
위치가 변하지 않는다. `VisualNovelDialog`도 번역과 계속 표시 공간까지 미리 확보한다.
`onRevealComplete`는 타이핑이 완료될 때 호출된다. 콜백은 ReactLynx 백그라운드 함수로 선언한다.

컴포넌트가 스스로 짓는 기본 문구(접근성 접미 `, selected` · `, loading` · 상태 이름 등)는 **영어**다. 소비 앱의
UI 언어로 바꿔 넘기는 주입 경로는 아직 없고, 영어 밖 언어를 여는 변경이 먼저 세운다
(FE 저장소 `docs/adr/0031-ui-language-catalog.md` D6).

시각·상태 계약은 `libitums/design-system`의 대응 `components/**/*.md`가 원본이다. 현재
구현은 revision `87c1b0d2b745429be9b586cef772deb6c8707ab6`을 기준으로 보정했다.
Bottom Navigator는 2026-09-11의 `main` revision
`2144145cd7ffb5777cf2b74e2fec5474eb0adc14`를 기준으로 추가했다.
Bottom Sheet는 `components/bottom-sheet.md` revision
`3f7ed6d17df769e37215adb40f7abfc2e1174fd1`을 기준으로 추가했다.
Text Field는 `components/text-field.md` revision
`1ba6b55103663c407f073f9ede3a2e700bf9b722`을 기준으로 한다.
Visual Novel Dialog는 `components/visual-novel-dialog.md` revision
`99d1bfbef981d3cdf225a0bad337f3aa3a7b0d55`를 기준으로 한다.
Round Button·Bottom Navigator·Bottom Sheet·Overlay의 불투명도는 `foundations/opacity.json`과
각 컴포넌트 문서를 갱신한 revision `133322d7b080e464303a38456f4da45c8accdda9`를 기준으로 한다.
Tooltip은 `components/tooltip.md` revision
`5c7bce3eb2c0d214de78bcec0c52d7b7395e8a19`을 기준으로 한다.
Fog는 최신 `main`의 `components/fog.md` revision
`456a121fdfee60dfceaba2ac8f9e989a1275c066`을 기준으로 한다.
Avatar는 `components/avatar.md` revision
`666d2fc6e50a8cc3aaf49aaad7148e94a4abc14e`을 기준으로 한다.
Option Selector는 `components/option-selector.md` revision
`456a121fdfee60dfceaba2ac8f9e989a1275c066`을 기준으로 한다.
Learning Unit은 `components/learning-unit.md` revision
`01d3a3c`을 기준으로 한다.
Special Unit은 `components/special-unit.md` revision
`f3271ae`을 기준으로 한다 — 아이콘만 벗어난다(오각 별, [`docs/special-unit.md`](docs/special-unit.md)).
Settings Cell은 `components/settings-cell.md` revision
`38a3c34`을 기준으로 한다.

`SettingsCell`은 Navigation 또는 Toggle 행을 한 개의 조작 대상으로 제공한다. Toggle은
`checked`와 `onChange`를 외부에서 제어하며, 그룹 안에서는 모든 행의 Avatar 유무를 통일한다.
현재 Lynx 접근성 trait에는 `switch`·`list`가 없어 Toggle은 button trait과 상태 낱말을
포함한 접근성 이름으로 제공한다. Android에는 `switch` 역할 설명도 전달한다.

```tsx
import { SettingsCell, SettingsGroup } from "@libitums/ui-lynx/settings-cell";
import "@libitums/ui-lynx/settings-cell/styles.css";

<SettingsCell trailing="toggle" title="자동 재생" checked={autoplay} onChange={setAutoplay} />;
<SettingsGroup
  accessibilityLabel="계정 설정"
  items={[
    { id: "profile", trailing: "navigation", title: "프로필", onNavigate: openProfile },
    {
      id: "language",
      trailing: "navigation",
      title: "언어",
      value: "한국어",
      onNavigate: openLanguage,
    },
  ]}
/>;
```

```tsx
import { Button } from "@libitums/ui-lynx/button";
import { ProgressHeader } from "@libitums/ui-lynx/progress-header";
import { PageIndicator } from "@libitums/ui-lynx/page-indicator";
import "@libitums/ui-lynx/styles.css";

<Button label="계속하기" variant="brand" bindtap={handleContinue} />;
<ProgressHeader
  title="오늘의 학습"
  activity="1단계"
  progress={42}
  exitAccessibilityLabel="학습 나가기"
  motion="standard"
  onExit={handleExit}
/>;
<PageIndicator pageCount={4} currentPage={2} />;
```

`Button`의 `underlay`는 surface 안 라벨 · 아이콘 아래에 깔리는 층이다(예: 저절로 넘김을 알리는 진행 채움).
surface 모양으로 잘리고 접근성 트리 밖이며, 층의 모양 · 움직임은 소비자가 정한다.

`AnswerLabel`은 한 문제의 답안 판정을 나타내는 비조작 표시 요소다. Pending에는 과제별
`label`이 필요하고 Correct·Incorrect는 각각 `Correct`, `Incorrect`를 기본으로 쓴다.
`result`, `emphasis`, `size`는 독립적으로 조합하며 판정 tone과 icon은 component가 결정한다.

```tsx
import { AnswerLabel } from "@libitums/ui-lynx/answer-label";

<AnswerLabel result="pending" label="잘 들어 보세요" />;
<AnswerLabel result="correct" emphasis="subtle" size="s" contextLabel="3번 문제" />;
```

`OptionSelector`는 2개 이상의 텍스트 선택지를 묶는 controlled 선택 control이다. `selectedIds`와
`onChange`로 선택을 소유하고, Variant·Size·Selection·Commit·Layout·Content language를 독립적으로
조합한다. Multiple은 Deferred만, Immediate는 Single만 허용하며 Immediate는 선택 직후
`onCommit(id)`을 호출한다. 제출 뒤에는 `committed`로 모든 항목을 Disabled로 전환한다.
Enabled · Unselected 항목은 누르는 동안 variant별 pressed 색에 더해 95 %로 줄어들고(`motion.scale.pressed`),
`reduced`에서는 색만 바뀐다(막 없음 — 표지는 컨테이너 루트에 난다).

```tsx
import { OptionSelector } from "@libitums/ui-lynx/option-selector";

<OptionSelector
  groupLabel="알맞은 응답을 고르세요"
  options={[
    { id: "coffee", label: "Coffee, please" },
    { id: "tea", label: "Tea, please" },
  ]}
  selectedIds={selectedIds}
  onChange={setSelectedIds}
  contentLanguage="learning"
  languageTag="en-US"
/>;
```

`LearningUnit`은 학습 목록의 원형 단위 control이다. 제목·진행 문구·연결선은 상위 목록이
조합하며, 컴포넌트는 상태별 Ring·Surface·Icon과 선택적인 Narrative 배지만 소유한다.
상태는 `default | available | active | clear | checking`이고, `checking`(상위 목록이 상태를 아직 모름)은
누를 수 없고 접미사 `loading`을 단다 — 상세는 [`docs/learning-unit.md`](docs/learning-unit.md).
ReactLynx의 focus-visible 상태는 제품 host가 `focused`로 전달한다.

```tsx
import headset from "@libitums/icons/lynx/headset";
import { LearningUnit } from "@libitums/ui-lynx/learning-unit";

<LearningUnit
  accessibilityLabel="1단원 쇼핑 표현 듣기"
  icon={headset}
  status="active"
  narrative="narrative"
  bindtap={startUnit}
/>;
```

`SpecialUnit`은 학습 목록에서 레슨이 아닌 단위를 나타내는 124px 자리의 둥근 사각 control이다. 면 · 오른쪽 아래
두께(별도 view) · 고정 아이콘(오각 별)만 소유하고 아이콘 prop이 없다. 상태는 `default | checking | available | active | clear`이고
자물쇠 · tick · 배지 없이 색으로만 보이며, 접근성 이름 뒤 접미사(`locked` · `loading` · `current` · `completed`)로 전달한다.
보조 라벨 · 제목 · 이름의 접두는 상위 목록이 조합한다 — 상세는 [`docs/special-unit.md`](docs/special-unit.md).

```tsx
import { SpecialUnit } from "@libitums/ui-lynx/special-unit";
import "@libitums/ui-lynx/special-unit/styles.css";

<SpecialUnit
  id="tutorial-intro"
  accessibilityLabel="special, Episode intro"
  status="available"
  bindtap={openCover}
/>;
```

`Avatar`는 이미지가 성공하기 전까지 이름의 Initials 또는 Placeholder를 유지한다. 옆에 이름이
함께 보이는 조합에서는 중복 낭독을 피하도록 `accessibility="hidden"`을 사용한다.

```tsx
import { Avatar } from "@libitums/ui-lynx/avatar";
import "@libitums/ui-lynx/avatar/styles.css";

<Avatar imageSource={profileUrl} name="Kim Ray" size="md" />;
```

Correct·Incorrect로 바뀔 때의 정중한 announcement는 제품 host가 결과 전환과 함께 한 번
호출한다. `contextLabel`은 여러 문제가 한 화면에 있을 때 판정의 접근성 문맥을 제공한다.

`CompactNumericInput`은 0–9 중 한 자리 숫자만 받는 native input이다. Placeholder는 예시일
뿐 값으로 전달되지 않으며 접근성 이름은 반드시 제공한다.

```tsx
import { CompactNumericInput } from "@libitums/ui-lynx/compact-numeric-input";
import "@libitums/ui-lynx/styles.css";

<CompactNumericInput
  accessibilityLabel="반복 횟수"
  placeholder="0"
  size="m"
  bindinput={handleInput}
/>;
```

`BottomSheet`는 Scrim 탭, 닫기 버튼, Handle을 아래로 48px 이상 끌기로 닫을 수 있다.
첫 번째 Action은 Brand Button M/Fill로 렌더되며, 두 번째 이후 Action은 Subtle Button
M/Fill로 8px 간격을 두고 세로 배치된다.
본문만 스크롤되고 action 영역은 safe area 위의 시트 하단에 고정된다.
시트가 열린 동안 배경 subtree를 접근성 트리에서 숨기고 닫힌 뒤 trigger focus를 복원하는 일은
제품 host가 맡으며, VoiceOver/TalkBack의 modal focus 이동은 제품 route에서 실기기로 검증한다.

```tsx
import { BottomSheet } from "@libitums/ui-lynx/bottom-sheet";
import "@libitums/ui-lynx/bottom-sheet/styles.css";

<BottomSheet
  overline="학습 도구"
  title="잠깐 쉬어 갈까요?"
  description="오디오를 다시 듣고 이어서 학습할 수 있어요"
  closeAccessibilityLabel="복습 시트 닫기"
  actions={[{ id: "replay", label: "오디오 다시 듣기", bindtap: handleReplay }]}
  ondismiss={handleDismiss}
/>;
```

`BottomNavigator`는 3~5개의 icon-only 목적지를 표시하며 enabled item 하나를 `selectedId`로
가리킨다. disabled 목적지는 비어 있지 않은 `disabledReason`을 함께 제공해야 한다.

```tsx
import home from "@libitums/icons/lynx/house";
import map from "@libitums/icons/lynx/map";
import { BottomNavigator } from "@libitums/ui-lynx/bottom-navigator";
import "@libitums/ui-lynx/bottom-navigator/styles.css";

<BottomNavigator
  items={[
    { id: "home", accessibilityLabel: "홈", icon: home },
    { id: "journey", accessibilityLabel: "여정", icon: map },
  ]}
  selectedId="home"
  bindselect={handleSelect}
/>;
```

`StepIndicator`는 2–5단계의 고정된 순서형 흐름을 표시한다. `totalSteps`는 2–5 정수이고
`currentStep`은 1–`totalSteps` 정수다. 원은 이동 control이 아니다. 전체 줄은
`Step 2 of 4`처럼 하나의 상태로 노출된다. root와 전용 subpath는 같은 구현과 타입을
내보낸다.

```tsx
import { StepIndicator } from "@libitums/ui-lynx/step-indicator";
import "@libitums/ui-lynx/styles.css";

<StepIndicator currentStep={2} totalSteps={4} />;
```

`Dialog`는 사용자가 1~2개 action 중 하나를 선택할 때까지 진행을 막는 modal이다. Scrim
탭으로 닫히지 않으며 공용 `Overlay`의 Screen · Dialog · Dismiss None 조합을 사용한다. 두
action은 제품 결정에 따라 위에서부터 Brand, Subtle 순서다. `phase`는 진입·표시·퇴장 전환을
명시하고 `data-cancelactionid`는
뒤로가기·ESC를 연결할 때 실행할 아래쪽 action id를 노출한다. action 중 하나라도
`loading`이면 취소 경로가 없어 속성이 없다(뒤로가기·ESC 무시). 모든 action이 `disabled`이고
`loading`도 아니면 계약 오류이며, 하나가 `loading`이면 나머지가 `disabled`여도 유효하다. 배경 접근성 숨김과 닫힌 뒤
focus 복원은 Dialog를 여는 소비 화면이 소유한다.

```tsx
import { Dialog } from "@libitums/ui-lynx/dialog";
import "@libitums/ui-lynx/dialog/styles.css";

<Dialog
  title="학습을 그만둘까요?"
  description="지금까지의 진행 내용이 사라져요"
  actions={[
    { id: "continue", label: "계속 학습하기" },
    { id: "quit", label: "그만두기" },
  ]}
  bindaction={handleDialogAction}
/>;
```

`Overlay`는 dim/blur와 입력 차단만 소유한다. foreground surface는 sibling으로 두며 Screen은
`sheet | dialog`, Area는 부모의 bounded 영역을 따른다. Area 부모는 `position: relative`와
`overflow: hidden`을 제공해야 한다.

```tsx
import { Overlay } from "@libitums/ui-lynx/overlay";
import "@libitums/ui-lynx/overlay/styles.css";

<Overlay scope="screen" surface="sheet" dismiss="tap" binddismiss={handleDismiss} />;
```

`Fog`는 스크롤 영역 가장자리의 콘텐츠가 이어짐을 알리는 비조작 gradient다. 표시 여부와
스크롤 가능성 판단은 host가 소유하며, Start/End는 `layoutDirection`에 따라 논리 방향으로
배치된다.

```tsx
import { Fog } from "@libitums/ui-lynx/fog";
import "@libitums/ui-lynx/fog/styles.css";

<Fog direction="bottom" size="m" color="surface-default" visibility="visible" />;
```

`Card`는 Media, Content, Header, Body, BodyText, Footer를 필요한 만큼 조합하는 compound
component다. Interactive Card는 접근성 이름과 role, tap handler가 필수이며 Header에 이동
화살표를 자동으로 표시한다. Interactive 안에는 Footer나 별도 trailing control을 둘 수 없다.

```tsx
import { Card } from "@libitums/ui-lynx/card";
import "@libitums/ui-lynx/card/styles.css";

<Card
  interaction="interactive"
  accessibilityLabel="오늘의 학습"
  accessibilityDescription="새로운 표현 5개"
  accessibilityRole="link"
  bindtap={handleOpen}
>
  <Card.Content>
    <Card.Header overline="추천" title="오늘의 학습" />
    <Card.Body>
      <Card.BodyText>카페에서 쓰는 표현을 연습해 보세요</Card.BodyText>
    </Card.Body>
  </Card.Content>
</Card>;
```

`ChatBubble`은 Bubble 안에 Message만 렌더하고 speaker는 접근성 이름에 사용한다. Speaker,
Avatar, Timestamp, Delivery status, Action의 시각 요소는 상위 Message item이 조합한다.

```tsx
import { ChatBubble } from "@libitums/ui-lynx/chat-bubble";
import "@libitums/ui-lynx/chat-bubble/styles.css";

<ChatBubble direction="outgoing" message="곧 도착해요" speaker="나" size="m" delivery="sent" />;
```

`VisualNovelDialog`는 장면 위의 대사 패널과 텍스트만 소유한다. 진행 timer, tap/keyboard
입력, 선택지와 장면 이미지는 제품 host가 소유하며, Avatar는 32px slot으로 조합한다.

```tsx
import { VisualNovelDialog } from "@libitums/ui-lynx/visual-novel-dialog";
import "@libitums/ui-lynx/visual-novel-dialog/styles.css";

<VisualNovelDialog
  variant="speech"
  speakerName="Aria"
  line="We meet again under the moonlight."
  accessibilityLabel="Aria: We meet again under the moonlight."
/>;
```

Typewriter의 `visibleCharacterCount`는 대사 전환 시점의 상태 경합에도 안전하도록 현재 문장 길이
범위로 clamp한다. 번역된 접근성 문장 형식이 필요하면 호스트가 `accessibilityLabel`을 제공한다.

`aside`(Speech/Thought 전용)는 화자 줄과 대사 줄 사이에 서는 작은 기울임 지문이고, `asideTranslation`은
그 아래 같은 모양의 둘째 줄이다(`aside`가 있어야 한다). 기본 접근성 이름은 `화자, 지문: 대사`
순서로 지문을 읽는다. Narration에는 지문 자리가 없고 주면 던진다.

`romanization`(FE 확장, 2026-11-24)은 대사 바로 아래 · 구분선 위의 기울임 로마자 줄이다(순서: 대사 → 로마자 → 구분선 → `translation`).
`headerSwitch: { label, checked, stateLabel, onChange }`(FE 확장, 같은 날)는 이름 줄 오른쪽(Narration은 맨 위 줄 오른쪽)에 「글자 + 스위치」를
세운다. 누르면 `onChange(!checked)`만 부르고 `bindtap`으로 번지지 않는다. 스위치가 있으면 루트 대신 상자 전체를 덮는 낭독 요소
(`ui-lynx-visual-novel-dialog-reading`)가 대사 이름을 진다 — iOS에서 접근성 요소 안의 스위치에 닿을 수 없어서다. 앱 ADR-0188 개정 D7.

`EpisodeHeader`는 에피소드 띠다(2026-10-16 — 앞선 흰 면 · 가운데 정렬 카드를 바꿨다). 면은 `brand-primary`(테두리 없음 · `radius-xl` ·
안쪽 여백 16 / 20 / 16), 글자는 전부 `white`이고 왼쪽 정렬이다. **폭은 부모가 정한다** — 컴포넌트가 폭을 고정하지 않는다. 순서는 설명 줄
(`episodeLabel` 그대로, `body-s`) → 제목(`accent-chapter`) → 진행 줄(막대 `flex: 1` · 높이 10 · 트랙 `brand-reward-border` · 채움 `white` · 별 없음,
숫자 `body-s`)이다. `episodeLabel`은 호출자가 만든 문장 조각(예: `Episode 1, unit 02`)이라 접근성 이름의 구분자가 쉼표다 —
`<episodeLabel>, <title>, <n> of <m> unit(s) completed`. 흰 글자 / `brand-primary`는 3.02:1로 본문 대비 미달이고 사용자가 수용했다
(ADR-0025 D0 적용 기록). 앱의 쓰임은 ADR-0062 D13.

2026-10-16 정리: `titleLines` · `titleSize` · `progressPending`(자리 막대 포함) prop을 걷었다. 앱의 맵 띠는 스텝 말풍선이 열린 동안만 서고
그때 진행을 아는 상태라 이 셋을 쓰는 길이 없어졌다(ADR-0062 D13). 진행 숫자의 글자색은 2026-10-16 띠 개편에서 `white`가 됐다.

`TextField`는 native 단일 행 입력을 사용하며 label 또는 `accessibilityLabel` 중 하나를
필수로 받는다. Prefix/Suffix/Icon/Action, Helper/Error, Counter를 선택적으로 조합하고
Disabled → ReadOnly → Error → Focused → Content 순서로 시각 상태를 결정한다.

```tsx
import { TextField } from "@libitums/ui-lynx/text-field";
import "@libitums/ui-lynx/text-field/styles.css";

<TextField
  label="이메일 주소"
  qualifier="필수"
  purpose="email"
  placeholder="예: name@example.com"
  supporting={{ kind: "helper", message: "로그인할 주소를 입력해 주세요." }}
/>;
```

2026-11-12: `bindkeyboardheightchange(height)`를 더했다. 이 칸이 띄운 시스템 키보드 높이(내려가면 0)를 `<input>`의
`keyboardheightchange`(iOS · Android)에서 받아 넘긴다. 호스트가 키보드에 화면을 줄이지 않으므로, 화면 아래에 붙은 시트처럼
가려질 수 있는 소비자가 그 높이만큼 비우는 데 쓴다(앱의 에피소드 설문 글 단계, ADR-0036 ⟨2026-11-12⟩).
높이는 레이아웃 px다 — Android의 물리 픽셀은 `SystemInfo.pixelRatio`로 나눈다(`keyboardHeightInLayoutUnits`). 같은 날 `id`(native
`<input>`의 id — 접근성 초점 대상)를 더했고, 포커스 링의 `box-shadow` 층을 처음부터 투명하게 두도록 바꿨다 — 포커스 순간 그림자가 새로
생기면 Android Lynx가 입력을 다시 붙여 첫 탭 초점이 풀렸다.

`Tooltip`은 Message와 배치 표현만 소유한다. 트리거와 pointer/focus/press/programmatic 열기,
ESC·뒤로가기·outside tap dismiss, Auto timer는 제품 host가 소유한다. host가 trigger, bubble,
boundary의 측정을 모두 완료한 뒤 geometry를 `resolveTooltipLayout`에 넘기면 Flip·Shift와 Arrow
fallback 결과를 `layout`으로 전달할 수 있다. 측정 전에는 resolver를 호출하지 않고 CSS 배치를 쓴다.

```tsx
import { Tooltip, resolveTooltipLayout } from "@libitums/ui-lynx/tooltip";
import "@libitums/ui-lynx/tooltip/styles.css";

const layout = resolveTooltipLayout({ trigger, bubble, boundary, placement: "top" });
<Tooltip message="힌트를 확인해 보세요" placement="top" tone="brand" layout={layout} />;
```

`RoundButton`은 root와 전용 subpath에서 같은 구현과 타입을 내보낸다. 아이콘 전용 control이므로
비어 있지 않은 `accessibilityLabel`을 반드시 제공한다.

```tsx
import info02 from "@libitums/icons/lynx/info-02";
import { RoundButton } from "@libitums/ui-lynx/round-button";
// 또는: import { RoundButton } from "@libitums/ui-lynx";
import "@libitums/ui-lynx/styles.css";

<RoundButton
  accessibilityLabel="정보"
  icon={info02}
  variant="brand"
  size="m"
  bindtap={handleInfo}
/>;
```

## Motion

`@libitums/ui-lynx/motion`(root에서도 재수출)은 컴포넌트들이 공유하는 움직임 정책 하나를 내려
준다. 패키지 안의 첫 교차 컴포넌트 Context다.

- `Motion = "standard" | "reduced"`. `<MotionProvider motion={…}>`가 Context로 내려 주고
  `useMotion()`이 읽는다. Provider 밖에서는 `"standard"`이고 던지지 않는다 — Storybook 스토리와
  Provider 없는 테스트는 그대로 돈다. 카탈로그는 변형이 있는 컴포넌트마다 `motion` arg와
  `ReducedMotion` 스토리를 두고, Round Button · Learning Unit · Special Unit · Page Indicator · Settings Cell · Chat
  Bubble · Button · Card · Option Selector는 엔트리가 `MotionProvider`로 감싼다(컴포넌트에 prop을
  주지 않는다 — 제품 앱과 같은 길).
- 우선순위는 **명시 prop > 컨텍스트 > `"standard"`**. Dialog · BottomSheet · Overlay ·
  ProgressHeader의 `motion` prop과 VisualNovelDialog · ChatBubble · `useTypewriter`의
  `reducedMotion` prop은 override로 남는다. 순수 함수 `resolveMotion(explicit, context)` ·
  `resolveReducedMotion(explicit, context)` · `motionFromReducedMotion(boolean)` ·
  `motionClassName(block, motion)`이 그 규칙을 진다.
- `reduced`에서 걷는 것과 남는 것은 design-system `foundations/motion.md`의 「컴포넌트 매핑」을
  따른다 — 이동 · 확대 · 너비 · reveal은 즉시, 색 · 불투명도 전환은 유지. RoundButton ·
  LearningUnit · SpecialUnit · PageIndicator · SettingsCell · Button · Card · OptionSelector는 `reduced`일 때만
  `<block>-motion-reduced` 클래스와 `data-motion="reduced"`를 낸다(standard의 DOM · 클래스는 전과
  같다; OptionSelector는 컨테이너 루트에 내고 항목 className은 그대로다). 눌림 축소(`motion.scale.pressed`
  95 %)는 RoundButton · LearningUnit · Button · Card interactive · OptionSelector 항목이 갖고
  `reduced`에서는 `transform: none`으로 걷는다. 축소 대신 막을 까는 곳은 **눌림에 색 변화가 없는 면**
  뿐이다 — RoundButton(Overlay 제외) · LearningUnit(`default` 제외) · Button neutral · brand는
  `reduced`에서 surface 첫 자식 `<block>-shade`로 `opacity.pressed-shade` 막을 깔아 눌림을 알린다(어두운
  면인 Button neutral은 흰 막 — 검정 8 %는 `gray.900` 위에서 보이지 않는다). SpecialUnit은 축소가 아니라
  Face 이동(`translate(5px, 6px)`)을 걷고, `default` · `checking`을 뺀 상태에서 Face 첫 자식
  `ui-lynx-special-unit-pressed-shade`로 같은 막을 깐다. 색이 이미 바뀌는
  Button outline · subtle · text · Card · OptionSelector는 막 없이 색 전환만 남는다(막과 색이 겹치면
  두 번 어두워진다). Spinner 회전(Button · RoundButton)은 `reduced`에서도 유지한다 — 진행 중임을
  알리는 유일한 수단이다. Tooltip은 유지할 것만 있어 변형이 없다. `@media (prefers-reduced-motion)`은
  Lynx가 지원하지 않아 쓰지 않는다.
- `motionDurationMs("35ms")`는 토큰의 duration 문자열(`"<n>ms"` · `"<n>s"`)을 밀리초 숫자로 바꾸는
  순수 함수다. `useTypewriter`의 `defaultRevealIntervalMs`가 `motion.duration.reveal`을 이것으로
  읽는다. 단위가 ms · s가 아니거나 숫자가 아니면 던진다(토큰은 빌드 시 상수라 런타임에 잘못될 수
  없고, 조용한 NaN은 `setInterval(NaN)`으로 번진다).
- CSS에서 `transition` · `animation`의 시간 · easing과 `transform`의 scale은 `var(--libitum-motion-…)`만
  쓴다(`scale(var(--libitum-motion-scale-pressed))` 꼴 — 항등 `scale(1)`과 거울 `scaleX(-1)`만 리터럴).
  루트 `pnpm lint:motion`이 리터럴 시간 · `cubic-bezier()` · easing 키워드 · `@media` · 비항등 scale
  리터럴을 막고, `.ts` · `.tsx`의 inline style(`style={{ transition: … }}` · `style="…"`)에도 같은 검사를
  건다(allowlist는 `devtools/motion-literals/allowlist.json`).
- 값을 어디서 가져오는지는 패키지가 정하지 않는다. 소비 앱이 호스트가 보낸 boolean을
  `motionFromReducedMotion`으로 옮겨 앱 루트에서 Provider를 한 번 세운다. 이 모듈에는 CSS가 없다.

```tsx
import type { ReactNode } from "@lynx-js/react";
import { MotionProvider, motionFromReducedMotion } from "@libitums/ui-lynx/motion";

function Root({ reducedMotion, children }: { reducedMotion: boolean; children: ReactNode }) {
  return (
    <MotionProvider motion={motionFromReducedMotion(reducedMotion)}>{children}</MotionProvider>
  );
}
```

모션 정책은 FE 저장소 `docs/adr/0053-motion-policy.md`가 진다(적용 기록은
`docs/adr/0025-ui-lynx-package-and-storybook-catalog.md`의 「2026-10-09 확장」 · 「2단계」 · 「3단계」),
호스트 키 계약은 `docs/adr/0044-android-tappable-inset.md` D1의 「후속 확장」, 기기 확인 절차는
`docs/e2e/motion-reduced.md` · `motion-tokens.md` · `motion-reward.md`다.

## 공개 진입점

- `@libitums/ui-lynx`
- `@libitums/ui-lynx/button`
- `@libitums/ui-lynx/back-header`
- `@libitums/ui-lynx/status-indicator`
- `@libitums/ui-lynx/round-button`
- `@libitums/ui-lynx/round-button/styles.css`
- `@libitums/ui-lynx/progress-header`
- `@libitums/ui-lynx/page-indicator`
- `@libitums/ui-lynx/bottom-navigator`
- `@libitums/ui-lynx/bottom-navigator/styles.css`
- `@libitums/ui-lynx/bottom-sheet`
- `@libitums/ui-lynx/bottom-sheet/styles.css`
- `@libitums/ui-lynx/step-indicator`
- `@libitums/ui-lynx/step-indicator/styles.css`
- `@libitums/ui-lynx/dialog`
- `@libitums/ui-lynx/dialog/styles.css`
- `@libitums/ui-lynx/overlay`
- `@libitums/ui-lynx/overlay/styles.css`
- `@libitums/ui-lynx/answer-label`
- `@libitums/ui-lynx/answer-label/styles.css`
- `@libitums/ui-lynx/avatar`
- `@libitums/ui-lynx/avatar/styles.css`
- `@libitums/ui-lynx/settings-cell`
- `@libitums/ui-lynx/settings-cell/styles.css`
- `@libitums/ui-lynx/card`
- `@libitums/ui-lynx/card/styles.css`
- `@libitums/ui-lynx/compact-numeric-input`
- `@libitums/ui-lynx/compact-numeric-input/styles.css`
- `@libitums/ui-lynx/fog`
- `@libitums/ui-lynx/fog/styles.css`
- `@libitums/ui-lynx/chat-bubble`
- `@libitums/ui-lynx/chat-bubble/styles.css`
- `@libitums/ui-lynx/visual-novel-dialog`
- `@libitums/ui-lynx/visual-novel-dialog/styles.css`
- `@libitums/ui-lynx/text-field`
- `@libitums/ui-lynx/text-field/styles.css`
- `@libitums/ui-lynx/tooltip`
- `@libitums/ui-lynx/tooltip/styles.css`
- `@libitums/ui-lynx/option-selector`
- `@libitums/ui-lynx/option-selector/styles.css`
- `@libitums/ui-lynx/learning-unit`
- `@libitums/ui-lynx/learning-unit/styles.css`
- `@libitums/ui-lynx/special-unit`
- `@libitums/ui-lynx/special-unit/styles.css`
- `@libitums/ui-lynx/typewriter`
- `@libitums/ui-lynx/motion`
- `@libitums/ui-lynx/styles.css`
- `@libitums/ui-lynx/progress-header.css`
- `@libitums/ui-lynx/page-indicator.css`

`ProgressHeader` 구현은 `src/progress-header/`에서 공개 타입과 순수 함수를 함께
소유하는 `progress-header.contract.ts`, ReactLynx component, barrel, stylesheet,
PascalCase unit/UI tests를 함께 관리한다. 공개 subpath는 폴더 구조와 무관하게
`@libitums/ui-lynx/progress-header`로 유지한다.

`PageIndicator`도 `src/page-indicator/`에서 공개 타입과 순수 함수를 합친
`page-indicator.contract.ts`, ReactLynx component, barrel, stylesheet, PascalCase unit/UI tests를
함께 관리한다. 방어적 렌더
상한은 공개 `PAGE_INDICATOR_MAX_PAGE_COUNT` 100이며 더 큰 입력은 item, 현재 위치와 접근성
label을 같은 canonical count로 clamp한다.

## 컴포넌트 파일 규칙

새 컴포넌트와 기존 컴포넌트 정리는
[`docs/component-file-conventions.md`](./docs/component-file-conventions.md)의 디렉터리·파일명
규칙을 따른다. 공개 컴포넌트 스물두 개 모두 `<component>.contract.ts`에 공개
타입과 순수 계약 로직을 함께 두고 PascalCase component test 이름을 쓴다.

일반 소비자는 aggregate `@libitums/ui-lynx/styles.css`를 Lynx 진입점에서 한 번 import한다.
선택적 소비자는 목록의 component 전용 CSS 진입점을 import할 수 있다. 패키지는
ReactLynx를 번들하지 않고 `>=0.123.0 <0.126.0` peer로 요구한다.
`pnpm --filter @libitums/ui-lynx pack:check`는 실제 tarball에 컴파일된 JSX·선언·CSS,
canonical contract, README와 docs만 들어가고 generic contract/logic 산출물이 없는지
검증한다. package integration test도 이 부재 계약을 스물두 subpath 전체에서 확인한다.

AnswerLabel은 `components/indicator/answer-label.md`의 Result·Emphasis·Size 독립 조합을
따른다. Solid는 고대비 strong surface, Subtle은 semantic feedback surface를 사용하고 S/M/L은
각각 32/40/48px 최소 높이와 16/20/24px icon을 사용한다. Pending은 icon 공간 자체를
렌더하지 않으며 Correct·Incorrect icon은 장식 자손으로 숨긴다. 기준 design-system revision은
`261f525f7b4eb7c09994ef31ee40455e3e881d28`이다.

StepIndicator는 최신 파일 규칙에 따라 공개 타입과 `getStepIndicatorContract` 순수 로직을
`step-indicator.contract.ts` 하나에서 소유하고 단위 테스트는
`StepIndicator.unit.test.ts`에 둔다.

Dialog는 `components/dialog.md` revision `133322d7b080e464303a38456f4da45c8accdda9`의
중앙 배치, 1~2개 세로 action과 reduced motion 계약을 따른다. surface는 제품 결정에 따라
원본 floating surface 대신 `color.white`를 사용한다. action이
하나면 Brand, 둘이면 Brand/Subtle 순서이며 이는 main action을 `brand.primary`로 사용하라는
제품 결정을 원본 Neutral 규칙보다 우선한 예외다. 모든 action이 비활성인 진행 불가능한 계약은
거부한다. Scrim은 공용 Overlay를 사용하고 tap handler를 연결하지 않는다.
Card는 design-system `components/card.md` revision
`b53b03ac887bd89ab246f8de1c1d4716900d1c4d`를 따른다. M/L content padding, surface/shadow,
Header·Body·Footer 간격, optional Media clipping과 Interactive pressed/focus 상태를 토큰으로
구현한다. Interactive pressed는 `gray.100` 배경에 더해 카드 전체를 95 %로 줄이고(`motion.scale.pressed`,
원본 매핑에서 벗어난 제품 결정 — ADR-0053 정정 기록 1), `reduced`에서는 색 전환만 남긴다(막 없음).
Static은 내부 조합을 그대로 노출하고 Interactive는 Card 하나만 접근성 control로
노출한다.

ChatBubble은 design-system `components/chat-bubble.md` revision
`979e57fec7b38533129da65166109984d2f16686`을 따른다. Incoming/Outgoing, S/M/L, Outgoing의
Default/Sending/Sent/Read/Failed를 닫힌 계약으로 제공하며 Incoming delivery는 항상 Default다.
기본 크기는 M이다. 최대 너비는 280px이고 큰 글자와 긴 문자열도 말줄임하지 않는다.
`speaker`는 보이지 않는 실제 발화자 이름으로 Message와 하나의 접근성 label을 구성한다.
학습 콘텐츠는 비어 있지 않은 `languageTag`를 요구하지만 현재 ReactLynx 0.125 타입과 공식
element API에는 native `lang` 매핑이 없어 `data-language`/`data-lang` metadata까지만 보존한다. 제품
route 채택 때 host의 언어 semantics 연결과 VoiceOver/TalkBack 발음을 별도로 검증해야 한다.

VisualNovelDialog는 Speech/Narration/Thought, Opaque/Translucent, Instant/Typewriter,
Tap/Auto를 독립 축으로 제공한다. Narration은 화자와 Avatar를 허용하지 않고 Auto는 사용자가
멈출 수 있는 host control이 있을 때만 허용한다. Typewriter 중에도 접근성 이름은 전체 문장을
유지한다. 현재 배포 토큰 0.2.0에는 새 `opacity.surface` 변수가 없어
`var(--libitum-opacity-surface, 0.9)` fallback을 사용한다.

TextField는 uncontrolled `defaultValue`를 시작값으로 사용하고 native input event를
`bindinput`, `bindfocus`, `bindblur`, `bindconfirm` callback으로 전달한다. Counter는 Unicode
code point 단위로 계산하며 native `maxlength`와 같은 최댓값을 공유한다. URL purpose는 현재
Lynx input type 지원 범위 때문에 text로, Search는 text와 `confirm-type="search"`로 매핑한다.

Tooltip은 Top/Bottom/Start/End와 Start/Center/End alignment를 논리 방향으로 제공한다. 기본
Bubble ↔ Trigger 간격은 8px이고 최대 너비는 240px이다. Brand는 `brand.primary`, Neutral은
`gray.950`을 사용한다. Bubble과 Arrow는 동일한 surface token을 공유한다. `resolveTooltipLayout`은 16px
경계 안에서 Flip·Shift하고 Arrow가 모서리 12px 여백을 지킬 수 없으면 Arrow를 끈다.

`disabled`와 `loading` Button은 tap을 전달하지 않는다. Back Header의 아이콘·제목 묶음
전체는 일반 tap에 반응한다. ReactLynx/iOS 접근성 트리에서는 중첩 접근성 요소를 피하기 위해
48px 뒤로가기 button과 sibling title header로 분리하며, info는 별도 control로 둔다. Status
Indicator는 점·라벨을 함께 표시하고 줄 전체를 하나의 상태로 알린다.

Brand Button은 design-system의 `brand.primary` #F46B18 surface와 `white` #FFFFFF label·icon·spinner를 사용한다. 이 3.016:1 조합은 design-system Accessibility 문서에서 Default·Pressed·Loading에만 승인한 예외이며, WCAG AA 통과로 기록하지 않는다.
Neutral Button은 원본 `gray.800` 대신 `gray.900` surface를 사용한다.
Pressed는 모든 variant에서 surface를 95 %로 줄인다(`motion.scale.pressed` · `motion.duration.pressed`,
누를 때 · 놓을 때 모두 전환) — 원본의 「Pressed = 색만」에서 벗어난 제품 결정이고(ADR-0053 정정
기록 1), outline · subtle · text의 기존 눌림 색은 그대로 **더해진다**. Loading · Disabled는 줄이지
않는다. `reduced`에서는 줄이지 않고, 눌림에 색 변화가 없는 neutral · brand만 surface 첫 자식 막
`ui-lynx-button-shade`로 눌림을 알린다(brand는 black, 어두운 면인 neutral은 white — 둘 다
`opacity.pressed-shade` 8 %). standard에는 막 요소가 없다.
Loading은 label·icon을 흐름에 둔 채 inline `opacity: 0`으로 숨기고 12px spinner만 surface
중앙에 절대 배치한다 — 그래서 폭·높이가 같은 variant의 Default와 같다(0.4.0 「폭은 바뀌지 않음」).
`visibility: hidden`이 아닌 이유: Lynx iOS에서 `<text>`의 `visibility: hidden`은 글자를 지우지
않았다. spinner 래퍼는 네 변 `0`이 아니라 `top/left: 0` + `width/height: 100%`다 — 네 변 `0`은
`width="fill"` surface에서 박스를 받지 못해 spinner가 왼쪽에 붙었다(2026-10-10 시뮬레이터 관찰).
spinner는 `motion.duration.spinner`(1000ms) · `motion.easing.linear`로 끝없이 회전하며 reduced에서도
돈다. 접근성 이름은 `"<label>, loading"` 그대로다. spinner 색은 각 variant의 label 색을 따른다.
`loading`과 `disabled`를 함께 주면 두 상태를 모두 유지하고 spinner를 `border.default`로 표시하되
tap은 전달하지 않는다(숨긴 label의 색 규칙은 없다).

RoundButton은 `neutral | brand` variant와 `s | m | l | xl` size를 제공한다. Default와
Pressed에는 icon을 표시하고, Pressed 동안 원형 surface만 95%로 줄인다(`motion.scale.pressed`).
Loading에서는 icon을 12px Spinner로 대체하며 Spinner는 `motion.duration.spinner` ·
`motion.easing.linear`로 회전한다(reduced에서도). Loading과 Disabled는 tap handler를 연결하지
않는다. 두 상태가 함께면 Disabled trait와 tap 차단이 우선하고 Spinner는 유지한다. `reduced`에서는
축소 대신 surface 위에 `opacity.pressed-shade`(black 8%) 막(`ui-lynx-round-button-shade`)을 깔아
눌림을 알린다 — Overlay variant는 제외하고, standard에는 막 요소가 없다.

RoundButton의 focusable hit area와 접근성 node는 하나다. S/M/L은 48px, XL은 56px 정사각이며
icon과 Spinner는 장식 자손으로 숨긴다. Loading 접근성 이름에는 `, loading`이 붙는다. Lynx Web
Storybook은 시각·tap만 확인하므로 native focus ring과 VoiceOver/TalkBack은 제품 route 채택 때
실기기로 검증해야 한다.

StepIndicator는 32px 원과 남는 폭을 같은 비율로 나누는 2px 연결선을 사용한다. Completed,
Current, Upcoming은 현재 단계에서 순수하게 파생되고 연결선은 왼쪽 원의 상태를 따른다. 단계별
원과 선은 접근성 트리에서 숨기며 전체 줄만 현재/전체 단계를 알린다. 시각·상태 계약은
`libitums/design-system`의 `components/indicator/step-indicator.md` revision
`3f7ed6d17df769e37215adb40f7abfc2e1174fd1`을 기준으로 한다.

BottomNavigator item은 최소 48 × 48px focus/tap 영역을 가지며 선택 pill은 60 × 40px이고 bar
배경은 white token을 사용한다. label은 화면에 그리지 않고 선택·badge·disabled reason은
접근성 이름에 합친다. PC에서는 disabled item을 건너뛰어 좌우 이동하며 양 끝 focus를 유지한다.
native 키보드/D-pad 이동과 VoiceOver/TalkBack 낭독은 제품 route 채택 시 실기기로 검증한다.

디자인 시스템에는 M icon 18px과 Spinner 12px에 대응하는 size token이 아직 없다. 두 값은
Round Button 원본의 고정 규격을 직접 사용한 비차단 gap이며, FE token이나 `spacing` token을
새로 만들거나 재해석하지 않는다.

`ProgressHeader`는 `progress`를 0–100으로 한 번 정규화해 percentage와 fill에 같이 쓴다.
fill은 입력 소수 정밀도를 유지하고 보이는 percentage 문자열만 소수 첫째 자리로 제한한다.
0은 fill을 렌더하지 않고, 양수는 최소 8px, 100은 전체 폭이다. exit는 진행 값과 무관하게
항상 활성인 48px button이며 tap마다 `onExit`를 한 번 호출한다. `motion`은 `"standard" |
"reduced"`이고 생략하면 감싸는 `MotionProvider`의 값, 그것도 없으면 `standard`다. reduced는
progress 전환을 없앤다. 컴포넌트가 host OS 설정을 직접 읽지는 않는다 — 소비 앱이 호스트 값을
`MotionProvider`에 한 번 넣는다(아래 「Motion」).

Progress Header의 `:focus` ring은 ReactLynx의 best-effort fallback이며 native focus를
보장하지 않는다. 진행 값은 `accessibility-value` 대신 activity와 percentage를 합친 label로
전달한다. `gray.300` track과 `background.secondary`의 대비 1.078:1은 알려진
design-system gap이다. 계약에 없는 token이나 hex로 우회하지 않으며 native focus,
reduced-motion 매핑, 최대 텍스트 크기는 실제 host에서 확인한다.
