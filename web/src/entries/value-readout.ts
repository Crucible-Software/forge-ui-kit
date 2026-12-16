import { ComponentRegistry } from '@inductiveautomation/perspective-client'
import { ValueReadoutComponent, ValueReadoutMeta } from '@/components/value-readout/ValueReadout'

export { ValueReadoutComponent, ValueReadoutMeta }
ComponentRegistry.register(new ValueReadoutMeta())
