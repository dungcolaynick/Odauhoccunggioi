import { memo, useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

const HTML_CACHE = new Map();
const MAX_CACHE_SIZE = 3000;

function getCachedLatexHtml(rawText, multiline) {
  const key = `${multiline ? 'M' : 'I'}:${rawText ?? ''}`;
  const cached = HTML_CACHE.get(key);
  if (cached !== undefined) return cached;
  const rendered = renderRichLatexToHtml(rawText, multiline);
  if (HTML_CACHE.size >= MAX_CACHE_SIZE) {
    HTML_CACHE.clear();
  }
  HTML_CACHE.set(key, rendered);
  return rendered;
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Tự động chuẩn hóa một số lỗi escape ký tự phổ biến khi copy/parse JSON LaTeX
 * (ví dụ ký tự điều khiển \f, \t, \b vô tình sinh ra từ \frac, \text, \to, \begin...)
 */
function sanitizeLatexString(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\f/g, '\\f')
    .replace(/\x08/g, '\\b')
    .replace(/\t(?=[a-zA-Z])/g, '\\t');
}

/**
 * Tách công thức toán $$...$$ và $...$ TRƯỚC khi xử lý HTML/Markdown
 * để đảm bảo các ký tự <, >, _, *, & bên trong LaTeX không bao giờ bị lỗi.
 */
function renderRichLatexToHtml(rawText, multiline = false) {
  const input = sanitizeLatexString(rawText);
  const mathTokens = [];

  let i = 0;
  let result = '';
  const len = input.length;

  while (i < len) {
    // Giữ nguyên \$ (ký tự đô la thường)
    if (input[i] === '\\' && input[i + 1] === '$') {
      result += '$';
      i += 2;
      continue;
    }

    // Block math: $$...$$
    if (input[i] === '$' && input[i + 1] === '$') {
      const end = input.indexOf('$$', i + 2);
      if (end !== -1) {
        const tex = input.slice(i + 2, end).trim();
        const html = katex.renderToString(tex, {
          displayMode: true,
          throwOnError: false,
          strict: false,
          trust: true,
        });
        const token = `@@KATEX_BLOCK_${mathTokens.length}@@`;
        mathTokens.push({ token, html: `<div class="math-display-scroll">${html}</div>`, isBlock: true });
        result += token;
        i = end + 2;
        continue;
      }
    }

    // Inline math: $...$
    if (input[i] === '$') {
      let end = i + 1;
      let found = -1;
      while (end < len) {
        if (input[end] === '\\' && input[end + 1] === '$') {
          end += 2;
          continue;
        }
        if (input[end] === '$') {
          found = end;
          break;
        }
        end += 1;
      }

      if (found !== -1 && found > i + 1) {
        const tex = input.slice(i + 1, found).trim();
        const html = katex.renderToString(tex, {
          displayMode: false,
          throwOnError: false,
          strict: false,
          trust: true,
        });
        const token = `@@KATEX_INLINE_${mathTokens.length}@@`;
        mathTokens.push({ token, html, isBlock: false });
        result += token;
        i = found + 1;
        continue;
      }
    }

    result += input[i];
    i += 1;
  }

  // Xử lý escape HTML và định dạng **bold** chỉ trên phần văn bản thường
  const formatInline = (segment) =>
    escapeHtml(segment).replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-slate-900">$1</strong>');

  let finalHtml = '';

  if (multiline) {
    const lines = result.split('\n');
    const blocks = [];
    let listItems = [];

    const flushList = () => {
      if (listItems.length > 0) {
        blocks.push(`<ul class="list-disc pl-5 space-y-1.5 my-1.5">${listItems.join('')}</ul>`);
        listItems = [];
      }
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        flushList();
        continue;
      }

      if (line.startsWith('- ')) {
        listItems.push(`<li>${formatInline(line.slice(2))}</li>`);
      } else {
        flushList();
        blocks.push(`<p class="my-1.5">${formatInline(line)}</p>`);
      }
    }
    flushList();
    finalHtml = blocks.join('');
  } else {
    finalHtml = formatInline(result).replace(/\n/g, '<br />');
  }

  // Khôi phục lại toàn bộ công thức KaTeX đã render
  for (const item of mathTokens) {
    finalHtml = finalHtml.split(item.token).join(item.html);
  }

  return finalHtml;
}

function MathText({ text, multiline = false, className = '' }) {
  const html = useMemo(() => getCachedLatexHtml(text, multiline), [text, multiline]);
  const Tag = multiline ? 'div' : 'span';

  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

export default memo(MathText);
