import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom'
import { useState } from 'react'
import './App.css'

// Page imports
import Dashboard from './pages/Dashboard'
import EnterRound from './pages/EnterRound'
import ViewRounds from './pages/ViewRounds'
import Analytics from './pages/Analytics'

function App() {
  const [baselineType, setBaselineType] = useState('pga') // 'pga' or 'scratch'

  return (
    <Router>
      <div className="app">
        <header className="app-header">
          <h1>⛳ Putting Tracker</h1>
          <nav className="main-nav">
            <Link to="/">Dashboard</Link>
            <Link to="/enter">Enter Round</Link>
            <Link to="/rounds">View Rounds</Link>
            <Link to="/analytics">Analytics</Link>
          </nav>
          <div className="baseline-toggle">
            <label>
              Compare to:
              <select 
                value={baselineType} 
                onChange={(e) => setBaselineType(e.target.value)}
              >
                <option value="pga">PGA Tour</option>
                <option value="scratch">Scratch Golfer</option>
              </select>
            </label>
          </div>
        </header>

        <main className="app-main">
          <Routes>
            <Route path="/" element={<Dashboard baselineType={baselineType} />} />
            <Route path="/enter" element={<EnterRound />} />
            <Route path="/enter/:id" element={<EnterRound />} />
            <Route path="/rounds" element={<ViewRounds />} />
            <Route path="/analytics" element={<Analytics baselineType={baselineType} />} />
          </Routes>
        </main>

        <footer className="app-footer">
          <p>Strokes Gained Putting Tracker | Your data stays local</p>
        </footer>
      </div>
    </Router>
  )
}

export default App
