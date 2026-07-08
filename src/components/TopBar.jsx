import React from "react";
import { useNavigate } from "react-router-dom";

export default function TopBar() {
  const nav = useNavigate();
  return (
    <div className="topbar">
      <div className="topbar-inner">
        <div className="logo" onClick={() => nav("/")}>
          <span className="dot" />
          정보처리기사 실기 CBT
        </div>
        <div className="spacer" />
        <span className="chip">기출 복원</span>
      </div>
    </div>
  );
}
