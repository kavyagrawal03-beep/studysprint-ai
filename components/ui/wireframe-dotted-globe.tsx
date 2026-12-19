"use client"

import { useEffect, useRef, useState } from "react"
import * as d3 from "d3"

interface RotatingEarthProps {
  width?: number
  height?: number
  className?: string
  showHint?: boolean
  mode?: "light" | "dark" | "amoled"
  accentColor?: string
  surfaceColor?: string
}

export default function RotatingEarth({
  width = 800,
  height = 520,
  className = "",
  showHint = true,
  mode = "dark",
  accentColor,
  surfaceColor,
}: RotatingEarthProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [landLoaded, setLandLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    const context = canvas.getContext("2d")
    if (!context) return

    let disposed = false

    const computeSize = () => {
      const parentWidth = container.clientWidth || width
      const containerWidth = Math.max(220, Math.min(width, parentWidth))
      const aspect = height / width
      const containerHeight = Math.max(
        220,
        Math.min(height, Math.round(containerWidth * aspect))
      )
      return { containerWidth, containerHeight }
    }

    let { containerWidth, containerHeight } = computeSize()
    let radius = Math.min(containerWidth, containerHeight) / 2.35

    const projection = d3
      .geoOrthographic()
      .scale(radius)
      .translate([containerWidth / 2, containerHeight / 2])
      .clipAngle(90)

    const path = d3.geoPath().projection(projection).context(context)
    const graticule = d3.geoGraticule()

    const applyCanvasSize = () => {
      const next = computeSize()
      const prevRadius = radius
      containerWidth = next.containerWidth
      containerHeight = next.containerHeight
      radius = Math.min(containerWidth, containerHeight) / 2.35

      const zoomRatio = prevRadius > 0 ? projection.scale() / prevRadius : 1
      const dpr = window.devicePixelRatio || 1
      canvas.width = containerWidth * dpr
      canvas.height = containerHeight * dpr
      canvas.style.width = `${containerWidth}px`
      canvas.style.height = `${containerHeight}px`
      context.setTransform(dpr, 0, 0, dpr, 0, 0)

      projection
        .translate([containerWidth / 2, containerHeight / 2])
        .scale(radius * zoomRatio)
    }

    applyCanvasSize()

    const pointInPolygon = (point: [number, number], polygon: number[][]): boolean => {
      const [x, y] = point
      let inside = false
      for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const [xi, yi] = polygon[i]
        const [xj, yj] = polygon[j]
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
          inside = !inside
        }
      }
      return inside
    }

    const pointInFeature = (
      point: [number, number],
      feature: { geometry: { type: string; coordinates: number[][][] | number[][][][] } }
    ): boolean => {
      const geometry = feature.geometry
      if (geometry.type === "Polygon") {
        const coordinates = geometry.coordinates as number[][][]
        if (!pointInPolygon(point, coordinates[0])) return false
        for (let i = 1; i < coordinates.length; i++) {
          if (pointInPolygon(point, coordinates[i])) return false
        }
        return true
      }
      if (geometry.type === "MultiPolygon") {
        for (const polygon of geometry.coordinates as number[][][][]) {
          if (pointInPolygon(point, polygon[0])) {
            let inHole = false
            for (let i = 1; i < polygon.length; i++) {
              if (pointInPolygon(point, polygon[i])) {
                inHole = true
                break
              }
            }
            if (!inHole) return true
          }
        }
        return false
      }
      return false
    }

    const generateDotsInPolygon = (
      feature: { geometry: { type: string; coordinates: number[][][] | number[][][][] } },
      dotSpacing = 18
    ) => {
      const dots: [number, number][] = []
      const bounds = d3.geoBounds(feature as unknown as d3.GeoPermissibleObjects)
      const [[minLng, minLat], [maxLng, maxLat]] = bounds
      const stepSize = dotSpacing * 0.085

      for (let lng = minLng; lng <= maxLng; lng += stepSize) {
        for (let lat = minLat; lat <= maxLat; lat += stepSize) {
          const point: [number, number] = [lng, lat]
          if (pointInFeature(point, feature)) {
            dots.push(point)
          }
        }
      }
      return dots
    }

    interface DotData {
      lng: number
      lat: number
    }

    const allDots: DotData[] = []
    let landFeatures: {
      features: Array<{
        geometry: { type: string; coordinates: number[][][] | number[][][][] }
      }>
    } | null = null

    const render = () => {
      context.clearRect(0, 0, containerWidth, containerHeight)
      const currentScale = projection.scale()
      const scaleFactor = currentScale / radius

      const isLight = mode === "light"
      const strokeHex = accentColor || (isLight ? "#09090b" : "#ffffff")
      const oceanFill = surfaceColor || (isLight ? "#f4f4f5" : mode === "amoled" ? "#000000" : "#09090b")

      // Outer subtle glow ring
      const glow = context.createRadialGradient(
        containerWidth / 2,
        containerHeight / 2,
        currentScale * 0.85,
        containerWidth / 2,
        containerHeight / 2,
        currentScale * 1.18
      )
      glow.addColorStop(0, isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.08)")
      glow.addColorStop(1, "rgba(0,0,0,0)")
      context.beginPath()
      context.arc(containerWidth / 2, containerHeight / 2, currentScale * 1.18, 0, 2 * Math.PI)
      context.fillStyle = glow
      context.fill()

      // Ocean body (matches active theme surface)
      context.beginPath()
      context.arc(containerWidth / 2, containerHeight / 2, currentScale, 0, 2 * Math.PI)
      context.fillStyle = oceanFill
      context.fill()
      context.strokeStyle = strokeHex
      context.globalAlpha = isLight ? 0.72 : 0.86
      context.lineWidth = 1.6 * scaleFactor
      context.stroke()
      context.globalAlpha = 1

      // Graticule wireframe (renders immediately even before land JSON finishes)
      context.beginPath()
      path(graticule())
      context.strokeStyle = strokeHex
      context.lineWidth = 0.8 * scaleFactor
      context.globalAlpha = landFeatures ? (isLight ? 0.16 : 0.2) : isLight ? 0.26 : 0.3
      context.stroke()
      context.globalAlpha = 1

      if (landFeatures) {
        // Land outlines
        context.beginPath()
        landFeatures.features.forEach((feature) => {
          path(feature as unknown as d3.GeoPermissibleObjects)
        })
        context.strokeStyle = strokeHex
        context.globalAlpha = isLight ? 0.78 : 0.84
        context.lineWidth = 0.9 * scaleFactor
        context.stroke()
        context.globalAlpha = 1

        // Halftone land dots (clipped to visible hemisphere)
        const rotateCenter = projection.rotate()
        const centerGeo: [number, number] = [-rotateCenter[0], -rotateCenter[1]]
        context.fillStyle = strokeHex
        context.globalAlpha = isLight ? 0.58 : 0.72
        for (let i = 0; i < allDots.length; i++) {
          const dot = allDots[i]
          if (d3.geoDistance([dot.lng, dot.lat], centerGeo) > Math.PI / 2) continue
          const projected = projection([dot.lng, dot.lat])
          if (
            projected &&
            projected[0] >= 0 &&
            projected[0] <= containerWidth &&
            projected[1] >= 0 &&
            projected[1] <= containerHeight
          ) {
            context.beginPath()
            context.arc(projected[0], projected[1], 1.15 * scaleFactor, 0, 2 * Math.PI)
            context.fill()
          }
        }
        context.globalAlpha = 1
      }
    }

    const loadWorldData = async () => {
      try {
        setIsLoading(true)
        setError(null)
        const response = await fetch(
          "https://raw.githubusercontent.com/martynafford/natural-earth-geojson/refs/heads/master/110m/physical/ne_110m_land.json"
        )
        if (!response.ok) throw new Error("Failed to load land map data")
        const json = await response.json()
        if (disposed) return

        landFeatures = json
        landFeatures?.features.forEach((feature) => {
          const dots = generateDotsInPolygon(feature, 18)
          dots.forEach(([lng, lat]) => {
            allDots.push({ lng, lat })
          })
        })

        render()
        setLandLoaded(true)
        setIsLoading(false)
      } catch {
        if (disposed) return
        setError("Offline wireframe mode (map contours unavailable)")
        setIsLoading(false)
      }
    }

    const rotation: [number, number] = [0, -18]
    projection.rotate(rotation)
    let autoRotate = true
    const rotationSpeed = 0.25
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    render()

    const rotationTimer = d3.timer(() => {
      if (autoRotate && !prefersReducedMotion) {
        rotation[0] += rotationSpeed
        projection.rotate(rotation)
        render()
      }
    })

    let isDragging = false
    let startX = 0
    let startY = 0
    let startRotation: [number, number] = [0, 0]
    let resumeTimer: number | null = null

    const handlePointerDown = (event: PointerEvent) => {
      isDragging = true
      autoRotate = false
      if (resumeTimer) window.clearTimeout(resumeTimer)
      startX = event.clientX
      startY = event.clientY
      startRotation = [rotation[0], rotation[1]]
      canvas.style.cursor = "grabbing"
      try {
        canvas.setPointerCapture(event.pointerId)
      } catch {
        // ignore if unsupported
      }
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (!isDragging) return
      const sensitivity = 0.45
      const dx = event.clientX - startX
      const dy = event.clientY - startY
      rotation[0] = startRotation[0] + dx * sensitivity
      rotation[1] = Math.max(-85, Math.min(85, startRotation[1] - dy * sensitivity))
      projection.rotate(rotation)
      render()
    }

    const handlePointerUp = (event: PointerEvent) => {
      if (!isDragging) return
      isDragging = false
      canvas.style.cursor = "grab"
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId)
      }
      resumeTimer = window.setTimeout(() => {
        autoRotate = true
      }, 1200)
    }

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault()
      const scaleFactor = event.deltaY > 0 ? 0.92 : 1.08
      const newRadius = Math.max(
        radius * 0.65,
        Math.min(radius * 2.2, projection.scale() * scaleFactor)
      )
      projection.scale(newRadius)
      render()
    }

    const resizeObserver = new ResizeObserver(() => {
      applyCanvasSize()
      render()
    })
    resizeObserver.observe(container)

    canvas.style.cursor = "grab"
    canvas.addEventListener("pointerdown", handlePointerDown)
    canvas.addEventListener("pointermove", handlePointerMove)
    canvas.addEventListener("pointerup", handlePointerUp)
    canvas.addEventListener("pointercancel", handlePointerUp)
    canvas.addEventListener("wheel", handleWheel, { passive: false })

    loadWorldData()

    return () => {
      disposed = true
      rotationTimer.stop()
      resizeObserver.disconnect()
      if (resumeTimer) window.clearTimeout(resumeTimer)
      canvas.removeEventListener("pointerdown", handlePointerDown)
      canvas.removeEventListener("pointermove", handlePointerMove)
      canvas.removeEventListener("pointerup", handlePointerUp)
      canvas.removeEventListener("pointercancel", handlePointerUp)
      canvas.removeEventListener("wheel", handleWheel)
    }
  }, [width, height, mode, accentColor, surfaceColor])

  return (
    <div
      ref={containerRef}
      className={`relative flex w-full items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-label="Interactive rotating dotted wireframe Earth globe"
        className="block touch-none select-none"
      />
      {showHint && (
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]/88 px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] backdrop-blur-sm">
          Drag to rotate · Scroll to zoom
        </div>
      )}
      {isLoading && (
        <div className="pointer-events-none absolute top-3 right-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]/88 px-2.5 py-1 text-[10px] font-medium text-[var(--text-muted)] backdrop-blur-sm">
          Loading contours…
        </div>
      )}
      {!isLoading && !landLoaded && error && (
        <div className="pointer-events-none absolute top-3 right-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]/88 px-2.5 py-1 text-[10px] font-medium text-[var(--text-muted)] backdrop-blur-sm">
          {error}
        </div>
      )}
    </div>
  )
}
