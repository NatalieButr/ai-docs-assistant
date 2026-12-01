import { useEffect, useState } from 'react'

/** Whole seconds since `running` last became true. Resets to 0 on each new run. */
export function useElapsedSeconds(running) {
  const [seconds, setSeconds] = useState(0)
  const [wasRunning, setWasRunning] = useState(running)

  // Adjust state during render when the input changes (no effect, no extra paint).
  if (running !== wasRunning) {
    setWasRunning(running)
    if (running) setSeconds(0)
  }

  useEffect(() => {
    if (!running) return undefined
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => clearInterval(timer)
  }, [running])

  return seconds
}
