import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

export function openDatabase(filename) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true })

  const database = new Database(filename)
  database.exec(`
    CREATE TABLE IF NOT EXISTS reservations (
      seat_id INTEGER PRIMARY KEY,
      customer TEXT NOT NULL,
      reserved_at TEXT NOT NULL
    )
  `)
  return database
}
