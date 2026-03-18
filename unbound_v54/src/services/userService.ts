import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

export type AppUser = {
  uid: string;
  username: string;
  email: string;
  profileImage: string | null;
  bio: string;
  level: number;
  streak: number;
  workoutsCompleted: number;
  createdAt?: any;
};

export async function createUserProfile(params: {
  uid: string;
  username: string;
  email: string;
}) {
  const userRef = doc(db, 'users', params.uid);

  await setDoc(userRef, {
    uid: params.uid,
    username: params.username,
    email: params.email,
    profileImage: null,
    bio: '',
    level: 1,
    streak: 0,
    workoutsCompleted: 0,
    createdAt: serverTimestamp(),
  });
}

export async function getUserProfile(uid: string) {
  const userRef = doc(db, 'users', uid);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) return null;

  return snapshot.data() as AppUser;
}