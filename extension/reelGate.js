/** Keep in sync with src/features/reels/reelGate.ts. One pass, one Reel scroll. */

export function decideScroll(input) {
  if (input.direction === "back") return { allow: true, consume: false };
  if (input.busy || input.passes < 1) return { allow: false, consume: false };
  return { allow: true, consume: true };
}

export function applyConsume(state, requestId) {
  if (state.spentIds.includes(requestId)) return { ...state, granted: true };
  if (state.reelPasses < 1) return { ...state, granted: false };
  return {
    reelPasses: state.reelPasses - 1,
    spentIds: [...state.spentIds, requestId],
    pendingSpends: [...state.pendingSpends, requestId],
    granted: true,
  };
}
