export async function audit(page, o) {
  const summary = await page.evaluate(() => {
    const { camera, U, rigStep, p } = check
    const initial = JSON.stringify(p.rig)
    const view = rigStep()
    return {
      initial,
      cam: camera.rotation,
      lens: camera.fov,
      ratio: camera.aspect,
      matrix: camera.matrixWorld.elements,
      projection: camera.projectionMatrix.elements,
      eye: U.eye.value,
      view,
      rig: p.rig,
      clock: p.now,
      zoom: p.zoom,
      last: p.lastLook,
      freeze: p.lastRig,
      v: p.v,
      yaw: p.yaw,
      pitch: p.pitch,
      weather: check.settings,
      sun: U.sun.value,
      day: U.day.value,
      nan: Object.entries(U)
        .filter(
          ([k, u]) =>
            u?.value != null &&
            ((typeof u.value === 'number' && !Number.isFinite(u.value)) ||
              (u.value?.x != null && !Number.isFinite(u.value.x + u.value.y))),
        )
        .map(([k]) => k),
    }
  })
  return { summary }
}
