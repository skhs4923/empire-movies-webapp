import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { docIdFromMovieId } from '../lib/format.ts';
import type {
  ContinueWatchingItem,
  MovieCollection,
  MovieSummary,
  UserPreferences,
  WatchHistoryItem,
  WatchlistItem,
} from '../types/movie.ts';

const PREFS_KEY = 'empire-movies:prefs';
const LOCAL_RESUME_KEY = 'empire-movies:resume';

const DEFAULT_PREFS: UserPreferences = {
  subtitleSize: 'md',
  defaultQuality: 'auto',
  autoplayNext: true,
  accent: 'amber',
};

function loadLocalPrefs(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

function loadLocalResume(): Record<string, ContinueWatchingItem> {
  try {
    const raw = localStorage.getItem(LOCAL_RESUME_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ContinueWatchingItem>) : {};
  } catch {
    return {};
  }
}

function cleanPosterUrl(raw: string | null | undefined, maxLen = 600): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || !parsed.hostname.includes('.')) return null;
    if (parsed.href.length > maxLen) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function cleanGenres(raw: string[]): string[] {
  return raw
    .map((g) => g.trim().slice(0, 40))
    .filter((g) => g.length >= 1)
    .slice(0, 6);
}

function clampSec(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(86400, Math.round(val)));
}

export function useLibrary() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsExternalSignIn, setNeedsExternalSignIn] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [collections, setCollections] = useState<MovieCollection[]>([]);
  const [continueWatching, setContinueWatching] = useState<ContinueWatchingItem[]>(() =>
    Object.values(loadLocalResume()).sort((a, b) => b.updatedAt - a.updatedAt)
  );
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);
  const [prefs, setPrefs] = useState<UserPreferences>(loadLocalPrefs);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', prefs.accent);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {}
  }, [prefs]);

  useEffect(() => {
    let unsubs: Unsubscribe[] = [];
    const clearUnsubs = () => {
      unsubs.forEach((u) => u());
      unsubs = [];
    };

    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      clearUnsubs();
      setUser(nextUser);
      setAuthReady(true);
      setSyncError(null);

      if (!nextUser) {
        setWatchlist([]);
        setCollections([]);
        setHistory([]);
        setContinueWatching(
          Object.values(loadLocalResume()).sort((a, b) => b.updatedAt - a.updatedAt)
        );
        return;
      }

      const uid = nextUser.uid;
      const safeName = (nextUser.displayName || 'Empire Viewer').trim().slice(0, 120) || 'Empire Viewer';
      const safePhoto = cleanPosterUrl(nextUser.photoURL, 500);

      setDoc(
        doc(db, 'users', uid),
        {
          displayName: safeName,
          photoURL: safePhoto,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).catch((err) => {
        console.warn('Profile sync skipped:', err);
      });

      unsubs.push(
        onSnapshot(
          collection(db, 'users', uid, 'watchlist'),
          (snap) => {
            const list = snap.docs
              .map((d) => d.data() as WatchlistItem)
              .sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
            setWatchlist(list);
          },
          (err) => {
            setSyncError('Cloud watchlist sync unavailable.');
            try {
              handleFirestoreError(err, OperationType.LIST, `users/${uid}/watchlist`);
            } catch {}
          }
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'users', uid, 'collections'),
          (snap) => {
            const list = snap.docs
              .map((d) => d.data() as MovieCollection)
              .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
            setCollections(list);
          },
          (err) => {
            try {
              handleFirestoreError(err, OperationType.LIST, `users/${uid}/collections`);
            } catch {}
          }
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'users', uid, 'continueWatching'),
          (snap) => {
            const list = snap.docs
              .map((d) => d.data() as ContinueWatchingItem)
              .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
            setContinueWatching(list);
          },
          (err) => {
            try {
              handleFirestoreError(err, OperationType.LIST, `users/${uid}/continueWatching`);
            } catch {}
          }
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'users', uid, 'watchHistory'),
          (snap) => {
            const list = snap.docs
              .map((d) => d.data() as WatchHistoryItem)
              .sort((a, b) => (b.watchedAt || 0) - (a.watchedAt || 0));
            setHistory(list);
          },
          (err) => {
            try {
              handleFirestoreError(err, OperationType.LIST, `users/${uid}/watchHistory`);
            } catch {}
          }
        )
      );
    });

    return () => {
      unsubAuth();
      clearUnsubs();
    };
  }, []);

  const signIn = useCallback(async (): Promise<User | null> => {
    setAuthError(null);
    setNeedsExternalSignIn(false);

    const url = new URL(window.location.href);
    if (url.hostname === '127.0.0.1') {
      url.hostname = 'localhost';
      window.location.replace(url.toString());
      return null;
    }

    if (window.self !== window.top) {
      setNeedsExternalSignIn(true);
      setAuthError('Open Empire Movies in a standalone browser tab to complete Google Sign-In.');
      return null;
    }

    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } catch (err) {
      const code = (err as { code?: string }).code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setNeedsExternalSignIn(true);
        setAuthError(
          code === 'auth/unauthorized-domain'
            ? 'This domain is not yet authorized in Firebase Auth.'
            : 'Sign-in popup was blocked or closed. Please retry or open in a new tab.'
        );
      } else {
        setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
      }
      return null;
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const toggleWatchlist = useCallback(
    async (movie: MovieSummary) => {
      let currentUser = auth.currentUser;
      if (!currentUser) {
        currentUser = await signIn();
        if (!currentUser) return;
      }
      const id = docIdFromMovieId(movie.id);
      const ref = doc(db, 'users', currentUser.uid, 'watchlist', id);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await deleteDoc(ref);
        } else {
          const item: WatchlistItem = {
            movieId: movie.id,
            title: movie.title.trim().slice(0, 160) || 'Untitled',
            year: movie.year ?? null,
            posterUrl: cleanPosterUrl(movie.posterUrl),
            source: movie.source,
            availability: movie.availability,
            genres: cleanGenres(movie.genres),
            addedAt: Date.now(),
          };
          await setDoc(ref, { ...item, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}/watchlist/${id}`);
      }
    },
    [signIn]
  );

  const createCollection = useCallback(
    async (name: string, description = '') => {
      let currentUser = auth.currentUser;
      if (!currentUser) {
        currentUser = await signIn();
        if (!currentUser) return;
      }
      const cleanName = name.trim().slice(0, 60);
      if (!cleanName) return;
      const now = Date.now();
      const colId = `col_${now}`;
      const col: MovieCollection = {
        id: colId,
        name: cleanName,
        description: description.trim().slice(0, 200),
        movieIds: [],
        createdAt: now,
        updatedAt: now,
      };
      try {
        await setDoc(doc(db, 'users', currentUser.uid, 'collections', colId), {
          ...col,
          serverCreatedAt: serverTimestamp(),
          serverUpdatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${currentUser.uid}/collections/${colId}`);
      }
    },
    [signIn]
  );

  const addMovieToCollection = useCallback(
    async (collectionId: string, movieId: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        await signIn();
        return;
      }
      const target = collections.find((c) => c.id === collectionId);
      if (!target) return;
      const itemDocId = docIdFromMovieId(movieId);
      const nextCount = target.movieIds.includes(movieId)
        ? target.movieIds.length
        : Math.min(200, target.movieIds.length + 1);
      const nextIds = Array.from(new Set([...target.movieIds, movieId])).slice(0, 20);
      try {
        // Store verified membership item in subcollection (strictly validated per doc)
        await setDoc(
          doc(db, 'users', currentUser.uid, 'collections', collectionId, 'items', itemDocId),
          { movieId, addedAt: Date.now() },
          { merge: true }
        );
        // Refresh only mutable fields without spreading stale/pending serverTimestamps
        await setDoc(
          doc(db, 'users', currentUser.uid, 'collections', collectionId),
          {
            movieIds: nextIds,
            itemCount: nextCount,
            updatedAt: Date.now(),
            serverUpdatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}/collections/${collectionId}`);
      }
    },
    [collections, signIn]
  );

  const saveProgress = useCallback(
    async (movie: MovieSummary, positionSec: number, durationSec: number) => {
      if (!Number.isFinite(positionSec) || positionSec < 5) return;
      const safeDur = clampSec(durationSec);
      const safePos = safeDur > 0 ? Math.min(clampSec(positionSec), safeDur + 60) : clampSec(positionSec);
      const item: ContinueWatchingItem = {
        movieId: movie.id,
        title: movie.title.trim().slice(0, 160) || 'Untitled',
        year: movie.year ?? null,
        posterUrl: cleanPosterUrl(movie.posterUrl),
        source: movie.source,
        availability: movie.availability,
        positionSec: safePos,
        durationSec: safeDur,
        updatedAt: Date.now(),
      };

      try {
        const local = loadLocalResume();
        local[movie.id] = item;
        localStorage.setItem(LOCAL_RESUME_KEY, JSON.stringify(local));
      } catch {}

      setContinueWatching((prev) => {
        const others = prev.filter((p) => p.movieId !== movie.id);
        return [item, ...others].slice(0, 24);
      });

      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const id = docIdFromMovieId(movie.id);
      try {
        await setDoc(doc(db, 'users', currentUser.uid, 'continueWatching', id), item, { merge: true });
        if (safeDur > 0 && safePos / safeDur >= 0.08) {
          const hist: WatchHistoryItem = {
            movieId: movie.id,
            title: item.title,
            year: item.year,
            posterUrl: item.posterUrl,
            source: item.source,
            availability: item.availability,
            watchedAt: Date.now(),
            completedPercent: Math.min(100, Math.round((safePos / safeDur) * 100)),
          };
          await setDoc(doc(db, 'users', currentUser.uid, 'watchHistory', id), hist, { merge: true });
        }
      } catch (err) {
        console.warn('Progress sync skipped:', err);
      }
    },
    []
  );

  const getResumePosition = useCallback(
    (movieId: string): number => {
      const found = continueWatching.find((c) => c.movieId === movieId);
      if (!found) return 0;
      if (found.durationSec > 0 && found.positionSec / found.durationSec > 0.96) return 0;
      return found.positionSec;
    },
    [continueWatching]
  );

  const clearLocalCache = useCallback(() => {
    try {
      localStorage.removeItem(LOCAL_RESUME_KEY);
      if (!auth.currentUser) setContinueWatching([]);
    } catch {}
  }, []);

  const isInWatchlist = useCallback(
    (movieId: string) => watchlist.some((w) => w.movieId === movieId),
    [watchlist]
  );

  return {
    user,
    authReady,
    authError,
    needsExternalSignIn,
    syncError,
    watchlist,
    collections,
    continueWatching,
    history,
    prefs,
    setPrefs,
    signIn,
    signOutUser,
    toggleWatchlist,
    isInWatchlist,
    createCollection,
    addMovieToCollection,
    saveProgress,
    getResumePosition,
    clearLocalCache,
  };
}
