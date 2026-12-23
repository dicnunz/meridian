import {rigBoats} from './valley/keel/yard.js'
import {snapshots} from './works/resonance.js'
import {constructPlant} from './works/packet.js'
import {colourBanks,colourBuffers} from './works/scanLayers.js'
import { wardrobe as canines } from './hounds/packing.js'
import { dressTile } from './counties/dress.js'
import { vehicleParts } from './parkway/depot.js'
import { prepareCabins } from './motors/cabin/assembly.js'
import { recordCar } from './borough/lakeside/resonance.js'
import { fleetMeshes } from './borough/lakeside/model.js'
import { furnishing } from './borough/suites/model.js'
import { fabricate } from './borough/stores/fabricate.js'
import { roadworks } from './borough/works.js'
import { fieldKit } from './valley/people/fieldKit.js'
import { wardrobeList } from './cast.js'
import { stationMeshes } from './bell/model.js'
import { prepare } from './preparation.js'
import { setHeightMap } from './land.js'
import { settlement } from './settlement.js'
import { loadCargo } from './cargo.js'

// This module is bundled as a dedicated worker. A single request in flight
// bounds temporary memory and lets the foreground revise travel priorities.
self.onmessage = ({ data }) => {
  if (data.field) {
    setHeightMap(data.field,{packet:data.roads,ribbon:data.ribbon,lanes:data.lanes,licenses:data.licenses})
    self.postMessage({ ready: true })
    if (data.supplies) {
      try {
        prepare(data.supplies, ({ key, payload }, transfer) =>
          self.postMessage({ supply: key, payload }, transfer),
        )
      } catch (error) {
        self.postMessage({ supply: 'error', payload: String(error) })
      }
    }
    return
  }
  const { id, i, j, level } = data
  try {
    if (data.landmark === 'acoustics') {
      const waves=snapshots(data.rate)
      self.postMessage({ id, waves }, waves.map(w=>w.buffer))
      return
    }
    if (data.landmark === 'works') {
      // Decode alongside the survey. When OffscreenCanvas or WebP
      // support differs between page and worker, retain the geometry
      // and leave only the material packing to the foreground.
      const layers = data.plates && colourBanks(data.plates,data.level).catch(()=>null)
      const {parts,buffers,bytes}=constructPlant(data.rigging)
      function send(bank) {
        if(bank)buffers.push(...colourBuffers(bank))
        self.postMessage({id,parts,bytes,bank},buffers)
      }
      if(layers)layers.then(send).catch(error=>self.postMessage({id,error:String(error)}))
      else send(null)
      return
    }
    if (data.landmark === 'guild') {
      const { shipment, transfer, bytes } = loadCargo(furnishing(data.manifest))
      self.postMessage({ id, packet: { shipment, bytes } }, transfer)
      return
    }
    if (data.landmark === 'store') {
      const { packet, transfer } = fabricate(data.manifest)
      self.postMessage({ id, packet }, transfer)
      return
    }
    const t = performance.now()
    const tailoring = data.landmark === 'residents'
    if (tailoring) {
      globalThis.wardrobeData = data.wardrobeData
      globalThis.headData = data.headData
      globalThis.coachLight = data.coachLight
    }
    const parts = tailoring
      ? wardrobeList()
      : data.landmark === 'station'
        ? stationMeshes()
        : data.landmark === 'streets'
          ? roadworks(data.profile).concat(fleetMeshes())
          : data.landmark === 'shopfront'
            ? dressTile(i, j, data.a, data.b, level)
            : settlement(i, j, level)
    if (tailoring) parts.push([fieldKit(), null, 'fieldkit'])
    const { shipment, transfer, bytes } = loadCargo(parts)
    const notation = tailoring ? recordCar() : null
    if (notation) for (let a of notation.values()) transfer.push(a.buffer)
    self.postMessage({ id, shipment, bytes, notation, elapsed: performance.now() - t }, transfer)
    if (tailoring && data.fleet) {
      if (data.houndData) {
        globalThis.houndData = data.houndData
        const coats = loadCargo(canines())
        self.postMessage({ canines: coats.shipment }, coats.transfer)
      }
      for (let fleet of vehicleParts()) {
        const cargo = loadCargo(fleet)
        self.postMessage({ vehicles: cargo.shipment }, cargo.transfer)
      }
      for (const panel of prepareCabins()) {
        const cargo = loadCargo(panel)
        self.postMessage({ interior: cargo.shipment }, cargo.transfer)
      }
      if(data.boats)for(const hulls of rigBoats()){
        const cargo=loadCargo(hulls)
        self.postMessage({ boats:cargo.shipment },cargo.transfer)
      }
      self.postMessage({ ready: true })
    }
  } catch (error) {
    self.postMessage({ id, error: String(error) })
  }
}
