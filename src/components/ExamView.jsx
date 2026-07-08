import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Navigator from "./Navigator.jsx";
import QuestionCard from "./QuestionCard.jsx";
import { getExam, examLabel } from "../lib/exams.js";
import { getProgress, setProgress, newProgress, recomputeScore, EXAM_MINUTES } from "../lib/storage.js";

export default function ExamView() {
  const { id, mode } = useParams();
  const nav = useNavigate();
  const exam = getExam(id);
  const [cur, setCur] = useState(0);
  const [prog, setProg] = useState(() => {
    let p = getProgress(id);
    if (!p) { p = newProgress(mode); setProgress(id, p); }
    if (mode === "study") p.mode = "study";
    return p;
  });
  const timerRef = useRef(null);

  // persist helper
  function update(mutator) {
    setProg((prev) => {
      const next = { ...prev, answers: { ...prev.answers }, marks: { ...prev.marks } };
      mutator(next);
      setProgress(id, next);
      return next;
    });
  }

  const testActive = mode === "test" && !prog.submitted;

  // countdown timer
  useEffect(() => {
    if (!testActive) return;
    timerRef.current = setInterval(() => {
      setProg((prev) => {
        if (prev.submitted) return prev;
        const remain = Math.max(0, (prev.remain || 0) - 1);
        const next = { ...prev, remain };
        setProgress(id, next);
        if (remain <= 0) {
          clearInterval(timerRef.current);
          doSubmit(next, true);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testActive, id]);

  if (!exam) { nav("/"); return null; }

  function doSubmit(current, auto) {
    const answered = Object.values(current.answers).filter((v) => v && v.trim()).length;
    if (!auto && !confirm(`답안을 제출하시겠습니까? (작성: ${answered}/${exam.count})\n제출 후 정답을 확인하고 채점합니다.`)) return;
    if (auto) alert("시험 시간이 종료되었습니다. 답안을 제출합니다.");
    clearInterval(timerRef.current);
    const next = { ...current, submitted: true, marks: current.marks || {} };
    recomputeScore(next);
    setProgress(id, next);
    nav(`/result/${id}`);
  }

  const mm = String(Math.floor((prog.remain || 0) / 60)).padStart(2, "0");
  const ss = String((prog.remain || 0) % 60).padStart(2, "0");

  return (
    <>
      <div className="exambar">
        <div className="exambar-inner">
          <div className="title">{examLabel(exam)}</div>
          <span className="chip">{mode === "study" ? "학습 모드" : "시험 모드"}</span>
          {exam.special && exam.composition && (
            <span className="chip">코드 {exam.composition.code} · 개념 {exam.composition.concept}</span>
          )}
          <div className="spacer" />
          {testActive && (
            <div className={"timer" + (prog.remain <= 300 ? " warn" : "")}>{mm}:{ss}</div>
          )}
          <button className="btn sm ghost" onClick={() => {
            if (testActive && !confirm("나가시겠습니까? 작성한 답안은 저장됩니다.")) return;
            nav("/");
          }}>나가기</button>
        </div>
      </div>

      <div className="wrap">
        <div className="examlayout">
          <QuestionCard
            exam={exam}
            prog={prog}
            cur={cur}
            mode={mode}
            onAnswer={(num, val) => update((p) => { p.answers[num] = val; })}
            onGrade={(num, mk) => update((p) => {
              p.marks[num] = p.marks[num] === mk ? null : mk;
              recomputeScore(p);
            })}
            onPrev={() => setCur((c) => Math.max(0, c - 1))}
            onNext={() => setCur((c) => Math.min(exam.count - 1, c + 1))}
          />
          <Navigator
            exam={exam}
            prog={prog}
            cur={cur}
            onJump={setCur}
            onSubmit={() => doSubmit(prog, false)}
            onResult={() => nav(`/result/${id}`)}
          />
        </div>
      </div>
    </>
  );
}
