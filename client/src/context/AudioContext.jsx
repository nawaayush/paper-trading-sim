import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'

const AudioContext = createContext(null)

const PRESETS = [
  { id: 'mall-lounge', name: 'Mall Lounge', description: 'Soft chord pads with gentle filter sweep' },
  { id: 'warm-rhodes', name: 'Warm Rhodes', description: 'Mellow electric piano with warm reverb' },
  { id: 'night-lofi', name: 'Night Lo-Fi', description: 'Chill beats with vinyl crackle texture' },
]

export function AudioProvider({ children }) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [volume, setVolume] = useState(0.3)
  const [currentPreset, setCurrentPreset] = useState('mall-lounge')
  const [unlocked, setUnlocked] = useState(false)

  const audioContextRef = useRef(null)
  const masterGainRef = useRef(null)
  const presetNodesRef = useRef({})
  const currentOscillatorsRef = useRef([])
  const animationFrameRef = useRef(null)
  const unlockedRef = useRef(false)

  // Initialize audio context on first user gesture
  const unlockAudio = useCallback(async () => {
    if (unlockedRef.current) return
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      audioContextRef.current = ctx

      // Create master gain
      const gain = ctx.createGain()
      gain.gain.value = volume
      gain.connect(ctx.destination)
      masterGainRef.current = gain

      // Resume if suspended
      if (ctx.state === 'suspended') {
        await ctx.resume()
      }

      unlockedRef.current = true
      setUnlocked(true)

      // If was playing before, restart
      if (isPlaying) {
        startPreset(currentPreset)
      }
    } catch (error) {
      console.warn('Web Audio API not supported:', error)
    }
  }, [volume, isPlaying, currentPreset])

  // Generate chord progression for presets
  const getChords = useCallback((presetId) => {
    const baseFreq = 130.81 // C3
    const ratios = {
      'mall-lounge': [1, 1.25, 1.5, 1.68, 1.875], // Major 9
      'warm-rhodes': [1, 1.25, 1.5, 1.75, 2], // Minor 7
      'night-lofi': [1, 1.2, 1.5, 1.75, 2], // Minor 9
    }
    return ratios[presetId] || ratios['mall-lounge']
  }, [])

  // Start a preset
  const startPreset = useCallback((presetId) => {
    const ctx = audioContextRef.current
    if (!ctx || !masterGainRef.current) return

    // Stop current oscillators
    currentOscillatorsRef.current.forEach(({ osc, gain }) => {
      try {
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
        setTimeout(() => {
          osc.stop()
          osc.disconnect()
          gain.disconnect()
        }, 500)
      } catch (e) {}
    })
    currentOscillatorsRef.current = []

    const chords = getChords(presetId)
    const now = ctx.currentTime

    chords.forEach((ratio, i) => {
      const freq = 130.81 * ratio

      // Create oscillator
      const osc = ctx.createOscillator()
      osc.type = presetId === 'warm-rhodes' ? 'triangle' : 'sine'
      osc.frequency.value = freq

      // Individual gain for each oscillator
      const gain = ctx.createGain()
      gain.gain.value = 0

      // Filter for warmth
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = presetId === 'night-lofi' ? 800 : 1200
      filter.Q.value = 1

      // Connect chain
      osc.connect(filter)
      filter.connect(gain)
      gain.connect(masterGainRef.current)

      // Fade in with stagger
      const delay = i * 0.3
      gain.gain.setValueAtTime(0, now + delay)
      gain.gain.linearRampToValueAtTime(0.08 / chords.length, now + delay + 2)

      // Subtle frequency modulation for organic feel
      const lfo = ctx.createOscillator()
      lfo.type = 'sine'
      lfo.frequency.value = 0.1 + i * 0.02
      const lfoGain = ctx.createGain()
      lfoGain.gain.value = 0.5
      lfo.connect(lfoGain)
      lfoGain.connect(osc.frequency)
      lfo.start(now)

      // Filter modulation
      const filterLfo = ctx.createOscillator()
      filterLfo.type = 'sine'
      filterLfo.frequency.value = 0.05
      const filterLfoGain = ctx.createGain()
      filterLfoGain.gain.value = 200
      filterLfo.connect(filterLfoGain)
      filterLfoGain.connect(filter.frequency)
      filterLfo.start(now)

      osc.start(now)

      currentOscillatorsRef.current.push({ osc, gain, filter, lfo, lfoGain, filterLfo, filterLfoGain })
    })

    // Add ambient texture for night-lofi
    if (presetId === 'night-lofi') {
      addVinylTexture(ctx)
    }

    // Schedule chord changes
    scheduleChordChanges(presetId)
  }, [getChords])

  // Add vinyl crackle texture
  const addVinylTexture = useCallback((ctx) => {
    const bufferSize = 4096
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const output = noiseBuffer.getChannelData(0)

    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1
    }

    const noiseSource = ctx.createBufferSource()
    noiseSource.buffer = noiseBuffer
    noiseSource.loop = true

    const noiseFilter = ctx.createBiquadFilter()
    noiseFilter.type = 'bandpass'
    noiseFilter.frequency.value = 2000
    noiseFilter.Q.value = 5

    const noiseGain = ctx.createGain()
    noiseGain.gain.value = 0.003

    noiseSource.connect(noiseFilter)
    noiseFilter.connect(noiseGain)
    noiseGain.connect(masterGainRef.current)

    noiseSource.start()

    currentOscillatorsRef.current.push({ osc: noiseSource, gain: noiseGain, filter: noiseFilter })
  }, [])

  // Schedule chord progression changes
  const scheduleChordChanges = useCallback((presetId) => {
    const ctx = audioContextRef.current
    if (!ctx) return

    const progressions = {
      'mall-lounge': [
        [1, 1.25, 1.5, 1.68, 1.875], // I
        [1.33, 1.67, 2, 2.24, 2.5], // IV
        [1.5, 1.875, 2.25, 2.52, 2.8], // V
        [1.125, 1.4, 1.68, 1.875, 2.1], // vi
      ],
      'warm-rhodes': [
        [1, 1.25, 1.5, 1.75, 2], // i
        [1.33, 1.67, 2, 2.33, 2.67], // iv
        [1.5, 1.875, 2.25, 2.625, 3], // v
        [1.125, 1.4, 1.68, 1.95, 2.25], // VI
      ],
      'night-lofi': [
        [1, 1.2, 1.5, 1.75, 2], // i
        [1.25, 1.5, 1.875, 2.2, 2.5], // III
        [1.33, 1.6, 2, 2.33, 2.67], // iv
        [1.5, 1.8, 2.25, 2.625, 3], // v
      ],
    }

    const chords = progressions[presetId] || progressions['mall-lounge']
    let chordIndex = 0

    const changeChord = () => {
      if (!audioContextRef.current || currentOscillatorsRef.current.length === 0) return

      const currentChord = chords[chordIndex % chords.length]
      const now = audioContextRef.current.currentTime

      currentOscillatorsRef.current.forEach(({ osc, gain, filter }, i) => {
        const targetFreq = 130.81 * currentChord[i]
        osc.frequency.exponentialRampToValueAtTime(targetFreq, now + 4)
        filter.frequency.exponentialRampToValueAtTime(
          presetId === 'night-lofi' ? 800 : 1200,
          now + 4
        )
      })

      chordIndex++
      animationFrameRef.current = setTimeout(changeChord, 30000 + Math.random() * 20000)
    }

    animationFrameRef.current = setTimeout(changeChord, 30000)
  }, [])

  // Toggle play/pause
  const togglePlay = useCallback(async () => {
    if (!unlockedRef.current) {
      await unlockAudio()
    }

    if (isPlaying) {
      // Fade out
      if (masterGainRef.current && audioContextRef.current) {
        masterGainRef.current.gain.exponentialRampToValueAtTime(0.001, audioContextRef.current.currentTime + 1)
      }
      setTimeout(() => {
        currentOscillatorsRef.current.forEach(({ osc, gain, filter, lfo, lfoGain, filterLfo, filterLfoGain }) => {
          try {
            osc.stop()
            osc.disconnect()
            if (gain) gain.disconnect()
            if (filter) filter.disconnect()
            if (lfo) { lfo.stop(); lfo.disconnect() }
            if (lfoGain) lfoGain.disconnect()
            if (filterLfo) { filterLfo.stop(); filterLfo.disconnect() }
            if (filterLfoGain) filterLfoGain.disconnect()
          } catch (e) {}
        })
        currentOscillatorsRef.current = []
        if (animationFrameRef.current) {
          clearTimeout(animationFrameRef.current)
        }
      }, 1000)
      setIsPlaying(false)
    } else {
      if (masterGainRef.current && audioContextRef.current) {
        masterGainRef.current.gain.exponentialRampToValueAtTime(volume, audioContextRef.current.currentTime + 1)
      }
      startPreset(currentPreset)
      setIsPlaying(true)
    }
  }, [isPlaying, volume, currentPreset, unlockAudio, startPreset])

  // Set volume
  const setVolumeLevel = useCallback((level) => {
    const clamped = Math.max(0, Math.min(1, level))
    setVolume(clamped)
    if (masterGainRef.current && audioContextRef.current) {
      masterGainRef.current.gain.exponentialRampToValueAtTime(
        clamped,
        audioContextRef.current.currentTime + 0.1
      )
    }
  }, [])

  // Change preset
  const changePreset = useCallback((presetId) => {
    setCurrentPreset(presetId)
    if (isPlaying) {
      startPreset(presetId)
    }
  }, [isPlaying, startPreset])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      currentOscillatorsRef.current.forEach(({ osc, gain, filter, lfo, lfoGain, filterLfo, filterLfoGain }) => {
        try {
          osc.stop()
          osc.disconnect()
          if (gain) gain.disconnect()
          if (filter) filter.disconnect()
          if (lfo) { lfo.stop(); lfo.disconnect() }
          if (lfoGain) lfoGain.disconnect()
          if (filterLfo) { filterLfo.stop(); filterLfo.disconnect() }
          if (filterLfoGain) filterLfoGain.disconnect()
        } catch (e) {}
      })
      if (masterGainRef.current) {
        masterGainRef.current.disconnect()
      }
      if (audioContextRef.current) {
        audioContextRef.current.close()
      }
      if (animationFrameRef.current) {
        clearTimeout(animationFrameRef.current)
      }
    }
  }, [])

  // Handle visibility change
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && isPlaying) {
        // Optionally pause when tab is hidden
        // togglePlay()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [isPlaying])

  const value = {
    isPlaying,
    volume,
    currentPreset,
    unlocked,
    presets: PRESETS,
    togglePlay,
    setVolume: setVolumeLevel,
    setPreset: changePreset,
    unlockAudio,
  }

  return (
    <AudioContext.Provider value={value}>
      {children}
    </AudioContext.Provider>
  )
}

export function useAudio() {
  const context = useContext(AudioContext)
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider')
  }
  return context
}