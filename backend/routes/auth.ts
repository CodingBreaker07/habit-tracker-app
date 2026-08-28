import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../../database/models';
import { generateToken, requireAuth, AuthRequest } from '../middleware/auth';
import { isValidIanaTimezone, getLocalToday } from '../services/timezone';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, timezone, name } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }

    // Validate IANA timezone
    const userTimezone = timezone && isValidIanaTimezone(timezone) ? timezone : 'UTC';

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      res.status(409).json({ error: 'An account with this email address already exists.' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      email: email.toLowerCase().trim(),
      passwordHash,
      timezone: userTimezone,
      name: name?.trim() || undefined,
    });

    const token = generateToken({
      id: user.id,
      email: user.email,
      timezone: user.timezone,
      name: user.name,
    });

    res.status(201).json({
      message: 'Account registered successfully.',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        timezone: user.timezone,
        createdAt: user.createdAt,
      },
    });
  } catch (error: any) {
    console.error('Registration error:', error);
    res.status(500).json({ error: error.message || 'Internal server error during registration.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = await User.findOne({ where: { email: email.toLowerCase().trim() } });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      timezone: user.timezone,
      name: user.name,
    });

    res.json({
      message: 'Logged in successfully.',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        timezone: user.timezone,
        createdAt: user.createdAt,
      },
    });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message || 'Internal server error during login.' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findByPk(req.user!.id);
    if (!user) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        timezone: user.timezone,
        localToday: getLocalToday(user.timezone),
        createdAt: user.createdAt,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to retrieve user profile.' });
  }
});

// PATCH /api/auth/timezone
router.patch('/timezone', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { timezone } = req.body;

    if (!timezone || !isValidIanaTimezone(timezone)) {
      res.status(400).json({
        error: `Invalid IANA timezone identifier: "${timezone}". Must be a valid identifier like "Asia/Kolkata", "America/New_York", etc.`,
      });
      return;
    }

    const user = await User.findByPk(req.user!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    user.timezone = timezone;
    await user.save();

    const token = generateToken({
      id: user.id,
      email: user.email,
      timezone: user.timezone,
      name: user.name,
    });

    res.json({
      message: `Timezone updated to ${timezone}. All future and historical calculations will adjust to this local reference.`,
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        timezone: user.timezone,
        localToday: getLocalToday(user.timezone),
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to update timezone.' });
  }
});

export default router;
