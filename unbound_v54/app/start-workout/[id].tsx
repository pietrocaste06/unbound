import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { auth, db } from '../../src/lib/firebase';
import { Workout } from '../../src/types/workout';

export default function StartWorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadWorkout = async () => {
      if (!auth.currentUser || !id) return;

      const ref = doc(db, 'users', auth.currentUser.uid, 'workouts', id);
      const snap = await getDoc(ref);

      if (snap.exists()) {
        setWorkout({
          id: snap.id,
          ...snap.data(),
        } as Workout);
      }

      setLoading(false);
    };

    loadWorkout();
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#22c55e" size="large" />
      </View>
    );
  }

  if (!workout) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>Allenamento non trovato</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{workout.name}</Text>
      <Text style={styles.meta}>{workout.durationMin} minuti</Text>
      <Text style={styles.meta}>{workout.items.length} blocchi</Text>

      <Pressable
        style={styles.startBtn}
        onPress={() => router.push(`/session/${workout.id}`)}
      >
        <Text style={styles.startText}>INIZIA ALLENAMENTO</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  center: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    color: '#fff',
    fontSize: 18,
  },
  title: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 10,
    textAlign: 'center',
  },
  meta: {
    color: '#888',
    fontSize: 16,
    marginBottom: 6,
  },
  startBtn: {
    marginTop: 24,
    backgroundColor: '#09c95f',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 24,
  },
  startText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 18,
  },
});