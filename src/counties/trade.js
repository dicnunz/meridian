// Hand-painted fascias in the second half of the enamel atlas.
// Four printing styles, set optically in the centre of each letterboard.
export const shopping = [
  'Bell & Finch',
  'POST OFFICE',
  'Thimble',
  'Aster Market',
  'THE SPINDLE',
  'Juno Records',
  'Harbour News',
  'Linden Bakery',
  'S & H MOTORS',
  'Well Read',
  'MASON & CO',
  'Flora',
  'SUNDIAL',
  'Cedar Dairy',
  'Ridge Theatre',
  'Daybreak',
  'OPTICIANS',
  'Oat & Rye',
  'PINE PRINT',
  'Common Goods',
  'Mellor',
  'GRAIN & SALT',
  'Mare Coffee',
  'Tangent',
  'CYCLE WORKS',
  'Haven Photo',
  'Canal Press',
  'HARTLEY',
  'Larkspur',
  'Pavilion Tea',
  'FLORIST',
  'A. J. Mercer',
  'Nightingale',
  'CLOCK REPAIR',
  'Ray’s Deli',
  'Two Suns',
  'FOUNDRY',
  'Juniper',
  'Bayside Fish',
  'FINE CLOTH',
  'Horizon Radio',
  'Baker & Sons',
  'WASH HOUSE',
  'Record Room',
  'WEST STAR',
  'Kite & Kin',
  'STEAM LAUNDRY',
  'Grove Goods',
  'SPARE PARTS',
  'Common Table',
  'Orchard',
  'Burton Glass',
  'VITA',
  'Northlight',
  'FARM SUPPLY',
  'Silk Road',
  'Wren & Reed',
  'ALMANAC',
  'Copper Penny',
  'Iris Optical',
  'BELL COACH',
  'Coffeehouse',
  'PATTERNS',
  'Lunar Cafe',
  'The Chronicle',
  'BOOKSELLERS',
  'Etta’s',
  'Electric Blue',
  'BOTANICA',
  'Gallagher',
  'GREENGROCER',
  'Paper House',
  'STATIONERY',
  'Peach Pie',
  'BAKEHOUSE',
  'Half Moon',
  'Briar & Elm',
  'Town Hotel',
  'THE DAILY',
  'Port Market',
  'Starling',
  'CUT FLOWERS',
  'Town Music',
  'Daily Loaf',
  'PHARMACY',
  'Crescent Inn',
  'CHANDLERY',
  'Rook & Bishop',
  'TALLY',
  'Violet Room',
  'Plum & Oak',
  'SILVER SCREEN',
  'Kestrel',
  'Jade Kitchen',
  'SUNROOM',
  'Field Study',
]
export const guilds = [
  'Tool & Die',
  'COLD STORAGE',
  'Applied Optics',
  'HARVEST',
  'Cooperage',
  'LIFT REPAIRS',
  'Depot No. 9',
  'IRONWORKS',
  'Old Mill',
  'ELECTRICAL',
  'Star Freight',
  'GLASS WORKS',
  'Pressure Co.',
  'TRANSPORT',
  'Engine House',
  'PAPER MILL',
]
export const civic = [
  'Public Baths',
  'COMMUNITY HALL',
  'Station Archive',
  'FIRE HOUSE',
  'Library',
  'POSTAL SERVICE',
  'CLOCK TOWER',
  'TOWN HALL',
  'Arts Centre',
  'CONSERVATORY',
  'Music Hall',
  'CITY BANK',
  'Civic Hall',
  'MARKET',
  'Central Works',
  'City College',
]
export function paintType(g) {
  const names = [...shopping, ...guilds, ...civic]
  const w = 256,
    h = 64
  let i = 0
  for (let name of names) {
    const style = (3 * i + name.length) % 4
    const capital = name === name.toUpperCase()
    const font = capital
      ? 'bold 45px Arial, sans-serif'
      : [
          'bold 44px Georgia, serif',
          'italic bold 43px Georgia, serif',
          'bold 42px Trebuchet MS, sans-serif',
          'bold 44px Times New Roman, serif',
        ][style]
    g.save()
    g.translate(w * ((i & 7) + 0.5), 1024 + h * (0.5 + (i >> 3)))
    i++
    g.font = font
    g.letterSpacing = capital ? '3px' : '0.35px'
    const m = g.measureText(name)
    const height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
    const maxHeight = capital ? 31 : 39
    const scale = maxHeight / height
    g.save()
    const tw = Math.min(220, m.width * scale)
    g.scale(tw / m.width, scale)
    g.fillText(name, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * 0.5)
    g.restore()
    if (tw < 162) {
      for (let s of [-1, 1]) {
        g.save()
        g.translate(s * 99, 0)
        g.rotate(Math.PI * 0.25)
        g.fillRect(-3, -3, 6, 6)
        g.restore()
      }
    }
    g.restore()
  }
}

export const tradingSign = `
vec2 dressedSash(float m){
   return m==390.?vec2(.201,.202):m==391.?vec2(.116,.168):m==392.?vec2(.034,.071):
          m==393.?vec2(.099,.261):m==394.?vec2(.252,.189):vec2(.128,.141);
}
vec3 streetBrick(vec3 c,vec2 q,float m){
   float d=length(vPos);
   if(d>109.)return c;
   vec2 p=q*vec2(2.793,3.153);
   if(m==394.){
     float plank=fract(p.y*6.47);
     float wear=noise(vec2(p.x*.587,p.y*7.17));
     c*=.877+.146*plank-.18*smoothstep(.89,.99,plank)+.14*wear;
   }
   #ifndef ECONOMY
    if(m==390.||m==393.)c=surface(c*1.169,p,60.);
    if(m==391.||m==395.)c=surface(c,p,58.);
    if(m==394.)c=mix(c,surface(c,p,51.),.717);
    float streak=noise(vec2(p.x*7.31,p.y*.431));
    c*=.894+.113*streak+.115*noise(p*48.)-.031*storm;
   #endif
   return c;
}
void nameplate(vec2 uv, float m, inout vec3 c,inout vec3 glow) {
   float i=m-400.;
   vec2 unit=vec2(8.,32.);
   vec2 tile=vec2(mod(i,8.),16.+floor(i/8.));
   vec2 pixel=(tile+vec2(uv.x,1.-uv.y))/unit;
   float text=texture2D(plateType,pixel).r;
   vec2 edge=(.5-abs(uv-.5))*vec2(4.,1.);
   float d=min(edge.x,edge.y);
   float rule=1.-smoothstep(.006,.019,abs(d-.043));
   vec3 enamel=c*(.919+.131*uv.y+.062*noise(uv*vec2(57.,31.)));
   vec3 gold=vec3(.979,.862,.598);
   vec3 ink=mix(vec3(.985,.968,.862),gold,step(.5,hash(vec2(i,43.))));
   c=mix(enamel,ink,clamp(text+.74*rule,0.,1.));
   glow=ink*(.058+.801*text+.174*rule)*(1.-day);
}
`
