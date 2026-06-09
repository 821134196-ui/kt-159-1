import { openDB as openIDB, IDBPDatabase } from 'idb'
import type { CanvasDocument } from '@/types/canvas'

const DB_NAME = 'whiteboard-db'
const DB_VERSION = 1

let dbInstance: IDBPDatabase | null = null

export async function initDB(): Promise<IDBPDatabase> {
  if (dbInstance) return dbInstance
  dbInstance = await openIDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('documents')) {
        db.createObjectStore('documents', { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' })
      }
    },
  })
  return dbInstance
}

export async function saveDocument(doc: CanvasDocument): Promise<void> {
  const db = await initDB()
  const tx = db.transaction('documents', 'readwrite')
  await tx.store.put(doc)
  await tx.done
}

export async function getDocument(id: string): Promise<CanvasDocument | undefined> {
  const db = await initDB()
  return db.get('documents', id)
}

export async function listDocuments(): Promise<CanvasDocument[]> {
  const db = await initDB()
  return db.getAll('documents')
}

export async function deleteDocument(id: string): Promise<void> {
  const db = await initDB()
  const tx = db.transaction('documents', 'readwrite')
  await tx.store.delete(id)
  await tx.done
}

export async function saveSetting(key: string, value: unknown): Promise<void> {
  const db = await initDB()
  const tx = db.transaction('settings', 'readwrite')
  await tx.store.put({ key, value })
  await tx.done
}

export async function getSetting<T = unknown>(key: string): Promise<T | undefined> {
  const db = await initDB()
  const result = await db.get('settings', key)
  return result?.value
}
