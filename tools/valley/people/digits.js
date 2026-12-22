// Preserve the hand's silhouette at medium range. A quadric collapse
// tends to leave a single point for the end of a finger. Use a closed
// cross section per knuckle and the same grip origin as the close rig.
export function smallerHands(far, slim) {
  const pts = [],
    faces = []
  for (const side of [-1, 1]) {
    const bone = side < 0 ? 11 : 14
    const factor = slim ? 0.947 : 1
    const vertex = (x, y, z) => {
      const i = pts.length / 6
      pts.push(
        Math.round((190 * side + x * factor) * 20),
        Math.round((773 + y * factor) * 20),
        Math.round((8 + z * factor) * 20),
        0,
        0,
        bone * 17,
      )
      return i
    }
    function tube(n, rows, cap) {
      const start = pts.length / 6
      for (const [x, y, z, w, d] of rows) {
        const first = pts.length / 6
        for (let i = 0; i < n; i++) {
          const a = (i * 2 * Math.PI) / n,
            b = vertex(x + Math.sin(a) * w, y, z + Math.cos(a) * d)
          const c = first + ((i + 1) % n)
          if (first !== start) faces.push(b - n, b, c - n, b, c, c - n)
        }
      }
      let at = vertex(...cap)
      for (let i = 0; i < n; i++) faces.push(at - n + i, at, at - n + ((i + 1) % n))
    }
    // Palm tapers below the little finger. A few millimetres of the
    // heel nest within the cuff, including when the wrist is bent back.
    const palm = [
      [0, 22, 0, 12, 16],
      [0, 0, 0, 23, 30],
      [0, -52, 4, 21, 42],
      [0, -83, 2, 15, 41],
    ]
    if (!far) {
      palm.splice(2, 0, [0, -24, 4, 24, 36])
      palm.push([-2 * side, -90, 1, 11, 36])
    }
    tube(far ? 6 : 9, palm, [-5 * side, -97, 4])
    const width = far ? 4 : 6
    for (let j = 0; j < 4; j++) {
      const y = [82, 88, 91, 88][j],
        l = [58, 74, 82, 76][j]
      const z = -30 + 20 * j,
        r = j ? 10 : 9
      const finger = [
        [-side * 2, -y + 9, z, r * 1.07, r],
        [-side * 7, -y - l * 0.396, z * 1.031, r, r * 0.942],
        [-side * 15, -y - l * 0.846, z * 1.08, r * 0.809, r * 0.793],
      ]
      if (!far) finger.splice(2, 0, [-side * 11, -y - l * 0.682, z * 1.062, r * 0.924, r * 0.876])
      tube(width, finger, [-side * 19, -y - l * 0.956, z * 1.089])
    }
    const thumb = [
      [-side * 9, -27, 21, 15, 16],
      [-side * 17, -46, 44, 15, 20],
      [-side * 26, -83, 62, 11, 13],
    ]
    if (!far) thumb.splice(2, 0, [-side * 23, -67, 55, 12, 15])
    tube(width + 1, thumb, [-side * 31, -96, 63])
  }
  return { count: pts.length / 6, buffer: Buffer.from(new Int16Array(pts).buffer), indices: faces }
}
