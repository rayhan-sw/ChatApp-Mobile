// app/register.tsx
import React, { useState } from "react";
import {
  View,
  TextInput,
  Text,
  Alert,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { auth, db } from "../src/firebase";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";

export default function RegisterScreen() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!username.trim() || !displayName.trim() || !email.trim() || !password) {
      Alert.alert("Error", "Semua field wajib diisi");
      return;
    }

    const uname = username.trim().toLowerCase();
    setLoading(true);

    try {
      // Cek apakah username sudah ada
      const usernameDocRef = doc(db, "usernames", uname);
      const snap = await getDoc(usernameDocRef);
      if (snap.exists()) {
        Alert.alert("Error", "Username sudah dipakai. Pilih username lain.");
        setLoading(false);
        return;
      }

      // Buat user di Authentication
      const cred = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      // Update nama profil
      await updateProfile(cred.user, { displayName: displayName.trim() });

      const userData = {
        uid: cred.user.uid,
        username: uname,
        displayName: displayName.trim(),
        email: email.trim(),
        photoURL: null,
        createdAt: new Date().toISOString(),
      };

      // Simpan mapping username (untuk login)
      await setDoc(usernameDocRef, {
        uid: cred.user.uid,
        email: email.trim(),
        createdAt: new Date().toISOString(),
      });

      // Simpan ke koleksi 'users' agar muncul di daftar kontak orang lain
      await setDoc(doc(db, "users", cred.user.uid), userData);

      Alert.alert("Sukses", "Akun berhasil dibuat!");
      router.replace("/user-list" as any);
    } catch (err: any) {
      console.error("register error", err);
      if (err?.code === "auth/email-already-in-use") {
        Alert.alert("Registrasi gagal", "Email sudah terdaftar");
      } else {
        Alert.alert("Registrasi gagal", err.message || String(err));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Daftar Akun</Text>

        <TextInput
          placeholder="Username (unik)"
          placeholderTextColor="#8E8E93"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          style={styles.input}
        />

        <TextInput
          placeholder="Nama Panggilan"
          placeholderTextColor="#8E8E93"
          value={displayName}
          onChangeText={setDisplayName}
          style={styles.input}
        />

        <TextInput
          placeholder="Email"
          placeholderTextColor="#8E8E93"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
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
          onPress={handleRegister}
          style={[styles.primaryBtn, loading && styles.primaryBtnDisabled]}
          disabled={loading}
        >
          <Text style={styles.primaryBtnText}>
            {loading ? "Memproses..." : "Daftar"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.back()} style={styles.link}>
          <Text style={styles.linkText}>Sudah punya akun? Masuk</Text>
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
    marginBottom: 24,
    color: "#FFFFFF",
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
