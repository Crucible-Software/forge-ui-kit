import { ComponentRegistry } from '@inductiveautomation/perspective-client'
import { StatusIndicatorComponent, StatusIndicatorMeta } from '@/components/status-indicator/StatusIndicator'

export { StatusIndicatorComponent, StatusIndicatorMeta }
ComponentRegistry.register(new StatusIndicatorMeta())
