import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import TopBar from "./TopBar.jsx";
import StartDialog from "./StartDialog.jsx";
import RatioControl from "./RatioControl.jsx";
import { EXAMS, generateRandomExam, RANDOM_ID, CODE_N, CONCEPT_N, POOL, getRandomExam, loadRatio, saveRatio } from "../lib/exams.js";
import { loadStore, EXAM_MINUTES } from "../lib/storage.js";

function ExamCard({ exam, prog, onClick }) {
  let badge = <span className="badge">응시 전</span>;
  let bar = 0;
  if (prog && prog.submitted) {
    badge = <span className="badge done">완료 · {prog.score}/{exam.count}</span>;
    bar = 100;
  } else if (prog && prog.answers) {
    const answered = Object.values(prog.answers).filter((v) => v && v.trim()).length;
    if (answered) {
      badge = <span className="badge prog">풀이중 · {answered}/{exam.count}</span>;
      bar = (answered / exam.count) * 100;
    }
  }
  return (
    <div className="examcard" onClick={onClick}>
      <div className="rnd">{exam.round}회</div>
      <div className="yr">{exam.year}년</div>
      <div className="meta"><span>{exam.count}문제</span>{badge}</div>
      <div className="bar" style={{ width: bar + "%" }} />
    </div>
  );
}

export default function Home() {
  const nav = useNavigate();
  const [store, setStore] = useState(() => loadStore());
  const [dialogId, setDialogId] = useState(null);

  const totalQ = useMemo(() => EXAMS.reduce((a, e) => a + e.count, 0), []);
  const years = useMemo(() => {
    const by = {};
    EXAMS.forEach((e) => { (by[e.year] = by[e.year] || []).push(e); });
    return Object.keys(by).sort((a, b) => b - a).map((y) => ({
      y, list: by[y].sort((a, b) => a.round - b.round),
    }));
  }, []);

  const randomExam = getRandomExam();
  const rprog = store[RANDOM_ID];
  const [ratio, setRatio] = useState(() => loadRatio());

  function updateRatio(next) {
    const saved = saveRatio(next.code, next.concept);
    setRatio(saved);
  }
  function genAndStart() {
    generateRandomExam(ratio.code, ratio.concept);
    nav(`/exam/${RANDOM_ID}/test`);
  }
  function newRandom() {
    if (!confirm("새로운 랜덤 시험을 만들면 현재 랜덤 시험의 답안이 초기화됩니다.")) return;
    genAndStart();
  }

  return (
    <>
      <TopBar />
      <div className="wrap">
        <div className="hero">
          <h1>정보처리기사 실기 기출 모의고사</h1>
          <p>2020년 개편 이후 실기 복원 기출문제를 실제 시험처럼 풀어보세요. 시험 모드에서는 타이머와 함께 답안을 작성하고, 제출 후 자가 채점할 수 있습니다.</p>
          <div className="src">
            문제 출처: <a href="https://chobopark.tistory.com/558" target="_blank" rel="noopener noreferrer">chobopark.tistory.com</a> · 학습용으로 재구성
          </div>
          <div className="stats">
            <div className="stat"><b>{EXAMS.length}</b><span>회차</span></div>
            <div className="stat"><b>{totalQ}</b><span>문제</span></div>
            <div className="stat"><b>{EXAM_MINUTES}</b><span>분 (시험시간)</span></div>
          </div>
        </div>

        {/* Randomized mock exam */}
        <div className="randomcard">
          <div className="rc-head">
            <div className="rc-title">🎲 랜덤 모의고사</div>
            {randomExam && rprog && (rprog.submitted
              ? <span className="rc-badge done">지난 시험 · {rprog.score || 0}/{randomExam.count}점</span>
              : <span className="rc-badge prog">풀이중 · {Object.values(rprog.answers || {}).filter((v) => v && v.trim()).length}/{randomExam.count}</span>)}
          </div>
          <p className="rc-desc">
            전 회차 {POOL.length}문제에서 무작위로 새 시험을 조합합니다. 아래에서 <b>코드 · 개념 비율</b>을 조정하세요
            (기본 코드 {CODE_N} · 개념 {CONCEPT_N}). 코드 문제는 언어(C·Java·Python·SQL) 분포에 비례해 뽑힙니다.
          </p>

          <RatioControl ratio={ratio} onChange={updateRatio} />

          <div className="rc-actions">
            {randomExam && rprog ? (
              <>
                <button className="btn" onClick={() => nav(rprog.submitted ? `/result/${RANDOM_ID}` : `/exam/${RANDOM_ID}/test`)}>
                  {rprog.submitted ? "결과 보기" : "이어풀기"}
                </button>
                <button className="btn primary" onClick={newRandom}>🎲 새로 만들기</button>
              </>
            ) : (
              <button className="btn primary" onClick={genAndStart}>🎲 랜덤 시험 생성</button>
            )}
          </div>
        </div>

        {years.map(({ y, list }) => (
          <div className="yeargroup" key={y}>
            <h2>{y}년</h2>
            <div className="examgrid">
              {list.map((exam) => (
                <ExamCard key={exam.id} exam={exam} prog={store[exam.id]} onClick={() => setDialogId(exam.id)} />
              ))}
            </div>
          </div>
        ))}

        <div className="footnote">
          복원 문제이므로 실제 시험과 다를 수 있습니다. 실기 시험 특성상 정답은 서술형이며, 채점은 정답을 확인한 뒤 직접 O/X로 표시합니다.
        </div>
      </div>

      {dialogId && (
        <StartDialog
          id={dialogId}
          onClose={() => { setDialogId(null); setStore(loadStore()); }}
        />
      )}
    </>
  );
}
