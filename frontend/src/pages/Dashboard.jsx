import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import './Dashboard.css'

function Dashboard({ baselineType }) {
  const [summary, setSummary] = useState(null)
  const [recentRounds, setRecentRounds] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchDashboardData()
  }, [baselineType])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const [summaryRes, roundsRes] = await Promise.all([
        fetch(`/api/analytics/summary?baseline=${baselineType}`),
        fetch('/api/rounds?limit=5')
      ])

      if (!summaryRes.ok || !roundsRes.ok) {
        throw new Error('Failed to fetch dashboard data')
      }

      const summaryData = await summaryRes.json()
      const roundsData = await roundsRes.json()

      setSummary(summaryData)
      setRecentRounds(roundsData)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const exportCSV = async () => {
    try {
      const response = await fetch('/api/export/csv')
      if (!response.ok) throw new Error('Export failed')
      
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `putting-data-${format(new Date(), 'yyyy-MM-dd')}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch (err) {
      alert('Failed to export data: ' + err.message)
    }
  }

  if (loading) return <div className="loading">Loading dashboard...</div>
  if (error) return <div className="error">Error: {error}</div>
  if (!summary) return <div className="loading">No data available</div>

  return (
    <div className="dashboard">
      <div className="page-header">
        <h2>Dashboard</h2>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={exportCSV}>
            Export CSV
          </button>
          <Link to="/enter" className="btn btn-primary">
            + New Round
          </Link>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Rounds</div>
          <div className="stat-value">{summary.totalRounds || 0}</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-label">Total Putts</div>
          <div className="stat-value">{summary.totalPutts || 0}</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-label">Average SG</div>
          <div className={`stat-value ${summary.avgSG >= 0 ? 'positive' : 'negative'}`}>
            {summary.avgSG >= 0 ? '+' : ''}{summary.avgSG?.toFixed(2) || '0.00'}
          </div>
          <div className="stat-sublabel">per round</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-label">Total SG</div>
          <div className={`stat-value ${summary.totalSG >= 0 ? 'positive' : 'negative'}`}>
            {summary.totalSG >= 0 ? '+' : ''}{summary.totalSG?.toFixed(2) || '0.00'}
          </div>
          <div className="stat-sublabel">vs {baselineType === 'pga' ? 'PGA' : 'Scratch'}</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Best Round</div>
          <div className="stat-value positive">
            {summary.bestRound?.sg ? `+${summary.bestRound.sg.toFixed(2)}` : 'N/A'}
          </div>
          {summary.bestRound?.date && (
            <div className="stat-sublabel">{format(new Date(summary.bestRound.date), 'MMM d, yyyy')}</div>
          )}
        </div>

        <div className="stat-card">
          <div className="stat-label">Worst Round</div>
          <div className="stat-value negative">
            {summary.worstRound?.sg ? summary.worstRound.sg.toFixed(2) : 'N/A'}
          </div>
          {summary.worstRound?.date && (
            <div className="stat-sublabel">{format(new Date(summary.worstRound.date), 'MMM d, yyyy')}</div>
          )}
        </div>
      </div>

      {/* Recent Rounds */}
      <div className="recent-rounds card">
        <h3>Recent Rounds</h3>
        {recentRounds.length === 0 ? (
          <p>No rounds yet. <Link to="/enter">Enter your first round</Link></p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Course</th>
                <th>Putts</th>
                <th>SG:Putting</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {recentRounds.map(round => (
                <tr key={round.id}>
                  <td>{format(new Date(round.date), 'MMM d, yyyy')}</td>
                  <td>{round.course_name}</td>
                  <td>{round.putt_count || 0}</td>
                  <td className={round.total_sg_putting >= 0 ? 'positive' : 'negative'}>
                    {round.total_sg_putting >= 0 ? '+' : ''}{round.total_sg_putting?.toFixed(2) || '0.00'}
                  </td>
                  <td>
                    <Link to={`/enter/${round.id}`} className="btn-link">Edit</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {recentRounds.length > 0 && (
          <div style={{ marginTop: '1rem', textAlign: 'right' }}>
            <Link to="/rounds">View all rounds →</Link>
          </div>
        )}
      </div>

      {/* Quick Links */}
      <div className="quick-links">
        <Link to="/analytics" className="quick-link-card">
          <h3>📊 View Analytics</h3>
          <p>Detailed performance by distance</p>
        </Link>
        <Link to="/rounds" className="quick-link-card">
          <h3>📅 All Rounds</h3>
          <p>View and edit past rounds</p>
        </Link>
      </div>
    </div>
  )
}

export default Dashboard
