// Identify link problems in an in-progress shader iteration. Three can
// keep a reference to a program even when the driver rejected its text.
export async function audit(page, o) {
  return page.evaluate(({ requirement, body }) => {
    const g = check.renderer.getContext()
    const broken = check.renderer.info.programs.filter(
      (p) => !g.getProgramParameter(p.program, g.LINK_STATUS),
    )
    const summary = broken.map((p) => [p.id, g.getProgramInfoLog(p.program).slice(0, 330)])
    const result = []
    for (const m of rehearsal.values()) {
      const src = m.fragmentShader
      if (!src?.includes(requirement)) continue
      result.push({ id: m.id, has: src.includes(body), size: src.length })
    }
    return { summary, result }
  }, o)
}
