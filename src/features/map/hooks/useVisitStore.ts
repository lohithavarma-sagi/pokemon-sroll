import { useSyncExternalStore } from 'react'
import { getState, subscribe } from '../../../shared/storage/visitStore'

export function useVisitStore() {
  return useSyncExternalStore(subscribe, getState, getState)
}
