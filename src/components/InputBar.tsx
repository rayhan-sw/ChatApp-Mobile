// src/components/InputBar.tsx
import React from "react";
import {
  View,
  TextInput,
  Button,
  StyleSheet,
  TouchableOpacity,
  Text,
} from "react-native";

type Props = {
  value: string;
  onChangeText: (t: string) => void;
  onSend: () => void;
  onPickImage: () => void;
  placeholder?: string;
};

export default function InputBar({
  value,
  onChangeText,
  onSend,
  onPickImage,
  placeholder = "Ketik pesan",
}: Props) {
  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onPickImage} style={styles.picBtn}>
        <Text style={{ fontSize: 22 }}>📷</Text>
      </TouchableOpacity>
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        value={value}
        onChangeText={onChangeText}
      />
      <Button title="Kirim" onPress={onSend} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    padding: 8,
    alignItems: "center",
    borderTopWidth: 1,
    borderColor: "#eee",
  },
  picBtn: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    borderColor: "#ddd",
  },
});
