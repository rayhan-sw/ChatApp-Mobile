// app/user-list.tsx
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { auth, db } from "../src/firebase";
import {
  collection,
  getDocs,
  query,
  where,
  onSnapshot,
} from "firebase/firestore";
import { signOut } from "firebase/auth";
import { Ionicons } from "@expo/vector-icons";

type UserData = {
  uid: string;
  displayName: string;
  email: string;
  username?: string;
};

// --- Sub Component: User List Item dengan Indikator Unread ---
const UserListItem = ({
  item,
  currentUser,
  onPress,
}: {
  item: UserData;
  currentUser: any;
  onPress: () => void;
}) => {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!currentUser) return;

    // Logic ID Chat yang sama dengan di chat.tsx
    const getChatId = (uid1: string, uid2: string) =>
      [uid1, uid2].sort().join("_");
    const chatId = getChatId(currentUser.uid, item.uid);

    // Query pesan yang dikirim OLEH teman ini DAN belum dibaca (read == false)
    const q = query(
      collection(db, "chats", chatId, "messages"),
      where("senderUid", "==", item.uid),
      where("read", "==", false)
    );

    // Realtime listener
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setUnreadCount(snapshot.size); // Jumlah dokumen = jumlah pesan belum dibaca
    });

    return () => unsubscribe();
  }, [item, currentUser]);

  return (
    <TouchableOpacity style={styles.userItem} onPress={onPress}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {(item.displayName || item.username || "?").charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.userInfo}>
        <Text style={styles.userName}>
          {item.displayName || item.username || "Tanpa Nama"}
        </Text>
        <Text style={styles.userEmail} numberOfLines={1}>
          {item.email}
        </Text>
      </View>

      {/* Indikator Pesan Baru */}
      <View style={styles.rightSection}>
        {unreadCount > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadText}>
              {unreadCount > 99 ? "99+" : unreadCount}
            </Text>
          </View>
        )}
        <Ionicons
          name="chevron-forward"
          size={20}
          color="#555"
          style={{ marginLeft: 8 }}
        />
      </View>
    </TouchableOpacity>
  );
};

export default function UserListScreen() {
  const router = useRouter();
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const currentUser = auth.currentUser;

  useEffect(() => {
    if (!currentUser) {
      router.replace("/");
      return;
    }
    fetchUsers();
  }, [currentUser]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const usersRef = collection(db, "users");
      const snapshot = await getDocs(usersRef);

      const usersList: UserData[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data() as UserData;
        if (data.uid !== currentUser?.uid) {
          usersList.push(data);
        }
      });

      setUsers(usersList);
    } catch (e: any) {
      console.error("Error fetching users:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/");
    } catch (e) {
      console.warn("logout error", e);
    }
  };

  const openChat = (otherUser: UserData) => {
    router.push({
      pathname: "/chat",
      params: {
        otherUid: otherUser.uid,
        otherName: otherUser.displayName || otherUser.username || "User",
      },
    } as any);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Pilih Kontak</Text>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={24} color="#0A84FF" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#0A84FF"
          style={{ marginTop: 20 }}
        />
      ) : (
        <FlatList
          data={users}
          keyExtractor={(item) => item.uid}
          renderItem={({ item }) => (
            <UserListItem
              item={item}
              currentUser={currentUser}
              onPress={() => openChat(item)}
            />
          )}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Belum ada pengguna lain.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  header: {
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#1C1C1E",
    backgroundColor: "#1C1C1E",
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  logoutBtn: {
    padding: 8,
  },
  listContent: {
    padding: 16,
  },
  userItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1C1C1E",
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#2C2C2E",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  avatarText: {
    color: "#0A84FF",
    fontSize: 18,
    fontWeight: "700",
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 13,
    color: "#8E8E93",
  },
  rightSection: {
    flexDirection: "row",
    alignItems: "center",
  },
  unreadBadge: {
    backgroundColor: "#0A84FF",
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  unreadText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  emptyContainer: {
    padding: 20,
    alignItems: "center",
  },
  emptyText: {
    color: "#8E8E93",
    fontSize: 16,
  },
});
