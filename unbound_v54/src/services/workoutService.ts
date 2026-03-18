import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDocs,
    orderBy,
    query,
    serverTimestamp,
    updateDoc,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { Workout } from '../types/workout';

export async function createWorkout(params: {
  name: string;
  durationMin: number;
  difficulty: 'green' | 'yellow' | 'red';
  items: Workout['items'];
}) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error('Utente non autenticato');
  }

  const workoutsRef = collection(db, 'users', user.uid, 'workouts');

  const docRef = await addDoc(workoutsRef, {
    userId: user.uid,
    name: params.name,
    durationMin: params.durationMin,
    difficulty: params.difficulty,
    isFavorite: false,
    items: params.items,
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function getUserWorkouts(): Promise<Workout[]> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error('Utente non autenticato');
  }

  const workoutsRef = collection(db, 'users', user.uid, 'workouts');
  const q = query(workoutsRef, orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  })) as Workout[];
}

export async function updateWorkout(
  workoutId: string,
  updates: Partial<Omit<Workout, 'id' | 'userId' | 'createdAt'>>
) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error('Utente non autenticato');
  }

  const workoutRef = doc(db, 'users', user.uid, 'workouts', workoutId);
  await updateDoc(workoutRef, updates);
}

export async function deleteWorkout(workoutId: string) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error('Utente non autenticato');
  }

  const workoutRef = doc(db, 'users', user.uid, 'workouts', workoutId);
  await deleteDoc(workoutRef);
}