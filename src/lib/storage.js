// Progress persistence in localStorage.
const KEY = "ncs_ipe_progress_v2";

export function loadStore() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
function saveStore(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
}
export function getProgress(id) { return loadStore()[id] || null; }
export function setProgress(id, p) { const s = loadStore(); s[id] = p; saveStore(s); }
export function clearProgress(id) { const s = loadStore(); delete s[id]; saveStore(s); }

export const EXAM_MINUTES = 150; // 정보처리기사 실기 시험시간

export function newProgress(mode) {
  return { mode, answers: {}, marks: {}, submitted: false, remain: EXAM_MINUTES * 60 };
}
export function recomputeScore(prog) {
  prog.score = Object.values(prog.marks || {}).filter((m) => m === "o").length;
  return prog.score;
}
