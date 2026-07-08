// Exam data access + randomized mock-exam generation.
import data from "../data/exams.json";
import explanations from "../data/explanations.json";
import { clearProgress } from "./storage.js";

// Merge AI-written explanations (kept in a separate file so re-scraping never wipes them).
data.exams.forEach((e) => {
  const byNum = explanations[e.id] || {};
  e.problems.forEach((p) => { const ex = byNum[String(p.num)]; if (ex) p.exp = ex; });
});

export const EXAMS = data.exams;
export const RANDOM_ID = "random";
export const CODE_N = 8;     // code problems per generated exam (matches recent real-exam ratio)
export const CONCEPT_N = 12; // concept/theory problems per generated exam
const RKEY = "ncs_random_exam_v2";

let RANDOM_EXAM = loadRandomExam();

export function getExam(id) {
  if (id === RANDOM_ID) return RANDOM_EXAM;
  return EXAMS.find((e) => e.id === id);
}
export function examLabel(ex) {
  if (!ex) return "";
  return ex.special ? ex.title : `${ex.year}년 ${ex.round}회`;
}

/* ---- classification ---- */
export function isCodeProblem(p) { return p.q.indexOf("[[PRE]]") !== -1; }
export function detectLang(p) {
  const c = (p.q.match(/\[\[PRE\]\]([\s\S]*?)\[\[\/PRE\]\]/g) || []).join("\n");
  if (/System\.out|public\s+class|public\s+static\s+void|\bimplements\b|\bextends\b|\binterface\s/.test(c)) return "Java";
  if (/#include|printf|scanf|\bint\s+main|\bvoid\s+main|\bstruct\s/.test(c)) return "C";
  if (/\bdef\s|print\(|\blambda\b|range\(|enumerate\(|\blen\(/.test(c)) return "Python";
  if (/\bSELECT\b/i.test(c) && /\bFROM\b/i.test(c)) return "SQL";
  return "기타";
}

/* ---- pool ---- */
function buildPool() {
  const pool = [];
  EXAMS.forEach((e) =>
    e.problems.forEach((p) => {
      const code = isCodeProblem(p);
      pool.push({
        q: p.q, a: p.a, exp: p.exp,
        src: `${e.year}년 ${e.round}회 ${p.num}번`,
        type: code ? "code" : "concept",
        lang: code ? detectLang(p) : null,
      });
    })
  );
  return pool;
}
export const POOL = buildPool();
const CODE_POOL = POOL.filter((p) => p.type === "code");
const CONCEPT_POOL = POOL.filter((p) => p.type === "concept");

export function poolStats() {
  const langs = {};
  CODE_POOL.forEach((p) => { langs[p.lang] = (langs[p.lang] || 0) + 1; });
  return { total: POOL.length, code: CODE_POOL.length, concept: CONCEPT_POOL.length, langs };
}

/* ---- generation ---- */
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// pick n code problems, allocated across languages proportionally (largest remainder)
function pickCode(n) {
  const byLang = {};
  CODE_POOL.forEach((p) => { (byLang[p.lang] = byLang[p.lang] || []).push(p); });
  const alloc = Object.keys(byLang).map((l) => {
    const exact = (n * byLang[l].length) / CODE_POOL.length;
    return { l, c: Math.floor(exact), frac: exact - Math.floor(exact) };
  });
  let rem = n - alloc.reduce((s, a) => s + a.c, 0);
  alloc.sort((a, b) => b.frac - a.frac);
  for (let i = 0; rem > 0 && alloc.length; i = (i + 1) % alloc.length, rem--) alloc[i].c++;
  const picked = [];
  alloc.forEach((a) => { picked.push(...shuffle(byLang[a.l]).slice(0, Math.min(a.c, byLang[a.l].length))); });
  if (picked.length < n) {
    const chosen = new Set(picked);
    picked.push(...shuffle(CODE_POOL.filter((p) => !chosen.has(p))).slice(0, n - picked.length));
  }
  return shuffle(picked).slice(0, n);
}

/* ---- ratio (persisted) ---- */
export const TOTAL_N = 20;               // 한 세트 문항 수 (실기 시험 기준)
export const MAX_CODE = Math.min(TOTAL_N, CODE_POOL.length);
export const MAX_CONCEPT = Math.min(TOTAL_N, CONCEPT_POOL.length);
const RATIO_KEY = "ncs_ratio_v1";

export function loadRatio() {
  try {
    const r = JSON.parse(localStorage.getItem(RATIO_KEY));
    if (r && Number.isFinite(r.code) && Number.isFinite(r.concept)) return clampRatio(r.code, r.concept);
  } catch {}
  return { code: CODE_N, concept: CONCEPT_N };
}
export function saveRatio(code, concept) {
  const r = clampRatio(code, concept);
  try { localStorage.setItem(RATIO_KEY, JSON.stringify(r)); } catch {}
  return r;
}
function clampRatio(code, concept) {
  let c = Math.max(0, Math.min(Math.round(code) || 0, MAX_CODE));
  let k = Math.max(0, Math.min(Math.round(concept) || 0, MAX_CONCEPT));
  if (c + k === 0) k = 1; // 빈 시험 방지
  return { code: c, concept: k };
}

export function generateRandomExam(code, concept) {
  const base = loadRatio();
  const r = clampRatio(
    Number.isFinite(code) ? code : base.code,
    Number.isFinite(concept) ? concept : base.concept
  );
  saveRatio(r.code, r.concept);

  const codeSel = pickCode(r.code);
  const conceptSel = shuffle(CONCEPT_POOL).slice(0, r.concept);
  const problems = shuffle(codeSel.concat(conceptSel)).map((p, i) => ({
    num: i + 1, q: p.q, a: p.a, exp: p.exp, src: p.src, ptype: p.type, lang: p.lang,
  }));
  const langs = {};
  codeSel.forEach((p) => { langs[p.lang] = (langs[p.lang] || 0) + 1; });
  const ex = {
    id: RANDOM_ID, special: true, title: "랜덤 모의고사", count: problems.length,
    problems, composition: { code: codeSel.length, concept: conceptSel.length, langs },
  };
  RANDOM_EXAM = ex;
  try { localStorage.setItem(RKEY, JSON.stringify(ex)); } catch {}
  clearProgress(RANDOM_ID);
  return ex;
}
function loadRandomExam() {
  try { return JSON.parse(localStorage.getItem(RKEY)) || null; } catch { return null; }
}
export function getRandomExam() { return RANDOM_EXAM; }
