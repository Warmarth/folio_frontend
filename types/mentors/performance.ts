export type LearnerStatus = "stuck" | "inactive" | "not_started" | "on_track";

export interface LearnerPerformance {
  learner_id: string;
  name: string;
  status: LearnerStatus;
  note: string; // e.g. "Stuck on Adding (3 attempts)"
  completed: number; // exercises passed
  attempted: number; // exercises tried
  success_rate: number | null; // percent of tried exercises that were passed
  xp: number; // XP earned on this mentor's exercises
  last_active: string | null;
}

export interface ExercisePerformance {
  exercise_id: string;
  title: string;
  level: string;
  learners_attempted: number;
  learners_passed: number;
  pass_rate: number | null; // null until someone tries it
  avg_attempts_to_pass: number | null;
}

export interface ActivityDay {
  date: string; // YYYY-MM-DD, UTC
  passed: number;
  failed: number;
}

export interface MentorPerformanceData {
  learners: number; // active learners
  exercises: number;
  graded: number; // graded submissions
  pass_rate: number | null;
  xp_awarded: number;
  awaiting_review: number;
  learner_rows: LearnerPerformance[]; // people who need help come first
  exercise_rows: ExercisePerformance[]; // hardest first
  activity: ActivityDay[]; // the last 14 days, oldest first
}

export interface MentorPerformanceResponse {
  data: MentorPerformanceData;
}
