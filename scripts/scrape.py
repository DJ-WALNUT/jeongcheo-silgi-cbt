# -*- coding: utf-8 -*-
import re, os, json, urllib.request, hashlib, time

PAGES = [
    (2026, 1, 561), (2025, 1, 540), (2025, 2, 554), (2025, 3, 558),
    (2024, 1, 476), (2024, 2, 483), (2024, 3, 495),
    (2023, 1, 372), (2023, 2, 420), (2023, 3, 453),
    (2022, 1, 271), (2022, 2, 423), (2022, 3, 424),
    (2021, 1, 191), (2021, 2, 210), (2021, 3, 217),
    (2020, 1, 196), (2020, 2, 195), (2020, 3, 194), (2020, 4, 192),
]

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
MEDIA = os.path.join(OUT, "public", "media")
DATADIR = os.path.join(OUT, "src", "data")
os.makedirs(MEDIA, exist_ok=True)
os.makedirs(DATADIR, exist_ok=True)
CACHE = os.path.dirname(os.path.abspath(__file__))
PAGEDIR = os.path.join(CACHE, "pages"); os.makedirs(PAGEDIR, exist_ok=True)

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      'Referer': 'https://chobopark.tistory.com/'}

def fetch(url, binary=False):
    req = urllib.request.Request(url, headers=UA)
    for attempt in range(3):
        try:
            d = urllib.request.urlopen(req, timeout=30).read()
            return d if binary else d.decode('utf-8', 'replace')
        except Exception as e:
            if attempt == 2:
                raise
            time.sleep(2)

def get_page(pid):
    fp = os.path.join(PAGEDIR, f"{pid}.html")
    if os.path.exists(fp):
        return open(fp, encoding='utf-8').read()
    html = fetch(f"https://chobopark.tistory.com/{pid}")
    open(fp, 'w', encoding='utf-8').write(html)
    return html

img_cache = {}
def download_image(url):
    url = url.replace('&amp;', '&')
    if url.startswith('//'):
        url = 'https:' + url
    if url in img_cache:
        return img_cache[url]
    # skip daumcdn thumbnails (related posts)
    if 'daumcdn.net/thumb' in url:
        return None
    h = hashlib.md5(url.encode()).hexdigest()[:12]
    # determine ext
    ext = '.png'
    m = re.search(r'\.(png|jpg|jpeg|gif)', url.lower())
    if m: ext = '.' + m.group(1).replace('jpeg','jpg')
    fname = f"img_{h}{ext}"
    fp = os.path.join(MEDIA, fname)
    if not os.path.exists(fp):
        try:
            data = fetch(url, binary=True)
            open(fp, 'wb').write(data)
        except Exception as e:
            print("  IMG FAIL", url[:80], e)
            img_cache[url] = None
            return None
    img_cache[url] = fname
    return fname

def extract_body(html):
    # main article container
    m = re.search(r'<div class="tt_article_useless_p_margin[^"]*">(.*)', html, re.S)
    body = m.group(1) if m else html
    # cut at bottom navigation / footer button area
    for marker in ['<div class="container_postbtn', '<div class="area_reply',
                   'id="tt-body-comment', '<div class="another_category']:
        idx = body.find(marker)
        if idx > 0:
            body = body[:idx]
    return body

import html as _html
def html_unescape(s):
    return _html.unescape(s)

def _leaf_divs(s):
    """All <div>..</div> whose content contains no nested div (i.e. per-line divs)."""
    return re.findall(r'<div[^>]*>((?:(?!</?div).)*?)</div>', s, re.S)

def try_extract_code_table(tbl):
    """If `tbl` is a code block table (Color Scripter / line-numbered table variants),
    return the clean code string; otherwise return None so it's treated as a data table.
    Handles all observed variants: with/without `white-space:pre`, with/without the
    'colorscripter' footer link, and the plain line-number table format."""
    tds = re.findall(r'<td[^>]*>(.*?)</td>', tbl, re.S | re.I)
    if len(tds) < 2:
        return None
    # find the line-number column: leaf divs that are pure sequential digits 1,2,3...
    num_idx = -1
    for i, td in enumerate(tds):
        ds = [re.sub(r'<[^>]+>', '', x).strip() for x in _leaf_divs(td)]
        ds = [x for x in ds if x != '']
        if len(ds) >= 3 and ds[0] == '1' and ds[1] == '2' and ds[2] == '3' and all(x.isdigit() for x in ds):
            num_idx = i
            break
    if num_idx == -1:
        return None
    # the code column is the adjacent td (prefer the next one, else the longest other)
    if num_idx + 1 < len(tds):
        code_td = tds[num_idx + 1]
    else:
        others = [t for j, t in enumerate(tds) if j != num_idx]
        code_td = max(others, key=len) if others else ''
    lines = _leaf_divs(code_td)
    out = []
    for ln in lines:
        t = re.sub(r'<[^>]+>', '', ln)
        t = html_unescape(t).replace('\xa0', ' ').rstrip()
        if re.fullmatch(r'\s*(Colored by Color Scripter|cs)\s*', t, re.I):
            continue
        out.append(t)
    code = '\n'.join(out).strip('\n')
    return code if code.strip() else None

def process_fragment(frag, page_imgs):
    """Turn a fragment of raw HTML into clean display HTML.
    Handles code tables, images, tables, basic text."""
    # 0) Tistory native code blocks: <pre data-ke-type="codeblock"><code>...</code></pre>
    def repl_ke_code(m):
        code = m.group(1)
        code = re.sub(r'<[^>]+>', '', code)   # strip inner span/code tags
        code = html_unescape(code)
        code = code.replace('\t', '    ')
        # escape so literal < > survive the later generic tag-strip (matches repl_codetable)
        return '\n[[PRE]]' + _html.escape(code.strip('\n')) + '[[/PRE]]\n'
    frag = re.sub(r'<pre[^>]*data-ke-type="codeblock"[^>]*>(.*?)</pre>', repl_ke_code, frag, flags=re.S | re.I)
    frag = re.sub(r'<pre[^>]*>(.*?)</pre>', repl_ke_code, frag, flags=re.S | re.I)

    # 1) Replace code-block tables (all variants) with [[PRE]]; leave data tables alone
    out, last = [], 0
    for m in re.finditer(r'<table[^>]*>.*?</table>', frag, re.S | re.I):
        out.append(frag[last:m.start()])
        code = try_extract_code_table(m.group(0))
        if code is not None:
            out.append('\n[[PRE]]' + _html.escape(code) + '[[/PRE]]\n')
        else:
            out.append(m.group(0))
        last = m.end()
    out.append(frag[last:])
    frag = ''.join(out)

    # 2) Images -> download, replace with marker
    def repl_img(m):
        src = m.group(1)
        fn = download_image(src)
        if fn:
            page_imgs.append(fn)
            return f'\n[[IMG]]{fn}[[/IMG]]\n'
        return ''
    frag = re.sub(r'<img[^>]*\bsrc="([^"]+)"[^>]*>', repl_img, frag)

    # 3) Tables (answer/data tables not code) -> keep as simplified table
    # convert to placeholder-preserved simplified html later; for now mark
    # We'll keep <table>..</table> but strip attributes/styles.
    # 4) Line breaks / paragraphs -> newlines
    frag = re.sub(r'<br\s*/?>', '\n', frag)
    frag = re.sub(r'</(p|div|h[1-6]|li)>', '\n', frag, flags=re.I)
    frag = re.sub(r'<li[^>]*>', '\n- ', frag, flags=re.I)

    # Preserve real (non-code) tables: convert to a lightweight token form
    def repl_table(m):
        t = m.group(0)
        rows = []
        for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', t, re.S | re.I):
            cells = re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', tr, re.S | re.I)
            cells = [html_unescape(re.sub(r'<[^>]+>', '', c)).strip() for c in cells]
            if any(cells):
                rows.append(cells)
        if not rows:
            return ''
        return '\n[[TABLE]]' + json.dumps(rows, ensure_ascii=False) + '[[/TABLE]]\n'
    frag = re.sub(r'<table[^>]*>.*?</table>', repl_table, frag, flags=re.S | re.I)

    # 5) strip remaining tags
    frag = re.sub(r'<[^>]+>', '', frag)
    frag = html_unescape(frag)
    # normalize whitespace
    frag = frag.replace('\xa0', ' ')
    frag = re.sub(r'[ \t]+\n', '\n', frag)
    frag = re.sub(r'\n{3,}', '\n\n', frag)
    return frag.strip()

def parse_page(year, rnd, pid):
    html = get_page(pid)
    body = extract_body(html)
    page_imgs = []

    # Locate all moreLess answer blocks (each = one answer)
    answers = []
    positions = []
    for m in re.finditer(r'<div[^>]*data-ke-type="moreLess"[^>]*>(.*?)</div>\s*</div>', body, re.S):
        # content is inside moreless-content
        cm = re.search(r'<div class="moreless-content">(.*)', m.group(1), re.S)
        ans_raw = cm.group(1) if cm else m.group(1)
        answers.append((m.start(), m.end(), ans_raw))

    if not answers:
        print(f"  !! no answers for {year}-{rnd} ({pid})")
    # Region start: the "복원 문제" heading (fallback: 0)
    hm = re.search(r'복원\s*문제', body)
    region_start = hm.start() if hm else 0

    problems = []
    prev_end = region_start
    for i, (s, e, ans_raw) in enumerate(answers):
        qseg = body[prev_end:s]
        prev_end = e
        # find problem number: first standalone "N." near start of a line/paragraph
        # Work on a lightly cleaned copy to find the number
        probs_html = qseg
        # process question fragment
        qtext = process_fragment(probs_html, page_imgs)
        # extract leading number
        nm = re.search(r'(?m)^\s*(\d{1,2})\.\s', qtext)
        num = int(nm.group(1)) if nm else (i + 1)
        if nm:
            qtext = qtext[nm.start():].strip()
            # remove the leading "N." from the number so display can add it
            qtext = re.sub(r'^\s*\d{1,2}\.\s*', '', qtext, count=1)
        atext = process_fragment(ans_raw, page_imgs)
        problems.append({'num': num, 'q': qtext, 'a': atext})

    # renumber sequentially if numbers look wrong
    return {
        'year': year, 'round': rnd, 'pid': pid,
        'id': f"{year}-{rnd}",
        'title': f"{year}년 {rnd}회",
        'count': len(problems),
        'problems': problems,
    }

def main():
    exams = []
    for (y, r, pid) in PAGES:
        print(f"Parsing {y}-{r} (pid {pid})...")
        try:
            ex = parse_page(y, r, pid)
            print(f"   -> {ex['count']} problems")
            exams.append(ex)
        except Exception as e:
            import traceback; traceback.print_exc()
    data = {'exams': exams, 'generated': '2026-07-09'}
    open(os.path.join(DATADIR, "exams.json"), 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, indent=1))
    print("DONE. exams:", len(exams), "images:", len([v for v in img_cache.values() if v]))
    print("wrote:", os.path.join(DATADIR, "exams.json"))

if __name__ == '__main__':
    main()
