import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import TopBar from "./TopBar.jsx";
import Content from "../lib/Content.jsx";
import Explanation from "./Explanation.jsx";
import { getExam, examLabel, generateRandomExam, RANDOM_ID } from "../lib/exams.js";
import { getProgress, setProgress, recomputeScore, clearProgress } from "../lib/storage.js";
import { autoGrade } from "../lib/autograde.js";

export default function ResultView() {
  const { id } = useParams();
  const nav = useNavigate();
  const exam = getExam(id);

  const [prog, setProg] = useState(() => {
    const p = getProgress(id);
    if (p) {
      p.submitted = true;
      p.marks = p.marks || {};
      // auto-grade once, right after submission (before any manual grading)
      if (!p.autoGraded && Object.keys(p.marks).length === 0 && exam) {
        for (const q of exam.problems) {
          const r = autoGrade(p.answers[q.num] || "", q.a);
          if (r.verdict === "correct") p.marks[q.num] = "o";
          else if (r.verdict === "incorrect") p.marks[q.num] = "x";
        }
        p.autoGraded = true;
      }
      recomputeScore(p);
      setProgress(id, p);
    }
    return p;
  });

  if (!exam || !prog) { nav("/"); return null; }

  function grade(num, mk) {
    setProg((prev) => {
      const next = { ...prev, marks: { ...prev.marks } };
      next.marks[num] = next.marks[num] === mk ? null : mk;
      recomputeScore(next);
      setProgress(id, next);
      return next;
    });
  }
  function runAutoGrade() {
    setProg((prev) => {
      const next = { ...prev, marks: { ...prev.marks } };
      for (const q of exam.problems) {
        const r = autoGrade(next.answers[q.num] || "", q.a);
        if (r.verdict === "correct") next.marks[q.num] = "o";
        else if (r.verdict === "incorrect") next.marks[q.num] = "x";
        // review -> leave as-is for manual decision
      }
      next.autoGraded = true;
      recomputeScore(next);
      setProgress(id, next);
      return next;
    });
  }
  function retry() {
    if (id === RANDOM_ID) {
      if (!confirm("새로운 문제로 랜덤 시험을 다시 만들까요?")) return;
      generateRandomExam();
      nav(`/exam/${RANDOM_ID}/test`);
      return;
    }
    if (!confirm("이 회차를 다시 풀면 기존 답안과 채점이 초기화됩니다.")) return;
    clearProgress(id);
    nav(`/exam/${id}/test`);
  }

  const score = prog.score || 0;
  const graded = Object.values(prog.marks).filter((m) => m === "o" || m === "x").length;
  const pct = Math.round((score / exam.count) * 100);
  const pass = pct >= 60;

  return (
    <>
      <TopBar />
      <div className="wrap result">
        <div className="scorecard">
          <div className="big">{score}<small>/{exam.count}</small></div>
          <div className={"verdict " + (pass ? "pass" : "fail")}>
            {pass ? "합격 기준 충족 (60점 이상)" : "합격 기준 미달"}
          </div>
          <div className="detail">{examLabel(exam)} · 채점 {graded}/{exam.count}문항 · 정답률 {pct}%</div>
          {exam.special && exam.composition && (
            <div className="detail" style={{ marginTop: 4 }}>
              구성: 코드 {exam.composition.code}문제 · 개념 {exam.composition.concept}문제
            </div>
          )}
          <div className="detail auto-note">⚡ 제출 시 자동 채점되었습니다. 서술형·표 답안은 “확인 필요”로 표시되니 직접 판정하세요.</div>
          <div className="row">
            <button className="btn" onClick={runAutoGrade}>⚡ 자동 채점 다시</button>
            <button className="btn" onClick={() => nav(`/exam/${id}/study`)}>문제 다시보기</button>
            <button className="btn danger" onClick={retry}>다시 풀기</button>
            <button className="btn primary" onClick={() => nav("/")}>목록으로</button>
          </div>
        </div>

        <h2 className="rev-title">문항별 채점 · 해설</h2>
        {exam.problems.map((p) => {
          const mk = prog.marks[p.num];
          const ua = (prog.answers[p.num] || "").trim();
          const auto = autoGrade(prog.answers[p.num] || "", p.a);
          const autoChip = auto.verdict === "correct"
            ? <span className="autochip ok">⚡ 자동: 정답</span>
            : auto.verdict === "incorrect"
              ? <span className="autochip no">⚡ 자동: 오답</span>
              : <span className="autochip rv">⚡ 자동: 확인 필요{auto.total > 1 ? ` (${auto.matched}/${auto.total})` : ""}</span>;
          return (
            <div className="rev-item" key={p.num}>
              <div className="rh">
                {mk === "o" ? <span className="mark o">O</span>
                  : mk === "x" ? <span className="mark x">X</span>
                  : <span className="mark none">–</span>}
                <div className="qnum sm">{p.num}</div>
                <div className="lbl sm">문제 {p.num}</div>
                {p.src && <span className="qsrc">출처 · {p.src}{p.lang ? " · " + p.lang : ""}</span>}
              </div>
              <div className="qbody sm"><Content text={p.q} /></div>
              <div className="ua-label">내 답안</div>
              <div className="ua">{ua || "(미작성)"}</div>
              <div className="answer" style={{ marginTop: 8 }}>
                <span className="atag">정답</span><Content text={p.a} />
              </div>
              <Explanation exp={p.exp} />
              <div className="grade">
                <span className="g-lbl">채점:</span>
                <button className={"gbtn o" + (mk === "o" ? " sel" : "")} onClick={() => grade(p.num, "o")}>O 맞음</button>
                <button className={"gbtn x" + (mk === "x" ? " sel" : "")} onClick={() => grade(p.num, "x")}>X 틀림</button>
                {autoChip}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
