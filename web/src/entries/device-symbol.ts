import { ComponentRegistry } from '@inductiveautomation/perspective-client'
import { DeviceSymbolComponent, DeviceSymbolMeta } from '@/components/device-symbol/DeviceSymbol'

export { DeviceSymbolComponent, DeviceSymbolMeta }
ComponentRegistry.register(new DeviceSymbolMeta())
