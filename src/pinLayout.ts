// Work in screen pixels so shields keep their spacing at every map scale.
type Site = { x: number, y: number, id: string }
type Box = { left: number, right: number, top: number, bottom: number }

export function placeShields(sites: Site[], width: number, height: number, size: number, obstacles: Box[]) {
  const occupied = [...obstacles]
  const step = size + 5
  const half = size / 2
  function fits(x: number, y: number) {
    const margin = half + 3
    return x >= margin && x <= width - margin && y >= margin && y <= height - margin &&
      !sites.some(site => Math.abs(site.x - x) < margin + 4 && Math.abs(site.y - y) < margin + 4) &&
      !occupied.some(box => x + margin > box.left && x - margin < box.right &&
        y + margin > box.top && y - margin < box.bottom)
  }

  const result = new Map<string, { x: number, y: number }>()
  // Stable ordering and a preferred side per person limit shifts as others arrive.
  for (const site of [...sites].sort((a, b) => a.id.localeCompare(b.id))) {
    const side = [...site.id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 6
    function reserve(x: number, y: number) {
      result.set(site.id, { x, y })
      occupied.push({ left: x - half, right: x + half, top: y - half, bottom: y + half })
    }
    // Allow six shields on the first ring, then try wider rings.
    for (let ring = 1; ring <= 4 && !result.has(site.id); ring++) {
      const radius = ring * step / Math.sin(Math.PI / 3)
      for (let i = 0; i < 6 * ring; i++) {
        const angle = (side + i / ring) * Math.PI / 3
        const x = site.x + Math.round(radius * Math.sin(angle))
        const y = site.y - Math.round(radius * Math.cos(angle))
        if (fits(x, y)) {
          reserve(x, y)
          break
        }
      }
    }
    // A crowded, narrow viewport can leave space between the regular slots.
    if (!result.has(site.id)) {
      for (let y = half + 3; y < height && !result.has(site.id); y += 4) {
        for (let x = half + 3; x < width; x += 4) {
          if (fits(x, y)) {
            reserve(x, y)
            break
          }
        }
      }
    }
  }
  return result
}
