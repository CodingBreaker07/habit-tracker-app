import { Router, Response } from 'express';
import { AuthRequest, requireAuth } from '../middleware/auth';
import { Habit, CheckIn, User } from '../../database/models';
import {
  getUserHabitsWithStreaks,
  getHabitById,
  recordCheckIn,
  removeCheckIn,
} from '../services/habitService';
import { getLocalToday, getUtcInstantLocalDate } from '../services/timezone';

const router = Router();

router.use(requireAuth);

// GET /api/habits - List caller's habits with server-computed streaks & reminder indicators
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const userTimezone = req.user!.timezone;
    const habits = await getUserHabitsWithStreaks(userId, userTimezone);
    const localToday = getLocalToday(userTimezone);

    res.json({
      habits,
      meta: {
        userTimezone,
        localToday,
        totalHabits: habits.length,
      },
    });
  } catch (error: any) {
    console.error('Fetch habits error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch habits.' });
  }
});

// POST /api/habits - Create a new habit (with optional scheduledTime / reminderTime)
router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const userTimezone = req.user!.timezone;
    const { name, description, category, color, icon, reminderTime, scheduledTime, targetTime } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Habit name is required.' });
      return;
    }

    // Validate scheduledTime / reminderTime format if supplied
    const rawTime = scheduledTime || targetTime || reminderTime;
    let cleanTime: string | null = null;
    if (rawTime && typeof rawTime === 'string' && rawTime.trim()) {
      const trimmed = rawTime.trim();
      if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(trimmed)) {
        res.status(400).json({ error: 'Invalid scheduled time format. Must be HH:mm (24-hour).' });
        return;
      }
      cleanTime = trimmed;
    }

    const habit = await Habit.create({
      userId,
      name: name.trim(),
      description: description?.trim() || undefined,
      category: category?.trim() || 'general',
      color: color || '#3b82f6',
      icon: icon || 'check-circle',
      scheduledTime: cleanTime,
      reminderTime: cleanTime,
    });

    const enriched = await getHabitById(habit.id, userId, userTimezone);

    res.status(201).json({
      message: 'Habit created successfully.',
      habit: enriched,
    });
  } catch (error: any) {
    console.error('Create habit error:', error);
    res.status(500).json({ error: error.message || 'Failed to create habit.' });
  }
});

// GET /api/habits/:id - Get specific habit with detailed checkin log
router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const userTimezone = req.user!.timezone;

    const habit = await getHabitById(id, userId, userTimezone);
    if (!habit) {
      res.status(404).json({ error: 'Habit not found.' });
      return;
    }

    res.json({
      habit,
      checkIns: habit.checkInLogs,
      userTimezone,
      localToday: getLocalToday(userTimezone),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to retrieve habit.' });
  }
});

// PUT /api/habits/:id - Update habit details & scheduled time
router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const userTimezone = req.user!.timezone;
    const { name, description, category, color, icon, reminderTime, scheduledTime, targetTime } = req.body;

    const habit = await Habit.findOne({ where: { id, userId } });
    if (!habit) {
      res.status(404).json({ error: 'Habit not found.' });
      return;
    }

    if (name !== undefined) habit.name = name.trim();
    if (description !== undefined) habit.description = description.trim() || undefined;
    if (category !== undefined) habit.category = category.trim();
    if (color !== undefined) habit.color = color;
    if (icon !== undefined) habit.icon = icon;

    const incomingTime = scheduledTime !== undefined ? scheduledTime : (targetTime !== undefined ? targetTime : reminderTime);
    if (incomingTime !== undefined) {
      if (incomingTime === null || incomingTime === '') {
        habit.scheduledTime = null;
        habit.reminderTime = null;
      } else if (typeof incomingTime === 'string' && /^([01]\d|2[0-3]):([0-5]\d)$/.test(incomingTime.trim())) {
        habit.scheduledTime = incomingTime.trim();
        habit.reminderTime = incomingTime.trim();
      } else {
        res.status(400).json({ error: 'Invalid scheduled time format. Must be HH:mm (24-hour).' });
        return;
      }
    }

    await habit.save();

    const enriched = await getHabitById(habit.id, userId, userTimezone);

    res.json({
      message: 'Habit updated successfully.',
      habit: enriched,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update habit.' });
  }
});

// DELETE /api/habits/:id - Delete habit
router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const habit = await Habit.findOne({ where: { id, userId } });
    if (!habit) {
      res.status(404).json({ error: 'Habit not found.' });
      return;
    }

    await habit.destroy();

    res.json({
      message: `Habit "${habit.name}" and all historical check-in logs deleted successfully.`,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete habit.' });
  }
});

// POST /api/habits/:id/checkin - Check in for current local day with exact time
router.post('/:id/checkin', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const userTimezone = req.user!.timezone;
    const { note, timestampUtc, localTime } = req.body;

    const result = await recordCheckIn({
      habitId: id,
      userId,
      userTimezone,
      clientUtcTimestamp: timestampUtc,
      explicitLocalTime: localTime,
      note,
    });

    if (result.isDuplicate) {
      res.status(409).json({
        error: `Check-in already logged for local date ${result.localDate} at ${result.localTimeFormatted}. Daily streaks allow at most 1 check-in per calendar day.`,
        habit: result.habit,
        localDate: result.localDate,
        localTime: result.localTime,
        localTimeFormatted: result.localTimeFormatted,
      });
      return;
    }

    res.status(201).json({
      message: `Check-in recorded for local date ${result.localDate} at ${result.localTimeFormatted} (${userTimezone}).`,
      checkIn: result.checkIn,
      habit: result.habit,
      localDate: result.localDate,
      localTime: result.localTime,
      localTimeFormatted: result.localTimeFormatted,
    });
  } catch (error: any) {
    console.error('Check-in error:', error);
    res.status(400).json({ error: error.message || 'Check-in failed.' });
  }
});

// POST /api/habits/:id/backfill - Backfill check-in for specific past local date and time
router.post('/:id/backfill', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const userTimezone = req.user!.timezone;
    const { targetLocalDate, targetLocalTime, localDate, localTime, note } = req.body;

    const effectiveDate = targetLocalDate || localDate;
    const effectiveTime = targetLocalTime || localTime;

    if (!effectiveDate) {
      res.status(400).json({ error: 'targetLocalDate (YYYY-MM-DD) is required for backfilling.' });
      return;
    }

    const result = await recordCheckIn({
      habitId: id,
      userId,
      userTimezone,
      explicitLocalDate: effectiveDate,
      explicitLocalTime: effectiveTime,
      note: note ? `[Backfill] ${note}` : '[Backfill]',
    });

    if (result.isDuplicate) {
      res.status(409).json({
        error: `A check-in for ${effectiveDate} already exists (logged at ${result.localTimeFormatted}).`,
        habit: result.habit,
        localDate: result.localDate,
        localTime: result.localTime,
        localTimeFormatted: result.localTimeFormatted,
      });
      return;
    }

    res.status(201).json({
      message: `Successfully backfilled check-in for ${effectiveDate} at ${result.localTimeFormatted}. Streaks and timestamps have been updated.`,
      checkIn: result.checkIn,
      habit: result.habit,
      localDate: result.localDate,
      localTime: result.localTime,
      localTimeFormatted: result.localTimeFormatted,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Backfill failed.' });
  }
});

// DELETE /api/habits/:id/checkin/:localDate - Remove check-in for specific local date
router.delete('/:id/checkin/:localDate', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id, localDate } = req.params;
    const userId = req.user!.id;
    const userTimezone = req.user!.timezone;

    const enriched = await removeCheckIn(id, userId, localDate, userTimezone);

    res.json({
      message: `Check-in for ${localDate} removed.`,
      habit: enriched,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to remove check-in.' });
  }
});

export default router;
