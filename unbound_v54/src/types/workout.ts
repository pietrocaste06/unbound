export type WorkoutItemType = 'exercise' | 'rest';

export type WorkoutItem = {
  id: string;
  type: WorkoutItemType;
  title: string;
  durationSec?: number;
  reps?: number;
  loadKg?: number;
  notes?: string;
  gifUrl?: string | null;
};

export type WorkoutDifficulty = 'green' | 'yellow' | 'red';

export type Workout = {
  id: string;
  userId: string;
  name: string;
  durationMin: number;
  difficulty: WorkoutDifficulty;
  isFavorite: boolean;
  createdAt?: any;
  items: WorkoutItem[];
};