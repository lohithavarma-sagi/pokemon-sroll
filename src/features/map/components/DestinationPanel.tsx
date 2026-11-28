import { cancelVisit, setSelected, startVisit } from '../../../shared/storage/visitStore'
import type { VisitState } from '../../../shared/storage/visitStore'
import type { ReactNode } from 'react'
import type { SearchStatus } from '../hooks/useNearbyDestinations'
import { distanceMeters, formatDistance } from '../lib/distance'
import type { Destination, LatLng, Radius, VisitStatus } from '../types'
import { DestinationCard } from './DestinationCard'
import { DestinationList } from './DestinationList'
import { EmptyState } from './EmptyState'

interface Props {
  origin: LatLng
  radius: Radius
  onRadiusChange: (r: Radius) => void
  status: SearchStatus
  error: string | null
  destinations: Destination[]
  /** Destinations plus the selected one if it has dropped out of the latest results. */
  shown: Destination[]
  refresh: () => void
  visits: VisitState
  statusOf: (id: string) => VisitStatus
  focusedId: string | null
  onFocus: (id: string | null) => void
  stepFree: boolean
  onStepFreeChange: (v: boolean) => void
  /** Optional message shown at the top (e.g. visit progress or arrival). */
  notice?: ReactNode
}

/** Side panel / bottom sheet: selected banner, info card, list, empty and error states. */
export function DestinationPanel({
  origin,
  radius,
  onRadiusChange,
  status,
  error,
  destinations,
  shown,
  refresh,
  visits,
  statusOf,
  focusedId,
  onFocus,
  stepFree,
  onStepFreeChange,
  notice,
}: Props) {
  const selected = visits.selected
  const focused = shown.find((d) => d.id === focusedId) ?? null

  return (
    <aside className="panel" aria-label="Destinations">
      {notice}
      {selected && (
        <button className="selected-banner" onClick={() => onFocus(selected.id)}>
          <span className="muted small">{visits.activeVisit ? 'Visit in progress' : 'Selected destination'}</span>
          <strong>{selected.category === 'spawn' ? 'Mystery Scrollie' : selected.name}</strong>
          <span className="small">{formatDistance(distanceMeters(origin, selected.location))} away</span>
        </button>
      )}

      {focused ? (
        <DestinationCard
          destination={focused}
          status={statusOf(focused.id)}
          origin={origin}
          isSelected={selected?.id === focused.id}
          isVisitActive={visits.activeVisit?.placeId === focused.id}
          onSelect={() => setSelected(focused)}
          onStartVisit={() => startVisit(focused)}
          onCancelVisit={cancelVisit}
          onClose={() => onFocus(null)}
        />
      ) : status === 'error' ? (
        <div className="empty" role="alert">
          <h3>Couldn't load destinations</h3>
          <p className="muted small">{error}</p>
          <button className="btn btn-primary" onClick={refresh}>
            Try again
          </button>
        </div>
      ) : status === 'ready' && destinations.length === 0 ? (
        <>
          <EmptyState radius={radius} onRefresh={refresh} onExpand={onRadiusChange} />
          {stepFree && (
            <p className="muted small center">
              Step-free is on, which hides some spots.{' '}
              <button className="link-btn" onClick={() => onStepFreeChange(false)}>
                Show all spots
              </button>
            </p>
          )}
        </>
      ) : (status === 'loading' || status === 'idle') && destinations.length === 0 ? (
        <div className="skeleton-list" aria-busy="true" aria-label="Loading destinations">
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      ) : (
        <>
          <label className="step-free">
            <input type="checkbox" checked={stepFree} onChange={(e) => onStepFreeChange(e.target.checked)} />
            Step-free spots only <span className="muted small">(no steps, rough ground or steep slopes)</span>
          </label>
          <div className="panel-head">
            <h2>
              {destinations.length} place{destinations.length === 1 ? '' : 's'} within {radius} m
            </h2>
            <button className="btn btn-small" onClick={refresh} disabled={status === 'loading'}>
              Refresh
            </button>
          </div>
          <DestinationList
            destinations={destinations}
            statusOf={statusOf}
            selectedId={selected?.id ?? null}
            focusedId={focusedId}
            onFocus={onFocus}
          />
        </>
      )}
    </aside>
  )
}
