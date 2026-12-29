import { useCallback, useEffect, useRef, useState } from 'react';
import {
  User,
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  BloodType,
  CoverTheme,
  CursorStyle,
  GoalCategory,
  GoalScope,
  HabitCategory,
  MoodType,
  PlannerEntry,
  PlannerGoal,
  PlannerHabit,
  PlannerTask,
  SCHEMA_LIMITS,
  StickerType,
  TaskKind,
  TaskPriority,
  UserProfile,
  WeatherType,
  WeekStartDay,
  WeeklyPlan,
} from '../types/planner';
import {
  buildLocalProfile,
  buildSeedEntries,
  buildSeedGoals,
  buildSeedHabits,
  buildSeedTasks,
  buildSeedWeeklyPlans,
} from '../lib/seedData';
import { getISOWeekKey, todayKey } from '../lib/dates';

const LOCAL_STORAGE_KEY = 'mochi-bunny-planner-v2';
const LEGACY_LOCAL_STORAGE_KEY = 'mochi-bunny-planner-v1';
const IMPORT_DISMISSED_KEY = 'mochi-bunny-import-dismissed';
const DEMO_MODE_KEY = 'mochi-bunny-demo-mode';

interface LocalSnapshot {
  profile: UserProfile;
  entries: PlannerEntry[];
  tasks: PlannerTask[];
  habits: PlannerHabit[];
  weeklyPlans: WeeklyPlan[];
  goals: PlannerGoal[];
  hasUserEdits?: boolean;
}

function normalizeEntry(raw: Partial<PlannerEntry> & { id: string; ownerId: string; dateKey: string }): PlannerEntry {
  return {
    id: raw.id,
    ownerId: raw.ownerId,
    dateKey: raw.dateKey,
    title: raw.title || 'Daily Notes',
    mood: raw.mood || 'cozy',
    weather: raw.weather || 'sunny',
    note: raw.note || '',
    gratitude: raw.gratitude || '',
    sticker: raw.sticker || 'tea',
    waterCups: typeof raw.waterCups === 'number' ? raw.waterCups : 0,
    isMemory: Boolean(raw.isMemory),
    placedStickers: Array.isArray(raw.placedStickers) ? raw.placedStickers : [],
  };
}

function normalizeTask(raw: Partial<PlannerTask> & { id: string; ownerId: string; dateKey: string }): PlannerTask {
  return {
    id: raw.id,
    ownerId: raw.ownerId,
    dateKey: raw.dateKey,
    text: raw.text || '',
    timeSlot: raw.timeSlot || '',
    endTime: raw.endTime || '',
    kind: raw.kind === 'schedule' ? 'schedule' : 'task',
    priority: raw.priority || 'normal',
    completed: Boolean(raw.completed),
    order: typeof raw.order === 'number' ? raw.order : 0,
  };
}

const VALID_BLOOD_TYPES: BloodType[] = [
  'unknown',
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
];

function normalizeBloodType(val: unknown): BloodType {
  return VALID_BLOOD_TYPES.includes(val as BloodType) ? (val as BloodType) : 'unknown';
}

function normalizeDob(val: unknown): string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : '';
}

function normalizeProfile(raw: Partial<UserProfile> & { uid: string }): UserProfile {
  return {
    uid: raw.uid,
    displayName: raw.displayName || 'Friend',
    plannerTitle: raw.plannerTitle || 'Mochi Bunny',
    coverTheme: raw.coverTheme || 'blush',
    cursorStyle: raw.cursorStyle || 'rose',
    weekStart: raw.weekStart === 'sunday' ? 'sunday' : 'monday',
    recentDateKeys: Array.isArray(raw.recentDateKeys)
      ? raw.recentDateKeys.slice(0, SCHEMA_LIMITS.RECENT_DATES_MAX)
      : [todayKey()],
    dob: normalizeDob(raw.dob),
    bloodType: normalizeBloodType(raw.bloodType),
    pronouns: typeof raw.pronouns === 'string' ? clampString(raw.pronouns, SCHEMA_LIMITS.PRONOUNS_MAX) : '',
    location: typeof raw.location === 'string' ? clampString(raw.location, SCHEMA_LIMITS.LOCATION_MAX) : '',
    phone: typeof raw.phone === 'string' ? clampString(raw.phone, SCHEMA_LIMITS.PHONE_MAX) : '',
    emergencyName:
      typeof raw.emergencyName === 'string'
        ? clampString(raw.emergencyName, SCHEMA_LIMITS.EMERGENCY_NAME_MAX)
        : '',
    emergencyPhone:
      typeof raw.emergencyPhone === 'string'
        ? clampString(raw.emergencyPhone, SCHEMA_LIMITS.EMERGENCY_PHONE_MAX)
        : '',
    allergies:
      typeof raw.allergies === 'string'
        ? clampString(raw.allergies, SCHEMA_LIMITS.ALLERGIES_MAX)
        : '',
    favoriteDrink:
      typeof raw.favoriteDrink === 'string'
        ? clampString(raw.favoriteDrink, SCHEMA_LIMITS.FAVORITE_DRINK_MAX)
        : '',
    motto: typeof raw.motto === 'string' ? clampString(raw.motto, SCHEMA_LIMITS.MOTTO_MAX) : '',
    bio: typeof raw.bio === 'string' ? clampString(raw.bio, SCHEMA_LIMITS.BIO_MAX) : '',
  };
}

function loadLocalSnapshot(): LocalSnapshot {
  try {
    const rawV2 = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<LocalSnapshot>;
      if (parsed.profile && Array.isArray(parsed.entries) && Array.isArray(parsed.tasks) && Array.isArray(parsed.habits)) {
        return {
          profile: normalizeProfile(parsed.profile),
          entries: parsed.entries.map((e) => normalizeEntry(e)),
          tasks: parsed.tasks.map((t) => normalizeTask(t)),
          habits: parsed.habits,
          weeklyPlans: Array.isArray(parsed.weeklyPlans) ? parsed.weeklyPlans : buildSeedWeeklyPlans('local-preview'),
          goals: Array.isArray(parsed.goals) ? parsed.goals : buildSeedGoals('local-preview'),
          hasUserEdits: Boolean(parsed.hasUserEdits),
        };
      }
    }

    // Backwards-compatible migration from v1 localStorage preview
    const rawV1 = localStorage.getItem(LEGACY_LOCAL_STORAGE_KEY);
    if (rawV1) {
      const parsed = JSON.parse(rawV1) as Partial<LocalSnapshot>;
      if (parsed.profile && Array.isArray(parsed.entries) && Array.isArray(parsed.tasks) && Array.isArray(parsed.habits)) {
        return {
          profile: normalizeProfile(parsed.profile),
          entries: parsed.entries.map((e) => normalizeEntry(e)),
          tasks: parsed.tasks.map((t) => normalizeTask(t)),
          habits: parsed.habits,
          weeklyPlans: buildSeedWeeklyPlans('local-preview'),
          goals: buildSeedGoals('local-preview'),
          hasUserEdits: true,
        };
      }
    }
  } catch {
    // Ignore storage read issues and use starter book
  }

  return {
    profile: buildLocalProfile(),
    entries: buildSeedEntries('local-preview'),
    tasks: buildSeedTasks('local-preview'),
    habits: buildSeedHabits('local-preview'),
    weeklyPlans: buildSeedWeeklyPlans('local-preview'),
    goals: buildSeedGoals('local-preview'),
    hasUserEdits: false,
  };
}

function saveLocalSnapshot(data: LocalSnapshot): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function clampString(val: string, maxLen: number): string {
  return val.slice(0, maxLen);
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || `id_${Date.now()}`;
}

export function usePlannerData() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [savingLabel, setSavingLabel] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [emailVerifiedFlag, setEmailVerifiedFlag] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [localImportDismissed, setLocalImportDismissed] = useState(() => {
    try {
      return localStorage.getItem(IMPORT_DISMISSED_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [isDemoMode, setIsDemoMode] = useState(() => {
    try {
      return sessionStorage.getItem(DEMO_MODE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const initialLocal = useRef<LocalSnapshot>(loadLocalSnapshot());
  const [profile, setProfile] = useState<UserProfile>(initialLocal.current.profile);
  const [entries, setEntries] = useState<PlannerEntry[]>(initialLocal.current.entries);
  const [tasks, setTasks] = useState<PlannerTask[]>(initialLocal.current.tasks);
  const [habits, setHabits] = useState<PlannerHabit[]>(initialLocal.current.habits);
  const [weeklyPlans, setWeeklyPlans] = useState<WeeklyPlan[]>(initialLocal.current.weeklyPlans);
  const [goals, setGoals] = useState<PlannerGoal[]>(initialLocal.current.goals);
  const [localHasEdits, setLocalHasEdits] = useState<boolean>(
    Boolean(initialLocal.current.hasUserEdits)
  );

  const noteSaveTimerRef = useRef<number | null>(null);
  const weekSaveTimerRef = useRef<number | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const [undoToast, setUndoToast] = useState<{
    message: string;
    undo: () => Promise<void>;
  } | null>(null);
  const isSignedIn = Boolean(user);

  const dismissUndo = useCallback(() => {
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setUndoToast(null);
  }, []);

  const queueUndo = useCallback(
    (message: string, undo: () => Promise<void>) => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      setUndoToast({ message, undo });
      undoTimerRef.current = window.setTimeout(() => {
        setUndoToast(null);
        undoTimerRef.current = null;
      }, 7200);
    },
    []
  );

  const runUndo = useCallback(async () => {
    const active = undoToast;
    if (!active) return;
    dismissUndo();
    await active.undo();
  }, [undoToast, dismissUndo]);

  // Track online / offline connectivity honestly
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Persist local preview state whenever signed out
  useEffect(() => {
    if (!authReady || isSignedIn) return;
    saveLocalSnapshot({
      profile,
      entries,
      tasks,
      habits,
      weeklyPlans,
      goals,
      hasUserEdits: localHasEdits,
    });
  }, [authReady, isSignedIn, profile, entries, tasks, habits, weeklyPlans, goals, localHasEdits]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setEmailVerifiedFlag(Boolean(nextUser?.emailVerified));
      setAuthReady(true);
      setSyncError(null);
      if (nextUser) {
        setIsDemoMode(false);
        try {
          sessionStorage.removeItem(DEMO_MODE_KEY);
        } catch {
          // Ignore
        }
      } else {
        const local = loadLocalSnapshot();
        setProfile(local.profile);
        setEntries(local.entries);
        setTasks(local.tasks);
        setHabits(local.habits);
        setWeeklyPlans(local.weeklyPlans);
        setGoals(local.goals);
        setLocalHasEdits(Boolean(local.hasUserEdits));
        setLoadingCloud(false);
      }
    });
    return () => unsub();
  }, []);

  // Hydrate & live-sync Firestore collections once signed in
  useEffect(() => {
    const uid = user?.uid;
    if (!authReady || !uid) return;

    let cancelled = false;
    setLoadingCloud(true);
    setSyncError(null);

    const profileRef = doc(db, 'users', uid);

    async function ensureProfile(activeUid: string) {
      try {
        const snap = await getDoc(profileRef);
        if (cancelled) return;
        if (snap.exists()) {
          setProfile(normalizeProfile(snap.data() as Partial<UserProfile> & { uid: string }));
        } else {
          // Firestore security rules require email_verified for writes; wait until verified
          if (!emailVerifiedFlag) {
            setProfile((prev) => ({
              ...prev,
              uid: activeUid,
              displayName: clampString(
                user?.displayName || user?.email?.split('@')[0] || 'Bunny Friend',
                SCHEMA_LIMITS.DISPLAY_NAME_MAX
              ),
            }));
            return;
          }
          const newProfile = {
            uid: activeUid,
            displayName: clampString(
              user?.displayName || user?.email?.split('@')[0] || 'Bunny Friend',
              SCHEMA_LIMITS.DISPLAY_NAME_MAX
            ),
            plannerTitle: 'Mochi Bunny',
            coverTheme: 'blush' as CoverTheme,
            cursorStyle: 'rose' as CursorStyle,
            weekStart: 'monday' as WeekStartDay,
            recentDateKeys: [todayKey()],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(profileRef, newProfile);
          if (!cancelled) {
            setProfile({
              uid: activeUid,
              displayName: newProfile.displayName,
              plannerTitle: newProfile.plannerTitle,
              coverTheme: newProfile.coverTheme,
              cursorStyle: newProfile.cursorStyle,
              weekStart: newProfile.weekStart,
              recentDateKeys: newProfile.recentDateKeys,
            });
          }
        }
      } catch (err) {
        if (!cancelled) {
          setSyncError('Could not load your planner profile.');
          handleFirestoreError(err, OperationType.GET, `users/${activeUid}`);
        }
      }
    }

    void ensureProfile(uid);

    const entriesPath = `users/${uid}/entries`;
    const entriesQuery = query(
      collection(db, entriesPath),
      where('ownerId', '==', uid),
      limit(400)
    );
    const unsubEntries = onSnapshot(
      entriesQuery,
      (snapshot) => {
        const list: PlannerEntry[] = snapshot.docs.map((d) =>
          normalizeEntry({
            id: d.id,
            ...(d.data() as Omit<PlannerEntry, 'id'>),
          })
        );
        list.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
        setEntries(list);
        setLoadingCloud(false);
      },
      (error) => {
        setSyncError('Unable to sync your planner pages.');
        setLoadingCloud(false);
        handleFirestoreError(error, OperationType.LIST, entriesPath);
      }
    );

    const tasksPath = `users/${uid}/tasks`;
    const tasksQuery = query(
      collection(db, tasksPath),
      where('ownerId', '==', uid),
      limit(600)
    );
    const unsubTasks = onSnapshot(
      tasksQuery,
      (snapshot) => {
        const list: PlannerTask[] = snapshot.docs.map((d) =>
          normalizeTask({
            id: d.id,
            ...(d.data() as Omit<PlannerTask, 'id'>),
          })
        );
        list.sort((a, b) => a.order - b.order);
        setTasks(list);
      },
      (error) => {
        setSyncError('Unable to sync your tasks.');
        handleFirestoreError(error, OperationType.LIST, tasksPath);
      }
    );

    const habitsPath = `users/${uid}/habits`;
    const habitsQuery = query(
      collection(db, habitsPath),
      where('ownerId', '==', uid),
      limit(60)
    );
    const unsubHabits = onSnapshot(
      habitsQuery,
      (snapshot) => {
        const list: PlannerHabit[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PlannerHabit, 'id'>),
        }));
        list.sort((a, b) => a.name.localeCompare(b.name));
        setHabits(list);
      },
      (error) => {
        setSyncError('Unable to sync your habits.');
        handleFirestoreError(error, OperationType.LIST, habitsPath);
      }
    );

    const weeklyPath = `users/${uid}/weeklyPlans`;
    const weeklyQuery = query(
      collection(db, weeklyPath),
      where('ownerId', '==', uid),
      limit(60)
    );
    const unsubWeekly = onSnapshot(
      weeklyQuery,
      (snapshot) => {
        const list: WeeklyPlan[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<WeeklyPlan, 'id'>),
        }));
        setWeeklyPlans(list);
      },
      (error) => {
        setSyncError('Unable to sync weekly plans.');
        handleFirestoreError(error, OperationType.LIST, weeklyPath);
      }
    );

    const goalsPath = `users/${uid}/goals`;
    const goalsQuery = query(
      collection(db, goalsPath),
      where('ownerId', '==', uid),
      limit(120)
    );
    const unsubGoals = onSnapshot(
      goalsQuery,
      (snapshot) => {
        const list: PlannerGoal[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PlannerGoal, 'id'>),
        }));
        setGoals(list);
      },
      (error) => {
        setSyncError('Unable to sync goals.');
        handleFirestoreError(error, OperationType.LIST, goalsPath);
      }
    );

    return () => {
      cancelled = true;
      unsubEntries();
      unsubTasks();
      unsubHabits();
      unsubWeekly();
      unsubGoals();
      if (noteSaveTimerRef.current) window.clearTimeout(noteSaveTimerRef.current);
      if (weekSaveTimerRef.current) window.clearTimeout(weekSaveTimerRef.current);
    };
  }, [authReady, user, emailVerifiedFlag]);

  const showSavedFlash = useCallback((label = 'Saved') => {
    setSavingLabel(label);
    window.setTimeout(() => {
      setSavingLabel((prev) => (prev === label ? null : prev));
    }, 1800);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const mapAuthErrorMessage = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    if (code === 'auth/operation-not-allowed') {
      return 'EMAIL_PROVIDER_DISABLED';
    }
    if (code === 'auth/invalid-email') return 'Please enter a valid email address.';
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists. Try signing in instead.';
    }
    if (code === 'auth/weak-password') {
      return 'Please choose a password with at least 6 characters.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Incorrect email or password. Double-check your details or reset your password.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many attempts right now. Please wait a minute and try again.';
    }
    if (code === 'auth/popup-blocked') {
      return 'Your browser blocked the sign-in popup. Please allow popups and try again.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return '';
    }
    return 'Authentication did not complete. Please try again.';
  };

  const resetImportDismissed = () => {
    setLocalImportDismissed(false);
    try {
      localStorage.removeItem(IMPORT_DISMISSED_KEY);
    } catch {
      // Ignore
    }
  };

  const applyAuthPersistence = async (rememberMe: boolean) => {
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
    } catch {
      // Fallback gracefully in restricted iframe browsers
    }
  };

  const enterDemoMode = useCallback(() => {
    setAuthError(null);
    setIsDemoMode(true);
    try {
      sessionStorage.setItem(DEMO_MODE_KEY, 'true');
    } catch {
      // Ignore
    }
  }, []);

  const exitDemoMode = useCallback(() => {
    setAuthError(null);
    setIsDemoMode(false);
    try {
      sessionStorage.removeItem(DEMO_MODE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const signInWithGoogle = useCallback(async (rememberMe = true): Promise<boolean> => {
    setAuthBusy(true);
    setSyncError(null);
    setAuthError(null);
    try {
      await applyAuthPersistence(rememberMe);
      await signInWithPopup(auth, googleProvider);
      setIsDemoMode(false);
      try {
        sessionStorage.removeItem(DEMO_MODE_KEY);
      } catch {
        // Ignore
      }
      resetImportDismissed();
      return true;
    } catch (err) {
      const friendly = mapAuthErrorMessage(err);
      if (friendly) setAuthError(friendly);
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string, rememberMe = true): Promise<boolean> => {
      setAuthBusy(true);
      setSyncError(null);
      setAuthError(null);
      try {
        await applyAuthPersistence(rememberMe);
        await signInWithEmailAndPassword(auth, email.trim(), password);
        setIsDemoMode(false);
        try {
          sessionStorage.removeItem(DEMO_MODE_KEY);
        } catch {
          // Ignore
        }
        resetImportDismissed();
        return true;
      } catch (err) {
        const friendly = mapAuthErrorMessage(err);
        if (friendly) setAuthError(friendly);
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    []
  );

  const registerWithEmail = useCallback(
    async (displayName: string, email: string, password: string): Promise<boolean> => {
      setAuthBusy(true);
      setSyncError(null);
      setAuthError(null);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const safeName = clampString(
          displayName.trim() || email.trim().split('@')[0] || 'Bunny Friend',
          SCHEMA_LIMITS.DISPLAY_NAME_MAX
        );
        try {
          await updateProfile(cred.user, { displayName: safeName });
        } catch {
          // Non-fatal; fallback uses email prefix
        }
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // User can resend from the verification banner
        }
        setEmailVerifiedFlag(Boolean(cred.user.emailVerified));
        resetImportDismissed();
        return true;
      } catch (err) {
        const friendly = mapAuthErrorMessage(err);
        if (friendly) setAuthError(friendly);
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return true;
    } catch (err) {
      const friendly = mapAuthErrorMessage(err);
      if (friendly) setAuthError(friendly);
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const resendVerificationEmail = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
      showSavedFlash('Verification link sent');
      return true;
    } catch (err) {
      const friendly = mapAuthErrorMessage(err);
      if (friendly) setAuthError(friendly);
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, [showSavedFlash]);

  const refreshVerificationStatus = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await reload(auth.currentUser);
      const verified = Boolean(auth.currentUser.emailVerified);
      if (verified) {
        await auth.currentUser.getIdToken(true);
        setEmailVerifiedFlag(true);
        showSavedFlash('Email verified — syncing!');
      } else {
        setAuthError('Your email is not verified yet. Please open the link in your inbox first.');
      }
      return verified;
    } catch {
      setAuthError('Could not refresh verification status. Please try again.');
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, [showSavedFlash]);

  const signOutUser = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOut(auth);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const dismissLocalImport = useCallback(() => {
    setLocalImportDismissed(true);
    try {
      localStorage.setItem(IMPORT_DISMISSED_KEY, 'true');
    } catch {
      // Ignore
    }
  }, []);

  const updateProfilePrefs = useCallback(
    async (
      patch: Partial<
        Pick<
          UserProfile,
          | 'displayName'
          | 'plannerTitle'
          | 'coverTheme'
          | 'cursorStyle'
          | 'weekStart'
          | 'dob'
          | 'bloodType'
          | 'pronouns'
          | 'location'
          | 'phone'
          | 'emergencyName'
          | 'emergencyPhone'
          | 'allergies'
          | 'favoriteDrink'
          | 'motto'
          | 'bio'
        >
      >
    ) => {
      const next: UserProfile = {
        ...profile,
        ...(patch.displayName !== undefined
          ? { displayName: clampString(patch.displayName.trim() || 'Friend', SCHEMA_LIMITS.DISPLAY_NAME_MAX) }
          : {}),
        ...(patch.plannerTitle !== undefined
          ? { plannerTitle: clampString(patch.plannerTitle.trim() || 'Mochi Bunny', SCHEMA_LIMITS.PLANNER_TITLE_MAX) }
          : {}),
        ...(patch.coverTheme ? { coverTheme: patch.coverTheme } : {}),
        ...(patch.cursorStyle ? { cursorStyle: patch.cursorStyle } : {}),
        ...(patch.weekStart ? { weekStart: patch.weekStart } : {}),
        ...(patch.dob !== undefined ? { dob: normalizeDob(patch.dob) } : {}),
        ...(patch.bloodType !== undefined ? { bloodType: normalizeBloodType(patch.bloodType) } : {}),
        ...(patch.pronouns !== undefined
          ? { pronouns: clampString(patch.pronouns.trim(), SCHEMA_LIMITS.PRONOUNS_MAX) }
          : {}),
        ...(patch.location !== undefined
          ? { location: clampString(patch.location.trim(), SCHEMA_LIMITS.LOCATION_MAX) }
          : {}),
        ...(patch.phone !== undefined
          ? { phone: clampString(patch.phone.trim(), SCHEMA_LIMITS.PHONE_MAX) }
          : {}),
        ...(patch.emergencyName !== undefined
          ? { emergencyName: clampString(patch.emergencyName.trim(), SCHEMA_LIMITS.EMERGENCY_NAME_MAX) }
          : {}),
        ...(patch.emergencyPhone !== undefined
          ? { emergencyPhone: clampString(patch.emergencyPhone.trim(), SCHEMA_LIMITS.EMERGENCY_PHONE_MAX) }
          : {}),
        ...(patch.allergies !== undefined
          ? { allergies: clampString(patch.allergies.trim(), SCHEMA_LIMITS.ALLERGIES_MAX) }
          : {}),
        ...(patch.favoriteDrink !== undefined
          ? { favoriteDrink: clampString(patch.favoriteDrink.trim(), SCHEMA_LIMITS.FAVORITE_DRINK_MAX) }
          : {}),
        ...(patch.motto !== undefined
          ? { motto: clampString(patch.motto.trim(), SCHEMA_LIMITS.MOTTO_MAX) }
          : {}),
        ...(patch.bio !== undefined
          ? { bio: clampString(patch.bio.trim(), SCHEMA_LIMITS.BIO_MAX) }
          : {}),
      };
      setProfile(next);
      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
        showSavedFlash('Saved locally');
        return;
      }

      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, path), {
          displayName: next.displayName,
          plannerTitle: next.plannerTitle,
          coverTheme: next.coverTheme,
          cursorStyle: next.cursorStyle,
          weekStart: next.weekStart,
          recentDateKeys: next.recentDateKeys.slice(0, SCHEMA_LIMITS.RECENT_DATES_MAX),
          dob: next.dob || '',
          bloodType: next.bloodType || 'unknown',
          pronouns: next.pronouns || '',
          location: next.location || '',
          phone: next.phone || '',
          emergencyName: next.emergencyName || '',
          emergencyPhone: next.emergencyPhone || '',
          allergies: next.allergies || '',
          favoriteDrink: next.favoriteDrink || '',
          motto: next.motto || '',
          bio: next.bio || '',
          updatedAt: serverTimestamp(),
        });
        showSavedFlash('Saved');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [profile, user, showSavedFlash]
  );

  // Track recently visited daily pages (bounded to 12 dates)
  const recordVisitedDate = useCallback(
    async (dateKey: string) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
      const currentList = profile.recentDateKeys || [];
      if (currentList[0] === dateKey) return;
      const nextList = [dateKey, ...currentList.filter((d) => d !== dateKey)].slice(
        0,
        SCHEMA_LIMITS.RECENT_DATES_MAX
      );
      setProfile((prev) => ({ ...prev, recentDateKeys: nextList }));

      if (!user || !user.emailVerified) return;
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, path), {
          recentDateKeys: nextList,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking history tracking; keep UI smooth offline or during initial load
      }
    },
    [profile.recentDateKeys, user]
  );

  // On-demand single-date fetch when flipping outside loaded snapshot cache
  const fetchEntryIfNeeded = useCallback(
    async (dateKey: string) => {
      if (!user) return;
      if (entries.some((e) => e.dateKey === dateKey)) return;
      const docPath = `users/${user.uid}/entries/${sanitizeId(dateKey)}`;
      try {
        const snap = await getDoc(doc(db, docPath));
        if (snap.exists()) {
          const loaded = normalizeEntry({
            id: snap.id,
            ...(snap.data() as Omit<PlannerEntry, 'id'>),
          });
          setEntries((prev) => {
            if (prev.some((e) => e.dateKey === dateKey)) return prev;
            return [loaded, ...prev].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
          });
        }
      } catch {
        // Silent fallback if offline or page simply doesn't exist yet
      }
    },
    [user, entries]
  );

  // Upsert a daily planner entry
  const upsertEntry = useCallback(
    async (
      dateKey: string,
      patch: Partial<
        Pick<
          PlannerEntry,
          'title' | 'mood' | 'weather' | 'note' | 'gratitude' | 'sticker' | 'waterCups' | 'isMemory' | 'placedStickers'
        >
      >,
      debounce = false
    ) => {
      const ownerId = user?.uid || 'local-preview';
      const existingEntry = entries.find((e) => e.dateKey === dateKey);
      const merged: PlannerEntry = {
        id: existingEntry?.id || dateKey,
        ownerId,
        dateKey,
        title: clampString(
          (patch.title !== undefined ? patch.title : existingEntry?.title) || 'Daily Notes',
          SCHEMA_LIMITS.ENTRY_TITLE_MAX
        ),
        mood: (patch.mood ?? existingEntry?.mood ?? 'cozy') as MoodType,
        weather: (patch.weather ?? existingEntry?.weather ?? 'sunny') as WeatherType,
        note: clampString(
          patch.note !== undefined ? patch.note : existingEntry?.note || '',
          SCHEMA_LIMITS.ENTRY_NOTE_MAX
        ),
        gratitude: clampString(
          patch.gratitude !== undefined ? patch.gratitude : existingEntry?.gratitude || '',
          SCHEMA_LIMITS.ENTRY_GRATITUDE_MAX
        ),
        sticker: (patch.sticker ?? existingEntry?.sticker ?? 'tea') as StickerType,
        waterCups: Math.min(
          SCHEMA_LIMITS.WATER_MAX,
          Math.max(0, Math.round(patch.waterCups ?? existingEntry?.waterCups ?? 0))
        ),
        isMemory: patch.isMemory !== undefined ? patch.isMemory : Boolean(existingEntry?.isMemory),
        placedStickers:
          patch.placedStickers !== undefined
            ? patch.placedStickers
            : existingEntry?.placedStickers || [],
      };

      setEntries((prev) => {
        const idx = prev.findIndex((e) => e.dateKey === dateKey);
        const next = idx >= 0 ? [...prev.slice(0, idx), merged, ...prev.slice(idx + 1)] : [merged, ...prev];
        next.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
        return next;
      });

      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
        return;
      }

      const writeToCloud = async () => {
        const entryId = sanitizeId(merged.id);
        const docPath = `users/${user.uid}/entries/${entryId}`;
        const ref = doc(db, docPath);
        try {
          setSavingLabel('Saving...');
          const existsInCloud = await getDoc(ref);
          const safeTitle = merged.title.trim() || 'Daily Notes';
          if (existsInCloud.exists()) {
            await updateDoc(ref, {
              title: safeTitle,
              mood: merged.mood,
              weather: merged.weather,
              note: merged.note,
              gratitude: merged.gratitude,
              sticker: merged.sticker,
              waterCups: merged.waterCups,
              isMemory: merged.isMemory,
              placedStickers: merged.placedStickers || [],
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(ref, {
              ownerId: user.uid,
              dateKey: merged.dateKey,
              title: safeTitle,
              mood: merged.mood,
              weather: merged.weather,
              note: merged.note,
              gratitude: merged.gratitude,
              sticker: merged.sticker,
              waterCups: merged.waterCups,
              isMemory: merged.isMemory,
              placedStickers: merged.placedStickers || [],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          showSavedFlash(isOnline ? 'Saved' : 'Saved offline');
        } catch (err) {
          setSavingLabel(null);
          handleFirestoreError(err, OperationType.WRITE, docPath);
        }
      };

      if (debounce) {
        if (noteSaveTimerRef.current) window.clearTimeout(noteSaveTimerRef.current);
        noteSaveTimerRef.current = window.setTimeout(() => {
          void writeToCloud();
        }, 1050);
      } else {
        await writeToCloud();
      }
    },
    [entries, user, showSavedFlash, isOnline]
  );

  // Add a task OR daily schedule time block
  const addTask = useCallback(
    async (
      dateKey: string,
      text: string,
      timeSlot: string,
      priority: TaskPriority,
      kind: TaskKind = 'task',
      endTime = ''
    ) => {
      const trimmed = clampString(text.trim(), SCHEMA_LIMITS.TASK_TEXT_MAX);
      if (!trimmed) return;
      const safeTime = clampString(timeSlot.trim(), SCHEMA_LIMITS.TASK_TIME_MAX);
      const safeEnd = clampString(endTime.trim(), SCHEMA_LIMITS.TASK_TIME_MAX);
      const dayTasks = tasks.filter((t) => t.dateKey === dateKey);
      const nextOrder = Math.min(SCHEMA_LIMITS.TASK_ORDER_MAX, dayTasks.length);
      const taskId = sanitizeId(`t_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
      const ownerId = user?.uid || 'local-preview';

      const newTask: PlannerTask = {
        id: taskId,
        ownerId,
        dateKey,
        text: trimmed,
        timeSlot: safeTime,
        endTime: safeEnd,
        kind,
        priority,
        completed: false,
        order: nextOrder,
      };

      setTasks((prev) => [...prev, newTask]);

      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
        return;
      }

      const docPath = `users/${user.uid}/tasks/${taskId}`;
      try {
        await setDoc(doc(db, docPath), {
          ownerId: user.uid,
          dateKey,
          text: trimmed,
          timeSlot: safeTime,
          endTime: safeEnd,
          kind,
          priority,
          completed: false,
          order: nextOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showSavedFlash('Saved');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      }
    },
    [tasks, user, showSavedFlash]
  );

  const toggleTask = useCallback(
    async (task: PlannerTask) => {
      const nextDone = !task.completed;
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, completed: nextDone } : t)));
      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
        return;
      }
      const docPath = `users/${user.uid}/tasks/${sanitizeId(task.id)}`;
      try {
        await updateDoc(doc(db, docPath), {
          completed: nextDone,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, docPath);
      }
    },
    [user]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
        return;
      }
      const docPath = `users/${user.uid}/tasks/${sanitizeId(taskId)}`;
      try {
        await deleteDoc(doc(db, docPath));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      }
    },
    [user]
  );

  // Move or copy a task / schedule block to another date with Undo support
  const moveOrCopyTask = useCallback(
    async (task: PlannerTask, targetDateKey: string, mode: 'move' | 'copy') => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDateKey)) return;
      if (mode === 'move' && task.dateKey === targetDateKey) return;

      const labelText =
        task.text.length > 26 ? `${task.text.slice(0, 26)}…` : task.text;

      if (mode === 'move') {
        const previousDateKey = task.dateKey;
        setTasks((prev) =>
          prev.map((t) => (t.id === task.id ? { ...t, dateKey: targetDateKey } : t))
        );

        if (!user || !user.emailVerified) {
          setLocalHasEdits(true);
        } else {
          const docPath = `users/${user.uid}/tasks/${sanitizeId(task.id)}`;
          try {
            await updateDoc(doc(db, docPath), {
              dateKey: targetDateKey,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            setTasks((prev) =>
              prev.map((t) => (t.id === task.id ? { ...t, dateKey: previousDateKey } : t))
            );
            handleFirestoreError(err, OperationType.UPDATE, docPath);
          }
        }

        queueUndo(`Moved "${labelText}" to ${targetDateKey}`, async () => {
          setTasks((prev) =>
            prev.map((t) => (t.id === task.id ? { ...t, dateKey: previousDateKey } : t))
          );
          if (!user || !user.emailVerified) {
            setLocalHasEdits(true);
            return;
          }
          const docPath = `users/${user.uid}/tasks/${sanitizeId(task.id)}`;
          try {
            await updateDoc(doc(db, docPath), {
              dateKey: previousDateKey,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, docPath);
          }
        });
        return;
      }

      // Copy mode: duplicate task/schedule block on targetDateKey
      const newId = sanitizeId(`t_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
      const ownerId = user?.uid || 'local-preview';
      const targetOrder = Math.min(
        SCHEMA_LIMITS.TASK_ORDER_MAX,
        tasks.filter((t) => t.dateKey === targetDateKey).length
      );
      const copied: PlannerTask = {
        ...task,
        id: newId,
        ownerId,
        dateKey: targetDateKey,
        completed: false,
        order: targetOrder,
      };
      setTasks((prev) => [...prev, copied]);

      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
      } else {
        const docPath = `users/${user.uid}/tasks/${newId}`;
        try {
          await setDoc(doc(db, docPath), {
            ownerId: user.uid,
            dateKey: targetDateKey,
            text: clampString(copied.text, SCHEMA_LIMITS.TASK_TEXT_MAX),
            timeSlot: clampString(copied.timeSlot, SCHEMA_LIMITS.TASK_TIME_MAX),
            endTime: clampString(copied.endTime || '', SCHEMA_LIMITS.TASK_TIME_MAX),
            kind: copied.kind === 'schedule' ? 'schedule' : 'task',
            priority: copied.priority,
            completed: false,
            order: targetOrder,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          setTasks((prev) => prev.filter((t) => t.id !== newId));
          handleFirestoreError(err, OperationType.CREATE, docPath);
        }
      }

      queueUndo(`Copied "${labelText}" to ${targetDateKey}`, async () => {
        setTasks((prev) => prev.filter((t) => t.id !== newId));
        if (!user || !user.emailVerified) {
          setLocalHasEdits(true);
          return;
        }
        const docPath = `users/${user.uid}/tasks/${newId}`;
        try {
          await deleteDoc(doc(db, docPath));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, docPath);
        }
      });
    },
    [tasks, user, queueUndo]
  );

  // Move or copy-as-memory a journal entry atomically (respects immutable dateKey rule in Firestore)
  const moveOrCopyEntry = useCallback(
    async (sourceEntry: PlannerEntry, targetDateKey: string, mode: 'move' | 'copy') => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDateKey)) return;
      if (mode === 'move' && sourceEntry.dateKey === targetDateKey) return;

      const ownerId = user?.uid || 'local-preview';
      const previousTarget = entries.find((e) => e.dateKey === targetDateKey) || null;
      const sourceSnapshot: PlannerEntry = { ...sourceEntry };
      const labelTitle =
        sourceEntry.title.length > 26 ? `${sourceEntry.title.slice(0, 26)}…` : sourceEntry.title;

      const nextTargetEntry: PlannerEntry = {
        ...sourceEntry,
        id: targetDateKey,
        ownerId,
        dateKey: targetDateKey,
        isMemory: mode === 'copy' ? true : sourceEntry.isMemory,
      };

      const applyLocalMoveOrCopy = (targetDoc: PlannerEntry, removeSource: boolean) => {
        setEntries((prev) => {
          const filtered = prev.filter((e) => {
            if (e.dateKey === targetDateKey) return false;
            if (removeSource && e.dateKey === sourceSnapshot.dateKey) return false;
            return true;
          });
          return [targetDoc, ...filtered].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
        });
      };

      applyLocalMoveOrCopy(nextTargetEntry, mode === 'move');

      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
      } else {
        const uid = user.uid;
        const targetRef = doc(db, `users/${uid}/entries/${sanitizeId(targetDateKey)}`);
        const sourceRef = doc(db, `users/${uid}/entries/${sanitizeId(sourceSnapshot.id)}`);
        try {
          const targetExists = await getDoc(targetRef);
          const batch = writeBatch(db);
          if (targetExists.exists()) {
            batch.update(targetRef, {
              title: clampString(nextTargetEntry.title.trim() || 'Daily Notes', SCHEMA_LIMITS.ENTRY_TITLE_MAX),
              mood: nextTargetEntry.mood,
              weather: nextTargetEntry.weather,
              note: clampString(nextTargetEntry.note, SCHEMA_LIMITS.ENTRY_NOTE_MAX),
              gratitude: clampString(nextTargetEntry.gratitude, SCHEMA_LIMITS.ENTRY_GRATITUDE_MAX),
              sticker: nextTargetEntry.sticker,
              waterCups: Math.min(8, Math.max(0, Math.round(nextTargetEntry.waterCups))),
              isMemory: Boolean(nextTargetEntry.isMemory),
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(targetRef, {
              ownerId: uid,
              dateKey: targetDateKey,
              title: clampString(nextTargetEntry.title.trim() || 'Daily Notes', SCHEMA_LIMITS.ENTRY_TITLE_MAX),
              mood: nextTargetEntry.mood,
              weather: nextTargetEntry.weather,
              note: clampString(nextTargetEntry.note, SCHEMA_LIMITS.ENTRY_NOTE_MAX),
              gratitude: clampString(nextTargetEntry.gratitude, SCHEMA_LIMITS.ENTRY_GRATITUDE_MAX),
              sticker: nextTargetEntry.sticker,
              waterCups: Math.min(8, Math.max(0, Math.round(nextTargetEntry.waterCups))),
              isMemory: Boolean(nextTargetEntry.isMemory),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          if (mode === 'move') {
            batch.delete(sourceRef);
          }
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}/entries`);
        }
      }

      const toastMsg =
        mode === 'copy'
          ? `Copied "${labelTitle}" as memory to ${targetDateKey}`
          : `Moved "${labelTitle}" to ${targetDateKey}`;

      queueUndo(toastMsg, async () => {
        setEntries((prev) => {
          const rest = prev.filter(
            (e) => e.dateKey !== targetDateKey && e.dateKey !== sourceSnapshot.dateKey
          );
          const restored = [sourceSnapshot, ...(previousTarget ? [previousTarget] : []), ...rest];
          return restored.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
        });

        if (!user || !user.emailVerified) {
          setLocalHasEdits(true);
          return;
        }

        const uid = user.uid;
        const targetRef = doc(db, `users/${uid}/entries/${sanitizeId(targetDateKey)}`);
        const sourceRef = doc(db, `users/${uid}/entries/${sanitizeId(sourceSnapshot.dateKey)}`);
        try {
          const batch = writeBatch(db);
          if (mode === 'move') {
            batch.set(sourceRef, {
              ownerId: uid,
              dateKey: sourceSnapshot.dateKey,
              title: clampString(sourceSnapshot.title.trim() || 'Daily Notes', SCHEMA_LIMITS.ENTRY_TITLE_MAX),
              mood: sourceSnapshot.mood,
              weather: sourceSnapshot.weather,
              note: clampString(sourceSnapshot.note, SCHEMA_LIMITS.ENTRY_NOTE_MAX),
              gratitude: clampString(sourceSnapshot.gratitude, SCHEMA_LIMITS.ENTRY_GRATITUDE_MAX),
              sticker: sourceSnapshot.sticker,
              waterCups: Math.min(8, Math.max(0, Math.round(sourceSnapshot.waterCups))),
              isMemory: Boolean(sourceSnapshot.isMemory),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          if (previousTarget) {
            batch.update(targetRef, {
              title: clampString(previousTarget.title.trim() || 'Daily Notes', SCHEMA_LIMITS.ENTRY_TITLE_MAX),
              mood: previousTarget.mood,
              weather: previousTarget.weather,
              note: clampString(previousTarget.note, SCHEMA_LIMITS.ENTRY_NOTE_MAX),
              gratitude: clampString(previousTarget.gratitude, SCHEMA_LIMITS.ENTRY_GRATITUDE_MAX),
              sticker: previousTarget.sticker,
              waterCups: Math.min(8, Math.max(0, Math.round(previousTarget.waterCups))),
              isMemory: Boolean(previousTarget.isMemory),
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.delete(targetRef);
          }
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}/entries`);
        }
      });
    },
    [entries, user, queueUndo]
  );

  // Habits
  const addHabit = useCallback(
    async (name: string, category: HabitCategory, targetPerWeek: number) => {
      const trimmed = clampString(name.trim(), SCHEMA_LIMITS.HABIT_NAME_MAX);
      if (!trimmed) return;
      const safeTarget = Math.min(7, Math.max(1, Math.round(targetPerWeek)));
      const habitId = sanitizeId(`h_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      const ownerId = user?.uid || 'local-preview';

      const newHabit: PlannerHabit = {
        id: habitId,
        ownerId,
        name: trimmed,
        category,
        targetPerWeek: safeTarget,
        completedDates: [],
      };

      setHabits((prev) => [...prev, newHabit].sort((a, b) => a.name.localeCompare(b.name)));
      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
        return;
      }

      const docPath = `users/${user.uid}/habits/${habitId}`;
      try {
        await setDoc(doc(db, docPath), {
          ownerId: user.uid,
          name: trimmed,
          category,
          targetPerWeek: safeTarget,
          completedDates: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showSavedFlash('Saved');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      }
    },
    [user, showSavedFlash]
  );

  const toggleHabitDate = useCallback(
    async (habit: PlannerHabit, dateKey: string) => {
      const exists = habit.completedDates.includes(dateKey);
      const nextDates = exists
        ? habit.completedDates.filter((d) => d !== dateKey)
        : [dateKey, ...habit.completedDates]
            .sort((a, b) => b.localeCompare(a))
            .slice(0, SCHEMA_LIMITS.HABIT_DATES_MAX);

      setHabits((prev) => prev.map((h) => (h.id === habit.id ? { ...h, completedDates: nextDates } : h)));
      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
        return;
      }

      const docPath = `users/${user.uid}/habits/${sanitizeId(habit.id)}`;
      try {
        await updateDoc(doc(db, docPath), {
          completedDates: nextDates,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, docPath);
      }
    },
    [user]
  );

  const deleteHabit = useCallback(
    async (habitId: string) => {
      setHabits((prev) => prev.filter((h) => h.id !== habitId));
      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
        return;
      }
      const docPath = `users/${user.uid}/habits/${sanitizeId(habitId)}`;
      try {
        await deleteDoc(doc(db, docPath));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      }
    },
    [user]
  );

  // Weekly plan (ISO Monday-start)
  const upsertWeeklyPlan = useCallback(
    async (
      weekKey: string,
      patch: Partial<Pick<WeeklyPlan, 'focus' | 'topPriorities' | 'reflection'>>,
      debounce = false
    ) => {
      const ownerId = user?.uid || 'local-preview';
      const existingPlan = weeklyPlans.find((w) => w.weekKey === weekKey);
      const merged: WeeklyPlan = {
        id: existingPlan?.id || weekKey,
        ownerId,
        weekKey,
        focus: clampString(
          patch.focus !== undefined ? patch.focus : existingPlan?.focus || '',
          SCHEMA_LIMITS.WEEK_FOCUS_MAX
        ),
        topPriorities: (patch.topPriorities !== undefined
          ? patch.topPriorities
          : existingPlan?.topPriorities || []
        )
          .map((p) => clampString(p, SCHEMA_LIMITS.WEEK_PRIORITY_TEXT_MAX))
          .slice(0, SCHEMA_LIMITS.WEEK_PRIORITIES_MAX),
        reflection: clampString(
          patch.reflection !== undefined ? patch.reflection : existingPlan?.reflection || '',
          SCHEMA_LIMITS.WEEK_REFLECTION_MAX
        ),
      };

      setWeeklyPlans((prev) => {
        const idx = prev.findIndex((w) => w.weekKey === weekKey);
        return idx >= 0 ? [...prev.slice(0, idx), merged, ...prev.slice(idx + 1)] : [merged, ...prev];
      });

      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
        return;
      }

      const writeToCloud = async () => {
        const wid = sanitizeId(merged.id);
        const docPath = `users/${user.uid}/weeklyPlans/${wid}`;
        const ref = doc(db, docPath);
        try {
          setSavingLabel('Saving...');
          const existsInCloud = await getDoc(ref);
          if (existsInCloud.exists()) {
            await updateDoc(ref, {
              focus: merged.focus,
              topPriorities: merged.topPriorities,
              reflection: merged.reflection,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(ref, {
              ownerId: user.uid,
              weekKey: merged.weekKey,
              focus: merged.focus,
              topPriorities: merged.topPriorities,
              reflection: merged.reflection,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          showSavedFlash('Saved');
        } catch (err) {
          setSavingLabel(null);
          handleFirestoreError(err, OperationType.WRITE, docPath);
        }
      };

      if (debounce) {
        if (weekSaveTimerRef.current) window.clearTimeout(weekSaveTimerRef.current);
        weekSaveTimerRef.current = window.setTimeout(() => {
          void writeToCloud();
        }, 900);
      } else {
        await writeToCloud();
      }
    },
    [weeklyPlans, user, showSavedFlash]
  );

  // Yearly & monthly goals
  const addGoal = useCallback(
    async (
      scope: GoalScope,
      periodKey: string,
      title: string,
      category: GoalCategory,
      notes: string
    ) => {
      const trimmed = clampString(title.trim(), SCHEMA_LIMITS.GOAL_TITLE_MAX);
      if (!trimmed) return;
      const safeNotes = clampString(notes.trim(), SCHEMA_LIMITS.GOAL_NOTES_MAX);
      const goalId = sanitizeId(`g_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      const ownerId = user?.uid || 'local-preview';

      const newGoal: PlannerGoal = {
        id: goalId,
        ownerId,
        scope,
        periodKey,
        title: trimmed,
        category,
        notes: safeNotes,
        progress: 0,
        completed: false,
      };

      setGoals((prev) => [newGoal, ...prev]);
      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
        return;
      }

      const docPath = `users/${user.uid}/goals/${goalId}`;
      try {
        await setDoc(doc(db, docPath), {
          ownerId: user.uid,
          scope,
          periodKey,
          title: trimmed,
          category,
          notes: safeNotes,
          progress: 0,
          completed: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showSavedFlash('Saved');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      }
    },
    [user, showSavedFlash]
  );

  const updateGoalProgress = useCallback(
    async (goal: PlannerGoal, nextProgress: number, nextCompleted?: boolean) => {
      const clamped = Math.min(100, Math.max(0, Math.round(nextProgress)));
      const done = nextCompleted !== undefined ? nextCompleted : clamped === 100;
      setGoals((prev) =>
        prev.map((g) => (g.id === goal.id ? { ...g, progress: clamped, completed: done } : g))
      );
      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
        return;
      }

      const docPath = `users/${user.uid}/goals/${sanitizeId(goal.id)}`;
      try {
        await updateDoc(doc(db, docPath), {
          progress: clamped,
          completed: done,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, docPath);
      }
    },
    [user]
  );

  const deleteGoal = useCallback(
    async (goalId: string) => {
      setGoals((prev) => prev.filter((g) => g.id !== goalId));
      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
        return;
      }
      const docPath = `users/${user.uid}/goals/${sanitizeId(goalId)}`;
      try {
        await deleteDoc(doc(db, docPath));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      }
    },
    [user]
  );

  const deleteEntry = useCallback(
    async (entryId: string) => {
      setEntries((prev) => prev.filter((e) => e.id !== entryId));
      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
        return;
      }
      const docPath = `users/${user.uid}/entries/${sanitizeId(entryId)}`;
      try {
        await deleteDoc(doc(db, docPath));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      }
    },
    [user]
  );

  // One-click import of local preview pages into signed-in Google account (never overwrites existing docs)
  const importLocalPreviewToCloud = useCallback(async () => {
    if (!user || !user.emailVerified) return;
    const local = loadLocalSnapshot();
    const uid = user.uid;

    try {
      setSavingLabel('Importing pages...');
      const batch = writeBatch(db);
      let importCount = 0;

      const existingEntries = new Set(entries.map((e) => e.id));
      local.entries.slice(0, 30).forEach((e) => {
        const eid = sanitizeId(e.id);
        if (existingEntries.has(eid)) return;
        batch.set(doc(db, `users/${uid}/entries/${eid}`), {
          ownerId: uid,
          dateKey: e.dateKey,
          title: clampString(e.title.trim() || 'Daily Notes', SCHEMA_LIMITS.ENTRY_TITLE_MAX),
          mood: e.mood,
          weather: e.weather,
          note: clampString(e.note, SCHEMA_LIMITS.ENTRY_NOTE_MAX),
          gratitude: clampString(e.gratitude, SCHEMA_LIMITS.ENTRY_GRATITUDE_MAX),
          sticker: e.sticker,
          waterCups: Math.min(8, Math.max(0, Math.round(e.waterCups))),
          isMemory: Boolean(e.isMemory),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        importCount += 1;
      });

      const existingTasks = new Set(tasks.map((t) => t.id));
      local.tasks.slice(0, 40).forEach((t) => {
        const tid = sanitizeId(t.id);
        if (existingTasks.has(tid)) return;
        batch.set(doc(db, `users/${uid}/tasks/${tid}`), {
          ownerId: uid,
          dateKey: t.dateKey,
          text: clampString(t.text.trim() || 'Task', SCHEMA_LIMITS.TASK_TEXT_MAX),
          timeSlot: clampString(t.timeSlot, SCHEMA_LIMITS.TASK_TIME_MAX),
          endTime: clampString(t.endTime || '', SCHEMA_LIMITS.TASK_TIME_MAX),
          kind: t.kind === 'schedule' ? 'schedule' : 'task',
          priority: t.priority,
          completed: Boolean(t.completed),
          order: Math.min(SCHEMA_LIMITS.TASK_ORDER_MAX, Math.max(0, t.order)),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        importCount += 1;
      });

      const existingHabits = new Set(habits.map((h) => h.id));
      local.habits.slice(0, 20).forEach((h) => {
        const hid = sanitizeId(h.id);
        if (existingHabits.has(hid)) return;
        batch.set(doc(db, `users/${uid}/habits/${hid}`), {
          ownerId: uid,
          name: clampString(h.name, SCHEMA_LIMITS.HABIT_NAME_MAX),
          category: h.category,
          targetPerWeek: Math.min(7, Math.max(1, h.targetPerWeek)),
          completedDates: h.completedDates.slice(0, SCHEMA_LIMITS.HABIT_DATES_MAX),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        importCount += 1;
      });

      const existingGoals = new Set(goals.map((g) => g.id));
      local.goals.slice(0, 20).forEach((g) => {
        const gid = sanitizeId(g.id);
        if (existingGoals.has(gid)) return;
        batch.set(doc(db, `users/${uid}/goals/${gid}`), {
          ownerId: uid,
          scope: g.scope,
          periodKey: g.periodKey,
          title: clampString(g.title, SCHEMA_LIMITS.GOAL_TITLE_MAX),
          category: g.category,
          notes: clampString(g.notes, SCHEMA_LIMITS.GOAL_NOTES_MAX),
          progress: Math.min(100, Math.max(0, g.progress)),
          completed: Boolean(g.completed),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        importCount += 1;
      });

      const existingWeeks = new Set(weeklyPlans.map((w) => w.id));
      local.weeklyPlans.slice(0, 10).forEach((w) => {
        const wid = sanitizeId(w.weekKey || getISOWeekKey(todayKey()));
        if (existingWeeks.has(wid)) return;
        batch.set(doc(db, `users/${uid}/weeklyPlans/${wid}`), {
          ownerId: uid,
          weekKey: wid,
          focus: clampString(w.focus, SCHEMA_LIMITS.WEEK_FOCUS_MAX),
          topPriorities: w.topPriorities.slice(0, SCHEMA_LIMITS.WEEK_PRIORITIES_MAX),
          reflection: clampString(w.reflection, SCHEMA_LIMITS.WEEK_REFLECTION_MAX),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        importCount += 1;
      });

      if (importCount > 0) {
        await batch.commit();
        showSavedFlash(`Imported ${importCount} items`);
      } else {
        showSavedFlash('Already up to date');
      }
      dismissLocalImport();
    } catch (err) {
      setSavingLabel(null);
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  }, [user, entries, tasks, habits, goals, weeklyPlans, showSavedFlash, dismissLocalImport]);

  // Explicit user-triggered starter seeding when cloud book is empty
  const importSampleBook = useCallback(async () => {
    const ownerId = user?.uid || 'local-preview';
    const seedEntries = buildSeedEntries(ownerId);
    const seedTasks = buildSeedTasks(ownerId);
    const seedHabits = buildSeedHabits(ownerId);
    const seedWeeks = buildSeedWeeklyPlans(ownerId);
    const seedGoals = buildSeedGoals(ownerId);

    if (!user || !user.emailVerified) {
      setEntries(seedEntries);
      setTasks(seedTasks);
      setHabits(seedHabits);
      setWeeklyPlans(seedWeeks);
      setGoals(seedGoals);
      showSavedFlash('Starter pages added');
      return;
    }

    try {
      setSavingLabel('Adding starter pages...');
      const checkSnap = await getDocs(
        query(collection(db, `users/${user.uid}/entries`), where('ownerId', '==', user.uid), limit(1))
      );
      if (!checkSnap.empty) {
        showSavedFlash('Pages already exist');
        return;
      }

      const batch = writeBatch(db);
      seedEntries.forEach((e) => {
        batch.set(doc(db, `users/${user.uid}/entries/${sanitizeId(e.id)}`), {
          ownerId: user.uid,
          dateKey: e.dateKey,
          title: e.title,
          mood: e.mood,
          weather: e.weather,
          note: e.note,
          gratitude: e.gratitude,
          sticker: e.sticker,
          waterCups: e.waterCups,
          isMemory: e.isMemory,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      seedTasks.slice(0, 6).forEach((t) => {
        batch.set(doc(db, `users/${user.uid}/tasks/${sanitizeId(t.id)}`), {
          ownerId: user.uid,
          dateKey: t.dateKey,
          text: t.text,
          timeSlot: t.timeSlot,
          endTime: t.endTime,
          kind: t.kind,
          priority: t.priority,
          completed: t.completed,
          order: t.order,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      seedHabits.forEach((h) => {
        batch.set(doc(db, `users/${user.uid}/habits/${sanitizeId(h.id)}`), {
          ownerId: user.uid,
          name: h.name,
          category: h.category,
          targetPerWeek: h.targetPerWeek,
          completedDates: h.completedDates,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      seedWeeks.forEach((w) => {
        batch.set(doc(db, `users/${user.uid}/weeklyPlans/${sanitizeId(w.weekKey)}`), {
          ownerId: user.uid,
          weekKey: w.weekKey,
          focus: w.focus,
          topPriorities: w.topPriorities,
          reflection: w.reflection,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      seedGoals.forEach((g) => {
        batch.set(doc(db, `users/${user.uid}/goals/${sanitizeId(g.id)}`), {
          ownerId: user.uid,
          scope: g.scope,
          periodKey: g.periodKey,
          title: g.title,
          category: g.category,
          notes: g.notes,
          progress: g.progress,
          completed: g.completed,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      showSavedFlash('Starter pages saved');
    } catch (err) {
      setSavingLabel(null);
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
    }
  }, [user, showSavedFlash]);

  const needsEmailVerification = isSignedIn && !emailVerifiedFlag;

  const showImportBanner =
    isSignedIn &&
    emailVerifiedFlag &&
    !loadingCloud &&
    !localImportDismissed &&
    (localHasEdits || entries.length === 0);

  const exportBackupJson = useCallback(() => {
    const payload = {
      app: 'Mochi Bunny Planner',
      version: 2,
      exportedAt: new Date().toISOString(),
      profile,
      entries,
      tasks,
      habits,
      weeklyPlans,
      goals,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mochi-bunny-backup-${todayKey()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [profile, entries, tasks, habits, weeklyPlans, goals]);

  const importBackupJson = useCallback(
    async (rawText: string): Promise<{ ok: boolean; message: string }> => {
      if (rawText.length > 2_000_000) {
        return { ok: false, message: 'Backup file is too large (max 2 MB).' };
      }
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        return { ok: false, message: 'Could not read that file. Please select a valid JSON backup.' };
      }

      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, message: 'Backup format is invalid.' };
      }

      const ownerId = user?.uid || 'local-preview';
      let importedCount = 0;

      if (parsed.profile && typeof parsed.profile === 'object') {
        const p = parsed.profile as Partial<UserProfile>;
        await updateProfilePrefs({
          displayName: p.displayName,
          plannerTitle: p.plannerTitle,
          coverTheme: p.coverTheme,
          cursorStyle: p.cursorStyle,
          dob: p.dob,
          bloodType: p.bloodType,
          pronouns: p.pronouns,
          location: p.location,
          phone: p.phone,
          emergencyName: p.emergencyName,
          emergencyPhone: p.emergencyPhone,
          allergies: p.allergies,
          favoriteDrink: p.favoriteDrink,
          motto: p.motto,
          bio: p.bio,
        });
      }

      const rawEntries = Array.isArray(parsed.entries)
        ? (parsed.entries as Partial<PlannerEntry>[])
            .filter((e) => typeof e.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.dateKey))
            .slice(0, 60)
        : [];
      const rawTasks = Array.isArray(parsed.tasks)
        ? (parsed.tasks as Partial<PlannerTask>[])
            .filter(
              (t) =>
                typeof t.dateKey === 'string' &&
                /^\d{4}-\d{2}-\d{2}$/.test(t.dateKey) &&
                typeof t.text === 'string' &&
                t.text.trim().length > 0
            )
            .slice(0, 80)
        : [];

      const existingEntryKeys = new Set(entries.map((e) => e.dateKey));
      const newEntries = rawEntries
        .filter((e) => !existingEntryKeys.has(e.dateKey as string))
        .map((e) =>
          normalizeEntry({
            ...e,
            id: sanitizeId(e.dateKey as string),
            ownerId,
            dateKey: e.dateKey as string,
          })
        );

      const existingTaskIds = new Set(tasks.map((t) => t.id));
      const newTasks = rawTasks
        .filter((t) => !existingTaskIds.has(String(t.id || '')))
        .map((t, idx) =>
          normalizeTask({
            ...t,
            id: sanitizeId(String(t.id || `imp_t_${Date.now()}_${idx}`)),
            ownerId,
            dateKey: t.dateKey as string,
          })
        );

      if (newEntries.length > 0) {
        setEntries((prev) =>
          [...newEntries, ...prev].sort((a, b) => b.dateKey.localeCompare(a.dateKey))
        );
        importedCount += newEntries.length;
      }
      if (newTasks.length > 0) {
        setTasks((prev) => [...prev, ...newTasks]);
        importedCount += newTasks.length;
      }

      if (!user || !user.emailVerified) {
        setLocalHasEdits(true);
        return {
          ok: true,
          message: `Restored profile & ${importedCount} new planner item${importedCount === 1 ? '' : 's'} locally.`,
        };
      }

      if (newEntries.length > 0 || newTasks.length > 0) {
        const batch = writeBatch(db);
        const uid = user.uid;
        newEntries.slice(0, 40).forEach((e) => {
          batch.set(doc(db, `users/${uid}/entries/${sanitizeId(e.dateKey)}`), {
            ownerId: uid,
            dateKey: e.dateKey,
            title: clampString(e.title.trim() || 'Daily Notes', SCHEMA_LIMITS.ENTRY_TITLE_MAX),
            mood: e.mood,
            weather: e.weather,
            note: clampString(e.note, SCHEMA_LIMITS.ENTRY_NOTE_MAX),
            gratitude: clampString(e.gratitude, SCHEMA_LIMITS.ENTRY_GRATITUDE_MAX),
            sticker: e.sticker,
            waterCups: Math.min(8, Math.max(0, Math.round(e.waterCups))),
            isMemory: Boolean(e.isMemory),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        newTasks.slice(0, 60).forEach((t) => {
          batch.set(doc(db, `users/${uid}/tasks/${sanitizeId(t.id)}`), {
            ownerId: uid,
            dateKey: t.dateKey,
            text: clampString(t.text.trim(), SCHEMA_LIMITS.TASK_TEXT_MAX),
            timeSlot: clampString(t.timeSlot, SCHEMA_LIMITS.TASK_TIME_MAX),
            endTime: clampString(t.endTime || '', SCHEMA_LIMITS.TASK_TIME_MAX),
            kind: t.kind === 'schedule' ? 'schedule' : 'task',
            priority: t.priority,
            completed: Boolean(t.completed),
            order: Math.min(SCHEMA_LIMITS.TASK_ORDER_MAX, Math.max(0, Math.round(t.order))),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
        }
      }

      return {
        ok: true,
        message: `Imported profile & ${importedCount} new planner item${importedCount === 1 ? '' : 's'} into your account.`,
      };
    },
    [user, entries, tasks, updateProfilePrefs]
  );

  return {
    user,
    authReady,
    authBusy,
    authError,
    clearAuthError,
    needsEmailVerification,
    loadingCloud,
    syncError,
    savingLabel,
    isOnline,
    isSignedIn,
    isDemoMode,
    showImportBanner,
    profile,
    entries,
    tasks,
    habits,
    weeklyPlans,
    goals,
    enterDemoMode,
    exitDemoMode,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    refreshVerificationStatus,
    signOutUser,
    dismissLocalImport,
    updateProfilePrefs,
    recordVisitedDate,
    fetchEntryIfNeeded,
    upsertEntry,
    deleteEntry,
    addTask,
    toggleTask,
    deleteTask,
    moveOrCopyTask,
    moveOrCopyEntry,
    undoToast,
    runUndo,
    dismissUndo,
    addHabit,
    toggleHabitDate,
    deleteHabit,
    upsertWeeklyPlan,
    addGoal,
    updateGoalProgress,
    deleteGoal,
    importLocalPreviewToCloud,
    importSampleBook,
    exportBackupJson,
    importBackupJson,
  };
}
