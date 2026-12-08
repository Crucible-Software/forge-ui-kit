import React, { useState } from 'react'
import type { ComponentStore } from '@inductiveautomation/perspective-client'
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  KeyRound,
  LogIn,
  LogOut,
  Monitor,
  Palette,
  RefreshCw,
  Server,
  Shield,
  ShieldCheck,
  ShieldOff,
  X,
} from 'lucide-react'
import { EmbeddedPerspectiveView } from '@/shared/EmbeddedPerspectiveView'
import { renderForgeIcon } from '@/shared/ForgeIcon'
import {
  IgnitionSessionInfo,
  IgnitionThemeOption,
  IgnitionUserAction,
  IgnitionUserData,
  isUserAuthenticated,
  resolveDisplayName,
  resolveInitials,
} from './types'

export interface UserProfilePanelProps {
  user?: IgnitionUserData | null
  sessionInfo?: IgnitionSessionInfo | null
  currentTheme?: string
  themes?: IgnitionThemeOption[]
  showThemeSwitcher?: boolean
  showRoles?: boolean
  showSecurityLevels?: boolean
  showSessionInfo?: boolean
  showSignOut?: boolean
  showSwitchUser?: boolean
  showSignIn?: boolean
  actions?: IgnitionUserAction[]
  embeddedViewPath?: string
  embeddedViewParams?: Record<string, unknown>
  embeddedViewHeight?: string
  store?: ComponentStore
  /** Optional header close button (shown in popover/drawer modes) */
  onClose?: () => void
  onThemeChange?: (theme: string) => void
  onAction?: (action: IgnitionUserAction) => void
  onSignIn?: () => void
  onSwitchUser?: () => void
  onSignOut?: () => void
  className?: string
}

const DEFAULT_THEMES: IgnitionThemeOption[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
]

function shortenSessionId(id: string): string {
  const s = id.trim()
  if (s.length <= 16) return s
  return `${s.slice(0, 8)}…${s.slice(-6)}`
}

/**
 * Shared Ignition-centric User Profile body rendered inside:
 * - `forge.ui.user-profile` (`card` inline mode, `popover` mode, or `drawer` slide-over)
 * - `forge.ui.side-nav` footer user chip popover/drawer
 */
export const UserProfilePanel: React.FC<UserProfilePanelProps> = ({
  user,
  sessionInfo,
  currentTheme,
  themes,
  showThemeSwitcher = true,
  showRoles = true,
  showSecurityLevels = true,
  showSessionInfo = true,
  showSignOut = true,
  showSwitchUser = true,
  showSignIn = true,
  actions = [],
  embeddedViewPath,
  embeddedViewParams,
  embeddedViewHeight = '160px',
  store,
  onClose,
  onThemeChange,
  onAction,
  onSignIn,
  onSwitchUser,
  onSignOut,
  className = '',
}) => {
  const [secLevelsOpen, setSecLevelsOpen] = useState(false)
  const [sessionOpen, setSessionOpen] = useState(false)
  const [copiedId, setCopiedId] = useState(false)

  const authenticated = isUserAuthenticated(user)
  const displayName = resolveDisplayName(user)
  const initials = resolveInitials(user)
  const subtitle = user?.title || user?.subtitle || ''
  const idpName = sessionInfo?.idpName || user?.idpName || ''
  const roles = Array.isArray(user?.roles) ? user.roles.filter(Boolean) : []
  const securityLevels = Array.isArray(user?.securityLevels)
    ? user.securityLevels.filter(Boolean)
    : []
  const themeOptions =
    Array.isArray(themes) && themes.length > 0 ? themes : DEFAULT_THEMES

  const floorMeta: Array<{ label: string; value: string; mono?: boolean }> = []
  if (user?.shift) floorMeta.push({ label: 'Shift', value: user.shift })
  if (user?.station) floorMeta.push({ label: 'Station', value: user.station, mono: true })
  if (user?.assignedArea) floorMeta.push({ label: 'Area', value: user.assignedArea })
  if (user?.badgeId) floorMeta.push({ label: 'Badge ID', value: user.badgeId, mono: true })

  const diagRows: Array<{ label: string; value: string; copyValue?: string }> = []
  if (sessionInfo?.gatewayName) diagRows.push({ label: 'Gateway', value: sessionInfo.gatewayName })
  if (sessionInfo?.projectName) diagRows.push({ label: 'Project', value: sessionInfo.projectName })
  if (idpName) diagRows.push({ label: 'Identity Provider', value: idpName })
  if (sessionInfo?.sessionId) {
    diagRows.push({
      label: 'Session ID',
      value: shortenSessionId(sessionInfo.sessionId),
      copyValue: sessionInfo.sessionId,
    })
  }
  if (sessionInfo?.clientIp) diagRows.push({ label: 'Client IP', value: sessionInfo.clientIp })
  if (sessionInfo?.hostName) diagRows.push({ label: 'Host', value: sessionInfo.hostName })
  if (sessionInfo?.deviceType) diagRows.push({ label: 'Device', value: sessionInfo.deviceType })
  if (sessionInfo?.timezone) diagRows.push({ label: 'Timezone', value: sessionInfo.timezone })
  if (sessionInfo?.locale) diagRows.push({ label: 'Locale', value: sessionInfo.locale })
  if (sessionInfo?.lastLogin) diagRows.push({ label: 'Signed In', value: sessionInfo.lastLogin })

  const handleCopySession = (raw: string) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(raw)
      }
    } catch {
      // Clipboard may be unavailable in non-HTTPS contexts
    }
    setCopiedId(true)
    window.setTimeout(() => setCopiedId(false), 1600)
  }

  return (
    <div className={`forge-up-panel ${className}`.trim()} data-testid="forge-user-profile-panel">
      {/* Header Banner */}
      <div className="forge-up-header">
        <div className="forge-up-identity">
          <span className={`forge-up-avatar ${authenticated ? 'is-auth' : 'is-anon'}`}>
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="forge-up-avatar-img" />
            ) : (
              <span>{initials}</span>
            )}
            {user?.status && <span className={`forge-up-status-dot is-${user.status}`} />}
          </span>
          <div className="forge-up-identity-text">
            <div className="forge-up-name-row">
              <span className="forge-up-name">{displayName}</span>
              {user?.userName && user.userName !== displayName && (
                <span className="forge-up-handle">@{user.userName}</span>
              )}
            </div>
            {subtitle && <div className="forge-up-subtitle">{subtitle}</div>}
            {user?.email && <div className="forge-up-email">{user.email}</div>}
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            className="forge-up-close"
            aria-label="Close profile pane"
            data-testid="forge-user-profile-close"
            onClick={onClose}
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Ignition Auth & IdP Status Strip */}
      <div className="forge-up-auth-strip">
        <span
          className={`forge-up-auth-pill ${authenticated ? 'is-authenticated' : 'is-anonymous'}`}
          data-testid="forge-user-auth-status"
        >
          {authenticated ? <ShieldCheck size={12} /> : <ShieldOff size={12} />}
          <span>{authenticated ? 'Authenticated' : 'Anonymous'}</span>
        </span>
        {idpName && (
          <span className="forge-up-idp-pill" title="Ignition Identity Provider">
            <KeyRound size={11} />
            <span>{idpName}</span>
          </span>
        )}
      </div>

      {/* Scrollable Body */}
      <div className="forge-up-body">
        {/* Plant Floor Context */}
        {floorMeta.length > 0 && (
          <div className="forge-up-section">
            <div className="forge-up-meta-grid">
              {floorMeta.map((m) => (
                <div key={m.label} className="forge-up-meta-cell">
                  <span className="forge-up-meta-label">{m.label}</span>
                  <span className={`forge-up-meta-value ${m.mono ? 'is-mono' : ''}`}>
                    {m.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Ignition Roles */}
        {showRoles && roles.length > 0 && (
          <div className="forge-up-section">
            <div className="forge-up-section-label">
              <Shield size={12} />
              <span>Ignition Roles</span>
              <span className="forge-up-count">{roles.length}</span>
            </div>
            <div className="forge-up-pill-wrap" data-testid="forge-user-roles">
              {roles.map((role) => (
                <span key={role} className="forge-up-role-pill">
                  {role}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Collapsible Ignition Security Levels */}
        {showSecurityLevels && securityLevels.length > 0 && (
          <div className="forge-up-section">
            <button
              type="button"
              className="forge-up-accordion-trigger"
              aria-expanded={secLevelsOpen}
              data-testid="forge-user-security-levels-toggle"
              onClick={() => setSecLevelsOpen((v) => !v)}
            >
              <span className="forge-up-accordion-left">
                {secLevelsOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                <KeyRound size={12} />
                <span>Security Levels</span>
              </span>
              <span className="forge-up-count">{securityLevels.length}</span>
            </button>
            {secLevelsOpen && (
              <div className="forge-up-sec-list" data-testid="forge-user-security-levels">
                {securityLevels.map((lvl) => (
                  <div key={lvl} className="forge-up-sec-item" title={lvl}>
                    {lvl}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Live Ignition Perspective Theme Switcher */}
        {showThemeSwitcher && themeOptions.length > 0 && (
          <div className="forge-up-section">
            <div className="forge-up-section-label">
              <Palette size={12} />
              <span>Perspective Theme</span>
            </div>
            <div className="forge-up-theme-group" role="radiogroup" aria-label="Perspective theme">
              {themeOptions.map((opt) => {
                const active = (currentTheme || '').toLowerCase() === opt.id.toLowerCase()
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`forge-up-theme-btn ${active ? 'is-active' : ''}`}
                    data-testid={`forge-user-theme-${opt.id}`}
                    onClick={() => onThemeChange?.(opt.id)}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Custom Operator Actions */}
        {actions.length > 0 && (
          <div className="forge-up-section">
            <div className="forge-up-action-list">
              {actions.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  disabled={act.disabled}
                  className={`forge-up-action-row ${act.variant ? `is-${act.variant}` : ''}`}
                  data-testid={`forge-user-action-${act.id}`}
                  onClick={() => onAction?.(act)}
                >
                  {act.icon && (
                    <span className="forge-up-action-icon">{renderForgeIcon(act.icon, 14, 1.8)}</span>
                  )}
                  <span className="forge-up-action-text">
                    <span className="forge-up-action-label">{act.label}</span>
                    {act.description && (
                      <span className="forge-up-action-desc">{act.description}</span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Optional Live Embedded Perspective View */}
        {embeddedViewPath && (
          <div className="forge-up-section">
            <div
              className="forge-up-embedded-slot"
              style={{ height: embeddedViewHeight || '160px' }}
            >
              <EmbeddedPerspectiveView
                store={store}
                viewPath={embeddedViewPath}
                viewParams={embeddedViewParams}
                slotId="user-profile-embedded"
              />
            </div>
          </div>
        )}

        {/* Collapsible Ignition Session & Gateway Diagnostics */}
        {showSessionInfo && diagRows.length > 0 && (
          <div className="forge-up-section">
            <button
              type="button"
              className="forge-up-accordion-trigger"
              aria-expanded={sessionOpen}
              data-testid="forge-user-session-toggle"
              onClick={() => setSessionOpen((v) => !v)}
            >
              <span className="forge-up-accordion-left">
                {sessionOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                <Server size={12} />
                <span>Session &amp; Gateway</span>
              </span>
              {sessionInfo?.deviceType && (
                <span className="forge-up-device-chip">
                  <Monitor size={10} />
                  <span>{sessionInfo.deviceType}</span>
                </span>
              )}
            </button>
            {sessionOpen && (
              <div className="forge-up-diag-list" data-testid="forge-user-session-diag">
                {diagRows.map((row) => (
                  <div key={row.label} className="forge-up-diag-row">
                    <span className="forge-up-diag-label">{row.label}</span>
                    <span className="forge-up-diag-val">
                      <span>{row.value}</span>
                      {row.copyValue && (
                        <button
                          type="button"
                          className="forge-up-copy-btn"
                          title="Copy full session ID"
                          data-testid="forge-user-copy-session"
                          onClick={() => handleCopySession(row.copyValue!)}
                        >
                          {copiedId ? <Check size={11} /> : <Copy size={11} />}
                        </button>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Auth Actions */}
      {(authenticated ? showSwitchUser || showSignOut : showSignIn) && (
        <div className="forge-up-footer">
          {authenticated ? (
            <>
              {showSwitchUser && (
                <button
                  type="button"
                  className="forge-up-footer-btn"
                  data-testid="forge-user-switch-btn"
                  onClick={() => onSwitchUser?.()}
                >
                  <RefreshCw size={13} />
                  <span>Switch User</span>
                </button>
              )}
              {showSignOut && (
                <button
                  type="button"
                  className="forge-up-footer-btn is-danger"
                  data-testid="forge-user-signout-btn"
                  onClick={() => onSignOut?.()}
                >
                  <LogOut size={13} />
                  <span>Sign Out</span>
                </button>
              )}
            </>
          ) : (
            showSignIn && (
              <button
                type="button"
                className="forge-up-footer-btn is-primary"
                data-testid="forge-user-signin-btn"
                onClick={() => onSignIn?.()}
              >
                <LogIn size={13} />
                <span>Sign In</span>
              </button>
            )
          )}
        </div>
      )}
    </div>
  )
}
