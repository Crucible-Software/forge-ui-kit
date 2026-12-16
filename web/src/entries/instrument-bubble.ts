import { ComponentRegistry } from '@inductiveautomation/perspective-client'
import { InstrumentBubbleComponent, InstrumentBubbleMeta } from '@/components/instrument-bubble/InstrumentBubble'

export { InstrumentBubbleComponent, InstrumentBubbleMeta }
ComponentRegistry.register(new InstrumentBubbleMeta())
