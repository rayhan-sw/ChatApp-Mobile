// src/hooks/use-color-scheme.ts
import { useColorScheme as rnUseColorScheme } from "react-native";

export const useColorScheme = () => {
  const scheme = rnUseColorScheme();
  return scheme === "dark" ? "dark" : "light";
};

export default useColorScheme;
