// BeABetterFootballer — offline-first database, no dependencies.
// Keep personal measurements in a private import file, not public source code.
export const DB_NAME = 'BeABetterFootballer';
export const DB_VERSION = 1;

export const schema = {
  profile: [], settings: [], equipment: ['category'],
  seasons: ['startDate'], phases: ['seasonId', 'startDate'],
  calendar: ['date', 'type', 'status', 'templateId'],
  recurringEvents: ['type'], exercises: ['category', 'equipmentId'],
  programs: ['category', 'phaseId'], workoutTemplates: ['programId'],
  workouts: ['date', 'templateId', 'calendarId', 'status'],
  workoutSets: ['workoutId', 'exerciseId', 'date'],
  testDefinitions: ['category'], testResults: ['testId', 'date'],
  assessments: ['date'], measurements: ['date', 'metric', 'assessmentId'],
  matches: ['date', 'seasonId'], matchReviews: ['matchId', 'date'],
  coachFeedback: ['date', 'matchId'], skillRatings: ['date', 'position'],
  goals: ['status', 'dueDate'], lessons: ['category', 'position'],
  quizQuestions: ['lessonId'], quizAttempts: ['date', 'lessonId'],
  media: ['category', 'exerciseId', 'matchId'],
  foods: ['category'], meals: ['date'], mealItems: ['mealId', 'foodId'],
  nutritionTargets: ['dayType'], hydration: ['date'],
  recipes: ['category'], shoppingLists: ['date'], shoppingItems: ['listId'],
  readiness: ['date'], sleep: ['date'], trainingLoad: ['date', 'workoutId'],
  recovery: ['date'], injuries: ['date', 'status'], cycleLogs: ['date'],
  wearableLogs: ['date', 'source'], journal: ['date'],
  habits: ['category'], habitLogs: ['date', 'habitId'],
  challengeTemplates: ['category'], challenges: ['startDate', 'status'],
  challengeLogs: ['date', 'challengeId'], achievements: ['date'],
  xpEvents: ['date'], reports: ['date', 'type'], insights: ['date'],
  careerHistory: ['startDate'], clubs: ['country'], contacts: ['clubId'],
  trials: ['date', 'clubId'], portfolio: ['category'],
  notifications: ['scheduledAt', 'status'], scienceReferences: ['category'],
  progressionRules: ['category'], plannerDecisions: ['date'],
  attachments: ['entityId', 'category'], meta: []
} as const;

export type StoreName = keyof typeof schema;
export type Row = { id: string; createdAt?: string; updatedAt?: string; [key: string]: unknown };
export type Backup = { app: typeof DB_NAME; version: number; exportedAt: string; stores: Partial<Record<StoreName, Row[]>> };
const names = Object.keys(schema) as StoreName[];
let pending: Promise<IDBDatabase> | undefined;

export function openDB(): Promise<IDBDatabase> {
  if (pending) return pending;
  pending = new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      // Add new stores/indexes in future versions without deleting user data.
      for (const name of names) {
        const store = db.objectStoreNames.contains(name)
          ? req.transaction!.objectStore(name)
          : db.createObjectStore(name, { keyPath: 'id' });
        for (const index of schema[name]) {
          if (!store.indexNames.contains(index)) store.createIndex(index, index);
        }
      }
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Close other app tabs before updating the database.'));
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => { db.close(); pending = undefined; };
      resolve(db);
    };
  }).catch(err => { pending = undefined; throw err; });
  return pending;
}

function result<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function completed(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('Transaction failed'));
  });
}
export async function get<T extends Row = Row>(store: StoreName, id: string): Promise<T | undefined> {
  const db = await openDB();
  return result(db.transaction(store).objectStore(store).get(id));
}
export async function getAll<T extends Row = Row>(store: StoreName): Promise<T[]> {
  const db = await openDB();
  return result(db.transaction(store).objectStore(store).getAll());
}
export async function byIndex<T extends Row = Row>(store: StoreName, index: string, key: IDBValidKey | IDBKeyRange): Promise<T[]> {
  const db = await openDB();
  return result(db.transaction(store).objectStore(store).index(index).getAll(key));
}
export async function save<T extends Row>(store: StoreName, row: T): Promise<T> {
  const db = await openDB();
  const tx = db.transaction(store, 'readwrite');
  const done = completed(tx);
  const objectStore = tx.objectStore(store);
  const previous = await result(objectStore.get(row.id));
  const now = new Date().toISOString();
  const value = { ...row, createdAt: previous?.createdAt ?? row.createdAt ?? now, updatedAt: now };
  objectStore.put(value);
  await done;
  return value;
}
export async function remove(store: StoreName, id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(store, 'readwrite');
  const done = completed(tx);
  tx.objectStore(store).delete(id);
  await done;
}
export const newId = () => crypto.randomUUID();

export async function exportBackup(): Promise<Backup> {
  const db = await openDB();
  const tx = db.transaction(names, 'readonly');
  const done = completed(tx);
  const entries = await Promise.all(names.map(async name => [name, await result(tx.objectStore(name).getAll())] as const));
  await done;
  return { app: DB_NAME, version: DB_VERSION, exportedAt: new Date().toISOString(), stores: Object.fromEntries(entries) };
}

// Merge only missing IDs: importing twice does not overwrite existing data.
export async function importBackup(input: Backup): Promise<void> {
  if (input?.app !== DB_NAME || input.version !== DB_VERSION || !input.stores || typeof input.stores !== 'object' || Array.isArray(input.stores)) {
    throw new Error('Invalid or incompatible backup');
  }
  const entries = Object.entries(input.stores);
  for (const [name, rows] of entries) {
    if (!names.includes(name as StoreName) || !Array.isArray(rows) ||
        rows.some(row => !row || typeof row.id !== 'string' || !row.id.trim())) {
      throw new Error('Invalid backup store: ' + name);
    }
  }
  const db = await openDB();
  const tx = db.transaction(names, 'readwrite');
  const done = completed(tx);
  try {
    await Promise.all(entries.flatMap(([name, rows]) => rows.map(async row => {
      const store = tx.objectStore(name);
      const old = await result(store.get(row.id));
      if (!old) store.add(row);
    })));
  } catch (error) {
    try { tx.abort(); } catch { /* already closed */ }
    await done.catch(() => undefined);
    throw error;
  }
  await done;
}

// JSON backup supports binary attachments through explicit base64 encoding.
export async function backupJSON(): Promise<string> {
  const backup = await exportBackup();
  for (const row of backup.stores.attachments ?? []) {
    if (row.data instanceof Blob) {
      const bytes = new Uint8Array(await row.data.arrayBuffer());
      let binary = '';
      for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      row.data = { encoding: 'base64', mimeType: row.data.type, value: btoa(binary) };
    }
  }
  return JSON.stringify(backup, null, 2);
}
export async function restoreJSON(json: string): Promise<void> {
  const backup = JSON.parse(json) as Backup;
  for (const row of backup.stores?.attachments ?? []) {
    const data = row.data as { encoding?: string; mimeType?: string; value?: string } | undefined;
    if (data?.encoding === 'base64' && typeof data.value === 'string') {
      row.data = new Blob([Uint8Array.from(atob(data.value), c => c.charCodeAt(0))], { type: data.mimeType });
    }
  }
  await importBackup(backup);
}

export async function requestPersistentStorage(): Promise<boolean> {
  return navigator.storage?.persist ? navigator.storage.persist() : false;
}
