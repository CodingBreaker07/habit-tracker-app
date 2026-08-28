import { User, Habit, CheckInLog, AnalyticsSummary, WorkedExampleResponse } from '../types';

const TOKEN_KEY = 'habit_tracker_jwt_token';
const API_BASE_URL = ((import.meta as any).env?.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMessage = data.error || data.message || `Request failed with status ${response.status}`;
    throw new Error(errorMessage);
  }

  return data as T;
}

export const api = {
  // Auth
  register: (payload: { email: string; password: string; timezone: string; name?: string }) =>
    request<{ message: string; token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ message: string; token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => request<{ user: User }>('/api/auth/me'),

  updateTimezone: (timezone: string) =>
    request<{ message: string; token: string; user: User }>('/api/auth/timezone', {
      method: 'PATCH',
      body: JSON.stringify({ timezone }),
    }),

  // Habits
  getHabits: () =>
    request<{ habits: Habit[]; meta: { userTimezone: string; localToday: string; totalHabits: number } }>(
      '/api/habits'
    ),

  createHabit: (payload: {
    name: string;
    description?: string;
    category?: string;
    color?: string;
    icon?: string;
    reminderTime?: string | null;
    scheduledTime?: string | null;
  }) =>
    request<{ message: string; habit: Habit }>('/api/habits', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getHabitDetails: (id: string) =>
    request<{ habit: Habit; checkIns: CheckInLog[]; userTimezone: string; localToday: string }>(
      `/api/habits/${id}`
    ),

  updateHabit: (
    id: string,
    payload: {
      name?: string;
      description?: string;
      category?: string;
      color?: string;
      icon?: string;
      reminderTime?: string | null;
      scheduledTime?: string | null;
    }
  ) =>
    request<{ message: string; habit: Habit }>(`/api/habits/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteHabit: (id: string) =>
    request<{ message: string }>(`/api/habits/${id}`, {
      method: 'DELETE',
    }),

  checkInToday: (habitId: string, note?: string, localTime?: string) =>
    request<{
      message: string;
      checkIn: CheckInLog;
      habit: Habit;
      localDate: string;
      localTime: string;
      localTimeFormatted: string;
    }>(`/api/habits/${habitId}/checkin`, {
      method: 'POST',
      body: JSON.stringify({ note, localTime }),
    }),

  backfillCheckIn: (
    habitId: string,
    targetLocalDate: string,
    note?: string,
    targetLocalTime?: string
  ) =>
    request<{
      message: string;
      checkIn: CheckInLog;
      habit: Habit;
      localDate: string;
      localTime: string;
      localTimeFormatted: string;
    }>(`/api/habits/${habitId}/backfill`, {
      method: 'POST',
      body: JSON.stringify({ targetLocalDate, targetLocalTime, note }),
    }),

  deleteCheckIn: (habitId: string, localDate: string) =>
    request<{ message: string; habit: Habit }>(`/api/habits/${habitId}/checkin/${localDate}`, {
      method: 'DELETE',
    }),

  // Analytics
  getAnalytics: () => request<AnalyticsSummary>('/api/analytics/summary'),

  // Simulator
  runWorkedExample: (timezone: string = 'Asia/Kolkata') =>
    request<WorkedExampleResponse>('/api/simulator/worked-example', {
      method: 'POST',
      body: JSON.stringify({ timezone }),
    }),
};
