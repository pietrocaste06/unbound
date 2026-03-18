import { WorkoutDifficulty } from './workout';

export type WorkoutSession = {
  id: string;
  userId: string;
  workoutId: string;
  workoutName: string;
  difficulty: WorkoutDifficulty;
  durationMin: number;
  completedAt: any; // Firestore Timestamp
  completedDate: string; // 'YYYY-MM-DD' per query facili
};
