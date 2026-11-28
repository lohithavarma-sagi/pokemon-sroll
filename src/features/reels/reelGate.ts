/** Pure rules for the Chrome extension. One pass lets the feed advance once. */

export interface ScrollDecision {
  allow: boolean;
  consume: boolean;
}

export function decideScroll(input: { passes: number; busy: boolean; direction: "next" | "back" }): ScrollDecision {
  if (input.direction === "back") return { allow: true, consume: false };
  if (input.busy || input.passes < 1) return { allow: false, consume: false };
  return { allow: true, consume: true };
}

export interface PassLedger {
  reelPasses: number;
  spentIds: string[];
  pendingSpends: string[];
}

export interface ConsumeResult extends PassLedger {
  granted: boolean;
}

/** Spends one pass. The same request id never spends twice. */
export function applyConsume(state: PassLedger, requestId: string): ConsumeResult {
  if (state.spentIds.includes(requestId)) {
    return { ...state, granted: true };
  }
  if (state.reelPasses < 1) {
    return { ...state, granted: false };
  }
  return {
    reelPasses: state.reelPasses - 1,
    spentIds: [...state.spentIds, requestId],
    pendingSpends: [...state.pendingSpends, requestId],
    granted: true,
  };
}
