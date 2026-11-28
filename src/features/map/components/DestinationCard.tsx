import { CATEGORY_INFO } from '../lib/categories'
import { buildWalkingDirectionsUrl } from '../lib/directions'
import { formatDistanceWithWalk } from '../lib/distance'
import type { Destination, LatLng, VisitStatus } from '../types'

interface Props {
  destination: Destination
  status: VisitStatus
  origin: LatLng | null
  isSelected: boolean
  isVisitActive: boolean
  onSelect: () => void
  onStartVisit: () => void
  onCancelVisit: () => void
  onClose: () => void
}

export function DestinationCard({
  destination: d,
  status,
  origin,
  isSelected,
  isVisitActive,
  onSelect,
  onStartVisit,
  onCancelVisit,
  onClose,
}: Props) {
  const cat = CATEGORY_INFO[d.category]
  const completed = status === 'completed'
  const mystery = d.category === 'spawn'
  const title = mystery ? 'Mystery Scrollie' : d.name
  return (
    <article className="card" aria-labelledby={`dest-${d.id}`}>
      <header className="card-head">
        <span className="card-icon" style={{ background: completed ? '#adb5bd' : cat.color }} aria-hidden="true">
          {cat.icon}
        </span>
        <div className="card-title">
          <h3 id={`dest-${d.id}`}>{title}</h3>
          <p className="muted">
            {mystery ? 'Hidden nearby' : cat.label} · {formatDistanceWithWalk(d.distanceM)}
          </p>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close details">
          ×
        </button>
      </header>

      <div className="card-badges">
        <span className={completed ? 'badge badge-done' : 'badge badge-open'}>
          {mystery ? 'Not discovered' : completed ? '✓ Visited' : 'Not visited yet'}
        </span>
        {isSelected && <span className="badge badge-selected">{isVisitActive ? 'Visit in progress' : 'Selected'}</span>}
      </div>

      <p className="card-desc">
        {mystery
          ? 'A grey silhouette is waiting here. Walk into its radius to meet it and unlock one Reel.'
          : d.description}
      </p>
      {!mystery && d.address && <p className="muted small">{d.address}</p>}

      <div className="card-actions">
        <a className="btn" href={buildWalkingDirectionsUrl(origin, d)} target="_blank" rel="noopener noreferrer">
          Walking directions ↗
        </a>
        {!isSelected && (
          <button className="btn btn-primary" onClick={onSelect}>
            Select destination
          </button>
        )}
        {isSelected && !isVisitActive && (
          <button className="btn btn-primary" onClick={onStartVisit}>
            Start visit
          </button>
        )}
        {isSelected && isVisitActive && (
          <button className="btn" onClick={onCancelVisit}>
            Cancel visit
          </button>
        )}
      </div>
      {completed && !isSelected && (
        <p className="muted small">You've already visited this place. You can go again, or pick somewhere new.</p>
      )}
    </article>
  )
}
