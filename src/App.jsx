import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Home from "./components/Home.jsx";
import ExamView from "./components/ExamView.jsx";
import ResultView from "./components/ResultView.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/exam/:id/:mode" element={<ExamView />} />
      <Route path="/result/:id" element={<ResultView />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
