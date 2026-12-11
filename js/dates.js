((root) => {
  'use strict';
  const NT = root.NT || (root.NT = {});
  const C = NT.constants || (typeof require === 'function' ? require('./constants.js') : {});

  function formatISO(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function todayISO(now = new Date()) {
    return formatISO(now);
  }

  function offsetISO(days, now = new Date()) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
    return formatISO(d);
  }

  function parseISODate(iso) {
    const [y, m, d] = String(iso).split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function cleanISODate(value) {
    if (typeof value !== 'string' || !C.ISO_DATE_RE.test(value)) return '';
    const [y, m, d] = value.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return '';
    return value;
  }

  function formatDateLabel(iso, now = new Date()) {
    if (!iso) return '';
    if (iso === todayISO(now)) return 'Hoje';
    if (iso === offsetISO(1, now)) return 'Amanhã';
    if (iso === offsetISO(-1, now)) return 'Ontem';
    const [, m, d] = iso.split('-').map(Number);
    const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    return `${d} ${months[m - 1]}`;
  }

  function formatRepeatDaysLabel(days) {
    if (!Array.isArray(days) || days.length === 0) return '';
    const sorted = [...new Set(days.map(Number).filter(n => n >= 0 && n <= 6))].sort((a, b) => a - b);
    if (sorted.length === 7) return 'Todos os dias';
    if (sorted.join(',') === '1,2,3,4,5') return 'Seg–Sex';
    return sorted.map(d => C.WEEKDAY_SHORT[d]).join(', ');
  }

  function getRecurrenceLabel(item) {
    if (!item || !item.recurrence || item.recurrence === 'none') return '';
    if (item.recurrence === 'custom_days' && Array.isArray(item.repeatDays) && item.repeatDays.length > 0) {
      return formatRepeatDaysLabel(item.repeatDays);
    }
    return C.RECURRENCES[item.recurrence] || '';
  }

  function getDefaultDueDateForRecurrence(recurrence, repeatDays = [], now = new Date()) {
    if (!recurrence || recurrence === 'none') return '';
    const d = parseISODate(todayISO(now));
    if (recurrence === 'custom_days' && Array.isArray(repeatDays) && repeatDays.length > 0) {
      const set = new Set(repeatDays.map(Number));
      for (let i = 0; i < 7; i++) {
        if (set.has(d.getDay())) return formatISO(d);
        d.setDate(d.getDate() + 1);
      }
      return todayISO(now);
    }
    if (Object.prototype.hasOwnProperty.call(C.RECURRENCE_WEEKDAYS, recurrence)) {
      const targetDay = C.RECURRENCE_WEEKDAYS[recurrence];
      const diff = (targetDay - d.getDay() + 7) % 7;
      d.setDate(d.getDate() + diff);
      return formatISO(d);
    }
    if (recurrence === 'weekdays') {
      while (d.getDay() === 0 || d.getDay() === 6) {
        d.setDate(d.getDate() + 1);
      }
      return formatISO(d);
    }
    return todayISO(now);
  }

  function applyRecurrenceDueDate(item, recurrence, now = new Date()) {
    if (!recurrence || recurrence === 'none') return;
    if (recurrence === 'custom_days' && Array.isArray(item.repeatDays) && item.repeatDays.length > 0) {
      const set = new Set(item.repeatDays.map(Number));
      if (!item.dueDate || !set.has(parseISODate(item.dueDate).getDay())) {
        item.dueDate = getDefaultDueDateForRecurrence('custom_days', item.repeatDays, now);
      }
      return;
    }
    if (Object.prototype.hasOwnProperty.call(C.RECURRENCE_WEEKDAYS, recurrence)) {
      const targetDay = C.RECURRENCE_WEEKDAYS[recurrence];
      if (!item.dueDate || parseISODate(item.dueDate).getDay() !== targetDay) {
        item.dueDate = getDefaultDueDateForRecurrence(recurrence, [], now);
      }
      return;
    }
    if (!item.dueDate) {
      item.dueDate = getDefaultDueDateForRecurrence(recurrence, [], now);
    }
  }

  function getNextRecurrenceDate(dueDate, recurrence, repeatDays = [], now = new Date()) {
    const today = todayISO(now);
    const baseISO = dueDate && dueDate > today ? dueDate : today;
    const base = parseISODate(baseISO);

    if (recurrence === 'daily') {
      base.setDate(base.getDate() + 1);
      return formatISO(base);
    }
    if (recurrence === 'custom_days' && Array.isArray(repeatDays) && repeatDays.length > 0) {
      const set = new Set(repeatDays.map(Number));
      for (let i = 0; i < 7; i++) {
        base.setDate(base.getDate() + 1);
        if (set.has(base.getDay())) return formatISO(base);
      }
      return formatISO(base);
    }
    if (recurrence === 'weekdays') {
      do {
        base.setDate(base.getDate() + 1);
      } while (base.getDay() === 0 || base.getDay() === 6);
      return formatISO(base);
    }
    if (Object.prototype.hasOwnProperty.call(C.RECURRENCE_WEEKDAYS, recurrence)) {
      const targetDay = C.RECURRENCE_WEEKDAYS[recurrence];
      do {
        base.setDate(base.getDate() + 1);
      } while (base.getDay() !== targetDay);
      return formatISO(base);
    }
    if (recurrence === 'weekly') {
      base.setDate(base.getDate() + 7);
      return formatISO(base);
    }
    if (recurrence === 'monthly') {
      const targetDay = base.getDate();
      const targetMonth = base.getMonth() + 1;
      const year = base.getFullYear() + Math.floor(targetMonth / 12);
      const month = targetMonth % 12;
      const maxDay = new Date(year, month + 1, 0).getDate();
      return formatISO(new Date(year, month, Math.min(targetDay, maxDay)));
    }
    if (recurrence === 'yearly') {
      const targetDay = base.getDate();
      const month = base.getMonth();
      const year = base.getFullYear() + 1;
      const maxDay = new Date(year, month + 1, 0).getDate();
      return formatISO(new Date(year, month, Math.min(targetDay, maxDay)));
    }
    return '';
  }

  function isDateTodayOrOverdue(iso, done, now = new Date()) {
    if (!iso) return false;
    const today = todayISO(now);
    return iso === today || (iso < today && !done);
  }

  function isDateWithinDays(iso, days = 7, done = false, now = new Date()) {
    if (!iso || done) return false;
    const today = todayISO(now);
    const limit = offsetISO(days, now);
    return iso >= today && iso <= limit;
  }

  function isSubtaskForToday(sub, now = new Date()) {
    const today = todayISO(now);
    if (!sub.dueDate) return !sub.done;
    if (sub.dueDate === today) return true;
    return sub.dueDate < today && !sub.done;
  }

  function isTodayTask(t, now = new Date()) {
    if (isDateTodayOrOverdue(t.dueDate, t.done, now)) return true;
    return (t.subtasks || []).some(s => isDateTodayOrOverdue(s.dueDate, s.done, now));
  }

  function isUpcomingTask(t, days = 7, now = new Date()) {
    if (t.done) return false;
    if (isDateWithinDays(t.dueDate, days, t.done, now)) return true;
    return (t.subtasks || []).some(s => isDateWithinDays(s.dueDate, days, s.done, now));
  }

  function formatDateTriggerText(dueDate, scheduledDates = [], repeatDays = [], placeholder = 'Prazo', now = new Date()) {
    const allDates = [...new Set([dueDate, ...(scheduledDates || [])].filter(Boolean))].sort();
    if (repeatDays && repeatDays.length > 0) {
      const wdText = formatRepeatDaysLabel(repeatDays);
      return allDates.length > 0 ? `${formatDateLabel(allDates[0], now)} · ${wdText}` : wdText;
    }
    if (allDates.length > 1) {
      return `${formatDateLabel(allDates[0], now)} (+${allDates.length - 1} ${allDates.length - 1 === 1 ? 'dia' : 'dias'})`;
    }
    if (allDates.length === 1) {
      return formatDateLabel(allDates[0], now);
    }
    return placeholder;
  }

  const dates = {
    formatISO,
    todayISO,
    offsetISO,
    parseISODate,
    cleanISODate,
    formatDateLabel,
    formatRepeatDaysLabel,
    getRecurrenceLabel,
    getDefaultDueDateForRecurrence,
    applyRecurrenceDueDate,
    getNextRecurrenceDate,
    isDateTodayOrOverdue,
    isDateWithinDays,
    isSubtaskForToday,
    isTodayTask,
    isUpcomingTask,
    formatDateTriggerText
  };

  NT.dates = dates;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = dates;
  }
})(typeof window !== 'undefined' ? window : globalThis);
