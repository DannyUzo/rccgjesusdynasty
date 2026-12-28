import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Every Sunday at 05:00 UTC (06:00 WAT / Africa/Lagos)
// Automatically opens the Sunday service session with a fresh 4-char code
crons.weekly(
  "open-sunday-service-session",
  { dayOfWeek: "sunday", hourUTC: 5, minuteUTC: 0 },
  internal.sessions.autoCreateSundaySession
);

// Every Sunday at 21:00 UTC (22:00 WAT / Africa/Lagos)
// Closes the Sunday session, updates streaks/YTD %, and flags 3+ consecutive misses for Welfare
crons.weekly(
  "sunday-night-welfare-and-streak-rollup",
  { dayOfWeek: "sunday", hourUTC: 21, minuteUTC: 0 },
  internal.attendance.runWeeklyWelfareRollup,
  {}
);

export default crons;

