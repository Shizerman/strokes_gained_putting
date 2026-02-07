import express from 'express'
import db from '../db/database.js'

const router = express.Router()

// Get baseline data
router.get('/:type', (req, res) => {
  try {
    const { type } = req.params

    if (type !== 'pga' && type !== 'scratch') {
      return res.status(400).json({ error: 'Invalid baseline type. Use "pga" or "scratch"' })
    }

    const tableName = type === 'pga' ? 'pga_baseline' : 'scratch_baseline'
    
    const baseline = db.prepare(`
      SELECT distance_feet, expected_strokes
      FROM ${tableName}
      ORDER BY distance_feet
    `).all()

    res.json(baseline)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

export default router
