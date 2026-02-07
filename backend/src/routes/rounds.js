import express from 'express'
import db from '../db/database.js'

const router = express.Router()

// Get all rounds with optional filters
router.get('/', (req, res) => {
  try {
    const { limit, course, date_from, date_to } = req.query
    
    let query = `
      SELECT 
        r.*,
        COUNT(p.id) as putt_count
      FROM rounds r
      LEFT JOIN putts p ON r.id = p.round_id
      WHERE 1=1
    `
    const params = []

    if (course) {
      query += ' AND r.course_name = ?'
      params.push(course)
    }

    if (date_from) {
      query += ' AND r.date >= ?'
      params.push(date_from)
    }

    if (date_to) {
      query += ' AND r.date <= ?'
      params.push(date_to)
    }

    query += ' GROUP BY r.id ORDER BY r.date DESC'

    if (limit) {
      query += ' LIMIT ?'
      params.push(parseInt(limit))
    }

    const rounds = db.prepare(query).all(...params)
    res.json(rounds)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Get single round with putts
router.get('/:id', (req, res) => {
  try {
    const round = db.prepare('SELECT * FROM rounds WHERE id = ?').get(req.params.id)
    
    if (!round) {
      return res.status(404).json({ error: 'Round not found' })
    }

    const putts = db.prepare('SELECT * FROM putts WHERE round_id = ? ORDER BY hole_number').all(req.params.id)
    
    res.json({ ...round, putts })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Create new round
router.post('/', (req, res) => {
  try {
    const { date, course_name, notes } = req.body

    if (!date || !course_name) {
      return res.status(400).json({ error: 'Date and course name are required' })
    }

    const stmt = db.prepare(`
      INSERT INTO rounds (date, course_name, notes)
      VALUES (?, ?, ?)
    `)
    
    const result = stmt.run(date, course_name, notes || null)
    
    res.status(201).json({ id: result.lastInsertRowid })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Update round
router.put('/:id', (req, res) => {
  try {
    const { date, course_name, notes } = req.body

    const stmt = db.prepare(`
      UPDATE rounds 
      SET date = ?, course_name = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `)
    
    const result = stmt.run(date, course_name, notes || null, req.params.id)
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Round not found' })
    }

    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Delete round (and associated putts via CASCADE)
router.delete('/:id', (req, res) => {
  try {
    const stmt = db.prepare('DELETE FROM rounds WHERE id = ?')
    const result = stmt.run(req.params.id)
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Round not found' })
    }

    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

export default router
