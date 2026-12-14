export const layoutIssues = () => {
  const issues = [],
    boxes = []
  const items = [...document.querySelectorAll('footer button,#fast,#up,#stick,#place,#coords,#bikeGauge')]
  for (let el of items) {
    const b = el.getBoundingClientRect()
    if (!b.width || !b.height || getComputedStyle(el).visibility === 'hidden') continue
    if (b.left < -0.1 || b.top < -0.1 || b.right > innerWidth + 0.1 || b.bottom > innerHeight + 0.1)
      issues.push('overflow ' + el.id)
    if (el.id !== 'stick' && el.id !== 'coords' && el.id !== 'place') {
      const target = document.elementFromPoint(b.left + b.width * 0.5, b.top + b.height * 0.5)
      if (!el.contains(target)) issues.push('obscured ' + el.id + ' by ' + target?.id)
    }
    for (const q of boxes)
      if (
        Math.min(b.right, q.right) - Math.max(b.left, q.left) > 1 &&
        Math.min(b.bottom, q.bottom) - Math.max(b.top, q.top) > 1
      )
        issues.push(el.id + ' overlaps ' + q.id)
    boxes.push({ ...b.toJSON(), id: el.id })
  }
  return issues
}
