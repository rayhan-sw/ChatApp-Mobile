// app/chat.tsx
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  Image,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator,
  Modal,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
// Memastikan import path ini valid
import { auth, db, storage } from "../src/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import {
  collection,
  addDoc,
  serverTimestamp,
  onSnapshot,
  orderBy,
  query,
  DocumentData,
  writeBatch,
  doc,
} from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { Ionicons } from "@expo/vector-icons";
// Memastikan import path ini valid
import { UPLOAD_IMAGES_TO_FIREBASE, SYNC_TO_FIRESTORE } from "../src/constants";

type Msg = {
  id: string;
  text?: string;
  imageUrl?: string;
  user?: string; // Display Name
  senderUid?: string; // ID Pengirim
  read?: boolean;
  createdAt?: string | { seconds?: number } | any;
};

export default function ChatScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const otherUid = params.otherUid as string;
  const otherName = params.otherName as string;

  const [user, setUser] = useState<User | null>(null);
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const inputRef = useRef<TextInput | null>(null);
  const listRef = useRef<FlatList<any> | null>(null);

  // Preview modals
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [fullImageUri, setFullImageUri] = useState<string | null>(null);
  const [fullImageVisible, setFullImageVisible] = useState(false);

  // Generate Chat ID unik untuk dua user (urutan alfabetik UID)
  const getChatId = (uid1: string, uid2: string) => {
    return [uid1, uid2].sort().join("_");
  };

  const getMessagesRef = (currentUid: string) => {
    if (!otherUid) return null;
    const chatId = getChatId(currentUid, otherUid);
    return collection(db, "chats", chatId, "messages");
  };

  // Cek parameter user tujuan
  useEffect(() => {
    if (!otherUid) {
      // Tunggu sebentar sebelum redirect
      return;
    }

    const unsub = onAuthStateChanged(auth, (u) => {
      if (!u) router.replace("/");
      setUser(u);
    });
    return () => unsub();
  }, [otherUid]);

  // Fungsi untuk menandai pesan sebagai sudah dibaca (read: true)
  const markAsRead = async (unreadMsgs: Msg[], currentUid: string) => {
    if (unreadMsgs.length === 0) return;

    const chatId = getChatId(currentUid, otherUid);
    const batch = writeBatch(db);
    let hasUpdates = false;

    unreadMsgs.forEach((msg) => {
      // Hanya update pesan yang bukan lokal (sudah ada di server)
      if (!msg.id.startsWith("local") && !msg.id.startsWith("img-")) {
        const msgRef = doc(db, "chats", chatId, "messages", msg.id);
        batch.update(msgRef, { read: true });
        hasUpdates = true;
      }
    });

    if (hasUpdates) {
      try {
        await batch.commit();
        console.log("Pesan ditandai sebagai dibaca");
      } catch (e) {
        console.error("Gagal update status read", e);
      }
    }
  };

  // Load Local Cache & Realtime Sync
  useEffect(() => {
    if (!user || !otherUid) return;

    const chatId = getChatId(user.uid, otherUid);
    const key = `chat_history_${chatId}`;
    const messagesCollection = getMessagesRef(user.uid);

    // Load Cache First
    const loadCache = async () => {
      try {
        const cached = await AsyncStorage.getItem(key);
        if (cached) {
          setMessages(JSON.parse(cached));
          setLoading(false);
        }
      } catch (e) {
        console.log(e);
      }
    };
    loadCache();

    // Sync Firestore
    if (messagesCollection && SYNC_TO_FIRESTORE) {
      const q = query(messagesCollection, orderBy("createdAt", "asc"));

      const unsubSnapshot = onSnapshot(q, (snap) => {
        const list: Msg[] = [];
        const unreadMessages: Msg[] = [];

        snap.forEach((d) => {
          const data = d.data() as DocumentData;
          const msgData = { id: d.id, ...data } as Msg;
          list.push(msgData);

          // Cek jika pesan ini dari ORANG LAIN dan BELUM DIBACA
          if (msgData.senderUid === otherUid && msgData.read === false) {
            unreadMessages.push(msgData);
          }
        });

        setMessages(list);
        AsyncStorage.setItem(key, JSON.stringify(list)).catch(() => {});
        setLoading(false);

        // Scroll ke bawah
        setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 200);

        // Tandai pesan sebagai dibaca
        if (unreadMessages.length > 0) {
          markAsRead(unreadMessages, user.uid);
        }
      });
      return () => unsubSnapshot();
    }
  }, [user, otherUid]);

  const pushMessage = async (msg: Msg) => {
    if (!user || !otherUid) return;

    // Optimistic Update
    setMessages((prev) => [...prev, msg]);

    // Send to Firestore
    if (SYNC_TO_FIRESTORE) {
      try {
        const messagesCollection = getMessagesRef(user.uid);
        if (messagesCollection) {
          const { id, ...payload } = msg;
          await addDoc(messagesCollection, {
            ...payload,
            read: false,
            createdAt: serverTimestamp(),
          });
        }
      } catch (e) {
        console.warn("Gagal kirim ke server", e);
      }
    }
  };

  const sendText = async () => {
    if (!text.trim() || !user) return;

    const now = new Date().toISOString();
    const payload: Msg = {
      id: `local-${Date.now()}`,
      text: text.trim(),
      user: user.displayName || user.email || "User",
      senderUid: user.uid,
      read: false,
      createdAt: now,
    };

    const tempText = text;
    setText("");
    await pushMessage(payload);
  };

  const pickImageForPreview = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Izin Ditolak", "Butuh akses galeri.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
      });
      if (!result.canceled && result.assets[0].uri) {
        setPreviewUri(result.assets[0].uri);
        setPreviewVisible(true);
      }
    } catch (e) {
      console.warn("Picker error", e);
    }
  };

  const uploadPreviewedImage = async () => {
    if (!previewUri || !user) return;
    setUploading(true);

    try {
      let finalUrl = previewUri;

      if (UPLOAD_IMAGES_TO_FIREBASE) {
        const resp = await fetch(previewUri);
        const blob = await resp.blob();
        const chatId = getChatId(user.uid, otherUid);
        const fileRef = ref(storage, `chat_images/${chatId}/${Date.now()}.jpg`);
        await uploadBytes(fileRef, blob);
        finalUrl = await getDownloadURL(fileRef);
      }

      const msg: Msg = {
        id: `img-${Date.now()}`,
        imageUrl: finalUrl,
        user: user.displayName || "User",
        senderUid: user.uid,
        read: false,
        createdAt: new Date().toISOString(),
      };

      await pushMessage(msg);
      setPreviewVisible(false);
      setPreviewUri(null);
    } catch (e: any) {
      Alert.alert("Error Upload", e.message || "Gagal upload gambar");
    } finally {
      setUploading(false);
    }
  };

  const renderItem = ({ item }: { item: Msg }) => {
    const isMe = item.senderUid === user?.uid;

    return (
      <View
        style={[styles.msgRow, isMe ? styles.msgRowRight : styles.msgRowLeft]}
      >
        {!isMe && (
          <View style={styles.avatarTiny}>
            <Text style={styles.avatarTinyText}>
              {(otherName || "?").charAt(0).toUpperCase()}
            </Text>
          </View>
        )}

        <View
          style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}
        >
          {item.imageUrl ? (
            <TouchableOpacity
              onPress={() => {
                setFullImageUri(item.imageUrl || "");
                setFullImageVisible(true);
              }}
            >
              <Image source={{ uri: item.imageUrl }} style={styles.msgImage} />
            </TouchableOpacity>
          ) : (
            <Text
              style={[
                styles.msgText,
                isMe ? styles.msgTextMe : styles.msgTextOther,
              ]}
            >
              {item.text}
            </Text>
          )}
          <View style={styles.metaRow}>
            <Text style={styles.timeText}>
              {item.createdAt && typeof item.createdAt === "string"
                ? new Date(item.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "..."}
            </Text>
            {/* Indikator Centang untuk Pengirim */}
            {isMe && (
              <Ionicons
                name={item.read ? "checkmark-done" : "checkmark"}
                size={16}
                color={item.read ? "#4CD964" : "rgba(255,255,255,0.7)"}
                style={{ marginLeft: 4 }}
              />
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>{otherName || "Chat"}</Text>
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        renderItem={renderItem}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: 16 }}
        onContentSizeChange={() => listRef.current?.scrollToEnd()}
      />

      {/* Input Bar */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.inputBar}>
          <TouchableOpacity
            onPress={pickImageForPreview}
            style={styles.iconBtn}
          >
            <Ionicons name="camera-outline" size={24} color="#FFF" />
          </TouchableOpacity>
          <TextInput
            value={text}
            onChangeText={setText}
            style={styles.input}
            placeholder="Ketik pesan..."
            placeholderTextColor="#888"
          />
          <TouchableOpacity onPress={sendText} style={styles.sendBtn}>
            <Ionicons name="send" size={20} color="#FFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Preview Modal */}
      <Modal visible={previewVisible} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Kirim Gambar?</Text>
            {previewUri && (
              <Image source={{ uri: previewUri }} style={styles.previewImg} />
            )}
            <View style={styles.modalBtns}>
              <TouchableOpacity
                onPress={() => setPreviewVisible(false)}
                style={styles.btnCancel}
              >
                <Text style={{ color: "#FFF" }}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={uploadPreviewedImage}
                style={styles.btnOk}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={{ color: "#FFF" }}>Kirim</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Full Image Modal */}
      <Modal
        visible={fullImageVisible}
        transparent
        onRequestClose={() => setFullImageVisible(false)}
      >
        <TouchableOpacity
          style={styles.fullImgBg}
          activeOpacity={1}
          onPress={() => setFullImageVisible(false)}
        >
          {fullImageUri && (
            <Image
              source={{ uri: fullImageUri }}
              style={styles.fullImg}
              resizeMode="contain"
            />
          )}
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#1C1C1E",
    borderBottomWidth: 1,
    borderColor: "#333",
  },
  backBtn: { marginRight: 16 },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#FFF" },

  msgRow: { flexDirection: "row", marginBottom: 12, alignItems: "flex-end" },
  msgRowRight: { justifyContent: "flex-end" },
  msgRowLeft: { justifyContent: "flex-start" },

  avatarTiny: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#555",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
    marginBottom: 4,
  },
  avatarTinyText: { color: "#FFF", fontWeight: "bold", fontSize: 12 },

  bubble: { maxWidth: "75%", padding: 12, borderRadius: 16 },
  bubbleMe: { backgroundColor: "#0A84FF", borderBottomRightRadius: 2 },
  bubbleOther: { backgroundColor: "#2C2C2E", borderBottomLeftRadius: 2 },

  msgText: { fontSize: 16, lineHeight: 22 },
  msgTextMe: { color: "#FFF" },
  msgTextOther: { color: "#FFF" },
  msgImage: { width: 200, height: 150, borderRadius: 10 },

  metaRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginTop: 4,
  },
  timeText: { fontSize: 10, color: "rgba(255,255,255,0.5)" },

  inputBar: {
    flexDirection: "row",
    padding: 10,
    backgroundColor: "#1C1C1E",
    alignItems: "center",
    borderTopWidth: 1,
    borderColor: "#333",
  },
  iconBtn: { padding: 8 },
  input: {
    flex: 1,
    backgroundColor: "#2C2C2E",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    color: "#FFF",
    marginHorizontal: 8,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#0A84FF",
    alignItems: "center",
    justifyContent: "center",
  },

  modalBg: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#1C1C1E",
    padding: 20,
    borderRadius: 16,
    alignItems: "center",
  },
  modalTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 16,
  },
  previewImg: {
    width: 250,
    height: 250,
    borderRadius: 8,
    marginBottom: 20,
    backgroundColor: "#333",
  },
  modalBtns: {
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-between",
  },
  btnCancel: {
    flex: 1,
    alignItems: "center",
    padding: 12,
    backgroundColor: "#333",
    borderRadius: 8,
    marginRight: 8,
  },
  btnOk: {
    flex: 1,
    alignItems: "center",
    padding: 12,
    backgroundColor: "#0A84FF",
    borderRadius: 8,
    marginLeft: 8,
  },

  fullImgBg: { flex: 1, backgroundColor: "#000", justifyContent: "center" },
  fullImg: { width: "100%", height: "100%" },
});
