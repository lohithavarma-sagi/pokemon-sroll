import { ARRIVAL_RADIUS_M } from '../../../shared/config'
import type { LatLng } from '../types'
import { distanceMeters } from './distance'

/**
 * Whether the user counts as having arrived at a destination. GPS accuracy is
 * added to the base radius (capped at 50 m) so poor fixes don't make arrival
 * impossible, without letting a very vague fix count from far away.
 */
export function isWithinArrivalRadius(
  user: LatLng,
  destination: LatLng,
  accuracyM = 0,
  baseRadiusM = ARRIVAL_RADIUS_M,
): boolean {
  const allowance = baseRadiusM + Math.min(Math.max(accuracyM, 0), 50)
  return distanceMeters(user, destination) <= allowance
}
