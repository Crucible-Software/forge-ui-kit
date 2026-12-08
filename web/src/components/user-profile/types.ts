export interface IgnitionUserAction {
  id: string
  label: string
  description?: string
  icon?: string
  variant?: 'default' | 'primary' | 'danger'
  disabled?: boolean
}

export interface IgnitionThemeOption {
  id: string
  label: string
}

export interface IgnitionSessionInfo {
  sessionId?: string
  projectName?: string
  gatewayName?: string
  idpName?: string
  clientIp?: string
  hostName?: string
  deviceType?: string
  timezone?: string
  locale?: string
  lastLogin?: string
}

export interface IgnitionUserData {
  /** Ignition session.props.auth.user.userName */
  userName?: string
  /** Optional display name override (falls back to firstName + lastName, then userName) */
  name?: string
  /** Ignition session.props.auth.user.firstName */
  firstName?: string
  /** Ignition session.props.auth.user.lastName */
  lastName?: string
  /** Ignition session.props.auth.user.email */
  email?: string
  initials?: string
  avatarUrl?: string
  /** Job title / operator role summary */
  title?: string
  /** Alias for title (used by SideNav footer) */
  subtitle?: string
  /** Ignition session.props.auth.authenticated */
  authenticated?: boolean
  status?: 'online' | 'away' | 'busy' | 'offline'
  /** Plant-floor operator badge / RFID identifier */
  badgeId?: string
  shift?: string
  station?: string
  assignedArea?: string
  /** Ignition session.props.auth.user.roles */
  roles?: string[]
  /** Ignition session.props.auth.securityLevels */
  securityLevels?: string[]
  /** Identity Provider name (shorthand if not nested under sessionInfo) */
  idpName?: string
}

export function resolveDisplayName(user?: IgnitionUserData | null): string {
  if (!user) return 'Guest Operator'
  if (user.name && user.name.trim()) return user.name.trim()
  const joined = [user.firstName, user.lastName].filter((v) => v && v.trim()).join(' ').trim()
  if (joined) return joined
  if (user.userName && user.userName.trim()) return user.userName.trim()
  return 'Guest Operator'
}

export function resolveInitials(user?: IgnitionUserData | null): string {
  if (user?.initials && user.initials.trim()) return user.initials.trim().slice(0, 2).toUpperCase()
  const base = resolveDisplayName(user)
  const parts = base
    .split(/[\s._@-]+/)
    .filter(Boolean)
    .slice(0, 2)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export function isUserAuthenticated(user?: IgnitionUserData | null): boolean {
  if (!user) return false
  if (typeof user.authenticated === 'boolean') return user.authenticated
  return Boolean(user.userName || user.name || user.firstName || user.email)
}
