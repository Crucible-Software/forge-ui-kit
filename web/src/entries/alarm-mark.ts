import { ComponentRegistry } from '@inductiveautomation/perspective-client'
import { AlarmMarkComponent, AlarmMarkMeta } from '@/components/alarm-mark/AlarmMarkComponent'

export { AlarmMarkComponent, AlarmMarkMeta }
ComponentRegistry.register(new AlarmMarkMeta())
