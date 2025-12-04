// src/components/MessageBubble.tsx
import React from "react";
import { View, Text, Image, StyleSheet } from "react-native";

type Props = {
  user: string | undefined | null;
  currentUserId?: string | null;
  text?: string;
  imageUrl?: string;
  time?: string;
};

export default function MessageBubble({
  user,
  currentUserId,
  text,
  imageUrl,
}: Props) {
  const isMe = user === currentUserId;
  return (
    <View style={[styles.container, isMe ? styles.me : styles.other]}>
      <Text style={styles.name}>{user}</Text>
      {text ? <Text style={styles.text}>{text}</Text> : null}
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={styles.image} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 6,
    maxWidth: "80%",
    padding: 8,
    borderRadius: 10,
  },
  me: {
    alignSelf: "flex-end",
    backgroundColor: "#DCF8C6",
  },
  other: {
    alignSelf: "flex-start",
    backgroundColor: "#FFFFFF",
    borderWidth: 0.5,
    borderColor: "#DDD",
  },
  name: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
  },
  text: {
    fontSize: 16,
  },
  image: {
    width: 200,
    height: 200,
    borderRadius: 8,
    marginTop: 6,
  },
});
