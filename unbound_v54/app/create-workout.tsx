import { router } from 'expo-router';
import { useState } from 'react';
import {
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { createWorkout } from '../src/services/workoutService';
import { WorkoutItem } from '../src/types/workout';

function makeId() {
  return Math.random().toString(36).slice(2, 10);
}

export default function CreateWorkoutScreen() {
  const [name, setName] = useState('');
  const [difficulty, setDifficulty] = useState<'green' | 'yellow' | 'red'>('green');
  const [items, setItems] = useState<WorkoutItem[]>([
    {
      id: makeId(),
      type: 'exercise',
      title: 'Push Up',
      reps: 10,
      notes: '',
      gifUrl: null,
    },
    {
      id: makeId(),
      type: 'rest',
      title: 'Riposo',
      durationSec: 60,
      notes: '',
    },
  ]);
  const [saving, setSaving] = useState(false);

  const addExercise = () => {
    setItems((prev) => [
      ...prev,
      {
        id: makeId(),
        type: 'exercise',
        title: '',
        reps: 10,
        notes: '',
        gifUrl: null,
      },
    ]);
  };

  const addRest = () => {
    setItems((prev) => [
      ...prev,
      {
        id: makeId(),
        type: 'rest',
        title: 'Riposo',
        durationSec: 60,
        notes: '',
      },
    ]);
  };

  const updateItem = (id: string, field: keyof WorkoutItem, value: any) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Errore', 'Inserisci il nome allenamento');
      return;
    }

    const cleanedItems = items.map((item) => ({
      ...item,
      title: item.title?.trim() || (item.type === 'rest' ? 'Riposo' : ''),
    }));

    const invalidExercise = cleanedItems.find(
      (item) => item.type === 'exercise' && !item.title
    );

    if (invalidExercise) {
      Alert.alert('Errore', 'Ogni esercizio deve avere un nome');
      return;
    }

    const durationMin = Math.max(
      1,
      Math.ceil(
        cleanedItems.reduce((total, item) => {
          if (item.type === 'rest') return total + (item.durationSec || 0);
          return total + 45;
        }, 0) / 60
      )
    );

    try {
      setSaving(true);

      await createWorkout({
        name: name.trim(),
        durationMin,
        difficulty,
        items: cleanedItems,
      });

      Alert.alert('Perfetto', 'Allenamento creato');
      router.back();
    } catch (error: any) {
      Alert.alert('Errore', error?.message || 'Salvataggio non riuscito');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>CREA ALLENAMENTO</Text>

      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Nome allenamento"
        placeholderTextColor="#555"
        style={styles.input}
      />

      <Text style={styles.label}>Difficoltà</Text>
      <View style={styles.row}>
        <Pressable
          style={[styles.diffBtn, difficulty === 'green' && styles.green]}
          onPress={() => setDifficulty('green')}
        >
          <Text style={styles.diffText}>Verde</Text>
        </Pressable>
        <Pressable
          style={[styles.diffBtn, difficulty === 'yellow' && styles.yellow]}
          onPress={() => setDifficulty('yellow')}
        >
          <Text style={styles.diffText}>Gialla</Text>
        </Pressable>
        <Pressable
          style={[styles.diffBtn, difficulty === 'red' && styles.red]}
          onPress={() => setDifficulty('red')}
        >
          <Text style={styles.diffText}>Rossa</Text>
        </Pressable>
      </View>

      <View style={styles.actionRow}>
        <Pressable style={styles.addBtnGreen} onPress={addExercise}>
          <Text style={styles.addBtnText}>AGGIUNGI ESERCIZIO</Text>
        </Pressable>
        <Pressable style={styles.addBtnBlue} onPress={addRest}>
          <Text style={styles.addBtnText}>AGGIUNGI RIPOSO</Text>
        </Pressable>
      </View>

      {items.map((item, index) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.cardTitle}>
            {item.type === 'exercise' ? `Esercizio ${index + 1}` : `Riposo ${index + 1}`}
          </Text>

          {item.type === 'exercise' ? (
            <>
              <TextInput
                value={item.title}
                onChangeText={(value) => updateItem(item.id, 'title', value)}
                placeholder="Nome esercizio"
                placeholderTextColor="#555"
                style={styles.input}
              />
              <TextInput
                value={String(item.reps ?? '')}
                onChangeText={(value) =>
                  updateItem(item.id, 'reps', Number(value) || 0)
                }
                placeholder="Ripetizioni"
                placeholderTextColor="#555"
                keyboardType="numeric"
                style={styles.input}
              />
            </>
          ) : (
            <TextInput
              value={String(item.durationSec ?? '')}
              onChangeText={(value) =>
                updateItem(item.id, 'durationSec', Number(value) || 0)
              }
              placeholder="Secondi di riposo"
              placeholderTextColor="#555"
              keyboardType="numeric"
              style={styles.input}
            />
          )}

          <TextInput
            value={item.notes ?? ''}
            onChangeText={(value) => updateItem(item.id, 'notes', value)}
            placeholder="Note"
            placeholderTextColor="#555"
            style={styles.input}
          />

          <Pressable style={styles.deleteBtn} onPress={() => removeItem(item.id)}>
            <Text style={styles.deleteText}>RIMUOVI</Text>
          </Pressable>
        </View>
      ))}

      <Pressable
        style={[styles.saveBtn, saving && { opacity: 0.7 }]}
        onPress={handleSave}
        disabled={saving}
      >
        <Text style={styles.saveText}>{saving ? 'SALVATAGGIO...' : 'SALVA ALLENAMENTO'}</Text>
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
  label: {
    color: '#aaa',
    fontSize: 16,
    marginBottom: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#111',
    color: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  diffBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
  },
  green: { borderColor: '#22c55e' },
  yellow: { borderColor: '#facc15' },
  red: { borderColor: '#ef4444' },
  diffText: { color: '#fff', fontWeight: '700' },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  addBtnGreen: {
    flex: 1,
    backgroundColor: '#09c95f',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  addBtnBlue: {
    flex: 1,
    backgroundColor: '#1452b8',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  addBtnText: { color: '#fff', fontWeight: '800' },
  card: {
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#0d0d0d',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  cardTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
  },
  deleteBtn: {
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  deleteText: {
    color: '#ef4444',
    fontWeight: '700',
  },
  saveBtn: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 10,
  },
  saveText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '800',
  },
});