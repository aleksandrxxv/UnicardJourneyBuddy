import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Linking, Vibration } from 'react-native';
import { useHelp } from '@/hooks/useHelp';
import { useNow } from '@/hooks/useNow';
import { ArrivedScreen, BellScreen, MissedScreen } from '@/journey/EndScreens';
import { RideStep, WaitStep, WalkStep } from '@/journey/StepScreens';
import { useActiveTrip } from '@/journey/ActiveTripContext';
import { buildSteps, minutesUntil, vehicleName } from '@/journey/steps';
import { useProfile } from '@/profile/ProfileContext';

type Overlay = 'none' | 'bell' | 'missed' | 'arrived';

/** Step-by-step journey (US-05, US-06, US-07, US-09): Figma 40–49 and 27. */
export default function Journey() {
  const { trip, endTrip } = useActiveTrip();
  const { profile } = useProfile();
  const help = useHelp();
  const now = useNow(10_000);
  const [index, setIndex] = useState(0);
  const [overlay, setOverlay] = useState<Overlay>('none');
  const [bellShownFor, setBellShownFor] = useState<number | null>(null);

  const steps = useMemo(() => (trip ? buildSteps(trip.journey, trip.place.label) : []), [trip]);
  const step = steps[index];

  // Ring the "press the bell" alert about a minute before the stop (US-07).
  useEffect(() => {
    if (step?.kind !== 'ride' || overlay !== 'none' || bellShownFor === index) return;
    if (minutesUntil(step.leg.arrivalTime, now) <= 1) {
      Vibration.vibrate([0, 400, 200, 400]);
      setBellShownFor(index);
      setOverlay('bell');
    }
  }, [step, now, overlay, bellShownFor, index]);

  if (!trip || !step) return null;

  const finish = () => {
    endTrip();
    router.dismissAll();
    router.replace('/home');
  };

  const next = () => {
    setOverlay('none');
    if (index + 1 < steps.length) setIndex(index + 1);
    else setOverlay('arrived');
  };

  const confirmLeave = () =>
    Alert.alert('Stop this trip?', 'You can start it again from your places.', [
      { text: 'Keep going', style: 'cancel' },
      { text: 'Stop trip', style: 'destructive', onPress: finish },
    ]);

  const helper = profile?.helpers[0];

  if (overlay === 'arrived') return <ArrivedScreen placeLabel={trip.place.label} onDone={finish} />;
  if (overlay === 'bell' && step.kind === 'ride') {
    return <BellScreen stopName={step.leg.stopName ?? 'your stop'} vehicle={vehicleName(step.leg)} onGotOff={next} />;
  }
  if (overlay === 'missed') {
    return (
      <MissedScreen
        helperName={helper?.name}
        onCall={helper ? () => Linking.openURL(`tel:${helper.phone.replace(/\s/g, '')}`) : undefined}
        onNewRoute={() => {
          const placeId = trip.place.id;
          endTrip();
          router.replace({ pathname: '/route/[placeId]', params: { placeId, time: new Date().toISOString(), mode: 'leaveAt' } });
        }}
      />
    );
  }

  const common = { stepNumber: index + 1, stepCount: steps.length, onBack: confirmLeave, onHelp: help };
  switch (step.kind) {
    case 'walk':
      return <WalkStep {...common} leg={step.leg} title={step.title} isLast={step.isLast} onDone={next} />;
    case 'wait':
      return <WaitStep {...common} leg={step.leg} now={now} onDone={next} />;
    case 'ride':
      return <RideStep {...common} leg={step.leg} now={now} onGotOff={next} onMissed={() => setOverlay('missed')} />;
  }
}
