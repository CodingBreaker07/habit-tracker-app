/**
 * Automated Unit Test Runner
 * Validates:
 * 1. Timezone validity
 * 2. UTC-to-Local conversion (Worked Examples A, B, C, D in Asia/Kolkata)
 * 3. Daily streak idempotence & duplicate handling
 * 4. Streak preservation & broken streaks
 * 5. Backfill insertion & dynamic recalculation
 * 6. Reminder time evaluation & due notifications
 */

import {
  computeStreaks,
  getUtcInstantLocalDate,
  isValidIanaTimezone,
  isFutureLocalDate,
  isBeforeHabitCreation,
  isReminderDue,
  formatReminderTime,
  formatTime12h,
  getUtcInstantLocalTime,
  createUtcFromLocalDateAndTime,
  getTimeVarianceMinutes,
} from './services/timezone';

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string, failureDetails?: string) {
  if (condition) {
    console.log(`✅ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${testName}${failureDetails ? ` -> ${failureDetails}` : ''}`);
    failed++;
  }
}

console.log('=============================================');
console.log('🧪 RUNNING HABIT TRACKER TIMEZONE, STREAK & REMINDER TESTS');
console.log('=============================================');

// 1. Timezone Validation
assert(isValidIanaTimezone('Asia/Kolkata'), 'Validates Asia/Kolkata timezone');
assert(isValidIanaTimezone('America/New_York'), 'Validates America/New_York timezone');
assert(isValidIanaTimezone('Europe/London'), 'Validates Europe/London timezone');
assert(!isValidIanaTimezone('Invalid/City_Name'), 'Rejects invalid timezone identifier');
assert(!isValidIanaTimezone(''), 'Rejects empty timezone identifier');

// 2. Worked Examples A, B, C, D in Asia/Kolkata (+05:30)
const tzKolkata = 'Asia/Kolkata';

// A: 2026-03-10T14:30:00Z -> 20:00 IST on 2026-03-10
const dateA = getUtcInstantLocalDate('2026-03-10T14:30:00Z', tzKolkata);
assert(dateA === '2026-03-10', 'Worked Example A: 2026-03-10T14:30Z is local 2026-03-10 in Asia/Kolkata');

// B: 2026-03-11T10:30:00Z -> 16:00 IST on 2026-03-11 (20h after A)
const dateB = getUtcInstantLocalDate('2026-03-11T10:30:00Z', tzKolkata);
assert(dateB === '2026-03-11', 'Worked Example B: 2026-03-11T10:30Z is local 2026-03-11 (20h apart, consecutive day)');

// C: 2026-03-11T21:30:00Z -> 03:00 IST on 2026-03-12 (11h after B)
const dateC = getUtcInstantLocalDate('2026-03-11T21:30:00Z', tzKolkata);
assert(dateC === '2026-03-12', 'Worked Example C: 2026-03-11T21:30Z is local 2026-03-12 (11h after B, new local day)');

// D: 2026-03-12T17:30:00Z -> 23:00 IST on 2026-03-12 (20h after C)
const dateD = getUtcInstantLocalDate('2026-03-12T17:30:00Z', tzKolkata);
assert(dateD === '2026-03-12', 'Worked Example D: 2026-03-12T17:30Z is local 2026-03-12 (20h after C, SAME local day)');
assert(dateC === dateD, 'Worked Example D lands on same local date as C (Duplicate check-in)');

// 3. Streak Progression for A, B, C, D
const datesABC = [dateA, dateB, dateC];
const resABC = computeStreaks(datesABC, tzKolkata, '2026-03-12T03:00:00Z');
assert(resABC.currentStreak === 3, 'Streak after A, B, C is 3');
assert(resABC.longestStreak === 3, 'Longest streak after A, B, C is 3');

// Duplicate D does not change streak
const datesABCD = [dateA, dateB, dateC, dateD];
const resABCD = computeStreaks(datesABCD, tzKolkata, '2026-03-12T23:00:00Z');
assert(resABCD.currentStreak === 3, 'Streak remains 3 after duplicate check-in D');

// 4. Streak preservation when today is pending but yesterday completed
const resPendingToday = computeStreaks(['2026-03-11'], tzKolkata, '2026-03-12T08:00:00Z');
assert(resPendingToday.currentStreak === 1, 'Current streak is preserved (1) when yesterday was logged and today is not yet checked in');
assert(!resPendingToday.completedToday, 'completedToday is false for pending check-in');
assert(resPendingToday.completedYesterday, 'completedYesterday is true');

// 5. Streak broken (gap of 2 days)
const resBroken = computeStreaks(['2026-03-08', '2026-03-09', '2026-03-10'], tzKolkata, '2026-03-13T08:00:00Z');
assert(resBroken.currentStreak === 0, 'Current streak resets to 0 when streak is broken (neither today nor yesterday logged)');
assert(resBroken.longestStreak === 3, 'Longest streak retains historical maximum of 3');

// 6. Backfilling restores streaks
const datesWithGap = ['2026-03-10', '2026-03-12'];
const resWithGap = computeStreaks(datesWithGap, tzKolkata, '2026-03-12T12:00:00Z');
assert(resWithGap.currentStreak === 1, 'Before backfill, streak with gap is 1');
assert(resWithGap.longestStreak === 1, 'Before backfill, longest streak is 1');

const datesFilled = ['2026-03-10', '2026-03-11', '2026-03-12'];
const resFilled = computeStreaks(datesFilled, tzKolkata, '2026-03-12T12:00:00Z');
assert(resFilled.currentStreak === 3, 'After backfill of gap date, current streak expands to 3');
assert(resFilled.longestStreak === 3, 'After backfill of gap date, longest streak expands to 3');

// 7. Future date validation
assert(isFutureLocalDate('2026-03-11', tzKolkata, '2026-03-10T12:00:00Z'), 'Rejects future local date');
assert(!isFutureLocalDate('2026-03-10', tzKolkata, '2026-03-10T12:00:00Z'), 'Accepts current local date');

// 8. Reminder & Scheduled Time Evaluation
assert(formatReminderTime('08:30') === '8:30 AM', 'Formats 08:30 to 8:30 AM');
assert(formatReminderTime('19:45') === '7:45 PM', 'Formats 19:45 to 7:45 PM');
assert(formatReminderTime(null) === null, 'Handles null reminder time');

// 9. Time Tracking & Formatting (e.g. "Meditation at 6:30 AM", "Coding at 8:00 PM")
assert(formatTime12h('06:30') === '6:30 AM', 'Formats 06:30 to 6:30 AM (Meditation)');
assert(formatTime12h('20:00') === '8:00 PM', 'Formats 20:00 to 8:00 PM (Coding)');
assert(getUtcInstantLocalTime('2026-03-10T14:30:00Z', tzKolkata) === '20:00', 'Extracts 20:00 IST from UTC');

const constructedUtc = createUtcFromLocalDateAndTime('2026-03-10', '20:00', tzKolkata);
assert(constructedUtc.toISOString() === '2026-03-10T14:30:00.000Z', 'Constructs exact UTC from local date and time in Asia/Kolkata');

assert(getTimeVarianceMinutes('20:00', '20:00') === 0, 'Variance is 0m on exact scheduled time');
assert(getTimeVarianceMinutes('20:00', '20:15') === 15, 'Variance is +15m when 15 minutes after scheduled time');
assert(getTimeVarianceMinutes('20:00', '19:50') === -10, 'Variance is -10m when 10 minutes before scheduled time');

// At 2026-03-10T14:30:00Z (20:00 IST):
// A reminder set for 18:00 IST is DUE (20:00 >= 18:00)
assert(isReminderDue('18:00', tzKolkata, '2026-03-10T14:30:00Z'), 'Reminder set for 18:00 is due at local 20:00');
// A reminder set for 21:30 IST is NOT DUE YET (20:00 < 21:30)
assert(!isReminderDue('21:30', tzKolkata, '2026-03-10T14:30:00Z'), 'Reminder set for 21:30 is not due at local 20:00');

console.log('=============================================');
console.log(`TOTAL TESTS: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
console.log('=============================================');

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
