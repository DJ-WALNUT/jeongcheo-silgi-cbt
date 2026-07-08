# 정보처리기사 실기 기출 모의고사 (CBT)

2020년 개편 이후의 정보처리기사 **실기 복원 기출문제**를 실제 CBT 시험처럼 풀어볼 수 있는 웹 애플리케이션입니다. **React + Vite**로 제작되었습니다.

문제 출처: [chobopark.tistory.com](https://chobopark.tistory.com/558) (학습용으로 재구성)

## 실행 방법

```bash
npm install
npm run dev      # 개발 서버 → http://localhost:5173
```

프로덕션 빌드:

```bash
npm run build    # dist/ 생성
npm run preview  # 빌드 결과 미리보기
```

## 주요 기능

- **20개 회차** (2020년 1회 ~ 2026년 1회), 회차당 20문제 (총 400문제)
- **🎲 랜덤 모의고사** — 전 회차 400문제에서 새 시험을 무작위 조합
  - 총 20문항, 기본 **코드 8 · 개념/이론 12** (실제 시험 비율)
  - **비율 조정 UI**: 두 색(코드=파랑/개념=초록) 슬라이더로 드래그하거나, 숫자를 직접 입력해 정확히 지정 — 한쪽을 바꾸면 나머지가 자동 보정. 선택한 비율은 저장됨
  - 코드 문제는 선택한 코드 개수에 맞춰 언어(**C · Java · Python · SQL**) 분포에 비례해 추출 (largest-remainder 배분)
  - 문항 중복 없음, 각 문항에 출처(회차·번호·언어) 표시
- **📝 문제별 해설**: 전 회차 **400문제 전체에 해설** 수록 (학습 모드·채점 결과에 표시). 코드 문제는 실행을 단계별로 추적해 검증했으며, 각 해설에는 *"AI가 작성한 해설이니 반드시 직접 검색해 교차검증하라"*는 면책 문구가 병기됩니다. 해설은 `src/data/explanations.json`에 별도 보관되어 문제 데이터를 다시 스크래핑해도 유지됩니다.
- **⚡ 자동 채점**: 제출하면 답안을 정규화해 정답과 자동 비교 → 정답/오답을 자동 O·X 처리하고 점수를 계산합니다. 코드 출력값·용어·보기기호 등 정형화된 답은 정확히 채점하고(정답 자기검증 393/400), 서술형·표 답안 등 애매한 경우는 **"확인 필요"**로 표시해 직접 판정하도록 남깁니다. 모든 자동 판정은 O/X 버튼으로 **수동 재정** 가능합니다.
- **시험 모드**: 150분 타이머 · 답안 작성 후 제출 → 자동 채점 → 필요 시 수동 보정 → 점수
- **학습 모드**: 정답과 해설을 바로 확인하며 학습
- **CBT 스타일 답안 표기란**: 문항 이동, 작성/정답/오답 표시
- **자동 저장**: 답안·채점 결과가 브라우저(localStorage)에 저장되어 이어풀기 가능
- 코드 블록(C/Java/Python), 데이터 표, 이미지 문제 모두 지원 · 데스크톱/모바일 반응형

## 프로젝트 구조

```
index.html                 Vite 진입점
vite.config.js
src/
  main.jsx                 앱 부트스트랩 (HashRouter)
  App.jsx                  라우팅 (/ , /exam/:id/:mode , /result/:id)
  styles.css
  data/exams.json          문제 데이터 (20회차 400문제)
  data/explanations.json   문제별 해설 (회차·번호로 매핑, 400문제)
  lib/
    exams.js               데이터 접근 · 문제 분류 · 랜덤 시험 생성
    storage.js             진행상황 localStorage 저장
    Content.jsx            문제/정답 토큰([[PRE]]/[[IMG]]/[[TABLE]]) 렌더러
    autograde.js           단답형 자동 채점 엔진 (정규화·부분일치·유의어)
  components/
    Home.jsx  StartDialog.jsx  ExamView.jsx
    QuestionCard.jsx  Navigator.jsx  ResultView.jsx
public/media/              문제/정답 이미지 (50개)
scripts/scrape.py          원본 블로그 파싱 → src/data/exams.json 재생성 스크립트
```

## 데이터 재생성 (선택)

원본 블로그에서 문제 데이터를 다시 파싱하려면:

```bash
python scripts/scrape.py   # src/data/exams.json 과 public/media/ 갱신
```

세 가지 코드 출제 포맷(Color Scripter 표 신·구 버전, 티스토리 codeblock)과 이미지·표 문제를 모두 처리합니다. 이미지는 만료되는 서명 URL이라 로컬로 내려받아 저장합니다.

## 참고

- 복원 문제이므로 실제 시험과 다를 수 있습니다.
- 실기 시험 특성상 정답은 서술형이며, 자동 채점이 아닌 **정답 확인 후 직접 O/X 표시**하는 방식입니다.
