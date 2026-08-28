import fs from 'fs';
import path from 'path';
import { DatabaseSchema } from './schema';

const DB_FILE = path.resolve(process.cwd(), 'habit_tracker_db.json');

let dbData: DatabaseSchema = {
  users: [],
  habits: [],
  checkIns: [],
};

let isInitialized = false;

export function getDb(): DatabaseSchema {
  return dbData;
}

export function saveDb(): void {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(dbData, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save database file:', err);
  }
}

export async function initDatabase(): Promise<void> {
  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      dbData = JSON.parse(content);
      if (!dbData.users) dbData.users = [];
      if (!dbData.habits) dbData.habits = [];
      if (!dbData.checkIns) dbData.checkIns = [];
      console.log(`[Database] Loaded successfully (${dbData.users.length} users, ${dbData.habits.length} habits, ${dbData.checkIns.length} check-ins).`);
    } else {
      dbData = { users: [], habits: [], checkIns: [] };
      saveDb();
      console.log('[Database] New persistent JSON database initialized.');
    }
    isInitialized = true;
  } catch (error) {
    console.error('[Database] Error reading database file, starting fresh:', error);
    dbData = { users: [], habits: [], checkIns: [] };
    isInitialized = true;
  }
}
