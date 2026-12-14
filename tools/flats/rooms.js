import { depot } from './depot.js'
import { shop } from './shopping.js'
import { office } from './offices.js'
import { Room, shell } from './set.js'
import { apartment } from './apartments.js'
import { write } from './compile.js'
export function makeRoom(i) {
  const B = new Room(i)
  shell(B)
  if (i < 16) apartment(B)
  else if (i < 24) office(B)
  else if (i < 36) shop(B)
  else depot(B)
  return B
}
if (process.argv[1].endsWith('/flats/rooms.js'))
  write(
    Array.from({ length: 40 }, (_, i) => makeRoom(i)),
    process.argv[2],
  )
