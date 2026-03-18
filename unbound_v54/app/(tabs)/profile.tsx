import { signOut } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { auth } from '../../src/lib/firebase';
import { getUserProfile } from '../../src/services/userService';

export default function ProfileScreen() {
  const [username, setUsername] = useState('Utente');
  const [email, setEmail] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      if (!auth.currentUser) return;

      const profile = await getUserProfile(auth.currentUser.uid);

      if (profile) {
        setUsername(profile.username);
        setEmail(profile.email);
      }
    };

    loadProfile();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch {
      Alert.alert('Errore', 'Logout non riuscito');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>PROFILO</Text>
      <Text style={styles.username}>{username}</Text>
      <Text style={styles.email}>{email}</Text>

      <Pressable style={styles.button} onPress={handleLogout}>
        <Text style={styles.buttonText}>ESCI</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  title: {
    color: '#fff',
    fontSize: 34,
    fontWeight: '800',
    marginBottom: 20,
  },
  username: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  email: {
    color: '#777',
    fontSize: 16,
    marginBottom: 30,
  },
  button: {
    backgroundColor: '#ff3b30',
    paddingHorizontal: 30,
    paddingVertical: 16,
    borderRadius: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
});