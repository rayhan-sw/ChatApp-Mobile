// app/index.tsx
import React, { useState, useEffect } from "react";
import {
  View,
  TextInput,
  Text,
  Alert,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { signInWithEmailAndPassword, onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../src/firebase";
import { useRouter } from "expo-router";
import { doc, getDoc } from "firebase/firestore";

export default function LoginScreen() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Auto-login: Check if user is already authenticated
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        router.replace("/user-list" as any);
      } else {
        // No user, show login screen
        setCheckingAuth(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert("Error", "Isi username & password");
      return;
    }
    setLoading(true);
    try {
      const uname = username.trim().toLowerCase();
      const docRef = doc(db, "usernames", uname);
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        Alert.alert("Login gagal", "Username tidak ditemukan");
        setLoading(false);
        return;
      }
      const data = snap.data() as { email?: string; uid?: string };
      if (!data?.email) {
        Alert.alert("Login gagal", "Mapping username tidak valid");
        setLoading(false);
        return;
      }
      await signInWithEmailAndPassword(auth, data.email, password);
      // Login berhasil, arahkan ke daftar user
      router.replace("/user-list" as any);
    } catch (err: any) {
      Alert.alert("Login gagal", err.message || "Username atau password salah");
    } finally {
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.card}>
          <ActivityIndicator size="large" color="#0A84FF" />
          <Text style={styles.subtitle}>Memeriksa autentikasi...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Masuk</Text>
        <Text style={styles.subtitle}>Chat67</Text>

        <TextInput
          placeholder="Username"
          placeholderTextColor="#8E8E93"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          style={styles.input}
        />

        <TextInput
          placeholder="Kata sandi"
          placeholderTextColor="#8E8E93"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          style={styles.input}
        />

        <TouchableOpacity
          style={[styles.primaryBtn, loading && styles.primaryBtnDisabled]}
          onPress={handleLogin}
          disabled={loading}
        >
          <Text style={styles.primaryBtnText}>
            {loading ? "Memproses..." : "Masuk"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/register")}
          style={styles.link}
        >
          <Text style={styles.linkText}>Belum punya akun? Daftar</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    width: "90%",
    padding: 24,
    borderRadius: 16,
    backgroundColor: "#1C1C1E",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 5,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 8,
    color: "#FFFFFF",
  },
  subtitle: {
    color: "#8E8E93",
    marginBottom: 24,
    fontSize: 14,
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#2C2C2E",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#38383A",
    color: "#FFFFFF",
    fontSize: 16,
  },
  primaryBtn: {
    backgroundColor: "#0A84FF",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
    shadowColor: "#0A84FF",
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 3,
  },
  primaryBtnDisabled: {
    opacity: 0.6,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
  link: {
    marginTop: 16,
    alignItems: "center",
  },
  linkText: {
    color: "#0A84FF",
    fontSize: 14,
  },
});
