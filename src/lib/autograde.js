// Heuristic auto-grader for short-answer 정보처리기사 실기 answers.
// Conservative by design: it confidently marks exact/normalized matches as 정답,
// empty or zero-overlap answers as 오답, and anything ambiguous as "확인 필요"
// (review) so the user can decide. Auto marks are always manually overridable.

export function normalize(s) {
  return String(s)
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[,'"`()[\]{}<>「」『』!?;:·・、。~＋]/g, "")
    .replace(/[→↔⇒]/g, "");
}

// leading enumeration label: "1.", "(2)", "a)", "①", "㉠", "ㄱ."
// the numeric form uses (?!\d) so it never eats a decimal point (e.g. "106.00").
const LABEL = /^\s*(?:\(\s*[0-9a-zA-Z]+\s*\)|[0-9]+\s*[.)](?!\d)|[a-zA-Z]\s*[.)]|[①-⑳]|[㈠-㉃]|[㉮-㉿]|[ㅏ-ㅣㄱ-ㅎ]\s*[.)])\s*/;

function splitTopOr(s) {
  return s.split(/\s+or\s+|또는/i).map((x) => x.trim()).filter(Boolean);
}

// break a (single OR-alternative) answer into requirement groups; each group is
// a list of acceptable normalized alternative strings.
function toGroups(ans) {
  let s = ans.replace(/\[\[[^\]]*\]\]/g, " ").trim();
  let segs;
  if (s.includes("\n")) segs = s.split(/\n+/);
  else if (/그리고/.test(s)) segs = s.split(/그리고/);
  else if (s.includes(",") && s.split(",").every((p) => p.replace(LABEL, "").trim().length <= 4))
    segs = s.split(",");
  else segs = [s];

  const groups = [];
  for (let seg of segs) {
    seg = seg.trim();
    if (!seg) continue;
    seg = seg.replace(LABEL, "").trim();
    // "①=15" style: after the label a leading '=' remains -> take the value.
    // (a mid-string '=' as in SQL "이름 = '민수'" is left intact.)
    seg = seg.replace(/^=\s*/, "").trim();
    if (!seg) continue;
    const alts = new Set([normalize(seg)]);
    const m = seg.match(/^(.*?)[(（](.+?)[)）]\s*$/);
    if (m) {
      if (m[1].trim()) alts.add(normalize(m[1]));
      if (m[2].trim()) alts.add(normalize(m[2]));
    }
    const list = [...alts].filter(Boolean);
    if (list.length) groups.push(list);
  }
  return groups;
}

function groupMatched(group, u, single) {
  return group.some((a) => {
    if (!a) return false;
    if (u === a) return true;
    // single-answer: allow containment only for reasonably long tokens (>=3 chars)
    // so a short answer like "2" never matches inside "20".
    if (single) return a.length >= 3 && u.includes(a);
    return u.includes(a);
  });
}

// returns { verdict: "correct"|"incorrect"|"review", matched, total, reason? }
export function autoGrade(user, correct) {
  if (!correct) return { verdict: "review", reason: "정답 없음" };
  if (/\[\[TABLE\]\]/.test(correct) || correct.includes("|"))
    return { verdict: "review", reason: "표 형태 답안은 직접 확인" };

  // build gradable requirement groups per OR-alternative
  const altGroups = splitTopOr(correct).map(toGroups).filter((g) => g.length);
  // answer that normalizes to nothing gradable (e.g. a lone operator ">") -> review
  if (!altGroups.length) return { verdict: "review", reason: "기호/수식 답안은 직접 확인" };

  const u = normalize(user);
  if (!u) return { verdict: "incorrect", matched: 0, total: 1, reason: "미작성" };

  let best = { verdict: "incorrect", matched: 0, total: 1 };
  for (const groups of altGroups) {
    const single = groups.length === 1;
    let matched = 0;
    for (const g of groups) if (groupMatched(g, u, single)) matched++;
    const verdict = matched === groups.length ? "correct" : matched === 0 ? "incorrect" : "partial";
    if (matched > best.matched || verdict === "correct") best = { verdict, matched, total: groups.length };
    if (verdict === "correct") break;
  }
  if (best.verdict === "partial") best.verdict = "review";
  return best;
}

// convenience for the result view: returns "o" | "x" | null (null = 확인 필요)
export function autoMark(user, correct) {
  const r = autoGrade(user, correct);
  if (r.verdict === "correct") return "o";
  if (r.verdict === "incorrect") return "x";
  return null;
}
