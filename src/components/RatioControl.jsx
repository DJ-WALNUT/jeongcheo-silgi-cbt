import React, { useEffect, useState } from "react";
import { TOTAL_N, CODE_N, CONCEPT_N } from "../lib/exams.js";

// Adjust the code/concept split of a fixed TOTAL_N-question set.
// Two ways to change it: drag the two-tone slider, or type exact numbers.
export default function RatioControl({ ratio, onChange }) {
  const { code, concept } = ratio;
  const total = code + concept;
  const pct = total ? Math.round((code / total) * 100) : 50;

  // local text state so the number fields can be cleared/typed freely
  const [codeText, setCodeText] = useState(String(code));
  const [conceptText, setConceptText] = useState(String(concept));
  useEffect(() => { setCodeText(String(code)); setConceptText(String(concept)); }, [code, concept]);

  const setSplit = (c) => {
    const cc = Math.max(0, Math.min(TOTAL_N, c));
    onChange({ code: cc, concept: TOTAL_N - cc });
  };
  const commitCode = (txt) => {
    if (txt === "") return;
    setSplit(parseInt(txt, 10) || 0);
  };
  const commitConcept = (txt) => {
    if (txt === "") return;
    const k = Math.max(0, Math.min(TOTAL_N, parseInt(txt, 10) || 0));
    onChange({ code: TOTAL_N - k, concept: k });
  };

  const trackBg =
    `linear-gradient(90deg, var(--brand) 0%, var(--brand) ${pct}%, var(--accent) ${pct}%, var(--accent) 100%)`;
  const isDefault = code === CODE_N && concept === CONCEPT_N;

  return (
    <div className="ratio">
      <div className="ratio-head">
        <span className="ratio-tag code">💻 코드 <b>{code}</b></span>
        <span className="ratio-total">총 {TOTAL_N}문항</span>
        <span className="ratio-tag concept">개념·이론 <b>{concept}</b> 📘</span>
      </div>

      <input
        type="range" className="ratio-slider" min={0} max={TOTAL_N} step={1}
        value={code} style={{ background: trackBg }}
        aria-label="코드/개념 비율"
        onChange={(e) => setSplit(parseInt(e.target.value, 10))}
      />

      <div className="ratio-inputs">
        <label className="ri code">
          코드
          <input
            type="number" inputMode="numeric" min={0} max={TOTAL_N} value={codeText}
            onChange={(e) => { setCodeText(e.target.value); commitCode(e.target.value); }}
            onBlur={(e) => { if (e.target.value === "") setSplit(0); }}
          />
        </label>
        <span className="ri-sep">:</span>
        <label className="ri concept">
          개념
          <input
            type="number" inputMode="numeric" min={0} max={TOTAL_N} value={conceptText}
            onChange={(e) => { setConceptText(e.target.value); commitConcept(e.target.value); }}
            onBlur={(e) => { if (e.target.value === "") onChange({ code: TOTAL_N, concept: 0 }); }}
          />
        </label>
        <button
          type="button" className="btn sm ghost ratio-reset"
          disabled={isDefault}
          onClick={() => onChange({ code: CODE_N, concept: CONCEPT_N })}
        >
          기본값 {CODE_N}·{CONCEPT_N}
        </button>
      </div>
    </div>
  );
}
