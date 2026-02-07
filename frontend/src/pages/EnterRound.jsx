import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { format } from 'date-fns'
import './EnterRound.css'

const DISTANCE_BUTTONS = [3, 5, 10, 15, 20, 25, 30, 40, 50]

function EnterRound() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [round, setRound] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    course_name: '',
    notes: ''
  })
  const [putts, setPutts] = useState(Array(18).fill(null).map(() => ({
    hole_number: 0,
    start_distance_feet: '',
    putts_taken: 1,
    end_distance_feet: 0,
    made: true
  })))
  const [currentHole, setCurrentHole] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [customDistance, setCustomDistance] = useState('')

  useEffect(() => {
    if (id) {
      fetchRound(id)
    }
  }, [id])

  const fetchRound = async (roundId) => {
    try {
      const response = await fetch(`/api/rounds/${roundId}`)
      if (!response.ok) throw new Error('Failed to fetch round')
      
      const data = await response.json()
      setRound({
        date: format(new Date(data.date), 'yyyy-MM-dd'),
        course_name: data.course_name,
        notes: data.notes || ''
      })

      // Populate putts
      const puttsByHole = {}
      data.putts.forEach(putt => {
        puttsByHole[putt.hole_number] = putt
      })

      const loadedPutts = Array(18).fill(null).map((_, idx) => {
        const holeNum = idx + 1
        if (puttsByHole[holeNum]) {
          const p = puttsByHole[holeNum]
          return {
            hole_number: p.hole_number,
            start_distance_feet: p.start_distance_feet,
            putts_taken: p.putts_taken,
            end_distance_feet: p.end_distance_feet,
            made: p.end_distance_feet === 0
          }
        }
        return {
          hole_number: holeNum,
          start_distance_feet: '',
          putts_taken: 1,
          end_distance_feet: 0,
          made: true
        }
      })
      setPutts(loadedPutts)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDistanceSelect = (distance) => {
    const newPutts = [...putts]
    newPutts[currentHole].start_distance_feet = distance
    setPutts(newPutts)
    setCustomDistance('')
  }

  const handleCustomDistanceChange = (value) => {
    setCustomDistance(value)
    const newPutts = [...putts]
    newPutts[currentHole].start_distance_feet = value
    setPutts(newPutts)
  }

  const handlePuttChange = (field, value) => {
    const newPutts = [...putts]
    newPutts[currentHole][field] = value
    
    if (field === 'made') {
      newPutts[currentHole].end_distance_feet = value ? 0 : newPutts[currentHole].end_distance_feet
    }
    
    setPutts(newPutts)
  }

  const nextHole = () => {
    if (currentHole < 17) {
      setCurrentHole(currentHole + 1)
      setCustomDistance('')
    }
  }

  const prevHole = () => {
    if (currentHole > 0) {
      setCurrentHole(currentHole - 1)
      setCustomDistance('')
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (currentHole < 17) {
        nextHole()
      } else {
        handleSubmit(e)
      }
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validation
    if (!round.course_name.trim()) {
      setError('Course name is required')
      return
    }

    const validPutts = putts.filter(p => p.start_distance_feet !== '')
    if (validPutts.length === 0) {
      setError('Please enter at least one putt')
      return
    }

    setSaving(true)
    setError(null)

    try {
      // Create or update round
      const roundPayload = {
        date: round.date,
        course_name: round.course_name,
        notes: round.notes
      }

      let roundId = id
      if (id) {
        const response = await fetch(`/api/rounds/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(roundPayload)
        })
        if (!response.ok) throw new Error('Failed to update round')
      } else {
        const response = await fetch('/api/rounds', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(roundPayload)
        })
        if (!response.ok) throw new Error('Failed to create round')
        const data = await response.json()
        roundId = data.id
      }

      // Save putts
      const puttsPayload = validPutts.map((p, idx) => ({
        hole_number: idx + 1,
        start_distance_feet: parseFloat(p.start_distance_feet),
        putts_taken: parseInt(p.putts_taken),
        end_distance_feet: p.made ? 0 : parseFloat(p.end_distance_feet) || 0
      }))

      const puttsResponse = await fetch(`/api/putts/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ round_id: roundId, putts: puttsPayload })
      })

      if (!puttsResponse.ok) throw new Error('Failed to save putts')

      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const currentPutt = putts[currentHole]
  const progress = ((currentHole + 1) / 18) * 100

  return (
    <div className="enter-round">
      <div className="page-header">
        <h2>{id ? 'Edit Round' : 'New Round'}</h2>
      </div>

      {error && <div className="error">{error}</div>}

      <form onSubmit={handleSubmit} onKeyPress={handleKeyPress}>
        {/* Round Info */}
        <div className="card round-info">
          <h3>Round Information</h3>
          <div className="form-row">
            <div className="input-group">
              <label>Date</label>
              <input
                type="date"
                value={round.date}
                onChange={(e) => setRound({...round, date: e.target.value})}
                required
              />
            </div>
            <div className="input-group">
              <label>Course Name</label>
              <input
                type="text"
                value={round.course_name}
                onChange={(e) => setRound({...round, course_name: e.target.value})}
                placeholder="e.g., Pebble Beach"
                required
              />
            </div>
          </div>
          <div className="input-group">
            <label>Notes (optional)</label>
            <input
              type="text"
              value={round.notes}
              onChange={(e) => setRound({...round, notes: e.target.value})}
              placeholder="Course conditions, weather, etc."
            />
          </div>
        </div>

        {/* Putt Entry */}
        <div className="card putt-entry">
          <div className="putt-header">
            <h3>Hole {currentHole + 1}</h3>
            <div className="progress-bar">
              <div className="progress-fill" style={{width: `${progress}%`}}></div>
            </div>
            <div className="progress-text">{currentHole + 1} / 18 holes</div>
          </div>

          <div className="distance-selector">
            <label>Starting Distance (feet)</label>
            <div className="distance-buttons">
              {DISTANCE_BUTTONS.map(dist => (
                <button
                  key={dist}
                  type="button"
                  className={`distance-btn ${currentPutt.start_distance_feet == dist ? 'active' : ''}`}
                  onClick={() => handleDistanceSelect(dist)}
                >
                  {dist}'
                </button>
              ))}
              <input
                type="number"
                className="custom-distance"
                placeholder="Custom"
                value={customDistance}
                onChange={(e) => handleCustomDistanceChange(e.target.value)}
                min="0"
                max="90"
                step="0.5"
              />
            </div>
          </div>

          <div className="made-selector">
            <label>Result</label>
            <div className="radio-group">
              <label className="radio-label">
                <input
                  type="radio"
                  checked={currentPutt.made}
                  onChange={() => handlePuttChange('made', true)}
                />
                Made
              </label>
              <label className="radio-label">
                <input
                  type="radio"
                  checked={!currentPutt.made}
                  onChange={() => handlePuttChange('made', false)}
                />
                Missed
              </label>
            </div>
          </div>

          {!currentPutt.made && (
            <div className="input-group">
              <label>Ending Distance (feet)</label>
              <input
                type="number"
                value={currentPutt.end_distance_feet}
                onChange={(e) => handlePuttChange('end_distance_feet', e.target.value)}
                min="0"
                max={currentPutt.start_distance_feet}
                step="0.5"
                placeholder="Distance remaining"
              />
            </div>
          )}

          <div className="input-group">
            <label>Putts Taken</label>
            <input
              type="number"
              value={currentPutt.putts_taken}
              onChange={(e) => handlePuttChange('putts_taken', e.target.value)}
              min="1"
              max="6"
            />
          </div>

          <div className="hole-navigation">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={prevHole}
              disabled={currentHole === 0}
            >
              ← Previous Hole
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={nextHole}
              disabled={currentHole === 17}
            >
              Next Hole →
            </button>
          </div>
        </div>

        {/* Save Button */}
        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/')}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving}
          >
            {saving ? 'Saving...' : id ? 'Update Round' : 'Save Round'}
          </button>
        </div>
      </form>

      <div className="keyboard-help">
        <p>💡 <strong>Keyboard shortcuts:</strong> Tab (next field) | Enter (next hole) | ← → (navigate holes)</p>
      </div>
    </div>
  )
}

export default EnterRound
