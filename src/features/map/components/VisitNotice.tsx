import { cancelVisit } from '../../../shared/storage/visitStore'
import type { VisitProgress } from '../hooks/useArrival'
import { formatDistance, walkingMinutes } from '../lib/distance'
import type { Destination } from '../types'

/** Visit-in-progress meter, or the arrival confirmation. */
export function VisitNotice({
  progress,
  arrived,
  onDismiss,
}: {
  progress: VisitProgress | null
  arrived: Destination | null
  onDismiss: () => void
}) {
  if (arrived) {
    const mystery = arrived.category === 'spawn'
    return (
      <section className="visit-notice arrived" role="status" aria-live="polite">
        <h3>{mystery ? 'A mystery Scrollie is close enough to catch.' : `You made it to ${arrived.name}!`}</h3>
        <p>{mystery ? 'This spot unlocks one Reel. Open the Scroll Box to keep the Scrollie.' : 'Visit complete.'}</p>
        <div>
          <button className="btn btn-small" onClick={onDismiss}>
            Find another spot
          </button>
        </div>
      </section>
    )
  }
  if (!progress) return null
  const { destination, distanceM, weakSignal } = progress
  return (
    <section className="visit-notice" role="status" aria-live="polite">
      <h3>{destination.category === 'spawn' ? 'Walking toward a mystery Scrollie' : `Walking to ${destination.name}`}</h3>
      <p>
        {formatDistance(distanceM)} to go · about {walkingMinutes(distanceM)} min
      </p>
      <div className="visit-meter" aria-hidden="true">
        <span style={{ width: `${Math.round(progress.progress * 100)}%` }} />
      </div>
      <p className="muted small">
        {weakSignal
          ? 'Your GPS signal is weak, so arrival can’t be confirmed yet. Step outside or wait a moment.'
          : 'Keep this page open. We’ll confirm when you arrive.'}
      </p>
      <div>
        <button className="btn btn-small" onClick={cancelVisit}>
          Cancel visit
        </button>
      </div>
    </section>
  )
}
