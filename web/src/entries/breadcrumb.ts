import { ComponentRegistry } from '@inductiveautomation/perspective-client'
import { BreadcrumbComponent, BreadcrumbMeta } from '@/components/breadcrumb/Breadcrumb'

export { BreadcrumbComponent, BreadcrumbMeta }
ComponentRegistry.register(new BreadcrumbMeta())
