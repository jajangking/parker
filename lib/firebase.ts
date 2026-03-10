import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCRv-GWw6lpBbmF8ay4sEQY-2OusgpyhMM",
  authDomain: "dimonitor-1c806.firebaseapp.com",
  projectId: "dimonitor-1c806",
  storageBucket: "dimonitor-1c806.firebasestorage.app",
  messagingSenderId: "1070689820014",
  appId: "1:1070689820014:web:392c2d1c8d6fde9db3357f",
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db };
