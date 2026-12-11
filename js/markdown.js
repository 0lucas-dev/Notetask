((root) => {
  'use strict';
  const NT = root.NT || (root.NT = {});
  const C = NT.constants || (typeof require === 'function' ? require('./constants.js') : {});
  const D = NT.dates || (typeof require === 'function' ? require('./dates.js') : {});
  const S = NT.sanitize || (typeof require === 'function' ? require('./sanitize.js') : {});

  // Detect Notion-style markdown shortcuts at the start of a block
  // Returns { type, done?, restText } or null
  function detectBlockShortcut(rawText) {
    const text = String(rawText || '').replace(/\u00a0/g, ' ');
    if (text === '---' || text === '***') {
      return { type: 'divider', restText: '' };
    }
    if (text === '```' || text === '``` ') {
      return { type: 'code', restText: '' };
    }
    const rules = [
      { re: /^###\s+(.*)$/, type: 'h3' },
      { re: /^##\s+(.*)$/, type: 'h2' },
      { re: /^#\s+(.*)$/, type: 'h1' },
      { re: /^\[x\]\s+(.*)$/i, type: 'todo', done: true },
      { re: /^\[\s?\]\s+(.*)$/, type: 'todo', done: false },
      { re: /^[-*+]\s+(.*)$/, type: 'bullet' },
      { re: /^1\.\s+(.*)$/, type: 'numbered' },
      { re: /^>\s+(.*)$/, type: 'quote' },
      { re: /^!\s+(.*)$/, type: 'callout' }
    ];
    for (const rule of rules) {
      const m = text.match(rule.re);
      if (m) {
        return {
          type: rule.type,
          done: rule.done,
          restText: m[1] || ''
        };
      }
    }
    return null;
  }

  function htmlToMarkdownInline(html) {
    if (!html) return '';
    let md = String(html);
    // Convert tables to simple markdown tables
    md = md.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (_, tableInner) => {
      const rows = [];
      const rowMatches = tableInner.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];
      rowMatches.forEach(tr => {
        const cells = [];
        const cellRe = /<(th|td)[^>]*>([\s\S]*?)<\/\1>/gi;
        let m;
        while ((m = cellRe.exec(tr)) !== null) {
          cells.push(S.stripHtml(m[2]).replace(/\|/g, '\\|').replace(/\n+/g, ' '));
        }
        if (cells.length) rows.push(cells);
      });
      if (!rows.length) return '';
      const cols = Math.max(...rows.map(r => r.length));
      const pad = r => r.concat(Array(cols - r.length).fill(''));
      const head = `| ${pad(rows[0]).join(' | ')} |`;
      const sep = `| ${Array(cols).fill('---').join(' | ')} |`;
      const body = rows.slice(1).map(r => `| ${pad(r).join(' | ')} |`).join('\n');
      return `\n${head}\n${sep}${body ? '\n' + body : ''}\n`;
    });

    md = md.replace(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)');
    md = md.replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**');
    md = md.replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*');
    md = md.replace(/<(s|strike|del)\b[^>]*>([\s\S]*?)<\/\1>/gi, '~~$2~~');
    md = md.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, '`$1`');
    md = md.replace(/<br\s*\/?>/gi, '\n');
    md = md.replace(/<\/(p|div|li)>/gi, '\n');
    md = md.replace(/<[^>]*>/g, '');
    md = md
      .replace(/&nbsp;|\u00a0/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'");
    return md.trim();
  }

  function blocksToMarkdown(blocks) {
    if (!Array.isArray(blocks) || blocks.length === 0) return '';
    const lines = [];
    let numCounter = 0;

    blocks.forEach(b => {
      if (b.type === 'numbered') numCounter++;
      else numCounter = 0;

      const text = htmlToMarkdownInline(b.html || '');
      const body = htmlToMarkdownInline(b.bodyHtml || '');

      if (b.type === 'divider') {
        lines.push('---');
        return;
      }
      if (!text && !body) return;

      switch (b.type) {
        case 'h1':
        case 'toggle_h1':
          lines.push(`# ${text}`);
          break;
        case 'h2':
        case 'toggle_h2':
          lines.push(`## ${text}`);
          break;
        case 'h3':
        case 'toggle_h3':
          lines.push(`### ${text}`);
          break;
        case 'bullet':
          lines.push(`- ${text}`);
          break;
        case 'numbered':
          lines.push(`${numCounter}. ${text}`);
          break;
        case 'todo':
          lines.push(`- [${b.done ? 'x' : ' '}] ${text}`);
          break;
        case 'quote':
          lines.push(text.split('\n').map(l => `> ${l}`).join('\n'));
          break;
        case 'callout':
          lines.push(`> **Destaque:** ${text.replace(/\n/g, '\n> ')}`);
          break;
        case 'code':
        case 'copy':
          lines.push('```\n' + S.stripHtml(b.html || '') + '\n```');
          break;
        case 'toggle':
          lines.push(`<details>\n<summary>${text}</summary>\n\n${body}\n</details>`);
          return;
        default:
          lines.push(text);
          break;
      }

      if (C.TOGGLE_BLOCK_TYPES && C.TOGGLE_BLOCK_TYPES.has(b.type) && body) {
        lines.push(body);
      }
    });

    return lines.join('\n\n').trim();
  }

  function exportTaskToMarkdown(task, pageName = '') {
    const out = [];
    out.push(`# ${task.done ? '~~' + task.title + '~~' : task.title}`);

    const meta = [];
    if (pageName) meta.push(`**Página:** ${pageName}`);
    meta.push(`**Status:** ${task.done ? 'Concluída' : 'Pendente'}`);
    if (task.priority && task.priority !== 'none' && C.PRIORITIES?.[task.priority]) {
      meta.push(`**Prioridade:** ${C.PRIORITIES[task.priority].label}`);
    }
    if (task.dueDate) meta.push(`**Prazo:** ${task.dueDate}`);
    const rec = D.getRecurrenceLabel(task);
    if (rec) meta.push(`**Recorrência:** ${rec}`);
    if ((task.tags || []).length) meta.push(`**Tags:** ${task.tags.map(t => '`' + t + '`').join(', ')}`);
    out.push(meta.join(' · '));

    const subs = task.subtasks || [];
    if (subs.length) {
      out.push('## Subtarefas');
      subs.forEach(s => {
        const subMeta = [];
        if (s.dueDate) subMeta.push(s.dueDate);
        const sRec = D.getRecurrenceLabel(s);
        if (sRec) subMeta.push(sRec);
        if ((s.tags || []).length) subMeta.push(s.tags.map(t => `#${t}`).join(' '));
        const suffix = subMeta.length ? ` _(${subMeta.join(' · ')})_` : '';
        out.push(`- [${s.done ? 'x' : ' '}] ${s.title}${suffix}`);
        const subMd = blocksToMarkdown(s.blocks);
        if (subMd) {
          out.push(subMd.split('\n').map(l => `  ${l}`).join('\n'));
        }
      });
    }

    const notesMd = blocksToMarkdown(task.blocks);
    if (notesMd) {
      out.push('## Anotações');
      out.push(notesMd);
    }

    return out.join('\n\n') + '\n';
  }

  function exportPageToMarkdown(page, tasks) {
    const out = [`# ${page.name}`, ''];
    if (!tasks.length) {
      out.push('_Nenhuma tarefa nesta página._');
      return out.join('\n');
    }
    tasks.forEach(t => {
      out.push('---');
      out.push(exportTaskToMarkdown(t, page.name).trim());
    });
    return out.join('\n\n') + '\n';
  }

  const markdown = {
    detectBlockShortcut,
    htmlToMarkdownInline,
    blocksToMarkdown,
    exportTaskToMarkdown,
    exportPageToMarkdown
  };

  NT.markdown = markdown;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = markdown;
  }
})(typeof window !== 'undefined' ? window : globalThis);
