import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  AbstractUIElementStore,
  ComponentMeta,
  ComponentProps,
  ComponentStoreDelegate,
  PComponent,
  PropertyTree,
} from '@inductiveautomation/perspective-client'
import { ChevronDown } from 'lucide-react'
import '@/shared/theme.css'
import './user-profile.css'
import { ForgeBridgeDelegate, useForgeBridge } from '@/shared/jsBridge'
import {
  IgnitionSessionInfo,
  IgnitionThemeOption,
  IgnitionUserAction,
  IgnitionUserData,
  isUserAuthenticated,
  resolveDisplayName,
  resolveInitials,
} from './types'
import { UserProfilePanel } from './UserProfilePanel'

export const USER_PROFILE_COMPONENT_TYPE = 'forge.ui.user-profile'

export interface UserProfileProps {
  variant?: 'chip' | 'avatar' | 'card'
  paneMode?: 'popover' | 'drawer'
  drawerSide?: 'right' | 'left'
  open?: boolean
  user?: IgnitionUserData
  sessionInfo?: IgnitionSessionInfo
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
}

export function UserProfileComponent({
  props,
  emit,
  store,
  componentEvents,
}: ComponentProps<UserProfileProps>) {
  const variant = props.variant || 'chip'
  const paneMode = props.paneMode || 'popover'
  const drawerSide = props.drawerSide || 'right'
  const [open, setOpen] = useState(Boolean(props.open))
  const [popPos, setPopPos] = useState<{ top: number; left: number }>({ top: 56, left: 16 })
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)
  const openRef = useRef(open)
  openRef.current = open

  useEffect(() => {
    if (typeof props.open === 'boolean') setOpen(props.open)
  }, [props.open])

  const computePopoverPos = useCallback(() => {
    const btn = triggerRef.current
    if (!btn || typeof window === 'undefined') return
    const rect = btn.getBoundingClientRect()
    const popW = 340
    const estH = 440
    let left = rect.right - popW
    if (left < 12) left = Math.max(12, rect.left)
    if (left + popW > window.innerWidth - 12) left = Math.max(12, window.innerWidth - popW - 12)
    let top = rect.bottom + 8
    if (top + estH > window.innerHeight - 12 && rect.top > estH / 2) {
      top = Math.max(12, rect.top - estH - 8)
    }
    setPopPos({ top, left })
  }, [])

  const setOpenWithEvent = useCallback(
    (next: boolean) => {
      if (next && paneMode === 'popover') computePopoverPos()
      setOpen(next)
      componentEvents.fireComponentEvent('onOpenChange', { open: next })
    },
    [paneMode, computePopoverPos, componentEvents],
  )

  // Close popover / drawer on Escape or outside click
  useEffect(() => {
    if (!open || variant === 'card') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenWithEvent(false)
    }
    const onDown = (e: MouseEvent) => {
      if (paneMode !== 'popover') return
      const target = e.target as Node
      if (popoverRef.current?.contains(target)) return
      if (triggerRef.current?.contains(target)) return
      setOpenWithEvent(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onDown)
    }
  }, [open, variant, paneMode, setOpenWithEvent])

  useForgeBridge(store, () => ({
    open: () => setOpenWithEvent(true),
    close: () => setOpenWithEvent(false),
    toggle: () => setOpenWithEvent(!openRef.current),
    isOpen: () => openRef.current,
    getUser: () => ({
      displayName: resolveDisplayName(props.user),
      userName: props.user?.userName ?? '',
      authenticated: isUserAuthenticated(props.user),
      roles: props.user?.roles ?? [],
      securityLevels: props.user?.securityLevels ?? [],
    }),
  }))

  const user = props.user
  const authenticated = isUserAuthenticated(user)
  const displayName = resolveDisplayName(user)
  const initials = resolveInitials(user)
  const triggerSub =
    user?.title ||
    user?.subtitle ||
    (Array.isArray(user?.roles) && user.roles[0]) ||
    (authenticated ? 'Authenticated' : 'Anonymous')

  const handleThemeChange = (theme: string) => {
    componentEvents.fireComponentEvent('onThemeChange', { theme })
  }

  const handleAction = (act: IgnitionUserAction) => {
    componentEvents.fireComponentEvent('onAction', { id: act.id, label: act.label })
    if (variant !== 'card') setOpenWithEvent(false)
  }

  const handleSignIn = () => {
    componentEvents.fireComponentEvent('onSignIn', {})
    if (variant !== 'card') setOpenWithEvent(false)
  }

  const handleSwitchUser = () => {
    componentEvents.fireComponentEvent('onSwitchUser', {
      userName: user?.userName ?? '',
    })
    if (variant !== 'card') setOpenWithEvent(false)
  }

  const handleSignOut = () => {
    componentEvents.fireComponentEvent('onSignOut', {
      userName: user?.userName ?? '',
    })
    if (variant !== 'card') setOpenWithEvent(false)
  }

  const panelElement = (showClose: boolean, extraClass = '') => (
    <UserProfilePanel
      user={user}
      sessionInfo={props.sessionInfo}
      currentTheme={props.currentTheme}
      themes={props.themes}
      showThemeSwitcher={props.showThemeSwitcher !== false}
      showRoles={props.showRoles !== false}
      showSecurityLevels={props.showSecurityLevels !== false}
      showSessionInfo={props.showSessionInfo !== false}
      showSignOut={props.showSignOut !== false}
      showSwitchUser={props.showSwitchUser !== false}
      showSignIn={props.showSignIn !== false}
      actions={props.actions}
      embeddedViewPath={props.embeddedViewPath}
      embeddedViewParams={props.embeddedViewParams}
      embeddedViewHeight={props.embeddedViewHeight}
      store={store}
      onClose={showClose ? () => setOpenWithEvent(false) : undefined}
      onThemeChange={handleThemeChange}
      onAction={handleAction}
      onSignIn={handleSignIn}
      onSwitchUser={handleSwitchUser}
      onSignOut={handleSignOut}
      className={extraClass}
    />
  )

  if (variant === 'card') {
    return (
      <div
        {...emit({ classes: ['forge-root', 'forge-user-profile', 'is-card-mode'] })}
        data-testid="forge-user-profile"
      >
        {panelElement(false)}
      </div>
    )
  }

  return (
    <div
      {...emit({ classes: ['forge-root', 'forge-user-profile'] })}
      data-testid="forge-user-profile"
    >
      <button
        ref={triggerRef}
        type="button"
        className={`forge-up-trigger ${variant === 'avatar' ? 'is-avatar-only' : ''} ${open ? 'is-open' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={triggerSub ? `${displayName} — ${triggerSub}` : displayName}
        data-testid="forge-user-profile-trigger"
        onClick={() => setOpenWithEvent(!open)}
      >
        <span className={`forge-up-avatar is-sm ${authenticated ? 'is-auth' : 'is-anon'}`}>
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt="" className="forge-up-avatar-img" />
          ) : (
            <span>{initials}</span>
          )}
          {user?.status && <span className={`forge-up-status-dot is-${user.status}`} />}
        </span>
        {variant === 'chip' && (
          <>
            <span className="forge-up-trigger-text">
              <span className="forge-up-trigger-name">{displayName}</span>
              {triggerSub && <span className="forge-up-trigger-sub">{triggerSub}</span>}
            </span>
            <span className="forge-up-trigger-caret">
              <ChevronDown size={13} />
            </span>
          </>
        )}
      </button>

      {open && paneMode === 'popover' && (
        <div
          ref={popoverRef}
          className="forge-root forge-up-popover"
          role="dialog"
          aria-label="User profile"
          data-testid="forge-user-profile-popover"
          style={{ top: popPos.top, left: popPos.left }}
        >
          {panelElement(true)}
        </div>
      )}

      {open && paneMode === 'drawer' && (
        <div
          className={`forge-up-drawer-backdrop ${drawerSide === 'left' ? 'is-left' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="User profile pane"
          data-testid="forge-user-profile-drawer"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpenWithEvent(false)
          }}
        >
          <div className="forge-root forge-up-drawer-shell">
            {panelElement(true, 'forge-up-drawer-panel')}
          </div>
        </div>
      )}
    </div>
  )
}

export class UserProfileMeta implements ComponentMeta {
  getComponentType(): string {
    return USER_PROFILE_COMPONENT_TYPE
  }

  getViewComponent(): PComponent {
    return UserProfileComponent as PComponent
  }

  getDefaultSize(): { width: number; height: number } {
    return { width: 220, height: 42 }
  }

  createDelegate(component: AbstractUIElementStore): ComponentStoreDelegate | undefined {
    return new ForgeBridgeDelegate(component)
  }

  getPropsReducer(tree: PropertyTree): UserProfileProps {
    return {
      variant: tree.readString('variant', 'chip') as UserProfileProps['variant'],
      paneMode: tree.readString('paneMode', 'popover') as UserProfileProps['paneMode'],
      drawerSide: tree.readString('drawerSide', 'right') as UserProfileProps['drawerSide'],
      open: tree.readBoolean('open', false),
      user: (tree.read('user', {}) as IgnitionUserData) || {},
      sessionInfo: (tree.read('sessionInfo', {}) as IgnitionSessionInfo) || {},
      currentTheme: tree.readString('currentTheme', 'light'),
      themes: (tree.read('themes', []) as IgnitionThemeOption[]) || [],
      showThemeSwitcher: tree.readBoolean('showThemeSwitcher', true),
      showRoles: tree.readBoolean('showRoles', true),
      showSecurityLevels: tree.readBoolean('showSecurityLevels', true),
      showSessionInfo: tree.readBoolean('showSessionInfo', true),
      showSignOut: tree.readBoolean('showSignOut', true),
      showSwitchUser: tree.readBoolean('showSwitchUser', true),
      showSignIn: tree.readBoolean('showSignIn', true),
      actions: (tree.read('actions', []) as IgnitionUserAction[]) || [],
      embeddedViewPath: tree.readString('embeddedViewPath', ''),
      embeddedViewParams: (tree.read('embeddedViewParams', {}) as Record<string, unknown>) || {},
      embeddedViewHeight: tree.readString('embeddedViewHeight', '160px'),
    }
  }
}
