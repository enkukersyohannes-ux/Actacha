import { openDB } from 'idb';

// Neutral IndexedDB name so storage inspection reveals nothing sensitive
const DB_NAME = 'calc_local_cache_v1';
const DB_VERSION = 1;
const META_STORE = 'meta';
const ITEMS_STORE = 'entries';

async function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(ITEMS_STORE)) {
        db.createObjectStore(ITEMS_STORE, { keyPath: 'id' });
      }
    },
  });
}

export async function getVaultMeta() {
  const db = await getDb();
  return db.get(META_STORE, 'vault_meta');
}

export async function saveVaultMeta(meta) {
  const db = await getDb();
  return db.put(META_STORE, { id: 'vault_meta', ...meta });
}

export async function listEncryptedItems() {
  const db = await getDb();
  const items = await db.getAll(ITEMS_STORE);
  return items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function putEncryptedItem(record) {
  const db = await getDb();
  return db.put(ITEMS_STORE, record);
}

export async function deleteEncryptedItem(id) {
  const db = await getDb();
  return db.delete(ITEMS_STORE, id);
}

export async function wipeVaultDb() {
  const db = await getDb();
  const tx = db.transaction([META_STORE, ITEMS_STORE], 'readwrite');
  await Promise.all([
    tx.objectStore(META_STORE).clear(),
    tx.objectStore(ITEMS_STORE).clear(),
    tx.done,
  ]);
}
