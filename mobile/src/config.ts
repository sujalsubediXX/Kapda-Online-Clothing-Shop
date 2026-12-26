// Set EXPO_PUBLIC_API_URL in .env (see .env.example). Must be reachable from the phone.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:4000").replace(/\/$/, "");
export const APP_SCHEME = "kapada";
