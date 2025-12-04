// src/constants/index.ts

export const STORAGE_KEYS = {
  CHAT_HISTORY: "chat_history_v1",
  USER_PROFILE: "user_profile_v1",
};

export const FIRESTORE = {
  CHATS_COLLECTION: "chats",
  USERS_COLLECTION: "users",
};

/**
 * CONFIGURATION FLAGS
 * * SYNC_TO_FIRESTORE: TRUE (Agar chat bisa dilihat lawan bicara)
 * * UPLOAD_IMAGES_TO_FIREBASE: FALSE
 */
export const SYNC_TO_FIRESTORE = true;
export const UPLOAD_IMAGES_TO_FIREBASE = false;
