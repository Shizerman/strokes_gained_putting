import Database from 'better-sqlite3'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const dbPath = join(__dirname, '../../data/putting-tracker.db')
const db = new Database(dbPath)

console.log('Initializing database...')

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS rounds (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    course_name TEXT NOT NULL,
    notes TEXT,
    total_sg_putting REAL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS putts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    round_id INTEGER NOT NULL,
    hole_number INTEGER NOT NULL CHECK(hole_number >= 1 AND hole_number <= 18),
    start_distance_feet REAL NOT NULL CHECK(start_distance_feet > 0),
    putts_taken INTEGER NOT NULL CHECK(putts_taken > 0),
    end_distance_feet REAL NOT NULL CHECK(end_distance_feet >= 0),
    sg_value REAL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (round_id) REFERENCES rounds(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS pga_baseline (
    distance_feet INTEGER PRIMARY KEY,
    expected_strokes REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS scratch_baseline (
    distance_feet INTEGER PRIMARY KEY,
    expected_strokes REAL NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_putts_round_id ON putts(round_id);
  CREATE INDEX IF NOT EXISTS idx_rounds_date ON rounds(date);
  CREATE INDEX IF NOT EXISTS idx_rounds_course ON rounds(course_name);
`)

console.log('Tables created successfully')

// Load baseline data
function loadBaseline(filepath, tableName) {
  const data = fs.readFileSync(filepath, 'utf-8')
  const lines = data.trim().split('\n')
  
  // Skip header
  const rows = lines.slice(1).map(line => {
    const [distance, strokes] = line.split(',')
    return [parseInt(distance), parseFloat(strokes)]
  })

  const insert = db.prepare(`INSERT OR REPLACE INTO ${tableName} (distance_feet, expected_strokes) VALUES (?, ?)`)
  
  const insertMany = db.transaction((rows) => {
    for (const row of rows) {
      insert.run(row)
    }
  })

  insertMany(rows)
  console.log(`Loaded ${rows.length} rows into ${tableName}`)
}

const pgaPath = join(__dirname, '../../data/baselines/pga_baseline.csv')
const scratchPath = join(__dirname, '../../data/baselines/scratch_baseline.csv')

if (fs.existsSync(pgaPath)) {
  loadBaseline(pgaPath, 'pga_baseline')
} else {
  console.log('Warning: PGA baseline file not found')
}

if (fs.existsSync(scratchPath)) {
  loadBaseline(scratchPath, 'scratch_baseline')
} else {
  console.log('Warning: Scratch baseline file not found')
}

// Load sample data
console.log('Loading sample rounds...')

const sampleRounds = [
  { date: '2026-01-15', course_name: 'Pebble Beach', notes: 'Windy conditions' },
  { date: '2026-01-22', course_name: 'Torrey Pines', notes: '' },
  { date: '2026-01-29', course_name: 'Pebble Beach', notes: 'Morning round' }
]

const insertRound = db.prepare('INSERT INTO rounds (date, course_name, notes) VALUES (?, ?, ?)')
const insertPutt = db.prepare(`
  INSERT INTO putts (round_id, hole_number, start_distance_feet, putts_taken, end_distance_feet)
  VALUES (?, ?, ?, ?, ?)
`)

for (const round of sampleRounds) {
  const result = insertRound.run(round.date, round.course_name, round.notes)
  const roundId = result.lastInsertRowid

  // Add sample putts for each hole
  for (let hole = 1; hole <= 18; hole++) {
    const distance = Math.floor(Math.random() * 30) + 3 // 3-33 feet
    const made = Math.random() > 0.3
    const endDistance = made ? 0 : Math.floor(Math.random() * 3) + 1
    const putts = made ? 1 : (Math.random() > 0.5 ? 2 : 1)

    insertPutt.run(roundId, hole, distance, putts, endDistance)
  }
}

console.log('Sample data loaded')
console.log('Database initialization complete!')

db.close()
