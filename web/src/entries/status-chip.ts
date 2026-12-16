import { ComponentRegistry } from '@inductiveautomation/perspective-client'
import { StatusChipComponent, StatusChipMeta } from '@/components/status-chip/StatusChip'

export { StatusChipComponent, StatusChipMeta }
ComponentRegistry.register(new StatusChipMeta())
