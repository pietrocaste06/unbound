import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { createProgram } from '../src/services/programService';
import { getUserWorkouts } from '../src/services/workoutService';
import { ProgramDay, Weekday } from '../src/types/program';
import { Workout } from '../src/types/workout';

const weekdayLabels: { key: Weekday; label: string }[] = [
  { key: 'monday', label: 'Lunedì' },
  { key: 'tuesday', label: 'Martedì' },
  { key: 'wednesday', label: 'Mercoledì' },
  { key: 'thursday', label: 'Giovedì' },
  { key: 'friday', label: 'Venerdì' },
  { key: 'saturday', label: 'Sabato' },
  { key: 'sunday', label: 'Domenica' },
];

export default function CreateProgramScreen() {
  const [name, setName] = useState('');
  const [durationDays, setDurationDays] = useState('60');
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(null);
  const [schedule, setSchedule] = useState<ProgramDay[]>(
    weekdayLabels.map((d) => ({
      day: d.key,
      workoutId: null,
      workoutName: null,
    }))
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadWorkouts = async () => {
      try {
        const data = await getUserWorkouts();
        setWorkouts(data);
        if (data.length > 0) {
          setSelectedWorkoutId(data[0].id);
        }
      } catch (error: any) {
        Alert.alert('Errore', error?.message || 'Impossibile caricare gli allenamenti');
      }
    };

    loadWorkouts();
  }, []);

  const assignWorkoutToDay = (day: Weekday) => {
    if (!selectedWorkoutId) {
      Alert.alert('Errore', 'Seleziona prima un allenamento');
      return;
    }

    const selectedWorkout = workouts.find((w) => w.id === selectedWorkoutId);

    if (!selectedWorkout) {
      Alert.alert('Errore', 'Allenamento non trovato');
      return;
    }

    setSchedule((prev) =>
      prev.map((item) =>
        item.day === day
          ? {
              ...item,
              workoutId: selectedWorkout.id,
              workoutName: selectedWorkout.name,
            }
          : item
      )
    );
  };

  const clearDay = (day: Weekday) => {
    setSchedule((prev) =>
      prev.map((item) =>
        item.day === day
          ? {
              ...item,
              workoutId: null,
              workoutName: null,
            }
          : item
      )
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Errore', 'Inserisci il nome del programma');
      return;
    }

    const numericDuration = Number(durationDays);

    if (!numericDuration || numericDuration <= 0) {
      Alert.alert('Errore', 'Durata non valida');
      return;
    }

    const hasAtLeastOneWorkout = schedule.some((day) => day.workoutId);

    if (!hasAtLeastOneWorkout) {
      Alert.alert('Errore', 'Assegna almeno un allenamento a un giorno');
      return;
    }

    try {
      setLoading(true);

      await createProgram({
        name: name.trim(),
        durationDays: numericDuration,
        schedule,
      });

      Alert.alert('Perfetto', 'Programma creato');
      router.back();
    } catch (error: any) {
      Alert.alert('Errore', error?.message || 'Salvataggio non riuscito');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>CREA PROGRAMMA</Text>

      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Nome programma"
        placeholderTextColor="#555"
        style={styles.input}
      />

      <TextInput
        value={durationDays}
        onChangeText={setDurationDays}
        placeholder="Durata in giorni"
        placeholderTextColor="#555"
        keyboardType="numeric"
        style={styles.input}
      />

      <Text style={styles.sectionTitle}>Allenamento selezionato</Text>

      {workouts.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            Prima crea almeno un allenamento nella sezione allenamenti
          </Text>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
          {workouts.map((workout) => (
            <Pressable
              key={workout.id}
              style={[
                styles.workoutChip,
                selectedWorkoutId === workout.id && styles.workoutChipSelected,
              ]}
              onPress={() => setSelectedWorkoutId(workout.id)}
            >
              <Text style={styles.workoutChipText}>{workout.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <Text style={styles.sectionTitle}>Organizza i giorni</Text>

      {weekdayLabels.map((day) => {
        const assigned = schedule.find((s) => s.day === day.key);

        return (
          <View key={day.key} style={styles.dayCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.dayName}>{day.label}</Text>
              <Text style={styles.dayWorkout}>
                {assigned?.workoutName || 'Nessun allenamento assegnato'}
              </Text>
            </View>

            <View style={styles.dayActions}>
              <Pressable style={styles.assignBtn} onPress={() => assignWorkoutToDay(day.key)}>
                <Text style={styles.assignText}>ASSEGNA</Text>
              </Pressable>
              <Pressable style={styles.clearBtn} onPress={() => clearDay(day.key)}>
                <Text style={styles.clearText}>RESET</Text>
              </Pressable>
            </View>
          </View>
        );
      })}

      <Pressable
        style={[styles.saveBtn, loading && { opacity: 0.7 }]}
        onPress={handleSave}
        disabled={loading}
      >
        <Text style={styles.saveText}>
          {loading ? 'SALVATAGGIO...' : 'SALVA PROGRAMMA'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  content: { padding: 20, paddingBottom: 80 },
  title: {
    color: '#fff',
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#111',
    color: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 14,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 12,
  },
  emptyBox: {
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  emptyText: {
    color: '#999',
    fontSize: 14,
  },
  workoutChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
    marginRight: 10,
  },
  workoutChipSelected: {
    borderColor: '#22c55e',
  },
  workoutChipText: {
    color: '#fff',
    fontWeight: '700',
  },
  dayCard: {
    borderWidth: 1,
    borderColor: '#222',
    backgroundColor: '#0d0d0d',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  dayName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  dayWorkout: {
    color: '#999',
    fontSize: 14,
  },
  dayActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  assignBtn: {
    backgroundColor: '#09c95f',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  assignText: {
    color: '#fff',
    fontWeight: '800',
  },
  clearBtn: {
    backgroundColor: '#202020',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  clearText: {
    color: '#bbb',
    fontWeight: '700',
  },
  saveBtn: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 16,
  },
  saveText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '800',
  },
});