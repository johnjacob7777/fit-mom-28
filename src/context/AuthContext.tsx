"use client";
// ---------------------------------------------------------
// AuthContext — keeps track of the logged-in user across
// all pages. Supports both real Firebase and instant Demo Mode.
// ---------------------------------------------------------
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { onAuthStateChanged, signOut as firebaseSignOut } from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { Exercise } from "@/lib/planGenerator";
import { IS_DEMO_ENABLED } from "@/lib/appConfig";

export interface MoodWinEntry {
  mood: string;
  note?: string;
}

export interface WeeklyBodyCheckIn {
  week: number;
  stiffness: number; // 1–5 (1 = Very Stiff, 5 = Loose / Pain-Free)
  energy: number;    // 1–5
  mood: number;      // 1–5
  updatedAt: string;
}

export interface UserData {
  email: string;
  displayName: string;
  quizCompleted: boolean;
  isPaid: boolean;
  subscriptionStatus?: "active" | "paused" | "cancelled";
  stripeSessionId?: string;
  stripeSubscriptionId?: string | null;
  quizAnswers?: Record<string, unknown>;
  plan?: Record<string, unknown>;
  progress?: {
    workoutsCompleted: Record<string, boolean>;
    waterIntake: Record<string, number>;
    waterGoal?: number;
    weightLog: Record<string, number>;
    moodWins?: Record<string, MoodWinEntry>;
    weeklyCheckIns?: Record<string, WeeklyBodyCheckIn>;
    dailyMode?: Record<
      string,
      "standard" | "gentle" | "posture" | "express" | "baby_awake" | "rescue"
    >;
    portionMultiplier?: 1 | 2 | 4;
    preferredWorkoutTime?: string;
    groceryChecked?: Record<string, boolean>;
    customGroceries?: string[];
    swappedExercises?: Record<string, Record<string, Exercise>>;
    swappedMeals?: Record<string, Record<string, string>>;
    completedMoves?: Record<string, Record<string, boolean>>;
    planDaysCompleted?: Record<string, boolean>;
  };
}

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}

interface AuthContextType {
  user: AppUser | null;
  userData: UserData | null;
  loading: boolean;
  isDemoMode: boolean;
  refreshUserData: () => Promise<void>;
  updateUserDocument: (updates: Record<string, unknown>) => Promise<void>;
  startDemoSession: (name?: string, email?: string, directToDashboard?: boolean) => void;
  logoutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userData: null,
  loading: true,
  isDemoMode: false,
  refreshUserData: async () => {},
  updateUserDocument: async () => {},
  startDemoSession: () => {},
  logoutUser: async () => {},
});

/** Applies dot-notation keys cleanly to a nested state object without mutating original refs */
function applyDotUpdates<T extends Record<string, any>>(base: T, updates: Record<string, unknown>): T {
  const updated = JSON.parse(JSON.stringify(base || {}));
  for (const [key, value] of Object.entries(updates)) {
    if (key.includes(".")) {
      const parts = key.split(".");
      let target: any = updated;
      for (let i = 0; i < parts.length - 1; i++) {
        if (!target[parts[i]] || typeof target[parts[i]] !== "object") {
          target[parts[i]] = {};
        }
        target = target[parts[i]];
      }
      target[parts[parts.length - 1]] = value;
    } else {
      updated[key] = value;
    }
  }
  return updated;
}

const CACHED_USER_KEY = "fitmom_cached_user";
const CACHED_DATA_KEY = "fitmom_cached_userdata";

function saveSessionCache(u: AppUser | null, d: UserData | null) {
  if (typeof window === "undefined") return;
  try {
    if (u && d) {
      localStorage.setItem(CACHED_USER_KEY, JSON.stringify(u));
      localStorage.setItem(CACHED_DATA_KEY, JSON.stringify(d));
    } else {
      localStorage.removeItem(CACHED_USER_KEY);
      localStorage.removeItem(CACHED_DATA_KEY);
    }
  } catch {
    // Ignore storage quota issues cleanly
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  // Hydrate cached user/data immediately on mount to prevent white skeleton flashes
  const loadCachedFromStorage = (): boolean => {
    if (typeof window === "undefined") return false;
    try {
      const cu = localStorage.getItem(CACHED_USER_KEY);
      const cd = localStorage.getItem(CACHED_DATA_KEY);
      if (cu && cd) {
        setUser(JSON.parse(cu));
        setUserData(JSON.parse(cd));
        setLoading(false);
        return true;
      }
    } catch {
      // Ignore corrupt cache safely
    }
    return false;
  };

  // Load demo data from localStorage if active (dev/explicit demo only)
  const loadDemoFromStorage = (): boolean => {
    if (!IS_DEMO_ENABLED || typeof window === "undefined") return false;
    const storedUser = localStorage.getItem("fitmom_demo_user");
    const storedData = localStorage.getItem("fitmom_demo_userdata");
    if (storedUser && storedData) {
      const parsedUser = JSON.parse(storedUser);
      const parsedData = JSON.parse(storedData);
      setUser(parsedUser);
      setUserData(parsedData);
      saveSessionCache(parsedUser, parsedData);
      setIsDemoMode(true);
      setLoading(false);
      return true;
    }
    return false;
  };

  // Fetch from real Firestore
  const fetchFirestoreData = async (uid: string, fallbackUser?: AppUser) => {
    try {
      const docRef = doc(db, "users", uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const freshData = docSnap.data() as UserData;
        setUserData(freshData);
        if (fallbackUser) saveSessionCache(fallbackUser, freshData);
      } else {
        setUserData(null);
      }
    } catch (err) {
      console.warn("Could not fetch user from Firestore:", err);
    }
  };

  const refreshUserData = async () => {
    if (isDemoMode && typeof window !== "undefined") {
      const storedData = localStorage.getItem("fitmom_demo_userdata");
      if (storedData) {
        const parsed = JSON.parse(storedData);
        setUserData(parsed);
        if (user) saveSessionCache(user, parsed);
      }
    } else if (user) {
      await fetchFirestoreData(user.uid, user);
    }
  };

  const updateUserDocument = async (updates: Record<string, unknown>) => {
    const current = userData || {
      email: user?.email || "mom@fitmom20.demo",
      displayName: user?.displayName || "Fit Mom",
      quizCompleted: false,
      isPaid: false,
      progress: { workoutsCompleted: {}, waterIntake: {}, weightLog: {} },
    };

    if (isDemoMode || !user || user.uid.startsWith("demo_")) {
      const updated = applyDotUpdates(current, updates);
      setUserData(updated);
      if (typeof window !== "undefined") {
        localStorage.setItem("fitmom_demo_userdata", JSON.stringify(updated));
      }
      saveSessionCache(user, updated);
      return;
    }

    // Optimistically apply update in React state so sliders/toggles feel instant
    const optimistic = applyDotUpdates(current, updates);
    setUserData(optimistic);
    saveSessionCache(user, optimistic);

    // Firestore update
    try {
      await updateDoc(doc(db, "users", user.uid), updates);
    } catch (err) {
      console.error("Firestore update error:", err);
    }
  };

  const startDemoSession = (name = "Mama", email = "mom@example.com", directToDashboard = false) => {
    if (!IS_DEMO_ENABLED) return;
    const demoUserObj: AppUser = {
      uid: "demo_user_" + Date.now(),
      email,
      displayName: name,
    };
    const demoDataObj: UserData = {
      email,
      displayName: name,
      quizCompleted: directToDashboard,
      isPaid: directToDashboard,
      progress: {
        workoutsCompleted: {},
        waterIntake: {},
        weightLog: {},
        moodWins: {},
        dailyMode: {},
        groceryChecked: {},
      },
    };

    if (typeof window !== "undefined") {
      localStorage.setItem("fitmom_demo_user", JSON.stringify(demoUserObj));
      localStorage.setItem("fitmom_demo_userdata", JSON.stringify(demoDataObj));
    }
    saveSessionCache(demoUserObj, demoDataObj);

    setUser(demoUserObj);
    setUserData(demoDataObj);
    setIsDemoMode(true);
    setLoading(false);
  };

  const logoutUser = async () => {
    if (isDemoMode) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("fitmom_demo_user");
        localStorage.removeItem("fitmom_demo_userdata");
      }
      saveSessionCache(null, null);
      setUser(null);
      setUserData(null);
      setIsDemoMode(false);
    } else {
      try {
        await firebaseSignOut(auth);
      } catch (err) {
        console.warn("Sign out error:", err);
      }
      saveSessionCache(null, null);
      setUser(null);
      setUserData(null);
    }
  };

  useEffect(() => {
    // Check if there is an active demo session first
    if (loadDemoFromStorage()) {
      return;
    }

    // Immediately hydrate last known user & plan snapshot to eliminate skeleton flashes
    loadCachedFromStorage();

    // Otherwise connect to Firebase Auth
    try {
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
          const appU: AppUser = {
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
          };
          setUser(appU);
          await fetchFirestoreData(firebaseUser.uid, appU);
        } else {
          saveSessionCache(null, null);
          setUser(null);
          setUserData(null);
        }
        setLoading(false);
      });

      return () => unsubscribe();
    } catch (err) {
      console.warn("Firebase Auth listener initialized in offline/build mode:", err);
      setLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        userData,
        loading,
        isDemoMode,
        refreshUserData,
        updateUserDocument,
        startDemoSession,
        logoutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
