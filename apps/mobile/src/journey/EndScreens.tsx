import { Button, HeroScreen, Icon, IconBadge } from '@/components/ui';

/** 43 Press the bell now — shown about a minute before the stop, with a vibration. */
export function BellScreen({ stopName, vehicle, onGotOff }: { stopName: string; vehicle: string; onGotOff: () => void }) {
  return (
    <HeroScreen
      art={
        <IconBadge size={140}>
          <Icon name="bell" size={72} />
        </IconBadge>
      }
      title="Press the bell now"
      body={`Your stop is next: ${stopName}`}
      footer={<Button label={`I got off the ${vehicle}`} onPress={onGotOff} />}
    />
  );
}

/** 49 Missed stop */
export function MissedScreen({ helperName, onNewRoute, onCall }: { helperName?: string; onNewRoute: () => void; onCall?: () => void }) {
  return (
    <HeroScreen
      title="That is okay"
      body="Stay calm and get off at the next stop. We will find you a new way from there."
      footer={
        <>
          <Button label="Show my new route" onPress={onNewRoute} />
          {helperName && onCall && <Button label={`Call ${helperName}`} onPress={onCall} />}
        </>
      }
    />
  );
}

/** 27 Arrived */
export function ArrivedScreen({ placeLabel, onDone }: { placeLabel: string; onDone: () => void }) {
  return (
    <HeroScreen
      art={
        <IconBadge>
          <Icon name="checkLarge" size={64} />
        </IconBadge>
      }
      title="You made it!"
      body={`You have arrived at ${placeLabel}.`}
      footer={<Button label="Done" onPress={onDone} />}
    />
  );
}
