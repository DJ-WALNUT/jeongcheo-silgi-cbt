import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getExam, examLabel } from "../lib/exams.js";
import { getProgress, setProgress, newProgress, EXAM_MINUTES } from "../lib/storage.js";

export default function StartDialog({ id, onClose }) {
  const nav = useNavigate();
  const exam = getExam(id);
  const prog = getProgress(id);
  const [mode, setMode] = useState("test");
  if (!exam) return null;

  const hasResume = prog && !prog.submitted && prog.answers && Object.keys(prog.answers).length > 0;

  function start() {
    if (mode === "test" && (!prog || prog.submitted)) {
      setProgress(id, newProgress("test"));
    } else if (!prog) {
      setProgress(id, newProgress(mode));
    }
    onClose();
    nav(`/exam/${id}/${mode}`);
  }

  return (
    <div className="overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <h3>{examLabel(exam)}</h3>
        <div className="sub">{exam.count}문제 · 시험시간 {EXAM_MINUTES}분</div>
        {hasResume && <div className="sub" style={{ color: "#f6c045" }}>저장된 풀이 기록이 있습니다. 이어서 진행됩니다.</div>}
        <div className="modeopt">
          <div className={"opt" + (mode === "test" ? " sel" : "")} onClick={() => setMode("test")}>
            <div className="ico">📝</div><b>시험 모드</b><small>타이머 · 답안 작성 후 채점</small>
          </div>
          <div className={"opt" + (mode === "study" ? " sel" : "")} onClick={() => setMode("study")}>
            <div className="ico">📖</div><b>학습 모드</b><small>정답을 바로 확인</small>
          </div>
        </div>
        <div className="row">
          <button className="btn ghost" onClick={onClose}>취소</button>
          <button className="btn primary block" onClick={start}>시작하기</button>
        </div>
      </div>
    </div>
  );
}
