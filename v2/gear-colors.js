const ramps = {
  x:'121421 25293a 505467 838899 c8d2dc',
  o:'210f2b 422043 704569 b25b87 ffb7cf',
  d:'052435 075462 13998e 4af3bc adffeb',
  f:'631311 b93c09 ff7916 ffc248 fffdac',
  c:'414078 8274cd bbc3ff e6ecff ffffff',
  k:'0c0a10',s:'273653 586e90 9db4d1 e0edff ffffff',b:'101e52 15378b 215ed4 449afa 92e8ff',
  g:'673012 b35c12 f09c11 ffd23b fff5a0',w:'42202a 733321 a55427 d7843c f7b96f',
  r:'651024 b4131d f33127 ff6941 ffb497',p:'411573 792bc8 b14bfa e28fff fff0ff',
  t:'005177 008ac0 10c7ed 6fffee efffff',v:'14522f 218448 63c548 b4ed56 efffb1',
  a:'754128 ac713c d79d5c f3cf86 fff1bb'
}

export const iconColors = Object.fromEntries(
  Object.entries(ramps).map(([key, ramp]) => [key, ramp.split(' ')])
)

const materials = new Map(Object.entries(iconColors)
  .filter(([, colors]) => colors.length === 5)
  .map(([key, colors]) => [key, Object.freeze(colors.map(hex => parseInt(hex, 16)))]))

export function gearPalette(iconName = '') {
  return materials.get(iconName.split(':')[1]) ?? materials.get('s')
}
