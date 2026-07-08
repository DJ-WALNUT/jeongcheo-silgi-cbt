import React from "react";

export default function Navigator({ exam, prog, cur, onJump, onSubmit, onResult }) {
  const dotClass = (p, i) => {
    let c = "qdot";
    const ans = prog.answers[p.num];
    if (prog.submitted) {
      const mk = prog.marks[p.num];
      if (mk === "o") c += " correct";
      else if (mk === "x") c += " wrong";
      else if (ans && ans.trim()) c += " answered";
    } else if (ans && ans.trim()) c += " answered";
    if (i === cur) c += " cur";
    return c;
  };

  return (
    <div className="navigator">
      <h4>답안 표기란</h4>
      <div className="nsub">문항을 눌러 이동</div>
      <div className="qgrid">
        {exam.problems.map((p, i) => (
          <div key={i} className={dotClass(p, i)} onClick={() => onJump(i)}>{p.num}</div>
        ))}
      </div>
      <div className="legend">
        <span><i style={{ background: "#2c3852" }} />미응시</span>
        <span><i style={{ background: "#4f8cff" }} />작성함</span>
        <span><i style={{ background: "#22c55e" }} />정답</span>
        <span><i style={{ background: "#ef4444" }} />오답</span>
      </div>
      <div className="actions">
        {prog.submitted ? (
          <button className="btn primary block" onClick={onResult}>결과 보기</button>
        ) : prog.mode === "test" ? (
          <button className="btn primary block" onClick={onSubmit}>답안 제출 · 채점</button>
        ) : (
          <button className="btn primary block" onClick={onResult}>채점 결과</button>
        )}
      </div>
    </div>
  );
}
