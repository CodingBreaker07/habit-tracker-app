# Timezone-Aware Habit Tracker with Reminder Engine

A full-stack habit tracker designed around **strict local-day streak integrity** and **time-sensitive habit reminders**. Unlike naive trackers that measure elapsed hours, this application calculates streaks in the user's **own local calendar days**, enforcing database and application-layer constraints.

---

## 🌟 The Core Problem & Mathematical Model

### Why Elapsed Hours Fail
Consider a user in **Asia/Kolkata (`UTC+05:30`)**:
1. **Check-in A**: `2026-03-10T14:30Z` $\rightarrow$ Local time: `2026-03-10 20:00` (Day 1)
2. **Check-in B**: `2026-03-11T10:30Z` $\rightarrow$ Local time: `2026-03-11 16:00` (20 hours after A $\rightarrow$ **New Local Day 2026-03-11** $\rightarrow$ **Streak = 2**)
3. **Check-in C**: `2026-03-11T21:30Z` $\rightarrow$ Local time: `2026-03-12 03:00` (Only 11 hours after B $\rightarrow$ **New Local Day 2026-03-12** $\rightarrow$ **Streak = 3**)
4. **Check-in D**: `2026-03-12T17:30Z` $\rightarrow$ Local time: `2026-03-12 23:00` (20 hours after C $\rightarrow$ **SAME Local Day 2026-03-12** $\rightarrow$ **Duplicate Rejected**, Streak remains 3)

### The Local-Day Invariant
- **Instant vs. Calendar Day**: Every check-in records both the UTC timestamp instant (`checkedInAtUtc`) and the computed calendar day string (`localDate` formatted as `YYYY-MM-DD`).
- **Database-Level Constraint**: A unique index on `(habitId, localDate)` prevents multiple check-ins from ever being saved for the same habit on the same calendar day.
- **Server-Authoritative Streaks**: The frontend never calculates if a streak is alive. The backend evaluates contiguous local days ending on today (or yesterday if today is still unlogged) to compute `currentStreak` and `longestStreak`.

---

## 📁 Dedicated Project Structure

The codebase is organized into three clean, dedicated modular folders:

```
├── backend/                  # Server-side API & business logic
│   ├── middleware/
│   │   └── auth.ts           # JWT authentication & session resolution
│   ├── routes/
│   │   ├── auth.ts           # User registration, login, timezone updates
│   │   ├── habits.ts         # Habit CRUD, check-ins, backfill operations
│   │   ├── analytics.ts      # 14-day completion metrics & chart datasets
│   │   └── simulator.ts      # Step-by-step Asia/Kolkata worked example
│   ├── services/
│   │   ├── timezone.ts       # Luxon-powered IANA conversions & reminder engine
│   │   └── habitService.ts   # Streak calculations & check-in validation rules
│   └── test-runner.ts        # Comprehensive automated test suite
│
├── database/                 # Pure TypeScript data storage layer
│   ├── index.ts              # Thread-safe atomic JSON persistence engine
│   ├── models.ts             # User, Habit, and CheckIn entity definitions
│   └── schema.ts             # Data schemas, interfaces, and constraints
│
├── frontend/                 # Client-side React 19 application
│   └── src/
│       ├── components/
│       │   ├── HabitCard.tsx             # Interactive habit card with reminder due badge
│       │   ├── HabitFormModal.tsx        # Modal to create/edit habits & reminder times
│       │   ├── BackfillModal.tsx         # Modal for logging past calendar days
│       │   ├── HabitHistoryModal.tsx     # Full check-in timeline & deletion
│       │   ├── TimezoneModal.tsx         # IANA timezone selector & auto-detection
│       │   ├── AnalyticsDashboard.tsx    # Chart.js visualization of daily rates
│       │   ├── WorkedExampleSimulator.tsx# Interactive simulator for the prompt edge-case
│       │   ├── Navbar.tsx                # Responsive top navigation & user menu
│       │   ├── MobileBottomNav.tsx       # Bottom thumb navigation for mobile
│       │   ├── ApiDocsModal.tsx          # Architecture & API documentation modal
│       │   └── AuthView.tsx              # Clean sign-in & registration with 1-click demos
│       ├── context/
│       │   └── AuthContext.tsx           # Global authentication context & token state
│       ├── services/
│       │   └── api.ts                    # Typed Axios REST client
│       ├── types/
│       │   └── index.ts                  # Shared TypeScript interfaces & types
│       ├── App.tsx                       # Main application layout & state orchestrator
│       ├── main.tsx                      # React root mounting
│       └── index.css                     # Tailwind CSS entry point
│
├── habit_tracker_db.json     # Auto-generated runtime data storage
├── server.ts                 # Full-stack Express server + Vite middleware
├── package.json              # Project scripts and dependencies
├── .gitignore                # Comprehensive ignore configuration
└── README.md                 # Full project setup documentation
```

---

## 🚀 Key Features

1. ⏱️ **Habit Time-Tracking & Timestamp Display**:
   - Log and display the specific time alongside the day for each habit (e.g., **"Meditation at 6:30 AM"** or **"Coding at 8:00 PM"**).
   - Shows exact timestamps for when each habit is scheduled and completed.
   - Dynamic time variance calculations (early, on-time, or late relative to target schedule).
   - Check-in history modal presents full chronological timestamps in the user's local timezone alongside UTC equivalents.

2. ⏰ **Configurable Daily Scheduled & Reminder Times**:
   - Habits can have an optional `scheduledTime` / `reminderTime` configured in 24-hour `HH:mm` format.
   - The server dynamically computes whether the habit is due based on the user's current local time.
   - A subtle notification indicator appears on the `HabitCard` to notify the user when the reminder is due without disruptive popups.

3. 📱 **Mobile & Desktop Responsive**:
   - Large touch targets (≥ 48px) for 1-click check-ins on phones and tablets.
   - Dedicated mobile bottom thumb navigation for single-handed mobile navigation.
   - Responsive multi-column layout on desktop and tablet viewports.

4. 🕒 **Full IANA Timezone Support**:
   - Works seamlessly across all world timezones (`Asia/Kolkata`, `America/New_York`, `Europe/London`, `Asia/Tokyo`, etc.).
   - Switching timezones automatically re-aligns day boundaries and streak calculations.

5. 📊 **Interactive Chart.js Analytics**:
   - 14-day completion trendlines, daily completion percentages, and total lifetime logs.
   - Toggle between completion percentage curves and raw check-in count bars.

6. 🔁 **Timezone-Safe Backfilling with Exact Times**:
   - Log past dates and specific times within the valid range (`creationLocalDate` $\le$ `selectedDate` $\le$ `todayLocal`).
   - Re-evaluates streaks and merges contiguous day ranges retroactively.

7. 🧪 **Interactive Worked Example Simulator**:
   - Step-by-step visual demonstration of the prompt's exact Asia/Kolkata 20h / 11h check-in sequence.

8. 🛡️ **Enforced Validation Rules**:
   - **No Future Dates**: Rejects check-ins where `localDate > todayLocal` (HTTP 400).
   - **No Pre-Creation Dates**: Rejects dates before the habit's creation local day (HTTP 400).
   - **Strict Duplicate Rejection**: Multiple check-ins for the same local day return HTTP 409 Conflict.
   - **Multi-Tenant User Isolation**: JWT authentication ensures users only access their own habits and check-ins.

---

## 💻 Full Project Setup & Local Execution

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### 1. Installation
Clone or download the repository and install all dependencies:
```bash
npm install
```

### 2. Development Mode
Run the full-stack dev server (Express backend + Vite frontend with hot reloading):
```bash
npm run dev
```
Open your browser and navigate to:
```
http://localhost:3000
```

### 3. Running Automated Tests
Run the comprehensive test suite validating timezone calculations, reminder triggers, duplicate rejections, and streak computations:
```bash
npm test
```

### 4. Production Build & Start
To compile the frontend and bundle the backend for production:
```bash
npm run build
npm start
```

---

## 🔌 REST API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register a new user with email, password, and IANA timezone |
| `POST` | `/api/auth/login` | Authenticate user and receive JWT bearer token |
| `PATCH` | `/api/auth/timezone` | Update user IANA timezone & trigger streak recalculations |
| `GET` | `/api/habits` | List all user habits with streaks and reminder due status |
| `POST` | `/api/habits` | Create a new habit with optional `reminderTime` |
| `GET` | `/api/habits/:id` | Get single habit details with check-in history |
| `PUT` | `/api/habits/:id` | Update habit details, category, color, or `reminderTime` |
| `DELETE` | `/api/habits/:id` | Delete habit and its check-in records |
| `POST` | `/api/habits/:id/checkin` | 1-click check in for today in user's timezone |
| `POST` | `/api/habits/:id/backfill` | Backfill a past calendar date (`localDate: YYYY-MM-DD`) |
| `DELETE` | `/api/habits/:id/checkin/:localDate` | Delete check-in for a specific local date |
| `GET` | `/api/analytics/summary` | Get 14-day completion stats and chart data |
| `POST` | `/api/simulator/worked-example` | Run the step-by-step Asia/Kolkata verification |

---

* Created by: Swapnil Nema
* Assignment: Demo for BurdenOff
