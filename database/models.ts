import crypto from 'crypto';
import { getDb, saveDb } from './index';
import { DbUser, DbHabit, DbCheckIn } from './schema';

// ==========================================
// User Model Class
// ==========================================
export interface UserAttributes {
  id: string;
  email: string;
  passwordHash: string;
  timezone: string;
  name?: string;
  createdAt: Date;
  updatedAt: Date;
}

export class User implements UserAttributes {
  public id!: string;
  public email!: string;
  public passwordHash!: string;
  public timezone!: string;
  public name?: string;
  public createdAt!: Date;
  public updatedAt!: Date;

  constructor(data: Partial<DbUser> | any) {
    this.id = data.id || crypto.randomUUID();
    this.email = data.email;
    this.passwordHash = data.passwordHash;
    this.timezone = data.timezone || 'UTC';
    this.name = data.name;
    this.createdAt = data.createdAt ? new Date(data.createdAt) : new Date();
    this.updatedAt = data.updatedAt ? new Date(data.updatedAt) : new Date();
  }

  async save(): Promise<this> {
    this.updatedAt = new Date();
    const db = getDb();
    const index = db.users.findIndex((u) => u.id === this.id);
    const serialized: DbUser = {
      id: this.id,
      email: this.email,
      passwordHash: this.passwordHash,
      timezone: this.timezone,
      name: this.name,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };

    if (index >= 0) {
      db.users[index] = serialized;
    } else {
      db.users.push(serialized);
    }
    saveDb();
    return this;
  }

  static async findOne(options: { where: { email?: string; id?: string } }): Promise<User | null> {
    const db = getDb();
    const match = db.users.find((u) => {
      if (options.where.email && u.email.toLowerCase() !== options.where.email.toLowerCase()) return false;
      if (options.where.id && u.id !== options.where.id) return false;
      return true;
    });
    return match ? new User(match) : null;
  }

  static async findByPk(id: string): Promise<User | null> {
    const db = getDb();
    const match = db.users.find((u) => u.id === id);
    return match ? new User(match) : null;
  }

  static async create(data: { email: string; passwordHash: string; timezone?: string; name?: string }): Promise<User> {
    const user = new User({
      id: crypto.randomUUID(),
      email: data.email,
      passwordHash: data.passwordHash,
      timezone: data.timezone || 'UTC',
      name: data.name,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await user.save();
    return user;
  }
}

// ==========================================
// Habit Model Class (with scheduledTime / reminderTime)
// ==========================================
export interface HabitAttributes {
  id: string;
  userId: string;
  name: string;
  description?: string;
  category?: string;
  color?: string;
  icon?: string;
  scheduledTime?: string | null;
  reminderTime?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class Habit implements HabitAttributes {
  public id!: string;
  public userId!: string;
  public name!: string;
  public description?: string;
  public category?: string;
  public color?: string;
  public icon?: string;
  public scheduledTime?: string | null;
  public reminderTime?: string | null;
  public createdAt!: Date;
  public updatedAt!: Date;
  private _checkIns?: CheckIn[];

  constructor(data: Partial<DbHabit> | any) {
    this.id = data.id || crypto.randomUUID();
    this.userId = data.userId;
    this.name = data.name;
    this.description = data.description;
    this.category = data.category || 'general';
    this.color = data.color || '#3b82f6';
    this.icon = data.icon || 'check-circle';
    this.scheduledTime = data.scheduledTime || data.reminderTime || null;
    this.reminderTime = data.reminderTime || data.scheduledTime || null;
    this.createdAt = data.createdAt ? new Date(data.createdAt) : new Date();
    this.updatedAt = data.updatedAt ? new Date(data.updatedAt) : new Date();
  }

  get(prop: string): any {
    if (prop === 'checkIns') {
      if (this._checkIns !== undefined) return this._checkIns;
      const db = getDb();
      return db.checkIns
        .filter((c) => c.habitId === this.id)
        .map((c) => new CheckIn(c));
    }
    return (this as any)[prop];
  }

  setCheckIns(checkIns: CheckIn[]): void {
    this._checkIns = checkIns;
  }

  async save(): Promise<this> {
    this.updatedAt = new Date();
    const db = getDb();
    const index = db.habits.findIndex((h) => h.id === this.id);
    const serialized: DbHabit = {
      id: this.id,
      userId: this.userId,
      name: this.name,
      description: this.description,
      category: this.category,
      color: this.color,
      icon: this.icon,
      scheduledTime: this.scheduledTime || this.reminderTime || null,
      reminderTime: this.reminderTime || this.scheduledTime || null,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };

    if (index >= 0) {
      db.habits[index] = serialized;
    } else {
      db.habits.push(serialized);
    }
    saveDb();
    return this;
  }

  async destroy(): Promise<void> {
    const db = getDb();
    db.habits = db.habits.filter((h) => h.id !== this.id);
    // Cascade delete associated check-ins
    db.checkIns = db.checkIns.filter((c) => c.habitId !== this.id);
    saveDb();
  }

  static async findOne(options: { where: { id?: string; userId?: string }; include?: any[] }): Promise<Habit | null> {
    const db = getDb();
    const match = db.habits.find((h) => {
      if (options.where.id && h.id !== options.where.id) return false;
      if (options.where.userId && h.userId !== options.where.userId) return false;
      return true;
    });
    if (!match) return null;
    const habit = new Habit(match);
    if (options.include) {
      const checkIns = db.checkIns
        .filter((c) => c.habitId === habit.id)
        .map((c) => new CheckIn(c));
      habit.setCheckIns(checkIns);
    }
    return habit;
  }

  static async findAll(options: { where: { userId?: string }; include?: any[]; order?: any[] }): Promise<Habit[]> {
    const db = getDb();
    let habits = db.habits.filter((h) => {
      if (options.where?.userId && h.userId !== options.where.userId) return false;
      return true;
    });

    habits.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    return habits.map((h) => {
      const habit = new Habit(h);
      if (options.include) {
        const checkIns = db.checkIns
          .filter((c) => c.habitId === habit.id)
          .map((c) => new CheckIn(c));
        habit.setCheckIns(checkIns);
      }
      return habit;
    });
  }

  static async create(data: {
    userId: string;
    name: string;
    description?: string;
    category?: string;
    color?: string;
    icon?: string;
    scheduledTime?: string | null;
    reminderTime?: string | null;
  }): Promise<Habit> {
    const habit = new Habit({
      id: crypto.randomUUID(),
      userId: data.userId,
      name: data.name,
      description: data.description,
      category: data.category || 'general',
      color: data.color || '#3b82f6',
      icon: data.icon || 'check-circle',
      scheduledTime: data.scheduledTime || data.reminderTime || null,
      reminderTime: data.reminderTime || data.scheduledTime || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await habit.save();
    return habit;
  }
}

// ==========================================
// CheckIn Model Class
// ==========================================
export interface CheckInAttributes {
  id: string;
  habitId: string;
  userId: string;
  checkedInAtUtc: Date;
  localDate: string;
  localTime?: string;
  note?: string;
  isBackfill: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class CheckIn implements CheckInAttributes {
  public id!: string;
  public habitId!: string;
  public userId!: string;
  public checkedInAtUtc!: Date;
  public localDate!: string;
  public localTime?: string;
  public note?: string;
  public isBackfill!: boolean;
  public createdAt!: Date;
  public updatedAt!: Date;

  constructor(data: Partial<DbCheckIn> | any) {
    this.id = data.id || crypto.randomUUID();
    this.habitId = data.habitId;
    this.userId = data.userId;
    this.checkedInAtUtc = data.checkedInAtUtc ? new Date(data.checkedInAtUtc) : new Date();
    this.localDate = data.localDate;
    this.localTime = data.localTime;
    this.note = data.note;
    this.isBackfill = !!data.isBackfill;
    this.createdAt = data.createdAt ? new Date(data.createdAt) : new Date();
    this.updatedAt = data.updatedAt ? new Date(data.updatedAt) : new Date();
  }

  async save(): Promise<this> {
    this.updatedAt = new Date();
    const db = getDb();
    const index = db.checkIns.findIndex((c) => c.id === this.id);
    const serialized: DbCheckIn = {
      id: this.id,
      habitId: this.habitId,
      userId: this.userId,
      checkedInAtUtc: this.checkedInAtUtc.toISOString(),
      localDate: this.localDate,
      localTime: this.localTime,
      note: this.note,
      isBackfill: this.isBackfill,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };

    if (index >= 0) {
      db.checkIns[index] = serialized;
    } else {
      db.checkIns.push(serialized);
    }
    saveDb();
    return this;
  }

  async destroy(): Promise<void> {
    const db = getDb();
    db.checkIns = db.checkIns.filter((c) => c.id !== this.id);
    saveDb();
  }

  static async findOne(options: {
    where: { habitId?: string; userId?: string; localDate?: string; id?: string };
  }): Promise<CheckIn | null> {
    const db = getDb();
    const match = db.checkIns.find((c) => {
      if (options.where.id && c.id !== options.where.id) return false;
      if (options.where.habitId && c.habitId !== options.where.habitId) return false;
      if (options.where.userId && c.userId !== options.where.userId) return false;
      if (options.where.localDate && c.localDate !== options.where.localDate) return false;
      return true;
    });
    return match ? new CheckIn(match) : null;
  }

  static async findAll(options: {
    where: { habitId?: string; userId?: string; localDate?: string };
    attributes?: string[];
    order?: any[];
  }): Promise<CheckIn[]> {
    const db = getDb();
    let list = db.checkIns.filter((c) => {
      if (options.where.habitId && c.habitId !== options.where.habitId) return false;
      if (options.where.userId && c.userId !== options.where.userId) return false;
      if (options.where.localDate && c.localDate !== options.where.localDate) return false;
      return true;
    });

    if (options.order) {
      list.sort((a, b) => b.localDate.localeCompare(a.localDate));
    }

    return list.map((c) => new CheckIn(c));
  }

  static async create(data: {
    habitId: string;
    userId: string;
    checkedInAtUtc: Date;
    localDate: string;
    localTime?: string;
    note?: string;
    isBackfill?: boolean;
  }): Promise<CheckIn> {
    const checkIn = new CheckIn({
      id: crypto.randomUUID(),
      habitId: data.habitId,
      userId: data.userId,
      checkedInAtUtc: data.checkedInAtUtc,
      localDate: data.localDate,
      localTime: data.localTime,
      note: data.note,
      isBackfill: data.isBackfill || false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await checkIn.save();
    return checkIn;
  }
}
