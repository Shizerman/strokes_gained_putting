import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import './ViewRounds.css'

function ViewRounds() {
  const [rounds, setRounds] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filterCourse, setFilterCourse] = useState('')
  const [sortBy, setSortBy] = useState('date-desc')

  useEffect(() => {
    fetchRounds()
  }, [])

  const fetchRounds = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/rounds')
      if (!response.ok) throw new Error('Failed to fetch rounds')
      
      const data = await response.json()
      setRounds(data)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const deleteRound = async (id) => {
    if (!confirm('Are you sure you want to delete this round? This cannot be undone.')) {
      return
    }

    try {
      const response = await fetch(`/api/rounds/${id}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete round')
      
      fetchRounds()
    } catch (err) {
      alert('Error deleting round: ' + err.message)
    }
  }

  // Get unique courses for filter
  const courses = [...new Set(rounds.map(r => r.course_name))].sort()

  // Filter and sort rounds
  const filteredRounds = rounds.filter(r => 
    !filterCourse || r.course_name === filterCourse
  )

  const sortedRounds = [...filteredRounds].sort((a, b) => {
    switch (sortBy) {
      case 'date-desc':
        return new Date(b.date) - new Date(a.date)
      case 'date-asc':
        return new Date(a.date) - new Date(b.date)
      case 'sg-desc':
        return (b.total_sg_putting || 0) - (a.total_sg_putting || 0)
      case 'sg-asc':
        return (a.total_sg_putting || 0) - (b.total_sg_putting || 0)
      case 'course':
        return a.course_name.localeCompare(b.course_name)
      default:
        return 0
    }
  })

  if (loading) return <div className="loading">Loading rounds...</div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div className="view-rounds">
      <div className="page-header">
        <h2>All Rounds</h2>
        <Link to="/enter" className="btn btn-primary">
          + New Round
        </Link>
      </div>

      {/* Filters */}
      <div className="card filters">
        <div className="filter-group">
          <label>Filter by Course:</label>
          <select value={filterCourse} onChange={(e) => setFilterCourse(e.target.value)}>
            <option value="">All Courses</option>
            {courses.map(course => (
              <option key={course} value={course}>{course}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Sort by:</label>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="date-desc">Date (Newest First)</option>
            <option value="date-asc">Date (Oldest First)</option>
            <option value="sg-desc">Best SG First</option>
            <option value="sg-asc">Worst SG First</option>
            <option value="course">Course Name</option>
          </select>
        </div>
      </div>

      {/* Rounds Table */}
      {sortedRounds.length === 0 ? (
        <div className="card empty-state">
          <p>
            {filterCourse 
              ? `No rounds found for ${filterCourse}` 
              : 'No rounds yet. Start tracking your putting!'}
          </p>
          <Link to="/enter" className="btn btn-primary">Enter Your First Round</Link>
        </div>
      ) : (
        <div className="card">
          <table className="rounds-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Course</th>
                <th>Putts</th>
                <th>SG:Putting</th>
                <th>Notes</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sortedRounds.map(round => (
                <tr key={round.id}>
                  <td>{format(new Date(round.date), 'MMM d, yyyy')}</td>
                  <td><strong>{round.course_name}</strong></td>
                  <td>{round.putt_count || 0}</td>
                  <td className={round.total_sg_putting >= 0 ? 'positive' : 'negative'}>
                    {round.total_sg_putting >= 0 ? '+' : ''}{round.total_sg_putting?.toFixed(2) || '0.00'}
                  </td>
                  <td className="notes-cell">{round.notes || '-'}</td>
                  <td className="actions-cell">
                    <Link to={`/enter/${round.id}`} className="btn-link">Edit</Link>
                    <button
                      onClick={() => deleteRound(round.id)}
                      className="btn-link danger"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="table-footer">
            <p>Showing {sortedRounds.length} of {rounds.length} rounds</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default ViewRounds
