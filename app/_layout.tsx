// app/_layout.tsx
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ThemeProvider,
  DarkTheme,
  DefaultTheme,
} from "@react-navigation/native";
import { useColorScheme } from "@/hooks/use-color-scheme";

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="register" />
        {/* Halaman daftar kontak */}
        <Stack.Screen name="user-list" options={{ title: "Kontak" }} />
        {/* Halaman chat room */}
        <Stack.Screen name="chat" />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
