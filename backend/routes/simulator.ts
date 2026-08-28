import { Router, Request, Response } from 'express';
import { DateTime } from 'luxon';
import {
  computeStreaks,
  getUtcInstantLocalDate,
  isValidIanaTimezone,
} from '../services/timezone';

const router = Router();

interface SimulationStep {
  name: string;
  utcInstant: string;
  expectedLocalDate: string;
  expectedLocalTime: string;
  description: string;
}

const WORKED_EXAMPLE_STEPS: SimulationStep[] = [
  {
    name: 'Check-in A',
    utcInstant: '2026-03-10T14:30:00Z',
    expectedLocalDate: '2026-03-10',
    expectedLocalTime: '20:00 IST (+05:30)',
    description: 'Initial check-in in Asia/Kolkata timezone. Converted local date: 2026-03-10.',
  },
  {
    name: 'Check-in B',
    utcInstant: '2026-03-11T10:30:00Z',
    expectedLocalDate: '2026-03-11',
    expectedLocalTime: '16:00 IST (+05:30)',
    description: '20 hours after A. Lands on the next local calendar day (2026-03-11). Streak increments to 2.',
  },
  {
    name: 'Check-in C',
    utcInstant: '2026-03-11T21:30:00Z',
    expectedLocalDate: '2026-03-12',
    expectedLocalTime: '03:00 IST (+05:30)',
    description: '11 hours after B in UTC, but local clock crossed midnight into 2026-03-12. Counts as Day 3! Streak increments to 3.',
  },
  {
    name: 'Check-in D',
    utcInstant: '2026-03-12T17:30:00Z',
    expectedLocalDate: '2026-03-12',
    expectedLocalTime: '23:00 IST (+05:30)',
    description: '20 hours after C in UTC, but both C and D occur on the same local date (2026-03-12). Correctly recognized as a duplicate check-in. Streak remains 3.',
  },
];

// POST /api/simulator/worked-example
router.post('/worked-example', (req: Request, res: Response): void => {
  const timezone = req.body.timezone || 'Asia/Kolkata';

  if (!isValidIanaTimezone(timezone)) {
    res.status(400).json({ error: `Invalid timezone identifier: ${timezone}` });
    return;
  }

  const recordedDates: string[] = [];
  const results = WORKED_EXAMPLE_STEPS.map((step, index) => {
    const dt = DateTime.fromISO(step.utcInstant, { zone: 'utc' });
    const localDt = dt.setZone(timezone);
    const computedLocalDate = localDt.toFormat('yyyy-MM-dd');
    const computedLocalTime = localDt.toFormat('HH:mm (ZZZZ)');

    const isDuplicate = recordedDates.includes(computedLocalDate);
    if (!isDuplicate) {
      recordedDates.push(computedLocalDate);
    }

    const streaks = computeStreaks(recordedDates, timezone, step.utcInstant);

    let hoursSincePrevious: number | undefined;
    if (index > 0) {
      const prevDt = DateTime.fromISO(WORKED_EXAMPLE_STEPS[index - 1].utcInstant, { zone: 'utc' });
      hoursSincePrevious = Math.round(dt.diff(prevDt, 'hours').hours * 10) / 10;
    }

    return {
      stepNumber: index + 1,
      name: step.name,
      utcInstant: step.utcInstant,
      userTimezone: timezone,
      computedLocalDate,
      computedLocalTime,
      expectedLocalDate: step.expectedLocalDate,
      expectedLocalTime: step.expectedLocalTime,
      hoursSincePrevious,
      isDuplicate,
      outcome: isDuplicate ? 'duplicate_rejected' : 'accepted',
      message: isDuplicate
        ? `Duplicate check-in detected for ${computedLocalDate}. Streak preserved at ${streaks.currentStreak}.`
        : `Check-in accepted for local calendar day ${computedLocalDate}. Streak is ${streaks.currentStreak}.`,
      streaks,
      description: step.description,
      recordedDatesSoFar: [...recordedDates],
    };
  });

  res.json({
    timezone,
    timezoneOffset: DateTime.now().setZone(timezone).toFormat('ZZZZ (ZZ)'),
    title: 'Timezone Agnostic Worked Example: Check-ins A, B, C, D Verification',
    results,
  });
});

export default router;
