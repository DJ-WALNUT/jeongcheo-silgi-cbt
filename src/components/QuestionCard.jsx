import React, { useState, useEffect } from "react";
import Content from "../lib/Content.jsx";
import Explanation from "./Explanation.jsx";

export default function QuestionCard({ exam, prog, cur, mode, onAnswer, onGrade, onPrev, onNext }) {
  const p = exam.problems[cur];
  const showAnswer = prog.submitted || mode === "study";
  const [revealed, setRevealed] = useState(false);

  // reset per-question reveal when navigating
  useEffect(() => { setRevealed(false); }, [cur]);

  const src = showAnswer && p.src ? (
    <span className="qsrc">출처 · {p.src}{p.lang ? " · " + p.lang : ""}</span>
  ) : null;

  const mk = prog.marks[p.num];

  return (
    <div>
      <div className="qcard">
        <div className="qhead">
          <div className="qnum">{p.num}</div>
          <div className="lbl">문제 {p.num} / {exam.count}</div>
          {src}
        </div>
        <div className="qbody"><Content text={p.q} /></div>

        <div className="answerbox">
          <label>내 답안</label>
          <textarea
            value={prog.answers[p.num] || ""}
            placeholder="답을 입력하세요..."
            onChange={(e) => onAnswer(p.num, e.target.value)}
          />
        </div>

        {showAnswer ? (
          <div className="reveal">
            <div className="answer">
              <span className="atag">정답</span>
              <Content text={p.a} />
            </div>
            <Explanation exp={p.exp} />
            {prog.submitted && (
              <div className="grade">
                <span className="g-lbl">채점:</span>
                <button className={"gbtn o" + (mk === "o" ? " sel" : "")} onClick={() => onGrade(p.num, "o")}>O 맞음</button>
                <button className={"gbtn x" + (mk === "x" ? " sel" : "")} onClick={() => onGrade(p.num, "x")}>X 틀림</button>
              </div>
            )}
          </div>
        ) : (
          <div className="reveal">
            {revealed ? (
              <>
                <div className="answer"><span className="atag">정답</span><Content text={p.a} /></div>
                <Explanation exp={p.exp} />
              </>
            ) : (
              <button className="btn sm ghost reveal-btn" onClick={() => setRevealed(true)}>💡 정답 확인</button>
            )}
          </div>
        )}
      </div>

      <div className="qnav">
        <button className="btn ghost" disabled={cur === 0} onClick={onPrev}>← 이전</button>
        <button className="btn" disabled={cur === exam.count - 1} onClick={onNext}>다음 →</button>
      </div>
    </div>
  );
}
