import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getProgramById } from '../../src/services/programService';
import { Program } from '../../src/types/program';

const dayMap: Record<string, string> = {
  monday: 'Lunedì',
  tuesday: 'Martedì',
  wednesday: 'Mercoledì',
  thursday: 'Giovedì',
  friday: 'Venerdì',
  saturday: 'Sabato',
  sunday: 'Domenica',
};

export default function ProgramDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [program, setProgram] = useState<Program | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProgram = async () => {
      if (!id) return;

      const data = await getProgramById(id);
      setProgram(data);
      setLoading(false);
    };

    loadProgram();
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#22c55e" size="large" />
      </View>
    );
  }

  if (!program) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>Programma non trovato</Text>
      </View>
    );
  }

  const activeDays = program.schedule.filter((d) => d.workoutId);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, paddingBottom: 80 }}>
      <Text style={styles.title}>{program.name}</Text>
      <Text style={styles.meta}>{program.durationDays} giorni</Text>

      <Text style={styles.sectionTitle}>Pianificazione settimanale</Text>

      {program.schedule.map((day) => (
        <View key={day.day} style={styles.dayCard}>
          <Text style={styles.dayName}>{dayMap[day.day]}</Text>
          <Text style={styles.dayWorkout}>
            {day.workoutName || 'Riposo / nessun allenamento'}
          </Text>
        </View>
      ))}

      {activeDays.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Avvio rapido</Text>

          {activeDays.map((day) => (
            <Pressable
              key={day.day}
              style={styles.startBtn}
              onPress={() => {
                if (day.workoutId) {
                  router.push(`/start-workout/${day.workoutId}`);
                }
              }}
            >
              <Text style={styles.startText}>
                AVVIA {dayMap[day.day].toUpperCase()} — {day.workoutName}
              </Text>
            </Pressable>
          ))}
        </>
      )}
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
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
    marginTop: 10,
  },
  dayCard: {
    backgroundColor: '#0d0d0d',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  dayName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  dayWorkout: {
    color: '#aaa',
    fontSize: 14,
  },
  startBtn: {
    backgroundColor: '#09c95f',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  startText: {
    color: '#fff',
    fontWeight: '800',
  },
});