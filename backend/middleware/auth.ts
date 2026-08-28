import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../../database/models';

const JWT_SECRET = process.env.JWT_SECRET || 'habittracker_super_secure_jwt_secret_key_2026';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    timezone: string;
    name?: string;
  };
}

export function generateToken(user: { id: string; email: string; timezone: string; name?: string }): string {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      timezone: user.timezone,
      name: user.name,
    },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please provide a valid Bearer token.' });
    return;
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET) as {
      id: string;
      email: string;
      timezone: string;
      name?: string;
    };

    const user = await User.findByPk(payload.id);
    if (!user) {
      res.status(401).json({ error: 'User account no longer exists.' });
      return;
    }

    req.user = {
      id: user.id,
      email: user.email,
      timezone: user.timezone,
      name: user.name || undefined,
    };

    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}
