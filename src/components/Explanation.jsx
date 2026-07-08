import React from "react";
import Content from "../lib/Content.jsx";

// Renders an AI-written explanation with a mandatory cross-verification disclaimer.
export default function Explanation({ exp }) {
  if (!exp) return null;
  return (
    <div className="explain">
      <span className="etag">🧠 해설 · AI 작성</span>
      <div className="explain-body"><Content text={exp} /></div>
      <div className="explain-disc">
        ⚠ 이 해설은 AI가 작성한 것으로 오류가 있을 수 있습니다. 반드시 직접 검색하여 교차검증하세요.
      </div>
    </div>
  );
}
