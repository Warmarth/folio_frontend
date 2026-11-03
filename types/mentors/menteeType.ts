export type LearnerType = {
  id: string;
  learner_name?: string;
  role?: string;
};

export interface learnersResponse {
  data: [];
}

// One learner in the mentor's group.
export interface GroupLearner {
  learner_id: string;
  name: string;
  email: string;
  image_url: string | null;
  xp: number; // the learner's total XP
  completed: number; // of this mentor's exercises, how many they passed
  attempted: number;
  last_active: string | null;
}

export interface GroupLearnersResponse {
  data: GroupLearner[]; // most XP first
  exercises: number; // how many exercises this mentor has made
}
