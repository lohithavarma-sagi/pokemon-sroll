import { ARRIVAL_RADIUS_M } from '../../../shared/config'
import type { LatLng } from '../types'
import { distanceMeters } from './distance'

/** GPS fixes vaguer than this can't confirm an arrival (prevents "arriving" from far away). */
export const MAX_ARRIVAL_ACCURACY_M = 75

/** Most GPS error that may widen the arrival radius. */
export const MAX_ACCURACY_ALLOWANCE_M = 12

/**
 * Whether the user counts as having arrived at a destination. GPS accuracy is
 * added to the base radius (capped at MAX_ACCURACY_ALLOWANCE_M) so poor fixes don't make arrival
 * impossible, without letting a very vague fix count from far away.
 */
export function isWithinArrivalRadius(
  user: LatLng,
  destination: LatLng,
  accuracyM = 0,
  baseRadiusM = ARRIVAL_RADIUS_M,
): boolean {
  const allowance = baseRadiusM + Math.min(Math.max(accuracyM, 0), MAX_ACCURACY_ALLOWANCE_M)
  return distanceMeters(user, destination) <= allowance
}

export interface ArrivalCheck {
  distanceM: number
  /** The fix is too vague to confirm arrival; wait for a better signal. */
  weakSignal: boolean
  arrived: boolean
}

/** Pure: everything the UI needs to know about a visit in progress at this GPS fix. */
export function checkArrival(user: LatLng, accuracyM: number | null, destination: LatLng): ArrivalCheck {
  const acc = accuracyM ?? 0
  const weakSignal = acc > MAX_ARRIVAL_ACCURACY_M
  return {
    distanceM: distanceMeters(user, destination),
    weakSignal,
    arrived: !weakSignal && isWithinArrivalRadius(user, destination, acc),
  }
}
