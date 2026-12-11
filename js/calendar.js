((root) => {
  'use strict';
  const NT = root.NT || (root.NT = {});
  const C = NT.constants;
  const D = NT.dates;
  const S = NT.sanitize;

  function getCalendarContext(target) {
    if (target === 'new-task') {
      return {
        allowMulti: false,
        dates: NT.ui.newTaskDue ? [NT.ui.newTaskDue] : [],
        repeatDays: [],
        apply: ({ dates }) => {
          NT.ui.newTaskDue = dates[0] || '';
          NT.render.renderHeader();
        }
      };
    }
    if (target === 'task-page') {
      const task = NT.store.getTask(NT.ui.openTaskId);
      if (!task) return null;
      return {
        allowMulti: false,
        dates: task.dueDate ? [task.dueDate] : [],
        repeatDays: [],
        apply: ({ dates }) => {
          task.dueDate = dates[0] || '';
          NT.store.saveNow();
          NT.render.renderAll();
        }
      };
    }
    if (target === 'new-sub') {
      const all = [...new Set([NT.ui.newSubDue, ...NT.ui.newSubDates].filter(Boolean))].sort();
      return {
        allowMulti: true,
        dates: all,
        repeatDays: [...NT.ui.newSubRepeatDays],
        apply: ({ dates, repeatDays }) => {
          const sorted = [...new Set(dates.filter(Boolean))].sort();
          NT.ui.newSubDue = sorted[0] || '';
          NT.ui.newSubDates = sorted.slice(1);
          NT.ui.newSubRepeatDays = [...repeatDays].sort((a, b) => a - b);
          const btn = document.getElementById('pageNewSubDueBtn');
          if (btn) {
            btn.classList.toggle('has-value', Boolean(NT.ui.newSubDue || NT.ui.newSubDates.length || NT.ui.newSubRepeatDays.length));
            const span = btn.querySelector('span');
            if (span) span.textContent = D.formatDateTriggerText(NT.ui.newSubDue, NT.ui.newSubDates, NT.ui.newSubRepeatDays, 'Escolher dias');
          }
          const recSel = document.getElementById('pageNewSubRecurrence');
          if (recSel) {
            if (NT.ui.newSubRepeatDays.length > 0) {
              recSel.innerHTML = NT.render.recurrenceOptionsHtml('custom_days');
              recSel.value = 'custom_days';
            } else if (recSel.value === 'custom_days') {
              recSel.innerHTML = NT.render.recurrenceOptionsHtml('none');
              recSel.value = 'none';
            }
          }
        }
      };
    }
    if (target === 'drawer-sub') {
      const task = NT.store.getTask(NT.ui.openTaskId);
      const sub = task?.subtasks.find(s => s.id === NT.ui.editingSubId);
      if (!task || !sub) return null;
      const all = [...new Set([sub.dueDate, ...(sub.scheduledDates || [])].filter(Boolean))].sort();
      return {
        allowMulti: true,
        dates: all,
        repeatDays: sub.recurrence === 'custom_days' ? [...(sub.repeatDays || [])] : [],
        apply: ({ dates, repeatDays }) => {
          const sorted = [...new Set(dates.filter(Boolean))].sort();
          sub.dueDate = sorted[0] || '';
          sub.scheduledDates = sorted.slice(1);
          const cleanDays = [...new Set(repeatDays.map(Number).filter(n => n >= 0 && n <= 6))].sort((a, b) => a - b);
          if (cleanDays.length > 0) {
            sub.repeatDays = cleanDays;
            sub.recurrence = 'custom_days';
            D.applyRecurrenceDueDate(sub, 'custom_days');
          } else if (sub.recurrence === 'custom_days') {
            sub.repeatDays = [];
            sub.recurrence = 'none';
          }
          NT.store.syncTaskCompletionFromSubtasks(task);
          NT.store.saveNow();
          NT.render.renderAll();
        }
      };
    }
    return null;
  }

  function closeCalendar() {
    NT.ui.calendar = null;
    NT.dom.calendarPortal.hidden = true;
    NT.dom.calendarPortal.innerHTML = '';
  }

  function positionCalendarPortal(anchorEl) {
    let targetEl = anchorEl;
    if ((!targetEl || !targetEl.isConnected) && NT.ui.calendar?.target) {
      targetEl = document.querySelector(`[data-open-cal="${NT.ui.calendar.target}"]`);
      if (targetEl) NT.ui.calendar.anchorEl = targetEl;
    }
    if (!targetEl) return;
    const anchorRect = targetEl.getBoundingClientRect();
    const calRect = NT.dom.calendarPortal.getBoundingClientRect();
    const margin = 10;

    let left = anchorRect.left;
    if (left + calRect.width > window.innerWidth - margin) {
      left = window.innerWidth - calRect.width - margin;
    }
    left = Math.max(margin, left);

    let top = anchorRect.bottom + 6;
    if (top + calRect.height > window.innerHeight - margin) {
      const aboveTop = anchorRect.top - calRect.height - 6;
      top = aboveTop >= margin ? aboveTop : Math.max(margin, window.innerHeight - calRect.height - margin);
    }

    NT.dom.calendarPortal.style.left = `${Math.round(left)}px`;
    NT.dom.calendarPortal.style.top = `${Math.round(top)}px`;
  }

  function renderCalendarPortal() {
    if (!NT.ui.calendar) {
      NT.dom.calendarPortal.hidden = true;
      return;
    }
    const ctx = getCalendarContext(NT.ui.calendar.target);
    if (!ctx) {
      closeCalendar();
      return;
    }

    const { year, month } = NT.ui.calendar;
    const today = D.todayISO();
    const selectedSet = new Set(ctx.dates);
    const repeatSet = new Set(ctx.repeatDays);

    const firstOfMonth = new Date(year, month, 1);
    const startWeekday = firstOfMonth.getDay();
    const gridStart = new Date(year, month, 1 - startWeekday);

    const dayCells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      const iso = D.formatISO(d);
      const isOutside = d.getMonth() !== month;
      const isToday = iso === today;
      const isSelected = selectedSet.has(iso);
      const isRepeatMatch = !isSelected && repeatSet.has(d.getDay()) && iso >= today;
      dayCells.push(`<button
        type="button"
        class="cal-day ${isOutside ? 'is-outside' : ''} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''} ${isRepeatMatch ? 'is-repeat-match' : ''}"
        data-cal-day="${iso}"
        ${ctx.allowMulti ? 'title="Segure Ctrl para selecionar vários dias"' : ''}
      >${d.getDate()}</button>`);
    }

    const summaryText = D.formatDateTriggerText(ctx.dates[0] || '', ctx.dates.slice(1), ctx.repeatDays, 'Nenhuma data');

    const subtaskControlsHtml = ctx.allowMulti ? `
      <div class="cal-section">
        <span class="cal-section-label">Repetir nos dias da semana</span>
        <div class="cal-weekday-pills">
          ${C.WEEKDAY_LETTERS.map((letter, idx) => `
            <button
              type="button"
              class="cal-wd-pill ${repeatSet.has(idx) ? 'active' : ''}"
              data-cal-weekday="${idx}"
              title="${C.WEEKDAY_SHORT[idx]}"
              aria-label="${C.WEEKDAY_SHORT[idx]}"
            >${letter}</button>
          `).join('')}
        </div>
      </div>
    ` : '';

    NT.dom.calendarPortal.innerHTML = `
      <div class="cal-quick-row">
        <button type="button" class="cal-quick-btn" data-cal-quick="today">Hoje</button>
        <button type="button" class="cal-quick-btn" data-cal-quick="tomorrow">Amanhã</button>
        <button type="button" class="cal-quick-btn clear-btn" data-cal-quick="clear">Limpar</button>
      </div>

      <div class="cal-month-nav">
        <button type="button" class="cal-nav-btn" data-cal-nav="prev" aria-label="Mês anterior">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M10 3.5L5.5 8L10 12.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <span class="cal-month-title">${C.MONTH_NAMES[month]} ${year}</span>
        <button type="button" class="cal-nav-btn" data-cal-nav="next" aria-label="Próximo mês">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M6 3.5L10.5 8L6 12.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>

      <div class="cal-weekdays-head">
        ${C.WEEKDAY_LETTERS.map(l => `<span>${l}</span>`).join('')}
      </div>

      <div class="cal-grid">
        ${dayCells.join('')}
      </div>

      ${subtaskControlsHtml}

      <div class="cal-footer">
        <span class="cal-summary">${S.escapeHtml(summaryText)}</span>
        <button type="button" class="cal-done-btn" data-cal-close>Concluir</button>
      </div>
    `;

    NT.dom.calendarPortal.hidden = false;
    positionCalendarPortal(NT.ui.calendar.anchorEl);
  }

  function openCalendar(target, anchorEl) {
    if (NT.ui.calendar?.target === target) {
      closeCalendar();
      return;
    }
    const ctx = getCalendarContext(target);
    if (!ctx) return;
    const refDate = ctx.dates[0] ? D.parseISODate(ctx.dates[0]) : new Date();
    NT.ui.calendar = {
      target,
      year: refDate.getFullYear(),
      month: refDate.getMonth(),
      anchorEl
    };
    renderCalendarPortal();
  }

  function bindCalendarEvents() {
    document.addEventListener('click', e => {
      const calBtn = e.target.closest('[data-open-cal]');
      if (calBtn) {
        e.stopPropagation();
        openCalendar(calBtn.dataset.openCal, calBtn);
      }
    });

    document.addEventListener('mousedown', e => {
      if (NT.ui.calendar && !e.target.closest('#calendarPortal') && !e.target.closest('[data-open-cal]')) {
        closeCalendar();
      }
    });

    NT.dom.calendarPortal.addEventListener('click', e => {
      if (!NT.ui.calendar) return;
      const ctx = getCalendarContext(NT.ui.calendar.target);
      if (!ctx) {
        closeCalendar();
        return;
      }

      if (e.target.closest('[data-cal-close]')) {
        closeCalendar();
        return;
      }

      const navBtn = e.target.closest('[data-cal-nav]');
      if (navBtn) {
        const dir = navBtn.dataset.calNav === 'next' ? 1 : -1;
        const d = new Date(NT.ui.calendar.year, NT.ui.calendar.month + dir, 1);
        NT.ui.calendar.year = d.getFullYear();
        NT.ui.calendar.month = d.getMonth();
        renderCalendarPortal();
        return;
      }

      const quickBtn = e.target.closest('[data-cal-quick]');
      if (quickBtn) {
        const q = quickBtn.dataset.calQuick;
        if (q === 'clear') {
          ctx.apply({ dates: [], repeatDays: [] });
          closeCalendar();
        } else {
          const iso = q === 'today' ? D.todayISO() : D.offsetISO(1);
          const d = D.parseISODate(iso);
          NT.ui.calendar.year = d.getFullYear();
          NT.ui.calendar.month = d.getMonth();
          if (ctx.allowMulti && (e.ctrlKey || e.metaKey)) {
            const nextDates = ctx.dates.includes(iso)
              ? ctx.dates.filter(day => day !== iso)
              : [...ctx.dates, iso].sort();
            ctx.apply({ dates: nextDates, repeatDays: [] });
            renderCalendarPortal();
          } else {
            ctx.apply({ dates: [iso], repeatDays: ctx.repeatDays });
            closeCalendar();
          }
        }
        return;
      }

      const wdBtn = e.target.closest('[data-cal-weekday]');
      if (wdBtn) {
        const wd = Number(wdBtn.dataset.calWeekday);
        const nextDays = ctx.repeatDays.includes(wd)
          ? ctx.repeatDays.filter(d => d !== wd)
          : [...ctx.repeatDays, wd].sort((a, b) => a - b);
        let nextDates = ctx.dates;
        if (nextDays.length > 0) {
          const defaultDate = D.getDefaultDueDateForRecurrence('custom_days', nextDays);
          nextDates = [defaultDate];
        }
        ctx.apply({ dates: nextDates, repeatDays: nextDays });
        renderCalendarPortal();
        return;
      }

      const dayBtn = e.target.closest('[data-cal-day]');
      if (dayBtn) {
        const iso = dayBtn.dataset.calDay;
        if (ctx.allowMulti && (e.ctrlKey || e.metaKey)) {
          const nextDates = ctx.dates.includes(iso)
            ? ctx.dates.filter(d => d !== iso)
            : [...ctx.dates, iso].sort();
          ctx.apply({ dates: nextDates, repeatDays: [] });
          renderCalendarPortal();
        } else {
          ctx.apply({ dates: [iso], repeatDays: ctx.repeatDays });
          if (!ctx.allowMulti) {
            closeCalendar();
          } else {
            renderCalendarPortal();
          }
        }
      }
    });
  }

  NT.calendar = {
    openCalendar,
    closeCalendar,
    renderCalendarPortal,
    bindCalendarEvents
  };
})(typeof window !== 'undefined' ? window : globalThis);
