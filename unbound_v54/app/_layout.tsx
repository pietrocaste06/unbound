import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import 'react-native-reanimated';
import { AuthProvider } from '../src/providers/AuthProvider';

export default function RootLayout() {
  return (
    <AuthProvider>
      <ThemeProvider value={DarkTheme}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="create-workout" />
          <Stack.Screen name="create-program" />
          <Stack.Screen name="workout/[id]" />
          <Stack.Screen name="program/[id]" />
          <Stack.Screen name="start-workout/[id]" />
        </Stack>
      </ThemeProvider>
    </AuthProvider>
  );
}