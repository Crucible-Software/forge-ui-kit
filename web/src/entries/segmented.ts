import { ComponentRegistry } from '@inductiveautomation/perspective-client'
import { SegmentedComponent, SegmentedMeta } from '@/components/segmented/Segmented'

export { SegmentedComponent, SegmentedMeta }
ComponentRegistry.register(new SegmentedMeta())
