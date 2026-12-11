((root) => {
  'use strict';
  const NT = root.NT || (root.NT = {});
  const C = NT.constants || (typeof require === 'function' ? require('./constants.js') : {});

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function stripHtml(html) {
    return String(html || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|tr|h[1-6]|blockquote)>/gi, '\n')
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;|\u00a0/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .trim();
  }

  function sanitizeNode(node, doc) {
    if (node.nodeType === 3) { // Node.TEXT_NODE
      return doc.createTextNode(node.textContent || '');
    }
    if (node.nodeType !== 1) { // Node.ELEMENT_NODE
      return null;
    }

    const tag = node.tagName.toUpperCase();
    if (C.DROP_CONTENT_TAGS.has(tag)) return null;

    const children = [];
    for (const child of node.childNodes) {
      const cleanChild = sanitizeNode(child, doc);
      if (cleanChild) children.push(cleanChild);
    }

    if (!C.ALLOWED_TAGS.has(tag)) {
      const frag = doc.createDocumentFragment();
      children.forEach(c => frag.appendChild(c));
      return frag;
    }

    const elNode = doc.createElement(tag.toLowerCase());

    if (tag === 'A') {
      const href = (node.getAttribute('href') || '').trim();
      if (/^(https?:|mailto:)/i.test(href)) {
        elNode.setAttribute('href', href);
        elNode.setAttribute('target', '_blank');
        elNode.setAttribute('rel', 'noopener noreferrer');
      }
    } else if (tag === 'CODE') {
      if (node.classList?.contains('inline-code')) {
        elNode.classList.add('inline-code');
      }
    } else if (tag === 'SPAN') {
      const fg = node.getAttribute('data-fg') || '';
      const bg = node.getAttribute('data-bg') || '';
      if (C.VALID_FMT_COLOR_KEYS.has(fg)) elNode.setAttribute('data-fg', fg);
      if (C.VALID_FMT_COLOR_KEYS.has(bg)) elNode.setAttribute('data-bg', bg);
    } else if (tag === 'TD' || tag === 'TH') {
      const colspan = parseInt(node.getAttribute('colspan') || '', 10);
      const rowspan = parseInt(node.getAttribute('rowspan') || '', 10);
      if (colspan > 1 && colspan <= 50) elNode.setAttribute('colspan', String(colspan));
      if (rowspan > 1 && rowspan <= 50) elNode.setAttribute('rowspan', String(rowspan));
    }

    children.forEach(c => elNode.appendChild(c));
    return elNode;
  }

  // Fallback sanitizer for non-DOM environments (e.g. Node unit tests)
  function sanitizeRichHtmlFallback(rawHtml) {
    let html = String(rawHtml || '');
    for (const tag of C.DROP_CONTENT_TAGS) {
      const re = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi');
      html = html.replace(re, '');
      const selfRe = new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi');
      html = html.replace(selfRe, '');
    }
    html = html.replace(/<!--[\s\S]*?-->/g, '');
    html = html.replace(/<\/?([a-zA-Z0-9-]+)([^>]*)>/g, (match, rawTag, rawAttrs) => {
      const tag = rawTag.toUpperCase();
      if (!C.ALLOWED_TAGS.has(tag)) return '';
      if (match.startsWith('</')) return `</${tag.toLowerCase()}>`;
      if (tag === 'BR' || tag === 'HR') return `<${tag.toLowerCase()}>`;

      let attrs = '';
      if (tag === 'A') {
        const m = rawAttrs.match(/href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
        const href = (m ? (m[1] ?? m[2] ?? m[3] ?? '') : '').trim();
        if (/^(https?:|mailto:)/i.test(href)) {
          attrs = ` href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer"`;
        }
      } else if (tag === 'CODE') {
        if (/class\s*=\s*["'][^"']*\binline-code\b/i.test(rawAttrs)) {
          attrs = ' class="inline-code"';
        }
      } else if (tag === 'SPAN') {
        const fgM = rawAttrs.match(/data-fg\s*=\s*["']([a-z]+)["']/i);
        const bgM = rawAttrs.match(/data-bg\s*=\s*["']([a-z]+)["']/i);
        if (fgM && C.VALID_FMT_COLOR_KEYS.has(fgM[1])) attrs += ` data-fg="${fgM[1]}"`;
        if (bgM && C.VALID_FMT_COLOR_KEYS.has(bgM[1])) attrs += ` data-bg="${bgM[1]}"`;
      } else if (tag === 'TD' || tag === 'TH') {
        const csM = rawAttrs.match(/colspan\s*=\s*["']?(\d+)["']?/i);
        const rsM = rawAttrs.match(/rowspan\s*=\s*["']?(\d+)["']?/i);
        const cs = csM ? parseInt(csM[1], 10) : 0;
        const rs = rsM ? parseInt(rsM[1], 10) : 0;
        if (cs > 1 && cs <= 50) attrs += ` colspan="${cs}"`;
        if (rs > 1 && rs <= 50) attrs += ` rowspan="${rs}"`;
      }
      return `<${tag.toLowerCase()}${attrs}>`;
    });
    return html.trim();
  }

  function sanitizeRichHtml(rawHtml) {
    if (!rawHtml) return '';
    if (typeof DOMParser === 'undefined' || typeof document === 'undefined') {
      return sanitizeRichHtmlFallback(rawHtml);
    }
    const parser = new DOMParser();
    const parsed = parser.parseFromString(rawHtml, 'text/html');
    const outDoc = document.implementation.createHTMLDocument('');
    const wrapper = outDoc.createElement('div');
    for (const child of parsed.body.childNodes) {
      const clean = sanitizeNode(child, outDoc);
      if (clean) wrapper.appendChild(clean);
    }
    return wrapper.innerHTML.trim();
  }

  function tsvToHtmlTable(text) {
    const lines = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    const hasTabs = lines.some(line => line.includes('\t'));
    if (!hasTabs || lines.length === 0) return null;

    const rows = lines.map(line => line.split('\t'));
    const maxCols = Math.max(...rows.map(r => r.length));
    if (maxCols < 2) return null;

    const headerCells = rows[0].concat(Array(maxCols - rows[0].length).fill(''));
    const bodyRows = rows.slice(1).map(r => r.concat(Array(maxCols - r.length).fill('')));

    let html = '<table><thead><tr>';
    html += headerCells.map(c => `<th>${escapeHtml(c)}</th>`).join('');
    html += '</tr></thead>';
    if (bodyRows.length) {
      html += '<tbody>';
      html += bodyRows.map(r => `<tr>${r.map(c => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('');
      html += '</tbody>';
    }
    html += '</table>';
    return html;
  }

  function formatStoredNotesHtml(notes) {
    if (!notes) return '';
    if (/<[a-z][\s\S]*>/i.test(notes)) {
      return sanitizeRichHtml(notes);
    }
    return escapeHtml(notes).replace(/\n/g, '<br>');
  }

  function readRichEditorHtml(editorEl) {
    if (!editorEl) return '';
    const text = (editorEl.textContent || '').trim();
    const hasTable = Boolean(editorEl.querySelector('table'));
    if (!text && !hasTable) return '';
    return sanitizeRichHtml(editorEl.innerHTML);
  }

  function insertHtmlAtSelection(html) {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    range.deleteContents();
    const temp = document.createElement('div');
    temp.innerHTML = html;
    const frag = document.createDocumentFragment();
    let lastNode = null;
    while (temp.firstChild) {
      lastNode = frag.appendChild(temp.firstChild);
    }
    range.insertNode(frag);
    if (lastNode) {
      const nextRange = document.createRange();
      nextRange.setStartAfter(lastNode);
      nextRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(nextRange);
    }
  }

  function handleRichPaste(e) {
    const editor = e.target.closest('.rich-notes');
    if (!editor) return;
    e.preventDefault();
    const dt = e.clipboardData;
    const rawHtml = dt?.getData('text/html') || '';
    const rawText = dt?.getData('text/plain') || '';

    let cleanHtml = '';
    if (rawHtml) {
      cleanHtml = sanitizeRichHtml(rawHtml);
    }
    if (!cleanHtml && rawText) {
      const tsvTable = tsvToHtmlTable(rawText);
      cleanHtml = tsvTable || escapeHtml(rawText).replace(/\r\n|\r|\n/g, '<br>');
    }
    if (cleanHtml) {
      insertHtmlAtSelection(cleanHtml);
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function cleanTags(tags) {
    return Array.isArray(tags)
      ? tags.filter(t => t !== null && t !== undefined && String(t).trim()).map(t => String(t).trim())
      : [];
  }

  function parseTagList(raw) {
    return String(raw || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  }

  function addUniqueTags(targetArr, newTags) {
    newTags.forEach(tag => {
      const exists = targetArr.some(t => t.toLowerCase() === tag.toLowerCase());
      if (!exists) targetArr.push(tag);
    });
  }

  const sanitize = {
    escapeHtml,
    stripHtml,
    sanitizeNode,
    sanitizeRichHtml,
    tsvToHtmlTable,
    formatStoredNotesHtml,
    readRichEditorHtml,
    insertHtmlAtSelection,
    handleRichPaste,
    cleanTags,
    parseTagList,
    addUniqueTags
  };

  NT.sanitize = sanitize;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = sanitize;
  }
})(typeof window !== 'undefined' ? window : globalThis);
