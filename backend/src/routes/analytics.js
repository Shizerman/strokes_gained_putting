import express from 'express'
import db from '../db/database.js'

const router = express.Router()

// Distance bins configuration
const DISTANCE_BINS = [
  { label: '0-3 ft', min: 0, max: 3 },
  { label: '3-6 ft', min: 3, max: 6 },
  { label: '6-10 ft', min: 6, max: 10 },
  { label: '10-15 ft', min: 10, max: 15 },
  { label: '15-25 ft', min: 15, max: 25 },
  { label: '25+ ft', min: 25, max: 999 }
]

// Helper to apply time filter
function getTimeFilter(period) {
  const now = new Date()
  switch (period) {
    case '5':
      return `r.id IN (SELECT id FROM rounds ORDER BY date DESC LIMIT 5)`
    case '10':
      return `r.id IN (SELECT id FROM rounds ORDER BY date DESC LIMIT 10)`
    case '30':
      const thirtyDaysAgo = new Date(now.setDate(now.getDate() - 30)).toISOString().split('T')[0]
      return `r.date >= '${thirtyDaysAgo}'`
    case '90':
      const ninetyDaysAgo = new Date(now.setDate(now.getDate() - 90)).toISOString().split('T')[0]
      return `r.date >= '${ninetyDaysAgo}'`
    case 'ytd':
      const yearStart = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0]
      return `r.date >= '${yearStart}'`
    default:
      return '1=1'
  }
}

// Summary statistics
router.get('/summary', (req, res) => {
  try {
    const { baseline = 'pga' } = req.query

    const summary = db.prepare(`
      SELECT 
        COUNT(DISTINCT r.id) as totalRounds,
        COUNT(p.id) as totalPutts,
        AVG(r.total_sg_putting) as avgSG,
        SUM(r.total_sg_putting) as totalSG
      FROM rounds r
      LEFT JOIN putts p ON r.id = p.round_id
    `).get()

    const bestRound = db.prepare(`
      SELECT total_sg_putting as sg, date
      FROM rounds
      WHERE total_sg_putting IS NOT NULL
      ORDER BY total_sg_putting DESC
      LIMIT 1
    `).get()

    const worstRound = db.prepare(`
      SELECT total_sg_putting as sg, date
      FROM rounds
      WHERE total_sg_putting IS NOT NULL
      ORDER BY total_sg_putting ASC
      LIMIT 1
    `).get()

    res.json({
      ...summary,
      bestRound: bestRound || null,
      worstRound: worstRound || null
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Performance by distance bins
router.get('/by-distance', (req, res) => {
  try {
    const { baseline = 'pga', period = 'all' } = req.query
    const timeFilter = getTimeFilter(period)

    const results = []

    for (const bin of DISTANCE_BINS) {
      const stats = db.prepare(`
        SELECT 
          COUNT(*) as attempts,
          AVG(p.sg_value) as avg_sg,
          SUM(p.sg_value) as total_sg,
          SUM(CASE WHEN p.end_distance_feet = 0 THEN 1 ELSE 0 END) * 100.0 / COUNT(*) as make_percentage
        FROM putts p
        JOIN rounds r ON p.round_id = r.id
        WHERE p.start_distance_feet > ? AND p.start_distance_feet <= ?
          AND ${timeFilter}
      `).get(bin.min, bin.max)

      results.push({
        bin_label: bin.label,
        min: bin.min,
        max: bin.max,
        attempts: stats.attempts || 0,
        avg_sg: stats.avg_sg || 0,
        total_sg: stats.total_sg || 0,
        make_percentage: stats.make_percentage || 0
      })
    }

    res.json(results)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Trends over time
router.get('/trends', (req, res) => {
  try {
    const { baseline = 'pga', period = 'all' } = req.query
    const timeFilter = getTimeFilter(period)

    const rounds = db.prepare(`
      SELECT 
        date,
        course_name,
        total_sg_putting as sg
      FROM rounds
      WHERE ${timeFilter}
      ORDER BY date ASC
    `).all()

    // Calculate moving average
    const trends = rounds.map((round, idx) => {
      const windowStart = Math.max(0, idx - 4)
      const window = rounds.slice(windowStart, idx + 1)
      const movingAvg = window.reduce((sum, r) => sum + (r.sg || 0), 0) / window.length

      return {
        date: round.date,
        label: new Date(round.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        sg: round.sg || 0,
        moving_avg: movingAvg
      }
    })

    res.json(trends)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Performance by course
router.get('/courses', (req, res) => {
  try {
    const { baseline = 'pga', period = 'all' } = req.query
    const timeFilter = getTimeFilter(period)

    const courses = db.prepare(`
      SELECT 
        course_name,
        COUNT(*) as round_count,
        AVG(total_sg_putting) as avg_sg,
        MAX(total_sg_putting) as best_sg
      FROM rounds
      WHERE ${timeFilter}
      GROUP BY course_name
      ORDER BY avg_sg DESC
    `).all()

    res.json(courses)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Yearly aggregated stats
router.get('/yearly', (req, res) => {
  try {
    const { baseline = 'pga' } = req.query

    const yearly = db.prepare(`
      SELECT 
        strftime('%Y', date) as year,
        COUNT(*) as round_count,
        AVG(total_sg_putting) as avg_sg,
        SUM(total_sg_putting) as total_sg,
        MAX(total_sg_putting) as best_sg,
        MIN(total_sg_putting) as worst_sg
      FROM rounds
      WHERE total_sg_putting IS NOT NULL
      GROUP BY year
      ORDER BY year DESC
    `).all()

    res.json(yearly)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Compare two years
router.get('/compare-years', (req, res) => {
  try {
    const { year1, year2, baseline = 'pga' } = req.query

    if (!year1 || !year2) {
      return res.status(400).json({ error: 'year1 and year2 parameters required' })
    }

    const getYearStats = (year) => {
      return db.prepare(`
        SELECT 
          COUNT(*) as rounds,
          AVG(total_sg_putting) as avg_sg,
          SUM(total_sg_putting) as total_sg
        FROM rounds
        WHERE strftime('%Y', date) = ?
      `).get(year)
    }

    res.json({
      year1: { year: year1, ...getYearStats(year1) },
      year2: { year: year2, ...getYearStats(year2) }
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

export default router
