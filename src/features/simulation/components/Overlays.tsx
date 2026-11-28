import { useEffect, useState } from 'react'
import { speciesById, type Species } from '../lib/scrollies'
import type { CollectedScrollie } from '../rewards'
import { ScrollieArt } from './ScrollieArt'

export function RewardModal({
  placeName,
  species,
  arrivalM,
  onWatchReel,
  onClose,
}: {
  placeName: string
  species: Species
  arrivalM: number
  onWatchReel: () => void
  onClose: () => void
}) {
  return (
    <div className="sim-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="reward-title">
      <div className="sim-modal reward">
        <p className="eyebrow">Arrival verified · {Math.round(arrivalM)} m from the entrance</p>
        <h2 id="reward-title">You made it to {placeName}</h2>
        <div className="reward-art">
          <ScrollieArt species={species} size={150} />
        </div>
        <p className="reward-name">
          New Scrollie: <strong>{species.name}</strong>{' '}
          <span className={`rarity rarity-${species.rarity.toLowerCase()}`}>{species.rarity}</span>
        </p>
        <p className="reward-reel">+1 Reel unlocked</p>
        <div className="sim-modal-actions">
          <button className="btn" onClick={onClose}>
            Keep exploring
          </button>
          <button className="btn btn-primary" onClick={onWatchReel} autoFocus>
            Watch my Reel
          </button>
        </div>
      </div>
    </div>
  )
}

const REEL_SECONDS = 6

/** Stand-in for the Chrome extension: one Reel plays, then Reels lock again. */
export function ReelPlayer({ onClose }: { onClose: () => void }) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setElapsed((e) => Math.min(REEL_SECONDS, e + 0.1)), 100)
    return () => clearInterval(id)
  }, [])
  const done = elapsed >= REEL_SECONDS
  return (
    <div className="sim-modal-backdrop" role="dialog" aria-modal="true" aria-label="Reel">
      <div className="phone">
        {!done ? (
          <div className="reel">
            <div className="reel-progress" style={{ width: `${(elapsed / REEL_SECONDS) * 100}%` }} />
            <div className="reel-blob a" />
            <div className="reel-blob b" />
            <p className="reel-caption">Your unlocked Reel is playing</p>
          </div>
        ) : (
          <div className="reel-locked">
            <div className="lock" aria-hidden="true">🔒</div>
            <h3>Reels are locked again</h3>
            <p>Walk to another destination to unlock your next Reel.</p>
            <button className="btn btn-primary" onClick={onClose} autoFocus>
              Back to the map
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export function CollectionDrawer({ items, onClose }: { items: CollectedScrollie[]; onClose: () => void }) {
  return (
    <div className="sim-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="collection-title">
      <div className="sim-modal collection">
        <div className="collection-head">
          <h2 id="collection-title">Your Scrollies ({items.length})</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close collection">
            ×
          </button>
        </div>
        {items.length === 0 ? (
          <p className="muted">No Scrollies yet. Visit a destination to collect your first one.</p>
        ) : (
          <ul className="collection-grid">
            {items
              .slice()
              .reverse()
              .map((c) => {
                const sp = speciesById(c.speciesId)
                if (!sp) return null
                return (
                  <li key={c.at}>
                    <ScrollieArt species={sp} size={72} />
                    <strong>{sp.name}</strong>
                    <span className="muted small">{c.placeName}</span>
                  </li>
                )
              })}
          </ul>
        )}
      </div>
    </div>
  )
}
