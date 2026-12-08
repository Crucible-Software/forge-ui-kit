import React from 'react'
import {
  Activity,
  BarChart3,
  Bell,
  Box,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Code2,
  Compass,
  Cpu,
  Database,
  Droplets,
  Factory,
  FileText,
  Flame,
  FlaskConical,
  Gauge,
  Home,
  Layers,
  LayoutDashboard,
  type LucideIcon,
  MapPin,
  Package,
  Server,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Thermometer,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
  Warehouse,
  Workflow,
  Wrench,
  Zap,
} from 'lucide-react'

const ICON_MAP: Record<string, LucideIcon> = {
  'layout-dashboard': LayoutDashboard,
  dashboard: LayoutDashboard,
  factory: Factory,
  plant: Factory,
  'clipboard-list': ClipboardList,
  clipboard: ClipboardList,
  calendar: Calendar,
  layers: Layers,
  wrench: Wrench,
  maintenance: Wrench,
  'shield-alert': ShieldAlert,
  alarms: ShieldAlert,
  'shield-check': ShieldCheck,
  package: Package,
  inventory: Package,
  box: Box,
  warehouse: Warehouse,
  'map-pin': MapPin,
  location: MapPin,
  'bar-chart-3': BarChart3,
  reporting: BarChart3,
  settings: Settings,
  admin: Settings,
  users: Users,
  gauge: Gauge,
  calibration: Gauge,
  'flask-conical': FlaskConical,
  quality: FlaskConical,
  sliders: Sliders,
  cpu: Cpu,
  thermometer: Thermometer,
  activity: Activity,
  'file-text': FileText,
  home: Home,
  code: Code2,
  truck: Truck,
  shipping: Truck,
  'check-circle': CheckCircle2,
  workflow: Workflow,
  sfc: Workflow,
  database: Database,
  historian: Database,
  server: Server,
  gateway: Server,
  bell: Bell,
  compass: Compass,
  droplets: Droplets,
  cip: Droplets,
  flame: Flame,
  zap: Zap,
  energy: Zap,
  'trending-up': TrendingUp,
  'trending-down': TrendingDown,
}

/**
 * Renders an icon from any of three sources:
 * 1. Image / SVG URL (`/system/images/...`, `https://...`, `data:image/...`)
 * 2. Ignition Perspective native icon library (`material/tune`, `ignition/tag`, etc.)
 * 3. Built-in curated industrial Lucide icon map
 */
export function renderForgeIcon(name?: string, size = 16, strokeWidth = 1.75): React.ReactNode {
  if (!name) return null
  const trimmed = name.trim()
  if (!trimmed) return null

  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/')
  ) {
    return (
      <img
        src={trimmed}
        width={size}
        height={size}
        alt=""
        aria-hidden="true"
        style={{ width: size, height: size, objectFit: 'contain', display: 'block' }}
      />
    )
  }

  const slashIdx = trimmed.indexOf('/')
  if (slashIdx > 0 && slashIdx < trimmed.length - 1) {
    const library = trimmed.slice(0, slashIdx)
    const iconId = trimmed.slice(slashIdx + 1)
    const href = `/data/perspective/icons/${library}.svg#${iconId}`
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="currentColor"
        aria-hidden="true"
        data-ignition-icon={trimmed}
      >
        <use href={href} xlinkHref={href} />
      </svg>
    )
  }

  const IconComp = ICON_MAP[trimmed.toLowerCase()] ?? LayoutDashboard
  return <IconComp size={size} strokeWidth={strokeWidth} />
}
