import { Router, Response } from 'express';
import { AuthRequest, requireAuth } from '../middleware/auth';
import { Habit, CheckIn } from '../../database/models';
import { getLocalToday } from '../services/timezone';
import { DateTime } from 'luxon';

const router = Router();

router.use(requireAuth);

// GET /api/analytics/summary
router.get('/summary', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const userTimezone = req.user!.timezone;
    const todayLocal = getLocalToday(userTimezone);

    const habits = await Habit.findAll({ where: { userId } });
    const habitIds = habits.map((h) => h.id);

    const allCheckIns = await CheckIn.findAll({
      where: { userId },
    });

    const todayCompletedCheckIns = allCheckIns.filter((c) => c.localDate === todayLocal);
    const todayCompletedHabitIds = new Set(todayCompletedCheckIns.map((c) => c.habitId));

    const totalHabits = habits.length;
    const todayCompletedCount = habits.filter((h) => todayCompletedHabitIds.has(h.id)).length;
    const todayCompletionRate = totalHabits > 0 ? Math.round((todayCompletedCount / totalHabits) * 100) : 0;

    // Build last 14 days completion chart data
    const chartData: Array<{ date: string; count: number; total: number; percentage: number }> = [];
    const todayDt = DateTime.fromISO(todayLocal, { zone: 'utc' });

    for (let i = 13; i >= 0; i--) {
      const dateStr = todayDt.minus({ days: i }).toFormat('yyyy-MM-dd');
      const checkInsOnDate = allCheckIns.filter((c) => c.localDate === dateStr);
      const uniqueCompleted = new Set(checkInsOnDate.map((c) => c.habitId)).size;

      chartData.push({
        date: dateStr,
        count: uniqueCompleted,
        total: totalHabits,
        percentage: totalHabits > 0 ? Math.round((uniqueCompleted / totalHabits) * 100) : 0,
      });
    }

    res.json({
      todayLocal,
      userTimezone,
      totalHabits,
      todayCompletedCount,
      todayCompletionRate,
      chartData,
      totalLifetimeCheckIns: allCheckIns.length,
    });
  } catch (error: any) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate analytics.' });
  }
});

export default router;
