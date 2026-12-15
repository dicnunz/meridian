// Each commission uses six press colours. The second through fourth
// sets are the alternate inks for the visitor's own edition.
export const recipes = [
  '213a35 f4e6be b33924 3c7246 a1b576 eeae37',
  '0e3339 fbe8c1 d94f25 25747b 7db9b0 f3be58',
  '112e47 f3e6be e34836 1e607f 76bac5 f6b354',
  '172438 efe4be e15a3c 27657a 80b4ad eab354',
  '173533 f9e8bd bd482c 296d67 9eba98 e59f36',
  '35252b f9e9c4 d35430 83502f c47844 efaf34',
  '242030 f3dec1 d6594e 68446c b47579 e9ab56',
  '132f29 f0e7be d24d23 376849 91ae70 ffaf2f',
  '122b34 faeac2 d54929 316071 8da8a1 f4bd5d',
  '122b3a efe0bf bc4426 216074 7da5ab e89932',
  '152f2e f5e3c6 b5382e 246256 91a573 f0b340',
  '163246 f4e5c2 d7452b 2b6684 8fbabe eba344',
  '41271e f6e6b6 b54423 5f784c b7a565 f4ab3e',
  '1a3631 f4e6b6 e0552e 2a816d 8eb87f f9c33e',
  '132e42 f7e4c3 e1502b 366d94 8dc5d2 f1b650',
  '162b3c f0dfb4 c74e31 346776 87aaa2 ebb346',
]
export const sets = [
  ['Original', ''],
  ['Lagoon', '073635 f8eabc df5b35 157671 75c4ae f0c051'],
  ['Madder', '321c2b f9e8c8 c62343 823144 e18754 f5b766'],
  ['Ultramarine', '111c48 f3efcf f3653d 174193 64a9dd f5ba56'],
  ['Graphite', '1e2429 f0e6cc 946039 454644 9e998e d6be85'],
]
export function inks(i, set = 0) {
  return (sets[set][1] || recipes[i]).split(' ').map((v) => '#' + v)
}
