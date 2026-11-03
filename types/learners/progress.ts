export interface LevelProgress {
  level: string; // easy, medium, hard, expert, possible
  total: number; // exercises at this level the learner can do
  completed: number;
  xp: number; // XP earned at this level
}

export interface InProgressExercise {
  exercise_id: string;
  title: string;
  level: string;
  attempts: number;
  best_passed: number; // most tests passed in any attempt
  total_tests: number;
  last_attempt_at: string | null;
}

export interface RecentSubmission {
  id: string;
  exercise_name: string;
  mentor_name: string | null;
  is_completed: boolean;
  score: number | null; // XP earned
  passed_tests: number;
  total_tests: number;
  reviewed_at: string | null;
  submitted_at: string | null;
}

export interface XpDay {
  date: string; // YYYY-MM-DD, UTC
  xp: number;
}

export interface ProgressData {
  total_xp: number;
  completed: number;
  available: number;
  success_rate: number | null; // percent, null until the first graded submission
  streak_days: number;
  reviewed: number;
  by_level: LevelProgress[];
  in_progress: InProgressExercise[];
  recent: RecentSubmission[];
  xp_by_day: XpDay[]; // the last 14 days, oldest first
}

export interface ProgressResponse {
  data: ProgressData;
}
