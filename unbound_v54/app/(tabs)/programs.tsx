import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getUserPrograms } from '../../src/services/programService';
import { getUserSessions } from '../../src/services/sessionService';
import {
  getUserWorkouts,
  updateWorkout,
} from '../../src/services/workoutService';
import { WorkoutSession } from '../../src/types/session';
import { Program } from '../../src/types/program';
import { Workout, WorkoutDifficulty, WorkoutItem } from '../../src/types/workout';

type TabKey = 'programs' | 'workouts' | 'history';
type ItemEditorMode = 'add-exercise' | 'add-rest' | 'edit-exercise' | 'edit-rest';

const PROGRAM_FAVORITES_KEY = 'unbound_program_favorites_v2';

const MONTHS = [
  'GENNAIO',
  'FEBBRAIO',
  'MARZO',
  'APRILE',
  'MAGGIO',
  'GIUGNO',
  'LUGLIO',
  'AGOSTO',
  'SETTEMBRE',
  'OTTOBRE',
  'NOVEMBRE',
  'DICEMBRE',
];

const WEEK_HEADERS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];

function getDifficultyColor(difficulty: WorkoutDifficulty) {
  if (difficulty === 'green') return '#00d084';
  if (difficulty === 'yellow') return '#f4d03f';
  return '#ff3b3b';
}

function getDifficultyLabel(difficulty: WorkoutDifficulty) {
  if (difficulty === 'green') return 'FACILE';
  if (difficulty === 'yellow') return 'INTERMEDIO';
  return 'DIFFICILE';
}

function formatDay(day: string) {
  switch (day) {
    case 'monday':
      return 'Lunedì';
    case 'tuesday':
      return 'Martedì';
    case 'wednesday':
      return 'Mercoledì';
    case 'thursday':
      return 'Giovedì';
    case 'friday':
      return 'Venerdì';
    case 'saturday':
      return 'Sabato';
    case 'sunday':
      return 'Domenica';
    default:
      return day;
  }
}

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function buildMonthData(year: number, month: number) {
  const firstDay = new Date(year, month, 1);
  const lastDate = new Date(year, month + 1, 0).getDate();

  const jsDay = firstDay.getDay();
  const startOffset = jsDay === 0 ? 6 : jsDay - 1;

  const cells: Array<number | null> = [];

  for (let i = 0; i < startOffset; i++) {
    cells.push(null);
  }

  for (let day = 1; day <= lastDate; day++) {
    cells.push(day);
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return {
    key: `${year}-${month}`,
    monthLabel: `${MONTHS[month]} ${year}`,
    year,
    month,
    cells,
  };
}

function generateManyMonths() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 12, 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 12, 1);

  const months: ReturnType<typeof buildMonthData>[] = [];
  const cursor = new Date(start);

  while (
    cursor.getFullYear() < end.getFullYear() ||
    (cursor.getFullYear() === end.getFullYear() && cursor.getMonth() <= end.getMonth())
  ) {
    months.push(buildMonthData(cursor.getFullYear(), cursor.getMonth()));
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return months;
}

export default function ProgramsScreen() {
  const router = useRouter();

  const [programs, setPrograms] = useState<Program[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<TabKey>('programs');
  const [search, setSearch] = useState('');

  const [selectedProgramId, setSelectedProgramId] = useState<string | null>(null);
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(null);

  const [programFavorites, setProgramFavorites] = useState<Record<string, boolean>>({});

  const [editorMode, setEditorMode] = useState<ItemEditorMode | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editorTitle, setEditorTitle] = useState('');
  const [editorReps, setEditorReps] = useState('');
  const [editorLoadKg, setEditorLoadKg] = useState('');
  const [editorDurationSec, setEditorDurationSec] = useState('');
  const [editorNotes, setEditorNotes] = useState('');
  const [savingWorkout, setSavingWorkout] = useState(false);

  const monthsData = useMemo(() => generateManyMonths(), []);
  const scrollViewRef = useRef<ScrollView>(null);
  const historyMonthOffsets = useRef<Record<string, number>>({});
  const today = useMemo(() => new Date(), []);
  const currentMonthKey = `${today.getFullYear()}-${today.getMonth()}`;

  const loadData = async () => {
    try {
      setLoading(true);

      const [programData, workoutData, sessionData, storedProgramFavorites] = await Promise.all([
        getUserPrograms(),
        getUserWorkouts(),
        getUserSessions(),
        AsyncStorage.getItem(PROGRAM_FAVORITES_KEY),
      ]);

      setPrograms(programData);
      setWorkouts(workoutData);
      setSessions(sessionData);
      setProgramFavorites(storedProgramFavorites ? JSON.parse(storedProgramFavorites) : {});

      setSelectedProgramId((prev) =>
        programData.some((program) => program.id === prev) ? prev : null
      );

      setSelectedWorkoutId((prev) =>
        workoutData.some((workout) => workout.id === prev) ? prev : null
      );
    } catch (error: any) {
      Alert.alert('Errore', error?.message || 'Impossibile caricare i dati');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  useEffect(() => {
    if (activeTab !== 'history') return;

    const timeoutId = setTimeout(() => {
      const monthOffset = historyMonthOffsets.current[currentMonthKey];

      if (typeof monthOffset === 'number') {
        scrollViewRef.current?.scrollTo({
          y: Math.max(0, monthOffset - 8),
          animated: false,
        });
      }
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [activeTab, currentMonthKey]);

  const filteredPrograms = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return programs;

    return programs.filter((program) =>
      program.name.toLowerCase().includes(query)
    );
  }, [programs, search]);

  const filteredWorkouts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return workouts;

    return workouts.filter((workout) =>
      workout.name.toLowerCase().includes(query)
    );
  }, [workouts, search]);

  const selectedProgram = useMemo(() => {
    if (!selectedProgramId) return null;
    return programs.find((program) => program.id === selectedProgramId) ?? null;
  }, [programs, selectedProgramId]);

  const selectedWorkout = useMemo(() => {
    if (!selectedWorkoutId) return null;
    return workouts.find((workout) => workout.id === selectedWorkoutId) ?? null;
  }, [workouts, selectedWorkoutId]);

  // Mappa date -> sessioni per il calendario storico
  const sessionsByDate = useMemo(() => {
    const map: Record<string, WorkoutSession[]> = {};
    sessions.forEach((s) => {
      if (!map[s.completedDate]) map[s.completedDate] = [];
      map[s.completedDate].push(s);
    });
    return map;
  }, [sessions]);

  // Statistiche mese corrente
  const currentMonthSessions = useMemo(() =>
    sessions.filter((s) => {
      const [y, m] = s.completedDate.split('-').map(Number);
      return y === today.getFullYear() && m === today.getMonth() + 1;
    }),
  [sessions, today]);

  const totalMinutesThisMonth = useMemo(() =>
    currentMonthSessions.reduce((acc, s) => acc + s.durationMin, 0),
  [currentMonthSessions]);

  // Streak: giorni consecutivi fino a oggi
  const currentStreak = useMemo(() => {
    let streak = 0;
    const cur = new Date(today);
    while (true) {
      const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
      if (sessionsByDate[key]) {
        streak++;
        cur.setDate(cur.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }, [sessionsByDate, today]);

  const updateWorkoutLocalAndRemote = async (
    workoutId: string,
    updates: Partial<Omit<Workout, 'id' | 'userId' | 'createdAt'>>
  ) => {
    const prevWorkouts = workouts;

    setWorkouts((current) =>
      current.map((workout) =>
        workout.id === workoutId ? { ...workout, ...updates } : workout
      )
    );

    try {
      await updateWorkout(workoutId, updates);
    } catch {
      setWorkouts(prevWorkouts);
      Alert.alert('Errore', 'Impossibile salvare le modifiche dell’allenamento.');
    }
  };

  const toggleProgramFavorite = async (programId: string) => {
    try {
      const updated = {
        ...programFavorites,
        [programId]: !programFavorites[programId],
      };

      setProgramFavorites(updated);
      await AsyncStorage.setItem(PROGRAM_FAVORITES_KEY, JSON.stringify(updated));
    } catch {
      Alert.alert('Errore', 'Impossibile salvare il preferito.');
    }
  };

  const toggleWorkoutFavorite = async (workout: Workout) => {
    await updateWorkoutLocalAndRemote(workout.id, {
      isFavorite: !workout.isFavorite,
    });
  };

  const setWorkoutDifficulty = async (
    workout: Workout,
    difficulty: WorkoutDifficulty
  ) => {
    await updateWorkoutLocalAndRemote(workout.id, { difficulty });
  };

  const moveItem = async (
    workout: Workout,
    index: number,
    direction: 'up' | 'down'
  ) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= workout.items.length) return;

    const updatedItems = [...workout.items];
    const temp = updatedItems[index];
    updatedItems[index] = updatedItems[targetIndex];
    updatedItems[targetIndex] = temp;

    await updateWorkoutLocalAndRemote(workout.id, { items: updatedItems });
  };

  const duplicateItem = async (workout: Workout, index: number) => {
    const item = workout.items[index];
    if (!item) return;

    const copy: WorkoutItem = {
      ...item,
      id: createId(),
    };

    const updatedItems = [...workout.items];
    updatedItems.splice(index + 1, 0, copy);

    await updateWorkoutLocalAndRemote(workout.id, { items: updatedItems });
  };

  const deleteItem = async (workout: Workout, index: number) => {
    const updatedItems = workout.items.filter((_, i) => i !== index);
    await updateWorkoutLocalAndRemote(workout.id, { items: updatedItems });
  };

  const openAddItem = (mode: 'add-exercise' | 'add-rest') => {
    setEditorMode(mode);
    setEditingItemId(null);
    setEditorTitle('');
    setEditorReps('');
    setEditorLoadKg('');
    setEditorDurationSec('');
    setEditorNotes('');
  };

  const openEditItem = (item: WorkoutItem) => {
    setEditorMode(item.type === 'rest' ? 'edit-rest' : 'edit-exercise');
    setEditingItemId(item.id);
    setEditorTitle(item.type === 'rest' ? '' : item.title || '');
    setEditorReps(item.reps ? String(item.reps) : '');
    setEditorLoadKg(item.loadKg ? String(item.loadKg) : '');
    setEditorDurationSec(item.durationSec ? String(item.durationSec) : '');
    setEditorNotes(item.notes || '');
  };

  const closeItemEditor = () => {
    setEditorMode(null);
    setEditingItemId(null);
    setEditorTitle('');
    setEditorReps('');
    setEditorLoadKg('');
    setEditorDurationSec('');
    setEditorNotes('');
  };

  const saveItemEditor = async () => {
    if (!selectedWorkout) return;

    setSavingWorkout(true);

    try {
      const isRest = editorMode === 'add-rest' || editorMode === 'edit-rest';

      let nextItem: WorkoutItem;

      if (isRest) {
        nextItem = {
          id: editingItemId || createId(),
          type: 'rest',
          title: 'Riposo',
          durationSec: Number(editorDurationSec || 0),
          notes: editorNotes.trim() || undefined,
        };
      } else {
        if (!editorTitle.trim()) {
          Alert.alert('Attenzione', 'Inserisci il nome dell’esercizio.');
          setSavingWorkout(false);
          return;
        }

        nextItem = {
          id: editingItemId || createId(),
          type: 'exercise',
          title: editorTitle.trim(),
          reps: Number(editorReps || 0) || undefined,
          loadKg: Number(editorLoadKg || 0) || undefined,
          notes: editorNotes.trim() || undefined,
        };
      }

      let updatedItems = [...selectedWorkout.items];

      if (editorMode === 'add-exercise' || editorMode === 'add-rest') {
        updatedItems = [...updatedItems, nextItem];
      } else {
        updatedItems = updatedItems.map((item) =>
          item.id === editingItemId ? nextItem : item
        );
      }

      const nextDuration =
        updatedItems.reduce((total, item) => {
          if (item.type === 'rest') {
            return total + (item.durationSec || 0) / 60;
          }
          return total + 3;
        }, 0) || selectedWorkout.durationMin;

      await updateWorkoutLocalAndRemote(selectedWorkout.id, {
        items: updatedItems,
        durationMin: Math.max(1, Math.round(nextDuration)),
      });

      closeItemEditor();
    } finally {
      setSavingWorkout(false);
    }
  };

  const openItemMenu = (workout: Workout, item: WorkoutItem, index: number) => {
    Alert.alert(item.type === 'rest' ? 'Riposo' : item.title, 'Scegli un’azione', [
      {
        text: 'Modifica',
        onPress: () => openEditItem(item),
      },
      {
        text: 'Duplica',
        onPress: () => duplicateItem(workout, index),
      },
      {
        text: 'Elimina',
        style: 'destructive',
        onPress: () => deleteItem(workout, index),
      },
      {
        text: 'Annulla',
        style: 'cancel',
      },
    ]);
  };

  const openAddMenu = () => {
    Alert.alert('Aggiungi', 'Cosa vuoi aggiungere?', [
      {
        text: 'Esercizio',
        onPress: () => openAddItem('add-exercise'),
      },
      {
        text: 'Riposo',
        onPress: () => openAddItem('add-rest'),
      },
      {
        text: 'Annulla',
        style: 'cancel',
      },
    ]);
  };

  const openReorderMenu = (workout: Workout, index: number) => {
    Alert.alert('Ordina elemento', 'Sposta questo elemento', [
      {
        text: 'Sposta su',
        onPress: () => moveItem(workout, index, 'up'),
      },
      {
        text: 'Sposta giù',
        onPress: () => moveItem(workout, index, 'down'),
      },
      {
        text: 'Annulla',
        style: 'cancel',
      },
    ]);
  };

  const handlePlusPress = () => {
    Alert.alert('Crea', 'Scegli cosa vuoi creare', [
      {
        text: 'Programma',
        onPress: () => router.push('/create-program'),
      },
      {
        text: 'Allenamento',
        onPress: () => router.push('/create-workout'),
      },
      {
        text: 'Annulla',
        style: 'cancel',
      },
    ]);
  };

  const handleFilterPress = () => {
    Alert.alert(
      'Filtro',
      'Per ora il filtro avanzato non è ancora attivo.'
    );
  };

  const renderProgramsTab = () => {
    if (filteredPrograms.length === 0) {
      return (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>Nessun programma trovato</Text>
          <Text style={styles.emptySubtitle}>
            Crea il tuo primo programma oppure cambia ricerca.
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={() => router.push('/create-program')}
          >
            <Text style={styles.primaryButtonText}>CREA PROGRAMMA</Text>
          </Pressable>
        </View>
      );
    }

    if (selectedProgram) {
      const activeDays = selectedProgram.schedule.filter(
        (day) => !!day.workoutId
      ).length;
      const favorite = !!programFavorites[selectedProgram.id];

      return (
        <View style={styles.sectionWrap}>
          <View
            style={[
              styles.programExpandedCard,
              favorite && styles.programExpandedCardFeatured,
            ]}
          >
            <View style={styles.expandedTopRow}>
              <Text style={styles.programExpandedTitle}>
                {selectedProgram.name.toUpperCase()}
              </Text>

              <Pressable onPress={() => toggleProgramFavorite(selectedProgram.id)}>
                <Text style={styles.expandedStar}>{favorite ? '★' : '☆'}</Text>
              </Pressable>
            </View>

            <Text style={styles.programExpandedMeta}>
              Durata: {selectedProgram.durationDays} giorni
            </Text>
            <Text style={styles.programExpandedMeta}>
              Giorni attivi: {activeDays}
            </Text>
            <Text style={styles.programExpandedMeta}>
              Giorni totali pianificati: {selectedProgram.schedule.length}
            </Text>

            <View style={styles.programScheduleWrap}>
              {selectedProgram.schedule.map((day, indexDay) => (
                <View
                  key={`${selectedProgram.id}-${day.day}-${indexDay}`}
                  style={styles.scheduleRow}
                >
                  <Text style={styles.scheduleDay}>{formatDay(day.day)}</Text>
                  <Text style={styles.scheduleWorkout}>
                    {day.workoutName || 'Riposo'}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.expandedActionsColumn}>
              <Pressable
                style={styles.secondaryActionButton}
                onPress={() => router.push(`/program/${selectedProgram.id}`)}
              >
                <Text style={styles.secondaryActionText}>MODIFICA</Text>
              </Pressable>

              <Pressable
                style={styles.closeButton}
                onPress={() => setSelectedProgramId(null)}
              >
                <Text style={styles.closeButtonText}>CHIUDI</Text>
              </Pressable>
            </View>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.sectionWrap}>
        {filteredPrograms.map((program, index) => {
          const favorite =
            programFavorites[program.id] !== undefined
              ? !!programFavorites[program.id]
              : index === 0;

          return (
            <Pressable
              key={program.id}
              style={[
                styles.programCard,
                favorite && styles.programCardFeatured,
              ]}
              onPress={() => {
                setSelectedProgramId(program.id);
                setSelectedWorkoutId(null);
                closeItemEditor();
              }}
            >
              <Text style={styles.programTitle}>{program.name.toUpperCase()}</Text>

              <Text style={styles.programDays}>
                {program.durationDays} GIORNI
              </Text>

              <View style={styles.programFooter}>
                <Text style={styles.manageText}>GESTISCI</Text>

                <Pressable
                  onPress={() => toggleProgramFavorite(program.id)}
                  hitSlop={10}
                >
                  <Text style={styles.starIcon}>{favorite ? '★' : '☆'}</Text>
                </Pressable>
              </View>
            </Pressable>
          );
        })}
      </View>
    );
  };

  const renderItemEditor = () => {
    if (!editorMode) return null;

    const isRest = editorMode === 'add-rest' || editorMode === 'edit-rest';
    const isEdit = editorMode === 'edit-rest' || editorMode === 'edit-exercise';

    return (
      <View style={styles.editorCard}>
        <Text style={styles.editorTitle}>
          {isEdit
            ? isRest
              ? 'MODIFICA RIPOSO'
              : 'MODIFICA ESERCIZIO'
            : isRest
            ? 'AGGIUNGI RIPOSO'
            : 'AGGIUNGI ESERCIZIO'}
        </Text>

        {!isRest && (
          <>
            <TextInput
              value={editorTitle}
              onChangeText={setEditorTitle}
              placeholder="Nome esercizio"
              placeholderTextColor="#4b5563"
              style={styles.editorInput}
            />

            <View style={styles.editorRow}>
              <TextInput
                value={editorReps}
                onChangeText={setEditorReps}
                placeholder="Rep"
                keyboardType="numeric"
                placeholderTextColor="#4b5563"
                style={[styles.editorInput, styles.editorHalf]}
              />
              <TextInput
                value={editorLoadKg}
                onChangeText={setEditorLoadKg}
                placeholder="Carico kg"
                keyboardType="numeric"
                placeholderTextColor="#4b5563"
                style={[styles.editorInput, styles.editorHalf]}
              />
            </View>
          </>
        )}

        {isRest && (
          <TextInput
            value={editorDurationSec}
            onChangeText={setEditorDurationSec}
            placeholder="Secondi riposo"
            keyboardType="numeric"
            placeholderTextColor="#4b5563"
            style={styles.editorInput}
          />
        )}

        <TextInput
          value={editorNotes}
          onChangeText={setEditorNotes}
          placeholder="Note"
          placeholderTextColor="#4b5563"
          style={[styles.editorInput, styles.editorNotes]}
          multiline
        />

        <View style={styles.editorActions}>
          <Pressable style={styles.editorSaveButton} onPress={saveItemEditor}>
            <Text style={styles.editorSaveText}>
              {savingWorkout ? 'SALVATAGGIO...' : 'SALVA'}
            </Text>
          </Pressable>

          <Pressable style={styles.editorCancelButton} onPress={closeItemEditor}>
            <Text style={styles.editorCancelText}>ANNULLA</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const renderWorkoutsTab = () => {
    if (filteredWorkouts.length === 0) {
      return (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>Nessun allenamento trovato</Text>
          <Text style={styles.emptySubtitle}>
            Crea il tuo primo allenamento oppure cambia ricerca.
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={() => router.push('/create-workout')}
          >
            <Text style={styles.primaryButtonText}>CREA ALLENAMENTO</Text>
          </Pressable>
        </View>
      );
    }

    if (selectedWorkout) {
      return (
        <View style={styles.sectionWrap}>
          <View
            style={[
              styles.workoutExpandedCardSingle,
              { borderColor: getDifficultyColor(selectedWorkout.difficulty) },
            ]}
          >
            <View style={styles.expandedTopRow}>
              <Text style={styles.workoutExpandedTitleSingle}>
                {selectedWorkout.name.toUpperCase()}
              </Text>

              <Pressable onPress={() => toggleWorkoutFavorite(selectedWorkout)}>
                <Text style={styles.expandedStar}>
                  {selectedWorkout.isFavorite ? '★' : '☆'}
                </Text>
              </Pressable>
            </View>

            <View style={styles.workoutExpandedImage}>
              <Text style={styles.workoutExpandedEmoji}>💪</Text>
            </View>

            <Text style={styles.workoutExpandedMinutes}>
              {selectedWorkout.durationMin} MINUTI
            </Text>

            <Text style={styles.expandedDifficulty}>
              {getDifficultyLabel(selectedWorkout.difficulty)}
            </Text>

            <View style={styles.colorRow}>
              <Pressable
                style={[
                  styles.colorDotLarge,
                  styles.dotGreen,
                  selectedWorkout.difficulty === 'green' && styles.colorDotSelected,
                ]}
                onPress={() => setWorkoutDifficulty(selectedWorkout, 'green')}
              />
              <Pressable
                style={[
                  styles.colorDotLarge,
                  styles.dotYellow,
                  selectedWorkout.difficulty === 'yellow' && styles.colorDotSelected,
                ]}
                onPress={() => setWorkoutDifficulty(selectedWorkout, 'yellow')}
              />
              <Pressable
                style={[
                  styles.colorDotLarge,
                  styles.dotRed,
                  selectedWorkout.difficulty === 'red' && styles.colorDotSelected,
                ]}
                onPress={() => setWorkoutDifficulty(selectedWorkout, 'red')}
              />
            </View>

            <Text style={styles.infoText}>
              Esercizi totali: {selectedWorkout.items.length}
            </Text>

            <Pressable style={styles.plusInlineWrap} onPress={openAddMenu}>
              <Text style={styles.plusInline}>+</Text>
            </Pressable>

            <View style={styles.itemsList}>
              {selectedWorkout.items.length === 0 ? (
                <View style={styles.emptyItemsBox}>
                  <Text style={styles.emptyItemsText}>
                    Nessun esercizio ancora presente.
                  </Text>
                </View>
              ) : (
                selectedWorkout.items.map((item, index) => (
                  <View
                    key={item.id || `${item.title}-${index}`}
                    style={styles.itemRow}
                  >
                    <Text
                      style={[
                        styles.itemTitle,
                        item.type === 'rest' && styles.itemTitleRest,
                      ]}
                      numberOfLines={1}
                    >
                      {item.type === 'rest'
                        ? item.durationSec
                          ? `RIPOSO ${item.durationSec} SEC.`
                          : 'RIPOSO'
                        : item.reps
                        ? `${item.title.toUpperCase()} X${item.reps}${
                            item.loadKg ? ` • ${item.loadKg}KG` : ''
                          }`
                        : item.title.toUpperCase()}
                    </Text>

                    <View style={styles.itemRight}>
                      <Pressable
                        onPress={() => openItemMenu(selectedWorkout, item, index)}
                        hitSlop={10}
                      >
                        <Text style={styles.itemDots}>•••</Text>
                      </Pressable>

                      <Pressable
                        onPress={() => openReorderMenu(selectedWorkout, index)}
                        hitSlop={10}
                      >
                        <Text style={styles.itemDrag}>▤</Text>
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
            </View>

            {renderItemEditor()}

            <View style={styles.bottomUtilityRow}>
              <Text style={styles.utilityIconDisabled}>✈</Text>
              <Text style={styles.utilityIconDisabled}>•••</Text>
            </View>

            <View style={styles.expandedActionsColumn}>
              <Pressable
                style={styles.launchButton}
                onPress={() => router.push(`/workout/${selectedWorkout.id}`)}
              >
                <Text style={styles.launchButtonText}>AVVIA</Text>
              </Pressable>

              <Pressable
                style={styles.closeButton}
                onPress={() => {
                  setSelectedWorkoutId(null);
                  closeItemEditor();
                }}
              >
                <Text style={styles.closeButtonText}>CHIUDI</Text>
              </Pressable>
            </View>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.sectionWrap}>
        <View style={styles.workoutsGrid}>
          {filteredWorkouts.map((workout) => (
            <Pressable
              key={workout.id}
              style={[
                styles.workoutGridCard,
                { borderColor: getDifficultyColor(workout.difficulty) },
              ]}
              onPress={() => {
                setSelectedWorkoutId(workout.id);
                setSelectedProgramId(null);
                closeItemEditor();
              }}
            >
              <Text style={styles.workoutGridTitle}>
                {workout.name.toUpperCase()}
              </Text>

              <View style={styles.workoutImagePlaceholder}>
                <Text style={styles.workoutImageEmoji}>💪</Text>
              </View>

              <View style={styles.workoutGridBottom}>
                <Text style={styles.workoutMinutes}>
                  {workout.durationMin} MINUTI
                </Text>

                <Pressable
                  onPress={() => toggleWorkoutFavorite(workout)}
                  hitSlop={10}
                >
                  <Text style={styles.gridStar}>
                    {workout.isFavorite ? '★' : '☆'}
                  </Text>
                </Pressable>
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    );
  };

  const renderHistoryTab = () => {
    const difficultyColor = (d: WorkoutDifficulty) => {
      if (d === 'green') return '#00ff88';
      if (d === 'yellow') return '#ffcc00';
      return '#ff3b3b';
    };
    const difficultyBg = (d: WorkoutDifficulty) => {
      if (d === 'green') return '#001a0d';
      if (d === 'yellow') return '#1a1200';
      return '#1a0000';
    };
    const difficultyLabel = (d: WorkoutDifficulty) => {
      if (d === 'green') return 'FACILE';
      if (d === 'yellow') return 'INTER.';
      return 'DIFFICILE';
    };
    const formatSessionDate = (dateStr: string) => {
      const [, m, d] = dateStr.split('-').map(Number);
      return `${d} ${MONTHS[m - 1].slice(0, 3)}`;
    };
    const recentSessions = sessions.slice(0, 8);

    return (
      <View style={styles.historyWrap}>
        <View style={styles.historyStatsRow}>
          <View style={styles.historyStatCard}>
            <Text style={styles.historyStatLabel}>SESSIONI</Text>
            <Text style={styles.historyStatValue}>{currentMonthSessions.length}</Text>
            <Text style={styles.historyStatSub}>questo mese</Text>
          </View>
          <View style={styles.historyStatCard}>
            <Text style={styles.historyStatLabel}>STREAK</Text>
            <Text style={styles.historyStatValue}>{currentStreak}</Text>
            <Text style={styles.historyStatSub}>giorni di fila</Text>
          </View>
          <View style={styles.historyStatCard}>
            <Text style={styles.historyStatLabel}>MINUTI</Text>
            <Text style={styles.historyStatValue}>{totalMinutesThisMonth}</Text>
            <Text style={styles.historyStatSub}>questo mese</Text>
          </View>
        </View>

        {monthsData.map((monthBlock) => (
          <View
            key={monthBlock.key}
            style={styles.monthBlock}
            onLayout={(event) => {
              historyMonthOffsets.current[monthBlock.key] = event.nativeEvent.layout.y;
            }}
          >
            <Text style={styles.monthTitle}>{monthBlock.monthLabel}</Text>
            <View style={styles.weekHeaderRow}>
              {WEEK_HEADERS.map((label, i) => (
                <Text key={`${label}-${i}`} style={styles.weekHeaderText}>{label}</Text>
              ))}
            </View>
            <View style={styles.calendarGrid}>
              {monthBlock.cells.map((day, index) => {
                const isToday =
                  monthBlock.year === today.getFullYear() &&
                  monthBlock.month === today.getMonth() &&
                  day === today.getDate();
                const isFuture =
                  day !== null &&
                  new Date(monthBlock.year, monthBlock.month, day) > today;
                const dateKey = day
                  ? `${monthBlock.year}-${String(monthBlock.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                  : null;
                const daySessions = dateKey ? sessionsByDate[dateKey] ?? [] : [];
                const hasSession = daySessions.length > 0;
                const topSession = daySessions[0];
                const neonColor = hasSession ? difficultyColor(topSession.difficulty) : null;
                const neonBg = hasSession ? difficultyBg(topSession.difficulty) : null;
                return (
                  <View
                    key={`${monthBlock.key}-${index}`}
                    style={[
                      styles.dayCell,
                      isToday && styles.todayCellBorder,
                      hasSession && { backgroundColor: neonBg!, borderColor: neonColor!, borderWidth: 1 },
                      isFuture && styles.dayCellFuture,
                    ]}
                  >
                    {day ? (
                      <>
                        <Text
                          style={[
                            styles.dayNumber,
                            isToday && { color: '#00ff88' },
                            hasSession && { color: neonColor! },
                            isFuture && styles.dayNumberFuture,
                          ]}
                        >
                          {day}
                        </Text>
                        {isToday && !hasSession && (
                          <Text style={styles.todayLabel}>OGGI</Text>
                        )}
                        {hasSession && (
                          <View style={[styles.sessionDot, { backgroundColor: neonColor! }]} />
                        )}
                      </>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        ))}

        <View style={styles.historyLegend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#00ff88' }]} />
            <Text style={styles.legendText}>Facile</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#ffcc00' }]} />
            <Text style={styles.legendText}>Intermedio</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#ff3b3b' }]} />
            <Text style={styles.legendText}>Difficile</Text>
          </View>
        </View>

        <View style={styles.recentSessionsCard}>
          <Text style={styles.recentSessionsTitle}>ULTIMI ALLENAMENTI</Text>
          {recentSessions.length === 0 ? (
            <Text style={styles.recentSessionsEmpty}>
              Nessun allenamento completato ancora.{'\n'}Avvia un workout per iniziare il tuo storico!
            </Text>
          ) : (
            recentSessions.map((s, i) => (
              <View
                key={s.id}
                style={[
                  styles.recentSessionRow,
                  i < recentSessions.length - 1 && styles.recentSessionRowBorder,
                ]}
              >
                <View>
                  <Text style={styles.recentSessionName}>{s.workoutName.toUpperCase()}</Text>
                  <Text style={styles.recentSessionMeta}>
                    {formatSessionDate(s.completedDate)} · {s.durationMin} min
                  </Text>
                </View>
                <View
                  style={[
                    styles.recentSessionBadge,
                    { backgroundColor: difficultyBg(s.difficulty), borderColor: difficultyColor(s.difficulty) },
                  ]}
                >
                  <Text style={[styles.recentSessionBadgeText, { color: difficultyColor(s.difficulty) }]}>
                    {difficultyLabel(s.difficulty)}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={styles.bottomSpace} />
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loaderWrap}>
        <ActivityIndicator size="large" color="#00d084" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        ref={scrollViewRef}
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topHeader}>
          <Pressable style={styles.plusButton} onPress={handlePlusPress}>
            <Text style={styles.plusButtonText}>+</Text>
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={styles.logo}>UNBOUND</Text>
            <Text style={styles.subtitle}>I MIEI PROGRAMMI</Text>
          </View>

          <View style={styles.rightSpacer} />
        </View>

        <View style={styles.searchWrap}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Cerca..."
            placeholderTextColor="#4b5563"
            style={styles.searchInput}
          />
        </View>

        <View style={styles.pillsSingleRow}>
          <Pressable style={styles.filterPill} onPress={handleFilterPress}>
            <Text style={styles.pillText}>FILTRA</Text>
          </Pressable>

          <Pressable
            style={[
              styles.tabPill,
              activeTab === 'programs' && styles.tabPillActive,
            ]}
            onPress={() => {
              setActiveTab('programs');
              setSelectedWorkoutId(null);
              closeItemEditor();
            }}
          >
            <Text style={styles.pillText}>PROGRAMMI</Text>
          </Pressable>

          <Pressable
            style={[
              styles.tabPill,
              activeTab === 'workouts' && styles.tabPillActive,
            ]}
            onPress={() => {
              setActiveTab('workouts');
              setSelectedProgramId(null);
            }}
          >
            <Text style={styles.pillText}>ALLENAMENTI</Text>
          </Pressable>

          <Pressable
            style={[
              styles.tabPill,
              activeTab === 'history' && styles.tabPillActive,
            ]}
            onPress={() => {
              setActiveTab('history');
              setSelectedProgramId(null);
              setSelectedWorkoutId(null);
              closeItemEditor();
            }}
          >
            <Text style={styles.pillText}>STORICO</Text>
          </Pressable>
        </View>

        {activeTab === 'programs' && renderProgramsTab()}
        {activeTab === 'workouts' && renderWorkoutsTab()}
        {activeTab === 'history' && renderHistoryTab()}

        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#000',
  },
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 40,
  },
  loaderWrap: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  plusButton: {
    width: 42,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
  },
  plusButtonText: {
    color: '#fff',
    fontSize: 42,
    fontWeight: '700',
    lineHeight: 42,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  rightSpacer: {
    width: 42,
  },
  logo: {
    color: '#fff',
    fontSize: 52,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
  },
  subtitle: {
    color: '#2f3136',
    fontSize: 22,
    fontWeight: '900',
    marginTop: 2,
    textAlign: 'center',
  },
  searchWrap: {
    marginBottom: 14,
  },
  searchInput: {
    height: 54,
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 999,
    paddingHorizontal: 22,
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    backgroundColor: '#000',
  },
  pillsSingleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  filterPill: {
    width: '17%',
    minWidth: 62,
    height: 50,
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPill: {
    width: '26%',
    height: 50,
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillActive: {
    backgroundColor: '#7a7a7a',
  },
  pillText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '900',
  },
  sectionWrap: {
    gap: 16,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 30,
  },
  emptyTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '900',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: '#6b7280',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 22,
  },
  primaryButton: {
    backgroundColor: '#00d084',
    borderRadius: 18,
    paddingHorizontal: 22,
    paddingVertical: 16,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
  },
  programCard: {
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 30,
    paddingHorizontal: 26,
    paddingVertical: 24,
    backgroundColor: '#000',
  },
  programCardFeatured: {
    borderColor: '#00d084',
  },
  programTitle: {
    color: '#fff',
    fontSize: 34,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 16,
  },
  programDays: {
    color: '#3f4146',
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 20,
  },
  programFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  manageText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '900',
  },
  starIcon: {
    color: '#f4d03f',
    fontSize: 40,
    lineHeight: 40,
  },
  programExpandedCard: {
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 28,
    padding: 20,
    backgroundColor: '#080808',
  },
  programExpandedCardFeatured: {
    borderColor: '#00d084',
  },
  expandedTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 10,
  },
  programExpandedTitle: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '900',
    flex: 1,
    textAlign: 'center',
    marginLeft: 20,
  },
  expandedStar: {
    color: '#f4d03f',
    fontSize: 34,
    lineHeight: 34,
  },
  programExpandedMeta: {
    color: '#9ca3af',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  programScheduleWrap: {
    marginTop: 14,
    marginBottom: 18,
    gap: 10,
  },
  scheduleRow: {
    borderWidth: 1,
    borderColor: '#232323',
    backgroundColor: '#0f0f0f',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  scheduleDay: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 4,
  },
  scheduleWorkout: {
    color: '#9ca3af',
    fontSize: 14,
    fontWeight: '700',
  },
  workoutsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 16,
  },
  workoutGridCard: {
    width: '48%',
    minHeight: 240,
    borderRadius: 26,
    borderWidth: 2,
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 14,
    backgroundColor: '#000',
  },
  workoutGridTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
    minHeight: 42,
  },
  workoutImagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workoutImageEmoji: {
    fontSize: 62,
  },
  workoutGridBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  workoutMinutes: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '900',
  },
  gridStar: {
    color: '#f4d03f',
    fontSize: 24,
  },
  workoutExpandedCardSingle: {
    borderWidth: 2,
    borderRadius: 30,
    padding: 20,
    backgroundColor: '#000',
  },
  workoutExpandedTitleSingle: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '900',
    flex: 1,
    textAlign: 'center',
    marginLeft: 20,
  },
  workoutExpandedImage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
  },
  workoutExpandedEmoji: {
    fontSize: 92,
  },
  workoutExpandedMinutes: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 8,
  },
  expandedDifficulty: {
    color: '#9ca3af',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  colorRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 14,
    marginBottom: 10,
  },
  colorDotLarge: {
    width: 26,
    height: 26,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorDotSelected: {
    borderColor: '#fff',
  },
  infoText: {
    color: '#9ca3af',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 10,
  },
  plusInlineWrap: {
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  plusInline: {
    color: '#fff',
    fontSize: 30,
    fontWeight: '800',
  },
  itemsList: {
    gap: 8,
    marginBottom: 14,
  },
  itemRow: {
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 18,
    minHeight: 58,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
    flex: 1,
    marginRight: 12,
  },
  itemTitleRest: {
    color: '#3f4146',
  },
  itemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  itemDots: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
  },
  itemDrag: {
    color: '#7a7a7a',
    fontSize: 28,
    fontWeight: '900',
  },
  editorCard: {
    marginTop: 6,
    marginBottom: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#262626',
    backgroundColor: '#0a0a0a',
    padding: 16,
  },
  editorTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 12,
  },
  editorInput: {
    height: 50,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    borderRadius: 14,
    paddingHorizontal: 14,
    color: '#fff',
    fontSize: 15,
    marginBottom: 10,
    backgroundColor: '#050505',
  },
  editorRow: {
    flexDirection: 'row',
    gap: 10,
  },
  editorHalf: {
    flex: 1,
  },
  editorNotes: {
    height: 88,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  editorActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  editorSaveButton: {
    flex: 1,
    backgroundColor: '#1452b8',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  editorSaveText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '900',
  },
  editorCancelButton: {
    flex: 1,
    backgroundColor: '#171717',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  editorCancelText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '900',
  },
  emptyItemsBox: {
    borderWidth: 2,
    borderColor: '#1f1f1f',
    borderRadius: 18,
    padding: 14,
  },
  emptyItemsText: {
    color: '#6b7280',
    fontSize: 15,
    fontWeight: '700',
  },
  difficultyDotsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  difficultyDot: {
    width: 22,
    height: 22,
    borderRadius: 999,
  },
  dotGreen: {
    backgroundColor: '#00d084',
  },
  dotYellow: {
    backgroundColor: '#f4d03f',
  },
  dotRed: {
    backgroundColor: '#ff3b3b',
  },
  dotActive: {
    opacity: 1,
  },
  dotInactive: {
    opacity: 0.35,
  },
  bottomUtilityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  utilityIconDisabled: {
    color: '#5a5a5a',
    fontSize: 24,
    fontWeight: '900',
    opacity: 0.55,
  },
  expandedActionsColumn: {
    gap: 12,
  },
  secondaryActionButton: {
    backgroundColor: '#1452b8',
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
  },
  secondaryActionText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
  },
  launchButton: {
    borderRadius: 24,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: '#27b5e7',
  },
  launchButtonText: {
    color: '#fff',
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 1,
  },
  closeButton: {
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
    backgroundColor: '#171717',
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '900',
  },
  historyWrap: {
    marginTop: 4,
  },
  historyStatsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 22,
  },
  historyStatCard: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    borderWidth: 1,
    borderColor: '#1a1a1a',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  historyStatLabel: {
    color: '#444',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 6,
  },
  historyStatValue: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '900',
  },
  historyStatSub: {
    color: '#00ff88',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 4,
  },
  monthBlock: {
    marginBottom: 24,
  },
  monthTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 10,
    letterSpacing: 1,
  },
  weekHeaderRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekHeaderText: {
    width: '14.28%',
    textAlign: 'center',
    color: '#333',
    fontSize: 12,
    fontWeight: '800',
    paddingBottom: 6,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
  },
  dayCell: {
    width: '14%',
    aspectRatio: 1,
    backgroundColor: '#0a0a0a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  todayCellBorder: {
    borderColor: '#00ff88',
    borderWidth: 2,
    backgroundColor: '#001a0d',
  },
  dayCellFuture: {
    opacity: 0.25,
  },
  dayNumber: {
    color: '#444',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  dayNumberFuture: {
    color: '#2a2a2a',
  },
  todayLabel: {
    color: '#00ff88',
    fontSize: 7,
    fontWeight: '900',
    marginTop: 1,
    letterSpacing: 0.5,
  },
  sessionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 3,
  },
  historyLegend: {
    flexDirection: 'row',
    gap: 18,
    marginBottom: 20,
    marginTop: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    color: '#444',
    fontSize: 12,
    fontWeight: '700',
  },
  recentSessionsCard: {
    backgroundColor: '#0a0a0a',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    padding: 16,
    marginBottom: 10,
  },
  recentSessionsTitle: {
    color: '#333',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 12,
  },
  recentSessionsEmpty: {
    color: '#444',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 22,
    textAlign: 'center',
    paddingVertical: 16,
  },
  recentSessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  recentSessionRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#141414',
  },
  recentSessionName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 3,
  },
  recentSessionMeta: {
    color: '#444',
    fontSize: 11,
    fontWeight: '700',
  },
  recentSessionBadge: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  recentSessionBadgeText: {
    fontSize: 10,
    fontWeight: '900',
  },
  bottomSpace: {
    height: 26,
  },
});