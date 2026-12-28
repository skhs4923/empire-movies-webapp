// Automated security rules tests for Empire Movies (run with Firebase Firestore Emulator).
// Usage: npx firebase-tools emulators:exec --only firestore "npx tsx --test firestore.rules.test.ts"
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { after, beforeEach, describe, it } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

const PROJECT_ID = 'empire-movies-4923';
let testEnv: RulesTestEnvironment;

const rules = fs.readFileSync('firestore.rules', 'utf8');

describe('Empire Movies firestore.rules', async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules, host: '127.0.0.1', port: 8080 },
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  after(async () => {
    await testEnv.cleanup();
  });

  it('denies unauthenticated read and write globally', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonDb, 'users/alice')));
    await assertFails(setDoc(doc(anonDb, 'users/alice/watchlist/m1'), { movieId: 'archive:detour_1945' }));
  });

  it('denies cross-user reads and writes', async () => {
    const bobDb = testEnv.authenticatedContext('bob', { email_verified: true }).firestore();
    await assertFails(getDoc(doc(bobDb, 'users/alice/watchlist/archive_detour_1945')));
    await assertFails(
      setDoc(doc(bobDb, 'users/alice/watchlist/archive_detour_1945'), {
        movieId: 'archive:detour_1945',
        title: 'Detour',
        source: 'archive',
        availability: 'watch_free',
        addedAt: Date.now(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('denies writes when email_verified is false', async () => {
    const unverifiedDb = testEnv.authenticatedContext('alice', { email_verified: false }).firestore();
    await assertFails(
      setDoc(doc(unverifiedDb, 'users/alice/watchlist/archive_detour_1945'), {
        movieId: 'archive:detour_1945',
        title: 'Detour',
        source: 'archive',
        availability: 'watch_free',
        addedAt: Date.now(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('allows verified owner to write valid watchlist item', async () => {
    const aliceDb = testEnv.authenticatedContext('alice', { email_verified: true }).firestore();
    await assertSucceeds(
      setDoc(doc(aliceDb, 'users/alice/watchlist/archive_detour_1945'), {
        movieId: 'archive:detour_1945',
        title: 'Detour',
        year: 1945,
        posterUrl: 'https://archive.org/services/img/detour_1945',
        source: 'archive',
        availability: 'watch_free',
        genres: ['Noir', 'Thriller'],
        addedAt: Date.now(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(getDoc(doc(aliceDb, 'users/alice/watchlist/archive_detour_1945')));
  });

  it('rejects arbitrary extra fields on watchlist write', async () => {
    const aliceDb = testEnv.authenticatedContext('alice', { email_verified: true }).firestore();
    await assertFails(
      setDoc(doc(aliceDb, 'users/alice/watchlist/archive_detour_1945'), {
        movieId: 'archive:detour_1945',
        title: 'Detour',
        source: 'archive',
        availability: 'watch_free',
        addedAt: Date.now(),
        isAdmin: true,
      })
    );
  });

  it('allows verified owner to save valid continueWatching checkpoint', async () => {
    const aliceDb = testEnv.authenticatedContext('alice', { email_verified: true }).firestore();
    await assertSucceeds(
      setDoc(doc(aliceDb, 'users/alice/continueWatching/archive_detour_1945'), {
        movieId: 'archive:detour_1945',
        title: 'Detour',
        year: 1945,
        posterUrl: 'https://archive.org/services/img/detour_1945',
        source: 'archive',
        availability: 'watch_free',
        positionSec: 120,
        durationSec: 4080,
        updatedAt: Date.now(),
      })
    );
  });
});
