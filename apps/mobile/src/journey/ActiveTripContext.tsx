import type { Journey } from '@journeybuddy/shared';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Place } from '@/profile/types';

interface ActiveTrip {
  journey: Journey;
  place: Place;
}

interface ActiveTripValue {
  trip: ActiveTrip | null;
  startTrip: (trip: ActiveTrip) => void;
  endTrip: () => void;
}

const ActiveTripContext = createContext<ActiveTripValue | null>(null);

/** The journey the child is following right now (US-05). Kept on the phone only. */
export function ActiveTripProvider({ children }: { children: ReactNode }) {
  const [trip, setTrip] = useState<ActiveTrip | null>(null);
  const value = useMemo(() => ({ trip, startTrip: setTrip, endTrip: () => setTrip(null) }), [trip]);
  return <ActiveTripContext.Provider value={value}>{children}</ActiveTripContext.Provider>;
}

export function useActiveTrip(): ActiveTripValue {
  const ctx = useContext(ActiveTripContext);
  if (!ctx) throw new Error('useActiveTrip must be used inside <ActiveTripProvider>');
  return ctx;
}
