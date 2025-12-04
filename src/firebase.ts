// src/firebase.ts
import { initializeApp, getApps, getApp } from "firebase/app";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Konfigurasi Firebase
const firebaseConfig = {
  apiKey: "AIzaSyC_dAwN5-41ggd-pXwKCL5w1t1-KUIhZyU",
  authDomain: "chatapp-83aa7.firebaseapp.com",
  projectId: "chatapp-83aa7",
  storageBucket: "chatapp-83aa7.appspot.com",
  messagingSenderId: "365791217158",
  appId: "1:365791217158:web:61dbb04db8236c2b52e587",
};

// Initialize App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

let authInstance: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const authModule = require("firebase/auth");
  if (typeof authModule.getReactNativePersistence === "function") {
    const { initializeAuth, getReactNativePersistence } = authModule;
    authInstance = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } else if (typeof authModule.initializeAuth === "function") {
    const { initializeAuth } = authModule;
    authInstance = initializeAuth(app);
  } else {
    console.warn("firebase/auth not loaded correctly");
  }
} catch (err) {
  console.warn("Auth init error:", err);
}

export const auth = authInstance as any;
export const db = getFirestore(app);
export const storage = getStorage(app);

export default { auth, db, storage };
