import type { Journey, JourneyLeg } from '@journeybuddy/shared';

/** One screen of the step-by-step journey (Figma 40–47). The bell screen (43) is an interruption, not a step. */
export type JourneyStep =
  | { kind: 'walk'; leg: JourneyLeg; title: string; isLast: boolean }
  | { kind: 'wait'; leg: JourneyLeg }
  | { kind: 'ride'; leg: JourneyLeg };

/** Walk to the stop → Wait for your bus → On bus 45 → Walk to your next stop → … → Walk to School. */
export function buildSteps(journey: Journey, destinationLabel: string): JourneyStep[] {
  const steps: JourneyStep[] = [];
  journey.legs.forEach((leg, i) => {
    const isLast = i === journey.legs.length - 1;
    if (leg.mode === 'walk') {
      const rodeBefore = journey.legs.slice(0, i).some((l) => l.mode !== 'walk');
      const title = isLast ? `Walk to ${destinationLabel}` : rodeBefore ? 'Walk to your next stop' : 'Walk to the stop';
      steps.push({ kind: 'walk', leg, title, isLast });
    } else {
      steps.push({ kind: 'wait', leg }, { kind: 'ride', leg });
    }
  });
  return steps;
}

const vehicleNames: Partial<Record<JourneyLeg['mode'], string>> = { tram: 'tram', train: 'train', tube: 'tube', ferry: 'ferry' };

/** "bus", "tram", "train". */
export function vehicleName(leg: JourneyLeg): string {
  return vehicleNames[leg.mode] ?? 'bus';
}

/** Minutes from now until the given time, never negative. */
export function minutesUntil(iso: string, now: Date): number {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - now.getTime()) / 60_000));
}

/**
 * Stops left on a ride, estimated from the timetable: there is no live position yet,
 * so the count goes down as the scheduled time passes. Never below 1 until arrival.
 */
export function stopsLeft(leg: JourneyLeg, now: Date): number {
  const total = leg.stopsCount ?? 1;
  const start = new Date(leg.departureTime).getTime();
  const end = new Date(leg.arrivalTime).getTime();
  const remaining = Math.min(1, Math.max(0, (end - now.getTime()) / Math.max(1, end - start)));
  return Math.max(1, Math.ceil(total * remaining));
}

/** The last few stops before getting off, the alighting stop last. */
export function lastStops(leg: JourneyLeg, count = 3): { name: string; isAlight: boolean; ringBellAfter: boolean }[] {
  const before = (leg.intermediateStops ?? []).slice(-(count - 1));
  const rows = before.map((name, i) => ({ name, isAlight: false, ringBellAfter: i === before.length - 1 }));
  return [...rows, { name: leg.stopName ?? 'Your stop', isAlight: true, ringBellAfter: false }];
}
