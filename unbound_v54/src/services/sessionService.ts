import {
  addDoc,
  collection,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { WorkoutDifficulty } from '../types/workout';
import { WorkoutSession } from '../types/session';

export async function saveWorkoutSession(params: {
  workoutId: string;
  workoutName: string;
  difficulty: WorkoutDifficulty;
  durationMin: number;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Utente non autenticato');

  const now = new Date();
  const completedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const sessionsRef = collection(db, 'users', user.uid, 'sessions');
  const docRef = await addDoc(sessionsRef, {
    userId: user.uid,
    workoutId: params.workoutId,
    workoutName: params.workoutName,
    difficulty: params.difficulty,
    durationMin: params.durationMin,
    completedAt: serverTimestamp(),
    completedDate,
  });

  return docRef.id;
}

export async function getUserSessions(): Promise<WorkoutSession[]> {
  const user = auth.currentUser;
  if (!user) throw new Error('Utente non autenticato');

  const sessionsRef = collection(db, 'users', user.uid, 'sessions');
  const q = query(sessionsRef, orderBy('completedAt', 'desc'));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  })) as WorkoutSession[];
}
