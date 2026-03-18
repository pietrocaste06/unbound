import { Link, router } from 'expo-router';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { auth } from '../../src/lib/firebase';
import { createUserProfile } from '../../src/services/userService';

export default function RegisterScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!username.trim() || !email.trim() || !password.trim()) {
      Alert.alert('Errore', 'Compila tutti i campi');
      return;
    }

    if (username.trim().length < 3) {
      Alert.alert('Errore', 'Il nome utente deve avere almeno 3 caratteri');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Errore', 'La password deve avere almeno 6 caratteri');
      return;
    }

    try {
      setLoading(true);

      const cred = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      await createUserProfile({
        uid: cred.user.uid,
        username: username.trim(),
        email: email.trim(),
      });

      Alert.alert('Perfetto', 'Account creato con successo');
      router.replace('/(tabs)');
    } catch (error: any) {
      Alert.alert(
        'Errore registrazione',
        error?.message || 'Qualcosa è andato storto'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Pressable onPress={() => router.back()}>
        <Text style={styles.back}>Indietro</Text>
      </Pressable>

      <Text style={styles.title}>BENVENUTO IN</Text>
      <Text style={styles.title}>UNBOUND</Text>

      <View style={styles.avatarCircle}>
        <Text style={styles.avatarText}>Carica immagine</Text>
      </View>

      <TextInput
        placeholder="Nome utente"
        placeholderTextColor="#555"
        value={username}
        onChangeText={setUsername}
        style={styles.input}
      />

      <TextInput
        placeholder="Indirizzo mail"
        placeholderTextColor="#555"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        style={styles.input}
      />

      <TextInput
        placeholder="Password"
        placeholderTextColor="#555"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={styles.input}
      />

      <Pressable
        style={[styles.button, loading && { opacity: 0.7 }]}
        onPress={handleRegister}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>CREA</Text>
        )}
      </Pressable>

      <Link href="/(auth)/login" style={styles.link}>
        Hai già un account? Accedi
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    paddingHorizontal: 28,
    paddingTop: 60,
  },
  back: {
    color: '#444',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 24,
  },
  title: {
    color: '#fff',
    fontSize: 52,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 58,
  },
  avatarCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 2,
    borderColor: '#444',
    alignSelf: 'center',
    marginTop: 38,
    marginBottom: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#444',
    fontSize: 16,
    fontWeight: '600',
  },
  input: {
    borderBottomWidth: 2,
    borderBottomColor: '#fff',
    color: '#fff',
    fontSize: 20,
    paddingVertical: 16,
    marginBottom: 34,
  },
  button: {
    backgroundColor: '#09c95f',
    paddingVertical: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: 1,
  },
  link: {
    color: '#09c95f',
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
  },
});