// A small, safe markdown renderer for prompts: headings, lists, quotes, code,
// simple tables, bold and inline code. Everything is escaped first, so text
// from Claude or the person can never become live markup. Each block gets
// dir="auto" so Arabic and English lines each read in their own direction.
// [placeholders] and {{variables}} are highlighted for the person to fill in.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function inlineText(s) {
  return esc(s)
    .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\{\{\s*([^{}\n]{1,40}?)\s*\}\}/g, '<span class="var">{{$1}}</span>')
    .replace(/\[([^[\]\n]{1,60})\](?!\()/g, '<span class="ph">[$1]</span>');
}

export function inline(s) {
  return String(s ?? '')
    .split(/(`[^`\n]+`)/g)
    .map((part) => (/^`[^`\n]+`$/.test(part) ? `<code dir="ltr">${esc(part.slice(1, -1))}</code>` : inlineText(part)))
    .join('');
}

const isTableRow = (l) => /^\s*\|.*\|\s*$/.test(l);
const isTableSep = (l) => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(l);
const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

export function renderMarkdown(src) {
  const lines = String(src ?? '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let para = [];
  let list = null; // { tag, items: [{ html, sub }] }

  const flushPara = () => {
    if (para.length) out.push(`<p dir="auto">${para.map(inline).join('<br>')}</p>`);
    para = [];
  };
  const flushList = () => {
    if (list) out.push(`<${list.tag} dir="auto">${list.items.map((it) => `<li${it.sub ? ' class="sub"' : ''}>${it.html}</li>`).join('')}</${list.tag}>`);
    list = null;
  };
  const flush = () => {
    flushPara();
    flushList();
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    const fence = line.match(/^\s*```/);
    if (fence) {
      flush();
      const body = [];
      i += 1;
      while (i < lines.length && !/^\s*```/.test(lines[i])) {
        body.push(lines[i]);
        i += 1;
      }
      out.push(`<pre dir="ltr"><code>${esc(body.join('\n'))}</code></pre>`);
      continue;
    }

    if (!line.trim()) {
      flush();
      continue;
    }

    const h = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (h) {
      flush();
      const level = Math.min(5, Math.max(3, h[1].length + 1));
      out.push(`<h${level} dir="auto">${inline(h[2])}</h${level}>`);
      continue;
    }

    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      flush();
      out.push('<hr>');
      continue;
    }

    if (isTableRow(line) && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      flush();
      const head = cells(line);
      const rows = [];
      i += 2;
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push(cells(lines[i]));
        i += 1;
      }
      i -= 1;
      out.push(`<div class="table-wrap"><table dir="auto"><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${head.map((_, k) => `<td>${inline(r[k] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }

    const quote = line.match(/^\s*>\s?(.*)$/);
    if (quote) {
      flush();
      const body = [quote[1]];
      while (i + 1 < lines.length && /^\s*>/.test(lines[i + 1])) {
        i += 1;
        body.push(lines[i].replace(/^\s*>\s?/, ''));
      }
      out.push(`<blockquote dir="auto">${body.map(inline).join('<br>')}</blockquote>`);
      continue;
    }

    const bullet = line.match(/^(\s*)[-*•]\s+(.*)$/);
    const num = line.match(/^(\s*)(\d{1,3})[.)]\s+(.*)$/);
    if (bullet || num) {
      flushPara();
      const tag = num ? 'ol' : 'ul';
      const indent = (bullet || num)[1].length;
      const text = num ? num[3] : bullet[2];
      if (list && list.tag !== tag && indent < 2) flushList();
      if (!list) list = { tag, items: [] };
      list.items.push({ html: inline(text), sub: indent >= 2 });
      continue;
    }

    // A plain line right after a list item continues that item.
    if (list && /^\s{2,}\S/.test(line)) {
      list.items[list.items.length - 1].html += `<br>${inline(line.trim())}`;
      continue;
    }

    flushList();
    para.push(line.trim());
  }
  flush();
  return out.join('');
}

// Plain-text preview for library cards: no markdown symbols, one line.
export function plainPreview(src, max = 160) {
  const text = String(src ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/^\s*\d{1,3}[.)]\s+/gm, '')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max).trim()}…` : text;
}
