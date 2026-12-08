import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  AbstractUIElementStore,
  ComponentMeta,
  ComponentProps,
  ComponentStoreDelegate,
  PComponent,
  PropertyTree,
} from '@inductiveautomation/perspective-client'
import { ChevronDown, ChevronRight } from 'lucide-react'
import '@/shared/theme.css'
import './breadcrumb.css'
import { renderForgeIcon } from '@/shared/ForgeIcon'
import { AlarmMark } from '@/components/side-nav/AlarmMark'
import { AlarmPriority, normalizePriority } from '@/components/side-nav/alarmUtils'
import { ForgeBridgeDelegate, useForgeBridge } from '@/shared/jsBridge'

export const BREADCRUMB_COMPONENT_TYPE = 'forge.ui.breadcrumb'

export interface BreadcrumbAlarmSpec {
  priority: AlarmPriority | string
  count?: number
  unack?: boolean
}

export interface BreadcrumbSiblingSpec {
  id: string
  label: string
  path?: string
  url?: string
  view?: string
  params?: Record<string, unknown>
  icon?: string
  alarm?: BreadcrumbAlarmSpec
  disabled?: boolean
}

export interface BreadcrumbItemSpec {
  id: string
  label: string
  kind?: string
  path?: string
  url?: string
  view?: string
  params?: Record<string, unknown>
  icon?: string
  alarm?: BreadcrumbAlarmSpec
  siblings?: BreadcrumbSiblingSpec[]
}

export interface BreadcrumbProps {
  items: BreadcrumbItemSpec[]
  touchTargetPx: number
  showHomeIcon: boolean
}

export function BreadcrumbComponent({
  props,
  emit,
  store,
  componentEvents,
}: ComponentProps<BreadcrumbProps>) {
  const [items, setItems] = useState<BreadcrumbItemSpec[]>(() =>
    Array.isArray(props.items) ? props.items : [],
  )
  const [openMenu, setOpenMenu] = useState<{
    index: number
    siblings: BreadcrumbSiblingSpec[]
    rect: { top: number; left: number; bottom: number }
  } | null>(null)
  const popRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (Array.isArray(props.items)) setItems(props.items)
  }, [props.items])

  useEffect(() => {
    if (!openMenu) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null)
    }
    const onDown = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setOpenMenu(null)
      }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onDown)
    }
  }, [openMenu])

  const stateRef = useRef({ items })
  stateRef.current = { items }

  useForgeBridge(store, () => ({
    setItems: (a: { items?: BreadcrumbItemSpec[] } = {}) => {
      if (Array.isArray(a.items)) {
        setItems(a.items)
        store?.props.write('items', a.items)
      }
      return true
    },
    getCurrent: () => {
      const list = stateRef.current.items
      return list.length > 0 ? list[list.length - 1] : null
    },
  }))

  const fireNav = (
    item: BreadcrumbItemSpec | BreadcrumbSiblingSpec,
    index: number,
    isSibling: boolean,
  ) => {
    setOpenMenu(null)
    componentEvents.fireComponentEvent('onNavigate', {
      id: item.id,
      label: item.label,
      path: item.path ?? '',
      url: item.url ?? '',
      view: item.view ?? '',
      params: item.params ?? {},
      index,
      isSibling,
    })
  }

  const emitted = emit({ classes: ['forge-root', 'forge-breadcrumb'] })
  const explicitTouch = Number(props.touchTargetPx) || 0
  const navStyle = useMemo(
    () => ({
      ...(emitted.style ?? {}),
      ...(explicitTouch > 0 ? { ['--bc-row-height' as string]: `${explicitTouch}px` } : {}),
    }),
    [emitted.style, explicitTouch],
  )

  return (
    <nav
      {...emitted}
      style={navStyle}
      aria-label="Asset breadcrumb"
      data-testid="forge-breadcrumb"
    >
      <ol className="forge-bc-list">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1
          const pri = item.alarm ? normalizePriority(item.alarm.priority) : null
          const siblings = Array.isArray(item.siblings) ? item.siblings : []
          const nextSiblings = !isLast && Array.isArray(items[idx + 1]?.siblings) ? items[idx + 1].siblings! : []

          return (
            <li key={`${item.id}-${idx}`} className="forge-bc-item">
              <button
                type="button"
                className={`forge-bc-crumb ${isLast ? 'is-current' : ''}`}
                aria-current={isLast ? 'page' : undefined}
                data-testid={`forge-bc-crumb-${item.id}`}
                onClick={(e) => {
                  if (isLast && siblings.length > 0) {
                    const rect = e.currentTarget.getBoundingClientRect()
                    setOpenMenu((prev) =>
                      prev?.index === idx
                        ? null
                        : { index: idx, siblings, rect: { top: rect.top, left: rect.left, bottom: rect.bottom } },
                    )
                  } else {
                    fireNav(item, idx, false)
                  }
                }}
              >
                {(item.icon || (idx === 0 && props.showHomeIcon)) && (
                  <span className="forge-bc-icon" aria-hidden="true">
                    {renderForgeIcon(item.icon || 'factory', 14, 1.8)}
                  </span>
                )}
                {item.kind && <span className="forge-bc-kind">{item.kind}</span>}
                <span className="forge-bc-label">{item.label}</span>
                {pri && (
                  <AlarmMark
                    priority={pri}
                    count={item.alarm?.count}
                    unack={item.alarm?.unack}
                    compact
                  />
                )}
                {isLast && siblings.length > 0 && <ChevronDown size={13} />}
              </button>

              {!isLast &&
                (nextSiblings.length > 0 ? (
                  <button
                    type="button"
                    className="forge-bc-sep-btn"
                    aria-label={`Switch ${items[idx + 1]?.kind || 'sibling'}`}
                    title={`Switch ${items[idx + 1]?.label || 'sibling'}`}
                    data-testid={`forge-bc-sep-${idx}`}
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect()
                      setOpenMenu((prev) =>
                        prev?.index === idx + 1
                          ? null
                          : {
                              index: idx + 1,
                              siblings: nextSiblings,
                              rect: { top: rect.top, left: rect.left, bottom: rect.bottom },
                            },
                      )
                    }}
                  >
                    <ChevronRight size={14} />
                  </button>
                ) : (
                  <span className="forge-bc-sep" aria-hidden="true">
                    <ChevronRight size={14} />
                  </span>
                ))}
            </li>
          )
        })}
      </ol>

      {openMenu && (
        <div
          ref={popRef}
          className="forge-root forge-bc-popover"
          role="menu"
          data-testid="forge-bc-sibling-menu"
          style={{
            top:
              typeof window !== 'undefined'
                ? Math.max(8, Math.min(openMenu.rect.bottom + 4, window.innerHeight - 240))
                : openMenu.rect.bottom + 4,
            left:
              typeof window !== 'undefined'
                ? Math.max(8, Math.min(openMenu.rect.left, window.innerWidth - 230))
                : openMenu.rect.left,
          }}
        >
          {openMenu.siblings.map((sib) => {
            const sibPri = sib.alarm ? normalizePriority(sib.alarm.priority) : null
            const isActive = items[openMenu.index]?.id === sib.id
            return (
              <button
                key={sib.id}
                type="button"
                role="menuitem"
                disabled={Boolean(sib.disabled)}
                className={`forge-bc-menu-item ${isActive ? 'is-active' : ''}`}
                data-testid={`forge-bc-sibling-${sib.id}`}
                onClick={() => fireNav(sib, openMenu.index, true)}
              >
                <span className="forge-bc-menu-left">
                  {sib.icon && renderForgeIcon(sib.icon, 14, 1.8)}
                  <span>{sib.label}</span>
                </span>
                {sibPri && (
                  <AlarmMark
                    priority={sibPri}
                    count={sib.alarm?.count}
                    unack={sib.alarm?.unack}
                    compact
                  />
                )}
              </button>
            )
          })}
        </div>
      )}
    </nav>
  )
}

export class BreadcrumbMeta implements ComponentMeta {
  getComponentType(): string {
    return BREADCRUMB_COMPONENT_TYPE
  }

  getViewComponent(): PComponent {
    return BreadcrumbComponent as PComponent
  }

  getDefaultSize(): { width: number; height: number } {
    return { width: 480, height: 36 }
  }

  createDelegate(component: AbstractUIElementStore): ComponentStoreDelegate {
    return new ForgeBridgeDelegate(component)
  }

  getPropsReducer(tree: PropertyTree): BreadcrumbProps {
    return {
      items: (tree.readArray('items', []) as unknown as BreadcrumbItemSpec[]) ?? [],
      touchTargetPx: tree.readNumber('touchTargetPx', 0),
      showHomeIcon: tree.readBoolean('showHomeIcon', true),
    }
  }
}
