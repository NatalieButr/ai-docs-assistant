import { useEffect, useRef, useState } from 'react'

/**
 * Whole seconds since `running` last became true. Resets to 0 on each new run.
 * Counts from a start timestamp, so it stays correct if the timer pauses (for example in a hidden <Activity>).
 */
export function useElapsedSeconds(running) {
  const [seconds, setSeconds] = useState(0)
  const [wasRunning, setWasRunning] = useState(running)
  const startedAtRef = useRef(null)

  // Adjust state during render when the input changes (no effect, no extra paint).
  if (running !== wasRunning) {
    setWasRunning(running)
    if (running) setSeconds(0)
  }

  useEffect(() => {
    if (!running) {
      startedAtRef.current = null
      return undefined
    }
    startedAtRef.current ??= Date.now()
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [running])

  return seconds
}
