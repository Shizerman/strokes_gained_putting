import { useState, useEffect } from 'react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import './Analytics.css'

const DISTANCE_BINS = [
  { label: '0-3 ft (Tap-ins)', min: 0, max: 3 },
  { label: '3-6 ft (Short)', min: 3, max: 6 },
  { label: '6-10 ft (Mid-range)', min: 6, max: 10 },
  { label: '10-15 ft (Long mid)', min: 10, max: 15 },
  { label: '15-25 ft (Long)', min: 15, max: 25 },
  { label: '25+ ft (Lag)', min: 25, max: 999 }
]

function Analytics({ baselineType }) {
  const [byDistance, setByDistance] = useState([])
  const [trends, setTrends] = useState([])
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [timeFilter, setTimeFilter] = useState('all')

  useEffect(() => {
    fetchAnalytics()
  }, [baselineType, timeFilter])

  const fetchAnalytics = async () => {
    try {
      setLoading(true)
      const [distanceRes, trendsRes, coursesRes] = await Promise.all([
        fetch(`/api/analytics/by-distance?baseline=${baselineType}&period=${timeFilter}`),
        fetch(`/api/analytics/trends?baseline=${baselineType}&period=${timeFilter}`),
        fetch(`/api/analytics/courses?baseline=${baselineType}&period=${timeFilter}`)
      ])

      if (!distanceRes.ok || !trendsRes.ok || !coursesRes.ok) {
        throw new Error('Failed to fetch analytics')
      }

      const distanceData = await distanceRes.json()
      const trendsData = await trendsRes.json()
      const coursesData = await coursesRes.json()

      setByDistance(distanceData)
      setTrends(trendsData)
      setCourses(coursesData)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div className="loading">Loading analytics...</div>
  if (error) return <div className="error">Error: {error}</div>

  // Find weakest areas
  const weakestBins = [...byDistance]
    .sort((a, b) => a.avg_sg - b.avg_sg)
    .slice(0, 2)

  return (
    <div className="analytics">
      <div className="page-header">
        <h2>Performance Analytics</h2>
        <div className="time-filter">
          <select value={timeFilter} onChange={(e) => setTimeFilter(e.target.value)}>
            <option value="5">Last 5 Rounds</option>
            <option value="10">Last 10 Rounds</option>
            <option value="30">Last 30 Days</option>
            <option value="90">Last 90 Days</option>
            <option value="ytd">Year to Date</option>
            <option value="all">All Time</option>
          </select>
        </div>
      </div>

      {/* Weakness Identification */}
      {weakestBins.length > 0 && (
        <div className="card weakness-alert">
          <h3>🎯 Focus Areas</h3>
          <p>Your biggest opportunities for improvement:</p>
          <ul>
            {weakestBins.map(bin => (
              <li key={bin.bin_label}>
                <strong>{bin.bin_label}:</strong> {bin.avg_sg.toFixed(2)} strokes vs baseline 
                ({bin.attempts} putts, {bin.make_percentage.toFixed(1)}% make rate)
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Performance by Distance */}
      <div className="card">
        <h3>Performance by Distance</h3>
        <p className="chart-subtitle">
          Comparing to {baselineType === 'pga' ? 'PGA Tour' : 'Scratch Golfer'} baseline
        </p>
        
        {byDistance.length === 0 ? (
          <p className="empty-message">No data available for this time period</p>
        ) : (
          <>
            <div className="distance-table">
              <table>
                <thead>
                  <tr>
                    <th>Distance Range</th>
                    <th>Attempts</th>
                    <th>Make %</th>
                    <th>Avg SG</th>
                    <th>Total SG</th>
                  </tr>
                </thead>
                <tbody>
                  {byDistance.map(bin => (
                    <tr key={bin.bin_label} className={bin.avg_sg < -0.1 ? 'poor' : bin.avg_sg > 0.1 ? 'good' : ''}>
                      <td><strong>{bin.bin_label}</strong></td>
                      <td>{bin.attempts}</td>
                      <td>{bin.make_percentage.toFixed(1)}%</td>
                      <td className={bin.avg_sg >= 0 ? 'positive' : 'negative'}>
                        {bin.avg_sg >= 0 ? '+' : ''}{bin.avg_sg.toFixed(2)}
                      </td>
                      <td className={bin.total_sg >= 0 ? 'positive' : 'negative'}>
                        {bin.total_sg >= 0 ? '+' : ''}{bin.total_sg.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="chart-container">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={byDistance}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="bin_label" angle={-45} textAnchor="end" height={100} />
                  <YAxis label={{ value: 'Avg Strokes Gained', angle: -90, position: 'insideLeft' }} />
                  <Tooltip />
                  <Bar dataKey="avg_sg" fill="#2c5f2d" name="Avg SG" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>

      {/* Trends Over Time */}
      <div className="card">
        <h3>Strokes Gained Trends</h3>
        <p className="chart-subtitle">Your performance over time</p>
        
        {trends.length === 0 ? (
          <p className="empty-message">Not enough data to show trends</p>
        ) : (
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis label={{ value: 'Strokes Gained', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="sg" stroke="#2c5f2d" strokeWidth={2} name="SG:Putting" />
                <Line type="monotone" dataKey="moving_avg" stroke="#97bc62" strokeWidth={2} strokeDasharray="5 5" name="5-Round Avg" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Course Performance */}
      <div className="card">
        <h3>Performance by Course</h3>
        
        {courses.length === 0 ? (
          <p className="empty-message">No course data available</p>
        ) : (
          <div className="course-table">
            <table>
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Rounds</th>
                  <th>Avg SG</th>
                  <th>Best Round</th>
                </tr>
              </thead>
              <tbody>
                {courses.map(course => (
                  <tr key={course.course_name}>
                    <td><strong>{course.course_name}</strong></td>
                    <td>{course.round_count}</td>
                    <td className={course.avg_sg >= 0 ? 'positive' : 'negative'}>
                      {course.avg_sg >= 0 ? '+' : ''}{course.avg_sg.toFixed(2)}
                    </td>
                    <td className="positive">
                      +{course.best_sg.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default Analytics
