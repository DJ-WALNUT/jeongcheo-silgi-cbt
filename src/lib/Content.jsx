// Renders question/answer text containing scraper tokens into React nodes.
//   [[PRE]]...code...[[/PRE]]   [[IMG]]file[[/IMG]]   [[TABLE]]json-rows[[/TABLE]]
// Plain segments are raw text and are rendered as escaped paragraphs.
import React from "react";

const TOKEN = /\[\[PRE\]\]([\s\S]*?)\[\[\/PRE\]\]|\[\[IMG\]\]([\s\S]*?)\[\[\/IMG\]\]|\[\[TABLE\]\]([\s\S]*?)\[\[\/TABLE\]\]/g;

function TextBlock({ text, keyBase }) {
  // split into paragraphs on blank lines; single \n -> <br>
  const blocks = text.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return blocks.map((b, i) => (
    <p key={`${keyBase}-p${i}`}>
      {b.split("\n").map((line, j, arr) => (
        <React.Fragment key={j}>
          {line}
          {j < arr.length - 1 ? <br /> : null}
        </React.Fragment>
      ))}
    </p>
  ));
}

function DataTable({ json, keyBase }) {
  let rows;
  try { rows = JSON.parse(json); } catch { return null; }
  if (!rows || !rows.length) return null;
  return (
    <div className="table-scroll">
      <table className="data">
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>
                  {String(c).split("\n").map((line, k, arr) => (
                    <React.Fragment key={k}>
                      {line}
                      {k < arr.length - 1 ? <br /> : null}
                    </React.Fragment>
                  ))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Content({ text }) {
  if (!text) return null;
  const parts = [];
  let last = 0, m, idx = 0;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(text))) {
    if (m.index > last) parts.push({ t: "text", v: text.slice(last, m.index), k: idx++ });
    if (m[1] !== undefined) parts.push({ t: "pre", v: m[1], k: idx++ });
    else if (m[2] !== undefined) parts.push({ t: "img", v: m[2], k: idx++ });
    else parts.push({ t: "table", v: m[3], k: idx++ });
    last = TOKEN.lastIndex;
  }
  if (last < text.length) parts.push({ t: "text", v: text.slice(last), k: idx++ });

  return (
    <>
      {parts.map((p) => {
        if (p.t === "pre")
          return (
            <pre className="code" key={p.k}>
              <code>{p.v}</code>
            </pre>
          );
        if (p.t === "img")
          return <img className="qimg" key={p.k} loading="lazy" src={`media/${p.v.trim()}`} alt="문제 이미지" />;
        if (p.t === "table") return <DataTable key={p.k} json={p.v} keyBase={p.k} />;
        return <TextBlock key={p.k} text={p.v} keyBase={p.k} />;
      })}
    </>
  );
}
