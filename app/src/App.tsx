import { useState, useEffect, useCallback, useRef } from 'react'
import './App.css'

type TimerMode = 'work' | 'shortBreak' | 'longBreak'

const MODE_CONFIG: Record<TimerMode, { label: string; minutes: number; color: string }> = {
  work: { label: '作業', minutes: 25, color: '#e74c3c' },
  shortBreak: { label: '小休憩', minutes: 5, color: '#2ecc71' },
  longBreak: { label: '長休憩', minutes: 15, color: '#3498db' },
}

function App() {
  const [mode, setMode] = useState<TimerMode>('work')
  const [secondsLeft, setSecondsLeft] = useState(MODE_CONFIG.work.minutes * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [cycles, setCycles] = useState(0)
  const [totalWorkSeconds, setTotalWorkSeconds] = useState(0)
  const audioRef = useRef<AudioContext | null>(null)

  const totalSeconds = MODE_CONFIG[mode].minutes * 60
  const progress = 1 - secondsLeft / totalSeconds
  const minutes = Math.floor(secondsLeft / 60)
  const seconds = secondsLeft % 60

  const playSound = useCallback(() => {
    try {
      const ctx = audioRef.current || new AudioContext()
      audioRef.current = ctx
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.frequency.value = 800
      gain.gain.value = 0.3
      osc.start()
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
      osc.stop(ctx.currentTime + 0.5)
    } catch {
      // Audio not supported
    }
  }, [])

  const switchMode = useCallback((newMode: TimerMode) => {
    setMode(newMode)
    setSecondsLeft(MODE_CONFIG[newMode].minutes * 60)
    setIsRunning(false)
  }, [])

  useEffect(() => {
    if (!isRunning) return
    const interval = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          setIsRunning(false)
          playSound()
          if (mode === 'work') {
            const newCycles = cycles + 1
            setCycles(newCycles)
            if (newCycles % 4 === 0) {
              switchMode('longBreak')
            } else {
              switchMode('shortBreak')
            }
          } else {
            switchMode('work')
          }
          return 0
        }
        return prev - 1
      })
      if (mode === 'work') {
        setTotalWorkSeconds(prev => prev + 1)
      }
    }, 1000)
    return () => clearInterval(interval)
  }, [isRunning, mode, cycles, playSound, switchMode])

  const handleStartPause = () => setIsRunning(!isRunning)

  const handleReset = () => {
    setIsRunning(false)
    setSecondsLeft(MODE_CONFIG[mode].minutes * 60)
  }

  const handleModeChange = (newMode: TimerMode) => {
    switchMode(newMode)
  }

  const formatTotalTime = () => {
    const h = Math.floor(totalWorkSeconds / 3600)
    const m = Math.floor((totalWorkSeconds % 3600) / 60)
    if (h > 0) return `${h}時間${m}分`
    return `${m}分`
  }

  const circumference = 2 * Math.PI * 140
  const strokeDashoffset = circumference * (1 - progress)

  return (
    <div className="app" style={{ '--mode-color': MODE_CONFIG[mode].color } as React.CSSProperties}>
      <h1 className="title">Pomodoro Flow</h1>

      <div className="mode-tabs">
        {(Object.entries(MODE_CONFIG) as [TimerMode, typeof MODE_CONFIG.work][]).map(([key, val]) => (
          <button
            key={key}
            className={`mode-tab ${mode === key ? 'active' : ''}`}
            onClick={() => handleModeChange(key)}
          >
            {val.label}
          </button>
        ))}
      </div>

      <div className="timer-container">
        <svg className="progress-ring" viewBox="0 0 300 300">
          <circle
            className="progress-ring-bg"
            cx="150"
            cy="150"
            r="140"
          />
          <circle
            className="progress-ring-fill"
            cx="150"
            cy="150"
            r="140"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <div className="timer-display">
          <span className="time">
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </span>
          <span className="mode-label">{MODE_CONFIG[mode].label}</span>
        </div>
      </div>

      <div className="controls">
        <button className="btn btn-primary" onClick={handleStartPause}>
          {isRunning ? '一時停止' : 'スタート'}
        </button>
        <button className="btn btn-secondary" onClick={handleReset}>
          リセット
        </button>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="stat-value">{cycles}</span>
          <span className="stat-label">完了サイクル</span>
        </div>
        <div className="stat">
          <span className="stat-value">{formatTotalTime()}</span>
          <span className="stat-label">合計作業時間</span>
        </div>
      </div>
    </div>
  )
}

export default App
