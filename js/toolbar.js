((root) => {
  'use strict';
  const NT = root.NT || (root.NT = {});
  const C = NT.constants;

  // Floating Selection Formatting Toolbar (Range/Selection native — no document.execCommand)
  const fmtState = {
    activeEditor: null,
    savedRange: null
  };

  const INLINE_FORMATS = {
    bold: { tag: 'strong', selector: 'strong, b' },
    italic: { tag: 'em', selector: 'em, i' },
    underline: { tag: 'u', selector: 'u' },
    strikeThrough: { tag: 's', selector: 's, strike, del' }
  };

  function initFormatColorPickers() {
    NT.dom.fmtTextColors.innerHTML = C.FMT_COLORS.map(c => `
      <button
        type="button"
        class="fmt-color-chip"
        data-fmt-fg="${c.key}"
        style="color:${c.fg}"
        title="Texto: ${c.label}"
        aria-label="Cor do texto ${c.label}"
      >A</button>
    `).join('');

    NT.dom.fmtBgColors.innerHTML = C.FMT_COLORS.map(c => `
      <button
        type="button"
        class="fmt-color-chip"
        data-fmt-bg="${c.key}"
        style="background:${c.key === 'default' ? 'var(--bg-input)' : c.bg}"
        title="Fundo: ${c.label}"
        aria-label="Cor de fundo ${c.label}"
      >${c.key === 'default' ? '×' : ''}</button>
    `).join('');
  }

  function hideFormatToolbar() {
    NT.dom.formatToolbar.hidden = true;
    NT.dom.fmtColorPanel.hidden = true;
    NT.dom.fmtLinkPanel.hidden = true;
  }

  function getActiveRichSelection() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
    const range = sel.getRangeAt(0);
    if (!range.toString().trim()) return null;
    const node = range.commonAncestorContainer;
    const elem = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    const editor = elem?.closest('.rich-notes[contenteditable="true"]');
    if (!editor) return null;
    return { sel, range, editor, elem };
  }

  function updateFormatActiveButtons(elem, editor) {
    const inside = (sel) => {
      const match = elem?.closest(sel);
      return Boolean(match && editor.contains(match));
    };

    const states = {
      bold: inside(INLINE_FORMATS.bold.selector),
      italic: inside(INLINE_FORMATS.italic.selector),
      underline: inside(INLINE_FORMATS.underline.selector),
      strikeThrough: inside(INLINE_FORMATS.strikeThrough.selector),
      code: inside('code.inline-code')
    };

    NT.dom.formatToolbar.querySelectorAll('.fmt-btn[data-fmt]').forEach(btn => {
      const cmd = btn.dataset.fmt;
      if (cmd in states) {
        btn.classList.toggle('active', states[cmd]);
      }
    });
  }

  function showFormatToolbarForSelection() {
    if (!NT.dom.fmtLinkPanel.hidden && document.activeElement === NT.dom.fmtLinkInput) return;
    const info = getActiveRichSelection();
    if (!info) {
      hideFormatToolbar();
      return;
    }

    fmtState.activeEditor = info.editor;
    fmtState.savedRange = info.range.cloneRange();
    updateFormatActiveButtons(info.elem, info.editor);

    const rect = info.range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      hideFormatToolbar();
      return;
    }

    NT.dom.formatToolbar.hidden = false;
    const tbRect = NT.dom.formatToolbar.getBoundingClientRect();
    let left = rect.left + rect.width / 2 - tbRect.width / 2;
    let top = rect.top - tbRect.height - 10;

    left = Math.max(10, Math.min(left, window.innerWidth - tbRect.width - 10));
    if (top < 10) {
      top = rect.bottom + 10;
    }

    NT.dom.formatToolbar.style.left = `${Math.round(left)}px`;
    NT.dom.formatToolbar.style.top = `${Math.round(top)}px`;
  }

  function restoreSavedSelection() {
    if (!fmtState.savedRange) return false;
    const sel = window.getSelection();
    if (!sel) return false;
    sel.removeAllRanges();
    sel.addRange(fmtState.savedRange);
    return true;
  }

  function notifyEditorChanged() {
    if (fmtState.activeEditor) {
      fmtState.activeEditor.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function unwrapElement(elToUnwrap) {
    const parent = elToUnwrap.parentNode;
    if (!parent) return null;
    const first = elToUnwrap.firstChild;
    const last = elToUnwrap.lastChild;
    while (elToUnwrap.firstChild) {
      parent.insertBefore(elToUnwrap.firstChild, elToUnwrap);
    }
    parent.removeChild(elToUnwrap);
    return { first, last };
  }

  function wrapSelectionWithElement(tagName, setupFn) {
    const info = getActiveRichSelection();
    if (!info) return null;
    const { sel, range } = info;
    const wrapper = document.createElement(tagName);
    if (setupFn) setupFn(wrapper);
    const fragment = range.extractContents();
    wrapper.appendChild(fragment);
    range.insertNode(wrapper);
    const newRange = document.createRange();
    newRange.selectNodeContents(wrapper);
    sel.removeAllRanges();
    sel.addRange(newRange);
    fmtState.savedRange = newRange.cloneRange();
    return wrapper;
  }

  function toggleInlineFormat(cmd) {
    const spec = INLINE_FORMATS[cmd];
    if (!spec) return;
    const info = getActiveRichSelection();
    if (!info) return;

    const existing = info.elem?.closest(spec.selector);
    if (existing && info.editor.contains(existing)) {
      const selectedText = info.range.toString();
      if (existing.textContent === selectedText) {
        // Entire formatted node is selected — unwrap cleanly
        const bounds = unwrapElement(existing);
        if (bounds && bounds.first && bounds.last) {
          const r = document.createRange();
          r.setStartBefore(bounds.first);
          r.setEndAfter(bounds.last);
          info.sel.removeAllRanges();
          info.sel.addRange(r);
          fmtState.savedRange = r.cloneRange();
        }
      } else {
        // Split formatted ancestor into [before][middle-unformatted][after]
        const beforeRange = document.createRange();
        beforeRange.setStart(existing, 0);
        beforeRange.setEnd(info.range.startContainer, info.range.startOffset);

        const afterRange = document.createRange();
        afterRange.setStart(info.range.endContainer, info.range.endOffset);
        afterRange.setEnd(existing, existing.childNodes.length);

        const beforeFrag = beforeRange.cloneContents();
        const middleFrag = info.range.cloneContents();
        const afterFrag = afterRange.cloneContents();

        const frag = document.createDocumentFragment();
        if (beforeFrag.textContent.length > 0) {
          const beforeEl = document.createElement(spec.tag);
          beforeEl.appendChild(beforeFrag);
          frag.appendChild(beforeEl);
        }

        const midAnchorStart = document.createTextNode('');
        const midAnchorEnd = document.createTextNode('');
        frag.appendChild(midAnchorStart);
        frag.appendChild(middleFrag);
        frag.appendChild(midAnchorEnd);

        if (afterFrag.textContent.length > 0) {
          const afterEl = document.createElement(spec.tag);
          afterEl.appendChild(afterFrag);
          frag.appendChild(afterEl);
        }

        existing.replaceWith(frag);
        const nextRange = document.createRange();
        nextRange.setStartAfter(midAnchorStart);
        nextRange.setEndBefore(midAnchorEnd);
        info.sel.removeAllRanges();
        info.sel.addRange(nextRange);
        fmtState.savedRange = nextRange.cloneRange();
        midAnchorStart.remove();
        midAnchorEnd.remove();
      }
    } else {
      const wrapper = wrapSelectionWithElement(spec.tag);
      // Clean nested duplicate tags inside the newly wrapped element
      if (wrapper) {
        wrapper.querySelectorAll(spec.selector).forEach(unwrapElement);
      }
    }

    fmtState.activeEditor = info.editor;
    notifyEditorChanged();
    showFormatToolbarForSelection();
  }

  function toggleInlineCode() {
    const info = getActiveRichSelection();
    if (!info) return;
    const existingCode = info.elem?.closest('code.inline-code');
    if (existingCode && info.editor.contains(existingCode)) {
      const textNode = document.createTextNode(existingCode.textContent || '');
      existingCode.replaceWith(textNode);
      const r = document.createRange();
      r.selectNodeContents(textNode);
      info.sel.removeAllRanges();
      info.sel.addRange(r);
      fmtState.savedRange = r.cloneRange();
    } else {
      wrapSelectionWithElement('code', elCode => {
        elCode.classList.add('inline-code');
      });
    }
    fmtState.activeEditor = info.editor;
    notifyEditorChanged();
    showFormatToolbarForSelection();
  }

  function applyColorFormat(attr, colorKey) {
    const info = getActiveRichSelection();
    if (!info) return;
    const existing = info.elem?.closest(`span[${attr}]`);
    if (colorKey === 'default') {
      if (existing && info.editor.contains(existing)) {
        existing.removeAttribute(attr);
        if (!existing.getAttribute('data-fg') && !existing.getAttribute('data-bg')) {
          unwrapElement(existing);
        }
      }
    } else if (existing && info.editor.contains(existing) && existing.textContent === info.range.toString()) {
      existing.setAttribute(attr, colorKey);
    } else {
      wrapSelectionWithElement('span', span => {
        span.setAttribute(attr, colorKey);
      });
    }
    fmtState.activeEditor = info.editor;
    notifyEditorChanged();
    NT.dom.fmtColorPanel.hidden = true;
    showFormatToolbarForSelection();
  }

  function clearSelectionFormat() {
    const info = getActiveRichSelection();
    if (!info) return;
    const plain = info.range.toString();
    const textNode = document.createTextNode(plain);
    info.range.deleteContents();
    info.range.insertNode(textNode);
    const r = document.createRange();
    r.selectNodeContents(textNode);
    info.sel.removeAllRanges();
    info.sel.addRange(r);
    fmtState.savedRange = r.cloneRange();
    fmtState.activeEditor = info.editor;
    notifyEditorChanged();
    showFormatToolbarForSelection();
  }

  function applyFormatLink() {
    let url = NT.dom.fmtLinkInput.value.trim();
    if (!url) {
      NT.dom.fmtLinkPanel.hidden = true;
      return;
    }
    if (!/^(https?:|mailto:)/i.test(url)) {
      url = `https://${url}`;
    }
    if (restoreSavedSelection()) {
      wrapSelectionWithElement('a', a => {
        a.setAttribute('href', url);
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
      });
      notifyEditorChanged();
    }
    NT.dom.fmtLinkInput.value = '';
    NT.dom.fmtLinkPanel.hidden = true;
    hideFormatToolbar();
  }

  function bindFormatToolbar() {
    initFormatColorPickers();

    NT.dom.formatToolbar.addEventListener('mousedown', e => {
      if (e.target !== NT.dom.fmtLinkInput) {
        e.preventDefault();
      }
    });

    NT.dom.formatToolbar.addEventListener('click', e => {
      const fgBtn = e.target.closest('[data-fmt-fg]');
      if (fgBtn) {
        applyColorFormat('data-fg', fgBtn.dataset.fmtFg);
        return;
      }

      const bgBtn = e.target.closest('[data-fmt-bg]');
      if (bgBtn) {
        applyColorFormat('data-bg', bgBtn.dataset.fmtBg);
        return;
      }

      const btn = e.target.closest('[data-fmt]');
      if (!btn) return;
      const cmd = btn.dataset.fmt;

      if (cmd === 'toggle-color') {
        NT.dom.fmtLinkPanel.hidden = true;
        NT.dom.fmtColorPanel.hidden = !NT.dom.fmtColorPanel.hidden;
      } else if (cmd === 'toggle-link') {
        NT.dom.fmtColorPanel.hidden = true;
        NT.dom.fmtLinkPanel.hidden = !NT.dom.fmtLinkPanel.hidden;
        if (!NT.dom.fmtLinkPanel.hidden) {
          NT.dom.fmtLinkInput.value = '';
          setTimeout(() => NT.dom.fmtLinkInput.focus(), 10);
        }
      } else if (cmd === 'code') {
        toggleInlineCode();
      } else if (cmd === 'clear') {
        clearSelectionFormat();
      } else if (INLINE_FORMATS[cmd]) {
        toggleInlineFormat(cmd);
      }
    });

    NT.dom.fmtLinkApply.addEventListener('click', applyFormatLink);
    NT.dom.fmtLinkInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyFormatLink();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        NT.dom.fmtLinkPanel.hidden = true;
      }
    });

    // Keyboard shortcuts (Ctrl+B/I/U/E/Shift+S) inside rich-notes without execCommand
    document.addEventListener('keydown', e => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const info = getActiveRichSelection();
      if (!info) return;
      const key = e.key.toLowerCase();
      if (key === 'b' && !e.shiftKey) {
        e.preventDefault();
        toggleInlineFormat('bold');
      } else if (key === 'i' && !e.shiftKey) {
        e.preventDefault();
        toggleInlineFormat('italic');
      } else if (key === 'u' && !e.shiftKey) {
        e.preventDefault();
        toggleInlineFormat('underline');
      } else if (key === 'e' && !e.shiftKey) {
        e.preventDefault();
        toggleInlineCode();
      } else if (key === 's' && e.shiftKey) {
        e.preventDefault();
        toggleInlineFormat('strikeThrough');
      }
    });

    document.addEventListener('selectionchange', () => {
      setTimeout(showFormatToolbarForSelection, 0);
    });

    document.addEventListener('mousedown', e => {
      if (!NT.dom.formatToolbar.hidden && !e.target.closest('#formatToolbar') && !e.target.closest('.rich-notes')) {
        hideFormatToolbar();
      }
    });
  }

  NT.toolbar = {
    hideFormatToolbar,
    toggleInlineFormat,
    toggleInlineCode,
    bindFormatToolbar
  };
})(typeof window !== 'undefined' ? window : globalThis);
