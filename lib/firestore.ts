import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  query,
  orderBy,
  onSnapshot,
  where,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export interface Laporan {
  id?: string;
  timestamp: string;
  tanggal: string; // YYYY-MM-DD format
  parkirFee: number;
  totalCs: number;
  tip: number;
  kembalian: number;
  createdAt?: Timestamp;
}

const COLLECTION_NAME = "laporan";

function getTodayString(): string {
  const now = new Date();
  return now.toISOString().split("T")[0]; // YYYY-MM-DD
}

function getStartOfDay(dateStr: string): Timestamp {
  const date = new Date(dateStr);
  date.setHours(0, 0, 0, 0);
  return Timestamp.fromDate(date);
}

function getEndOfDay(dateStr: string): Timestamp {
  const date = new Date(dateStr);
  date.setHours(23, 59, 59, 999);
  return Timestamp.fromDate(date);
}

export async function saveLaporan(laporan: Omit<Laporan, "id" | "tanggal" | "createdAt">) {
  try {
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      ...laporan,
      tanggal: getTodayString(),
      createdAt: Timestamp.now(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Error saving laporan:", error);
    throw error;
  }
}

export async function updateLaporan(id: string, data: Partial<Laporan>) {
  try {
    const docRef = doc(db, COLLECTION_NAME, id);
    await updateDoc(docRef, data);
  } catch (error) {
    console.error("Error updating laporan:", error);
    throw error;
  }
}

export async function deleteLaporan(id: string) {
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, id));
  } catch (error) {
    console.error("Error deleting laporan:", error);
    throw error;
  }
}

export function subscribeLaporan(callback: (laporan: Laporan[]) => void) {
  const q = query(collection(db, COLLECTION_NAME), orderBy("createdAt", "desc"));
  
  const unsubscribe = onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Laporan[];
    callback(data);
  });

  return unsubscribe;
}

export function subscribeLaporanPerHari(
  tanggal: string,
  callback: (laporan: Laporan[]) => void
) {
  const start = getStartOfDay(tanggal);
  const end = getEndOfDay(tanggal);
  
  const q = query(
    collection(db, COLLECTION_NAME),
    where("tanggal", "==", tanggal),
    orderBy("createdAt", "desc")
  );
  
  const unsubscribe = onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Laporan[];
    callback(data);
  });

  return unsubscribe;
}

export function subscribeAllTanggal(callback: (tanggal: string[]) => void) {
  const q = query(collection(db, COLLECTION_NAME), orderBy("tanggal", "desc"));
  
  const unsubscribe = onSnapshot(q, (snapshot) => {
    const tanggalSet = new Set<string>();
    snapshot.docs.forEach((doc) => {
      const data = doc.data();
      if (data.tanggal) {
        tanggalSet.add(data.tanggal);
      }
    });
    callback(Array.from(tanggalSet));
  });

  return unsubscribe;
}

export { getTodayString };
