import express from 'express'
import db from '../db/database.js'

const router = express.Router()

// Export all data to CSV
router.get('/csv', (req, res) => {
  try {
    const data = db.prepare(`
      SELECT 
        r.date,
        r.course_name,
        r.notes,
        p.hole_number,
        p.start_distance_feet,
        p.putts_taken,
        p.end_distance_feet,
        p.sg_value,
        r.total_sg_putting as round_total_sg
      FROM rounds r
      LEFT JOIN putts p ON r.id = p.round_id
      ORDER BY r.date DESC, p.hole_number ASC
    `).all()

    // Convert to CSV
    const headers = [
      'Date',
      'Course',
      'Notes',
      'Hole',
      'Start Distance (ft)',
      'Putts Taken',
      'End Distance (ft)',
      'SG Value',
      'Round Total SG'
    ]

    const csvRows = [headers.join(',')]

    for (const row of data) {
      const values = [
        row.date,
        `"${row.course_name}"`, // Quotes in case of commas
        `"${row.notes || ''}"`,
        row.hole_number || '',
        row.start_distance_feet || '',
        row.putts_taken || '',
        row.end_distance_feet || '',
        row.sg_value ? row.sg_value.toFixed(3) : '',
        row.round_total_sg ? row.round_total_sg.toFixed(3) : ''
      ]
      csvRows.push(values.join(','))
    }

    const csv = csvRows.join('\n')

    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename=putting-data.csv')
    res.send(csv)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

export default router
