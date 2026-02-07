import express from 'express'
import cors from 'cors'
import roundsRouter from './routes/rounds.js'
import puttsRouter from './routes/putts.js'
import analyticsRouter from './routes/analytics.js'
import baselinesRouter from './routes/baselines.js'
import exportRouter from './routes/export.js'

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors())
app.use(express.json())

// Routes
app.use('/api/rounds', roundsRouter)
app.use('/api/putts', puttsRouter)
app.use('/api/analytics', analyticsRouter)
app.use('/api/baselines', baselinesRouter)
app.use('/api/export', exportRouter)

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err)
  res.status(500).json({ error: err.message || 'Internal server error' })
})

// Start server
app.listen(PORT, () => {
  console.log(`🏌️ Putting Tracker API running on http://localhost:${PORT}`)
})
