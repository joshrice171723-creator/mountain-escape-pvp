import * as T from 'three'

// Keep CPU templates only. Every emitted triangle owns its normal and color.
function template(geometry) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  const {position, normal} = flat.attributes
  geometry.dispose()
  if (flat !== geometry) flat.dispose()
  return {position, normal}
}
const cube = template(new T.BoxGeometry())
const rod = template(new T.CylinderGeometry(1, 1, 1, 8))
const stone = template(new T.DodecahedronGeometry(1))
const up = new T.Vector3(0, 1, 0)

export function createKit(scene, ground) {
  const chunks = new Map(), meshes = []
  const center = new T.Vector3(), axis = new T.Vector3(), scale = new T.Vector3()
  const rotation = new T.Quaternion(), transform = new T.Matrix4()
  const vertex = new T.Vector3(), tint = new T.Color()
  let material, finished = false

  function chunk(x, z) {
    if (finished) throw new Error('District kit already finished')
    const key = Math.floor(x / 48) + ',' + Math.floor(z / 48)
    if (!chunks.has(key)) chunks.set(key, {positions: [], colors: []})
    return chunks.get(key)
  }

  function emit(shape, x, y, z, w, h, d, color) {
    const {positions, colors} = chunk(x, z)
    const {position, normal} = shape
    transform.compose(center.set(x, y, z), rotation, scale.set(w, h, d))
    tint.set(color)
    const phase = x * 1.73 + y * 3.17 + z * 2.51
    for (let i = 0; i < position.count; i += 3) {
      // Coplanar triangles share a tint, so square panels have no diagonal seams.
      const shade = 1 + .045 * Math.sin(phase + normal.getX(i) * 7 +
        normal.getY(i) * 13 + normal.getZ(i) * 19)
      for (let j = i; j < i + 3; j++) {
        vertex.fromBufferAttribute(position, j).applyMatrix4(transform)
        positions.push(vertex.x, vertex.y, vertex.z)
        colors.push(tint.r * shade, tint.g * shade, tint.b * shade)
      }
    }
  }

  function box(x, y, z, width, height, depth, color, yaw = 0) {
    rotation.setFromAxisAngle(up, yaw)
    emit(cube, x, y, z, width, height, depth, color)
  }

  function beam([x, y, z], [u, v, w], radius, color) {
    axis.set(u - x, v - y, w - z)
    const length = axis.length()
    if (length < 1e-6) return
    rotation.setFromUnitVectors(up, axis.normalize())
    emit(rod, (x + u) / 2, (y + v) / 2, (z + w) / 2, radius, length, radius, color)
  }

  function rock(x, y, z, rx, ry, rz, color) {
    rotation.setFromAxisAngle(up, Math.sin(x * 31 + z * 17) * Math.PI)
    emit(stone, x, y, z, rx, ry, rz, color)
  }

  function triangle(a, b, c, color) {
    const {positions, colors} = chunk((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3)
    positions.push(...a, ...b, ...c)
    tint.set(color)
    for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b)
  }

  function flag(x, y, z, height, color) {
    const brass = 0xe4b45c, r = Math.min(.085, height * .021)
    const top = y + height
    beam([x, y, z], [x, top - 2 * r, z], r, 0x62402b)
    rock(x, top - 2 * r, z, r * 1.6, r * 2, r * 1.6, brass)
    for (const h of [.64, .92]) {
      const base = y + height * h
      beam([x, base - r, z], [x, base + r, z], r * 1.3, brass)
    }
    // Pleated cloth with two tapered pennant tips and woven gold borders.
    const rows = [0, .055, .5, .945, 1]
    function fold(i, t) {
      const u = i / 8
      const reach = u * (.49 - .14 * (1 - Math.abs(2 * t - 1)))
      return [x + height * reach, top - height * (.08 + .28 * t + .047 * u * u),
        z + height * (.045 * Math.sin(u * 8) + .04 * u)]
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 4; j++) {
        const a = fold(i, rows[j]), b = fold(i + 1, rows[j])
        const c = fold(i + 1, rows[j + 1]), d = fold(i, rows[j + 1])
        const fabric = j === 0 || j === 3 ? brass : color
        triangle(a, b, c, fabric)
        triangle(a, c, d, fabric)
      }
    }
  }

  function finish() {
    if (finished) return meshes
    finished = true
    if (chunks.size) material = new T.MeshStandardMaterial({
      vertexColors: true, roughness: .93, side: T.DoubleSide
    })
    for (const [key, {positions, colors}] of chunks) {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      geometry.computeVertexNormals()
      geometry.computeBoundingBox()
      geometry.computeBoundingSphere()
      const mesh = new T.Mesh(geometry, material)
      mesh.name = 'District sites ' + key
      mesh.matrixAutoUpdate = false
      mesh.receiveShadow = true
      scene.add(mesh)
      meshes.push(mesh)
    }
    chunks.clear()
    return meshes
  }

  function dispose() {
    finished = true
    chunks.clear()
    for (const mesh of meshes) {
      mesh.removeFromParent()
      mesh.geometry.dispose()
    }
    meshes.length = 0
    material?.dispose()
    material = undefined
  }

  return {box, beam, rock, flag, triangle, ground, finish, dispose}
}
