import { useCallback, useEffect, useState } from 'react'
import type { TeamMember } from './types'

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    return Boolean(gl)
  } catch {
    return false
  }
}

export function useAboutScene(members: TeamMember[]) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [webglAvailable, setWebglAvailable] = useState<boolean>(() => detectWebGLSupport())
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false,
  )
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false,
  )

  useEffect(() => {
    const mobileQuery = window.matchMedia('(max-width: 767px)')
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

    const handleMobile = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    const handleMotion = (e: MediaQueryListEvent) => setReducedMotion(e.matches)

    mobileQuery.addEventListener('change', handleMobile)
    motionQuery.addEventListener('change', handleMotion)
    return () => {
      mobileQuery.removeEventListener('change', handleMobile)
      motionQuery.removeEventListener('change', handleMotion)
    }
  }, [])

  const selectMember = useCallback(
    (index: number | null) => {
      if (index === null) {
        setSelectedIndex(null)
        return
      }
      if (index >= 0 && index < members.length) {
        setSelectedIndex(index)
      }
    },
    [members.length],
  )

  const clearSelection = useCallback(() => {
    setSelectedIndex(null)
  }, [])

  const selectNext = useCallback(() => {
    setSelectedIndex((prev) => {
      if (members.length === 0) return null
      if (prev === null) return 0
      return (prev + 1) % members.length
    })
  }, [members.length])

  const selectPrev = useCallback(() => {
    setSelectedIndex((prev) => {
      if (members.length === 0) return null
      if (prev === null) return members.length - 1
      return (prev - 1 + members.length) % members.length
    })
  }, [members.length])

  const handleWebGLUnavailable = useCallback(() => {
    setWebglAvailable(false)
  }, [])

  // Keyboard navigation: Escape closes card, Left/Right cycle through members when focused
  useEffect(() => {
    if (selectedIndex === null) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        clearSelection()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        selectNext()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        selectPrev()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedIndex, clearSelection, selectNext, selectPrev])

  const selectedMember = selectedIndex !== null ? members[selectedIndex] ?? null : null
  const hoveredMember = hoveredIndex !== null ? members[hoveredIndex] ?? null : null

  return {
    selectedIndex,
    selectedMember,
    hoveredIndex,
    hoveredMember,
    webglAvailable,
    isMobile,
    reducedMotion,
    selectMember,
    setHoveredIndex,
    clearSelection,
    selectNext,
    selectPrev,
    handleWebGLUnavailable,
  }
}
