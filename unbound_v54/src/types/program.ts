export type Weekday =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export type ProgramDay = {
  day: Weekday;
  workoutId: string | null;
  workoutName: string | null;
};

export type Program = {
  id: string;
  userId: string;
  name: string;
  durationDays: number;
  createdAt?: any;
  schedule: ProgramDay[];
};