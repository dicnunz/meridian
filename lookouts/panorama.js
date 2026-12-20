// Shared APP1 packet for in-game and offline photo spheres. The local
// bearing and pitch select a view. There are no real GPS coordinates.
export function packet(width, height, yaw, pitch, angle) {
  const radians = Math.PI / 180
  const tag = (((yaw / radians) % 360) + 360) % 360
  const heading = Number(tag.toFixed(6)) % 360
  const tags = {
    UsePanoramaViewer: 'True',
    ProjectionType: 'equirectangular',
    CaptureSoftware: 'Meridian',
    StitchingSoftware: 'Meridian',
    PoseHeadingDegrees: heading.toFixed(6),
    PosePitchDegrees: 0,
    PoseRollDegrees: 0,
    InitialViewHeadingDegrees: heading.toFixed(6),
    InitialViewPitchDegrees: (pitch / radians).toFixed(6),
    InitialViewRollDegrees: 0,
    InitialHorizontalFOVDegrees: angle,
    FullPanoWidthPixels: width,
    FullPanoHeightPixels: height,
    CroppedAreaImageWidthPixels: width,
    CroppedAreaImageHeightPixels: height,
    CroppedAreaLeftPixels: 0,
    CroppedAreaTopPixels: 0,
    SourcePhotosCount: 6,
  }
  const fields = Object.entries(tags)
    .map(([k, v]) => ' GPano:' + k + '="' + v + '"')
    .join('\n')
  const markup = [
    '<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>',
    '<x:xmpmeta xmlns:x="adobe:ns:meta/">',
    '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">',
    '<rdf:Description rdf:about="" xmlns:GPano="http://ns.google.com/photos/1.0/panorama/"',
    fields + '/>',
    '</rdf:RDF>',
    '</x:xmpmeta>',
    '<?xpacket end="w"?>',
  ].join('\n')
  const body = new TextEncoder().encode('http://ns.adobe.com/xap/1.0/\0' + markup)
  const n = body.length + 2
  const out = new Uint8Array(body.length + 4)
  out.set([255, 225, n >> 8, n & 255])
  out.set(body, 4)
  return out
}
