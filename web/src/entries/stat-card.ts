import { ComponentRegistry } from '@inductiveautomation/perspective-client'
import { StatCardComponent, StatCardMeta } from '@/components/stat-card/StatCard'

export { StatCardComponent, StatCardMeta }
ComponentRegistry.register(new StatCardMeta())
