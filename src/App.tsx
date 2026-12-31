import { Link, Routes, Route, useLocation } from 'react-router-dom'
import { useState } from 'react'
import { BingoPage } from './pages/BingoPage'
import { About } from './pages/About'
import { write } from './lib/storage'
import './App.css'

const repository = 'https://github.com/genomicx/conferencebingo'

function ThemeSwitch() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'light')
  return (
    <div className="gx-theme-toggle" role="group" aria-label="Theme">
      {['dark', 'light'].map(value => (
        <button key={value} className={'gx-theme-btn' + (theme === value ? ' active' : '')}
          aria-label={value === 'dark' ? 'Dark theme' : 'Light theme'} aria-pressed={theme === value}
          onClick={() => {
            setTheme(value)
            document.documentElement.dataset.theme = value
            write('gx-theme', value)
          }}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {value === 'dark' ? <path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/> :
              <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>}
          </svg>
        </button>
      ))}
    </div>
  )
}

export default function App() {
  // Keep unsaved text in this tab only, including a trip to About.
  const [draft, setDraft] = useState<string>()
  const route = useLocation()
  const about = route.pathname === '/about'
  const card = about ? route.state?.card || '/' : '/' + route.search + route.hash
  return (
    <div className="app">
      <nav className="gx-nav" aria-label="Main">
        <div className="gx-nav-inner">
          <div className="gx-nav-row">
            <Link to={card} state={route.state} className="gx-nav-logo">
              <img width="28" height="28" alt="" src="/bingo.svg"/>
              <h1 className="gx-nav-logo-name">Conference Bingo</h1>
            </Link>
            <div className="nav-actions">
              {about ? <Link to={card} state={route.state}>Play</Link> : <Link to="/about" state={{ card, conference: route.state?.conference }}>About</Link>}
              <a className="repo" href={repository} target="_blank" rel="noopener noreferrer">GitHub</a>
              <ThemeSwitch />
            </div>
          </div>
        </div>
      </nav>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<BingoPage draft={draft} setDraft={setDraft} />} />
          <Route path="/about" element={<About card={card} />} />
        </Routes>
      </main>
      <footer className="game-footer">
        <strong>Conference Bingo</strong>
        <a href="https://genomicx.org">GenomicX</a>
        <a href={repository}>GitHub</a>
        <a href={repository + '/issues'}>Report a bug</a>
        <a href="mailto:nabil@happykhan.com">Email feedback</a>
      </footer>
    </div>
  )
}
