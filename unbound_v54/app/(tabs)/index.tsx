import { router } from 'expo-router';
import { useMemo } from 'react';
import {
    Pressable,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

type Tip = {
  id: string;
  title: string;
  text: string;
};

const weeklyTips: Tip[] = [
  {
    id: '1',
    title: 'Idratazione',
    text: 'Ricordati di bere acqua durante la giornata. Anche una lieve disidratazione può ridurre energia e concentrazione.',
  },
  {
    id: '2',
    title: 'Salute',
    text: '10.000 passi al giorno sono un ottimo obiettivo generale per mantenerti attivo e migliorare il benessere.',
  },
  {
    id: '3',
    title: 'Recupero',
    text: 'Allenarsi forte è importante, ma dormire bene e recuperare lo è altrettanto.',
  },
  {
    id: '4',
    title: 'Costanza',
    text: 'Meglio 20 minuti fatti bene oggi, che rimandare tutto a domani.',
  },
];

const weekDays = [
  'Domenica',
  'Lunedì',
  'Martedì',
  'Mercoledì',
  'Giovedì',
  'Venerdì',
  'Sabato',
];

const mockSchedule: Record<number, string> = {
  1: 'Petto e Dorso',
  2: 'Pump Bicipiti',
  3: 'Spalle e Tricipiti',
  4: 'Gambe',
  5: 'Core & Mobilità',
  6: 'Full Body',
  0: 'Recupero Attivo',
};

export default function HomeScreen() {
  const todayIndex = new Date().getDay();

  const homeData = useMemo(() => {
    const todayName = weekDays[todayIndex];
    const workoutName = mockSchedule[todayIndex] || 'Workout del giorno';
    const weeklyStreak = 4;
    const level = 10;
    const totalWorkouts = 121;
    const nextBadgeName = 'Medaglia Costanza';
    const nextBadgeProgress = 8;
    const nextBadgeGoal = 10;
    const progressPercent = Math.round((nextBadgeProgress / nextBadgeGoal) * 100);

    const selectedTips = weeklyTips.slice(0, 3);

    return {
      todayName,
      workoutName,
      weeklyStreak,
      level,
      totalWorkouts,
      nextBadgeName,
      nextBadgeProgress,
      nextBadgeGoal,
      progressPercent,
      selectedTips,
    };
  }, [todayIndex]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.logo}>UNBOUND</Text>
        <Text style={styles.subtitle}>Ciao atleta, pronto a iniziare?</Text>

        <View style={styles.statsRow}>
          <View style={styles.smallCard}>
            <Text style={styles.smallCardLabel}>STREAK</Text>
            <Text style={styles.smallCardValue}>{homeData.weeklyStreak}/7</Text>
            <Text style={styles.smallCardHint}>settimana</Text>
          </View>

          <View style={styles.smallCard}>
            <Text style={styles.smallCardLabel}>LIVELLO</Text>
            <Text style={styles.smallCardValue}>{homeData.level}</Text>
            <Text style={styles.smallCardHint}>attuale</Text>
          </View>
        </View>

        <View style={styles.heroCard}>
          <Text style={styles.heroOverline}>OGGI • {homeData.todayName.toUpperCase()}</Text>
          <Text style={styles.heroTitle}>{homeData.workoutName}</Text>
          <Text style={styles.heroText}>
            Continua il tuo percorso. Ogni sessione completa ti avvicina ai tuoi obiettivi.
          </Text>

          <Pressable
            style={styles.startButton}
            onPress={() => router.push('/programs')}
          >
            <Text style={styles.startButtonText}>INIZIA</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Badge più vicina</Text>

          <View style={styles.badgeCard}>
            <View style={styles.badgeTopRow}>
              <Text style={styles.badgeName}>{homeData.nextBadgeName}</Text>
              <Text style={styles.badgeProgressText}>
                {homeData.nextBadgeProgress}/{homeData.nextBadgeGoal}
              </Text>
            </View>

            <Text style={styles.badgeDescription}>
              Ti mancano ancora pochi passi per sbloccare la prossima medaglia.
            </Text>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${homeData.progressPercent}%` },
                ]}
              />
            </View>

            <Text style={styles.progressPercent}>
              {homeData.progressPercent}% completato
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Consigli personalizzati</Text>

          {homeData.selectedTips.map((tip) => (
            <View key={tip.id} style={styles.tipCard}>
              <Text style={styles.tipTitle}>{tip.title}</Text>
              <Text style={styles.tipText}>{tip.text}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Panoramica rapida</Text>

          <View style={styles.overviewRow}>
            <Pressable
              style={styles.overviewCard}
              onPress={() => router.push('/challenges')}
            >
              <Text style={styles.overviewLabel}>Sfide attive</Text>
              <Text style={styles.overviewValue}>3</Text>
            </Pressable>

            <Pressable
              style={styles.overviewCard}
              onPress={() => router.push('/profile')}
            >
              <Text style={styles.overviewLabel}>Workout totali</Text>
              <Text style={styles.overviewValue}>{homeData.totalWorkouts}</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.bottomSpacing} />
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
    paddingTop: 12,
    paddingBottom: 32,
  },
  logo: {
    color: '#fff',
    fontSize: 42,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 1,
    marginTop: 8,
  },
  subtitle: {
    color: '#6b7280',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 18,
  },
  smallCard: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    borderWidth: 1,
    borderColor: '#1f1f1f',
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 16,
  },
  smallCardLabel: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 8,
  },
  smallCardValue: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '900',
  },
  smallCardHint: {
    color: '#22c55e',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 6,
  },
  heroCard: {
    backgroundColor: '#050505',
    borderWidth: 2,
    borderColor: '#22c55e',
    borderRadius: 28,
    padding: 22,
    marginBottom: 24,
  },
  heroOverline: {
    color: '#22c55e',
    fontSize: 12,
    fontWeight: '900',
    marginBottom: 12,
    letterSpacing: 1,
  },
  heroTitle: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '900',
    marginBottom: 10,
  },
  heroText: {
    color: '#9ca3af',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 20,
  },
  startButton: {
    backgroundColor: '#1452b8',
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: 'center',
  },
  startButtonText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '900',
    marginBottom: 14,
  },
  badgeCard: {
    backgroundColor: '#0a0a0a',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#1f1f1f',
    padding: 18,
  },
  badgeTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 8,
  },
  badgeName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    flex: 1,
  },
  badgeProgressText: {
    color: '#22c55e',
    fontSize: 15,
    fontWeight: '800',
  },
  badgeDescription: {
    color: '#9ca3af',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
  },
  progressTrack: {
    height: 12,
    backgroundColor: '#1f1f1f',
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#22c55e',
    borderRadius: 999,
  },
  progressPercent: {
    color: '#6b7280',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 10,
  },
  tipCard: {
    backgroundColor: '#0a0a0a',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1f1f1f',
    padding: 18,
    marginBottom: 12,
  },
  tipTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 8,
  },
  tipText: {
    color: '#9ca3af',
    fontSize: 14,
    lineHeight: 21,
  },
  overviewRow: {
    flexDirection: 'row',
    gap: 14,
  },
  overviewCard: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    borderWidth: 1,
    borderColor: '#1f1f1f',
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  overviewLabel: {
    color: '#6b7280',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
  },
  overviewValue: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '900',
  },
  bottomSpacing: {
    height: 20,
  },
});