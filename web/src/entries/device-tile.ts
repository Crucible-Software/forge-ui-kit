import { ComponentRegistry } from '@inductiveautomation/perspective-client'
import { DeviceTileComponent, DeviceTileMeta } from '@/components/device-tile/DeviceTile'

export { DeviceTileComponent, DeviceTileMeta }
ComponentRegistry.register(new DeviceTileMeta())
