import express from 'express'
import db from '../db/database.js'

const router = express.Router()

// Helper function to get expected strokes from baseline
function getExpectedStrokes(distance, baseline = 'pga') {
  const tableName = baseline === 'pga' ? 'pga_baseline' : 'scratch_baseline'
  
  // Round to nearest integer distance
  const roundedDist = Math.round(distance)
  
  // Get exact match or interpolate
  const exact = db.prepare(`SELECT expected_strokes FROM ${tableName} WHERE distance_feet = ?`).get(roundedDist)
  
  if (exact) {
    return exact.expected_strokes
  }

  // Interpolate between nearest values
  const lower = db.prepare(`SELECT * FROM ${tableName} WHERE distance_feet <= ? ORDER BY distance_feet DESC LIMIT 1`).get(roundedDist)
  const upper = db.prepare(`SELECT * FROM ${tableName} WHERE distance_feet >= ? ORDER BY distance_feet ASC LIMIT 1`).get(roundedDist)

  if (!lower && !upper) return 2.0 // Fallback
  if (!lower) return upper.expected_strokes
  if (!upper) return lower.expected_strokes

  // Linear interpolation
  const ratio = (distance - lower.distance_feet) / (upper.distance_feet - lower.distance_feet)
  return lower.expected_strokes + ratio * (upper.expected_strokes - lower.expected_strokes)
}

// Calculate SG for a putt
function calculateSG(startDist, endDist, puttsTaken, baseline = 'pga') {
  const startExpected = getExpectedStrokes(startDist, baseline)
  const endExpected = getExpectedStrokes(endDist, baseline)
  return startExpected - endExpected - puttsTaken
}

// Bulk create putts for a round
router.post('/bulk', (req, res) => {
  try {
    const { round_id, putts, baseline = 'pga' } = req.body

    if (!round_id || !putts || !Array.isArray(putts)) {
      return res.status(400).json({ error: 'round_id and putts array required' })
    }

    // Delete existing putts for this round
    db.prepare('DELETE FROM putts WHERE round_id = ?').run(round_id)

    // Insert new putts
    const insert = db.prepare(`
      INSERT INTO putts (round_id, hole_number, start_distance_feet, putts_taken, end_distance_feet, sg_value)
      VALUES (?, ?, ?, ?, ?, ?)
    `)

    let totalSG = 0
    const insertMany = db.transaction((putts) => {
      for (const putt of putts) {
        const sg = calculateSG(
          putt.start_distance_feet,
          putt.end_distance_feet,
          putt.putts_taken,
          baseline
        )
        totalSG += sg

        insert.run(
          round_id,
          putt.hole_number,
          putt.start_distance_feet,
          putt.putts_taken,
          putt.end_distance_feet,
          sg
        )
      }
    })

    insertMany(putts)

    // Update round total SG
    db.prepare('UPDATE rounds SET total_sg_putting = ? WHERE id = ?').run(totalSG, round_id)

    res.status(201).json({ success: true, totalSG })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Update single putt
router.put('/:id', (req, res) => {
  try {
    const { start_distance_feet, putts_taken, end_distance_feet, baseline = 'pga' } = req.body

    const sg = calculateSG(start_distance_feet, end_distance_feet, putts_taken, baseline)

    const stmt = db.prepare(`
      UPDATE putts
      SET start_distance_feet = ?, putts_taken = ?, end_distance_feet = ?, sg_value = ?
      WHERE id = ?
    `)

    const result = stmt.run(start_distance_feet, putts_taken, end_distance_feet, sg, req.params.id)

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Putt not found' })
    }

    // Recalculate round total
    const putt = db.prepare('SELECT round_id FROM putts WHERE id = ?').get(req.params.id)
    const roundTotal = db.prepare('SELECT SUM(sg_value) as total FROM putts WHERE round_id = ?').get(putt.round_id)
    db.prepare('UPDATE rounds SET total_sg_putting = ? WHERE id = ?').run(roundTotal.total, putt.round_id)

    res.json({ success: true, sg })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Delete putt
router.delete('/:id', (req, res) => {
  try {
    const putt = db.prepare('SELECT round_id FROM putts WHERE id = ?').get(req.params.id)
    
    if (!putt) {
      return res.status(404).json({ error: 'Putt not found' })
    }

    db.prepare('DELETE FROM putts WHERE id = ?').run(req.params.id)

    // Recalculate round total
    const roundTotal = db.prepare('SELECT SUM(sg_value) as total FROM putts WHERE round_id = ?').get(putt.round_id)
    db.prepare('UPDATE rounds SET total_sg_putting = ? WHERE id = ?').run(roundTotal.total || 0, putt.round_id)

    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

export default router
