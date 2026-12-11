const test = require('node:test');
const assert = require('node:assert/strict');
const dates = require('../js/dates.js');

test('cleanISODate validates calendar dates including leap years', () => {
  assert.equal(dates.cleanISODate('2024-02-29'), '2024-02-29');
  assert.equal(dates.cleanISODate('2025-02-29'), '');
  assert.equal(dates.cleanISODate('2026-04-31'), '');
  assert.equal(dates.cleanISODate('2026-12-11'), '2026-12-11');
  assert.equal(dates.cleanISODate('invalid'), '');
});

test('getNextRecurrenceDate handles monthly month-end clamping (Jan 31 -> Feb 28/29)', () => {
  const jan31NonLeap = new Date(2025, 0, 31);
  assert.equal(dates.getNextRecurrenceDate('2025-01-31', 'monthly', [], jan31NonLeap), '2025-02-28');

  const jan31Leap = new Date(2024, 0, 31);
  assert.equal(dates.getNextRecurrenceDate('2024-01-31', 'monthly', [], jan31Leap), '2024-02-29');
});

test('getNextRecurrenceDate handles yearly leap day clamping (2024-02-29 -> 2025-02-28)', () => {
  const feb29 = new Date(2024, 1, 29);
  assert.equal(dates.getNextRecurrenceDate('2024-02-29', 'yearly', [], feb29), '2025-02-28');
});

test('getNextRecurrenceDate skips weekends for weekdays recurrence', () => {
  // 2026-12-11 is Friday
  const friday = new Date(2026, 11, 11);
  assert.equal(dates.getNextRecurrenceDate('2026-12-11', 'weekdays', [], friday), '2026-12-14');
});

test('getNextRecurrenceDate handles custom_days wrapping across week boundary', () => {
  // 2026-12-11 is Friday (day 5); repeat Mon (1) & Wed (3) -> next is Mon 2026-12-14
  const friday = new Date(2026, 11, 11);
  assert.equal(dates.getNextRecurrenceDate('2026-12-11', 'custom_days', [1, 3], friday), '2026-12-14');
});

test('getDefaultDueDateForRecurrence moves Saturday to Monday for weekdays', () => {
  const saturday = new Date(2026, 11, 12);
  assert.equal(dates.getDefaultDueDateForRecurrence('weekdays', [], saturday), '2026-12-14');
});

test('isTodayTask and isUpcomingTask evaluate task and subtasks accurately', () => {
  const now = new Date(2026, 11, 11); // 2026-12-11
  const overdueTask = { dueDate: '2026-12-09', done: false, subtasks: [] };
  const doneOverdue = { dueDate: '2026-12-09', done: true, subtasks: [] };
  const futureTask = { dueDate: '2026-12-15', done: false, subtasks: [] };
  const farFuture = { dueDate: '2027-01-10', done: false, subtasks: [] };
  const viaSubtask = { dueDate: '', done: false, subtasks: [{ dueDate: '2026-12-11', done: false }] };

  assert.equal(dates.isTodayTask(overdueTask, now), true);
  assert.equal(dates.isTodayTask(doneOverdue, now), false);
  assert.equal(dates.isTodayTask(futureTask, now), false);
  assert.equal(dates.isTodayTask(viaSubtask, now), true);

  assert.equal(dates.isUpcomingTask(futureTask, 7, now), true);
  assert.equal(dates.isUpcomingTask(farFuture, 7, now), false);
  assert.equal(dates.isUpcomingTask(doneOverdue, 7, now), false);
});

test('formatRepeatDaysLabel formats weekdays and full week cleanly', () => {
  assert.equal(dates.formatRepeatDaysLabel([1, 2, 3, 4, 5]), 'Seg–Sex');
  assert.equal(dates.formatRepeatDaysLabel([0, 1, 2, 3, 4, 5, 6]), 'Todos os dias');
  assert.equal(dates.formatRepeatDaysLabel([5, 1]), 'Seg, Sex');
});
