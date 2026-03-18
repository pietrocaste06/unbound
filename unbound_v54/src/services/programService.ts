import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    orderBy,
    query,
    serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { Program } from '../types/program';

export async function createProgram(params: {
  name: string;
  durationDays: number;
  schedule: Program['schedule'];
}) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error('Utente non autenticato');
  }

  const programsRef = collection(db, 'users', user.uid, 'programs');

  const docRef = await addDoc(programsRef, {
    userId: user.uid,
    name: params.name,
    durationDays: params.durationDays,
    schedule: params.schedule,
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function getUserPrograms(): Promise<Program[]> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error('Utente non autenticato');
  }

  const programsRef = collection(db, 'users', user.uid, 'programs');
  const q = query(programsRef, orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  })) as Program[];
}

export async function getProgramById(programId: string): Promise<Program | null> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error('Utente non autenticato');
  }

  const programRef = doc(db, 'users', user.uid, 'programs', programId);
  const snap = await getDoc(programRef);

  if (!snap.exists()) return null;

  return {
    id: snap.id,
    ...snap.data(),
  } as Program;
}

export async function deleteProgram(programId: string) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error('Utente non autenticato');
  }

  const programRef = doc(db, 'users', user.uid, 'programs', programId);
  await deleteDoc(programRef);
}