import { useLocalSearchParams } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { auth, db } from '../../src/lib/firebase';
import { Workout } from '../../src/types/workout';

export default function WorkoutDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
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
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.title}>{workout.name}</Text>
      <Text style={styles.meta}>{workout.durationMin} minuti</Text>
      <Text style={styles.meta}>Difficoltà: {workout.difficulty}</Text>

      <View style={{ marginTop: 20 }}>
        {workout.items.map((item, index) => (
          <View key={item.id} style={styles.itemCard}>
            <Text style={styles.itemTitle}>
              {index + 1}. {item.type === 'exercise' ? item.title : 'Riposo'}
            </Text>

            {item.type === 'exercise' ? (
              <Text style={styles.itemMeta}>Ripetizioni: {item.reps ?? 0}</Text>
            ) : (
              <Text style={styles.itemMeta}>Secondi: {item.durationSec ?? 0}</Text>
            )}

            {!!item.notes && <Text style={styles.itemMeta}>Note: {item.notes}</Text>}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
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
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 8,
  },
  meta: {
    color: '#888',
    fontSize: 15,
    marginBottom: 4,
  },
  itemCard: {
    backgroundColor: '#0d0d0d',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  itemTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  itemMeta: {
    color: '#aaa',
    fontSize: 14,
  },
});