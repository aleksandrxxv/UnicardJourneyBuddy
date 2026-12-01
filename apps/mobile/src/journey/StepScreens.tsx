import type { JourneyLeg } from '@journeybuddy/shared';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Button, Header, HelpButton, Icon, Screen } from '@/components/ui';
import { palette, type } from '@/theme';
import { useColors } from '@/theme/ThemeContext';
import { minutesBetween, shortTime } from '@/utils/time';
import { lastStops, minutesUntil, stopsLeft, vehicleName } from './steps';

interface Common {
  stepNumber: number;
  stepCount: number;
  onBack: () => void;
  onHelp: () => void;
}

function StepHeader({ title, stepNumber, stepCount, onBack, children }: Omit<Common, 'onHelp'> & { title: string; children?: React.ReactNode }) {
  return (
    <Header title={title} onBack={onBack} step={{ step: stepNumber, of: stepCount }}>
      {children}
    </Header>
  );
}

/** 40 Walk to the stop · 44 Walk to your next stop · 47 Walk to School */
export function WalkStep({ leg, title, isLast, onDone, ...common }: Common & { leg: JourneyLeg; title: string; isLast: boolean; onDone: () => void }) {
  const { width } = useWindowDimensions();
  const colors = useColors();
  const mapWidth = width - 48;
  const minutes = Math.max(1, minutesBetween(leg.departureTime, leg.arrivalTime));
  const summary = isLast || !leg.stopName ? `About ${minutes} min` : `To ${leg.stopName}, about ${minutes} min`;

  return (
    <Screen
      gap={14}
      header={<StepHeader title={title} {...common} />}
      footer={
        <>
          <Button label={isLast ? 'I am here' : 'I am at the stop'} onPress={onDone} />
          <HelpButton onPress={common.onHelp} />
        </>
      }
    >
      {/* Illustration from the design; a live map comes with US-08. */}
      <View accessible accessibilityLabel="Map of the way to walk" accessibilityRole="image">
        <Icon name="map" width={mapWidth} height={(mapWidth * 170) / 342} />
      </View>
      <Text style={[type.bodyBold, styles.ink]}>{summary}</Text>
      <View style={{ gap: 10 }}>
        {(leg.steps ?? []).map((step, i) => (
          <View key={i} style={styles.walkRow}>
            <View style={[styles.number, { backgroundColor: colors.brandSoft }]}>
              <Text style={[type.smallBold, styles.ink]}>{i + 1}</Text>
            </View>
            <Text style={[type.small, styles.ink, { flex: 1 }]}>{step}</Text>
          </View>
        ))}
      </View>
    </Screen>
  );
}

/** 41 Wait for your bus · 45 */
export function WaitStep({ leg, now, onDone, ...common }: Common & { leg: JourneyLeg; now: Date; onDone: () => void }) {
  const vehicle = vehicleName(leg);
  const minutes = minutesUntil(leg.departureTime, now);
  const line = leg.lineName ?? '';
  const when = minutes <= 0 ? 'is due now' : `comes in ${minutes} min`;
  const Vehicle = vehicle[0].toUpperCase() + vehicle.slice(1);

  return (
    <Screen
      header={<StepHeader title={`Wait for your ${vehicle}`} {...common} />}
      footer={
        <>
          <Button label={`I am on the ${vehicle}`} onPress={onDone} />
          <HelpButton onPress={common.onHelp} />
        </>
      }
    >
      <View style={styles.waitCenter}>
        <View style={styles.lineBadge} accessible accessibilityLabel={`${Vehicle} ${line}`}>
          <Text style={styles.lineText} adjustsFontSizeToFit numberOfLines={1}>
            {line}
          </Text>
        </View>
        <Text style={[type.title, styles.ink, styles.center]} accessibilityLiveRegion="polite">
          {Vehicle} {line} {when}
        </Text>
        <Text style={[type.body, styles.ink, styles.center]}>
          Check the front of the {vehicle} says {line}
          {leg.towards ? ` ${leg.towards}` : ''}.
        </Text>
      </View>
    </Screen>
  );
}

/** 42 On bus 45 · 46 On bus 33 */
export function RideStep({
  leg,
  now,
  onGotOff,
  onMissed,
  ...common
}: Common & { leg: JourneyLeg; now: Date; onGotOff: () => void; onMissed: () => void }) {
  const colors = useColors();
  const vehicle = vehicleName(leg);
  const left = stopsLeft(leg, now);
  const headline = left <= 1 ? 'Get off at the next stop' : `Get off in ${left} stops`;

  return (
    <Screen
      gap={8}
      header={
        <StepHeader title={`On ${vehicle} ${leg.lineName ?? ''}`.trim()} {...common}>
          <View style={styles.rideHead} accessibilityLiveRegion="polite">
            <Text style={[type.display, styles.ink, styles.center]}>{headline}</Text>
            <Text style={[type.bodyBold, styles.ink, styles.center]}>At {leg.stopName}</Text>
          </View>
        </StepHeader>
      }
      footer={
        <>
          <Button label={`I got off the ${vehicle}`} onPress={onGotOff} />
          <Button label="I missed my stop" variant="secondary" onPress={onMissed} />
          <HelpButton onPress={common.onHelp} />
        </>
      }
    >
      {lastStops(leg).map((stop) => (
        <View
          key={stop.name}
          style={[styles.stopRow, stop.isAlight && { backgroundColor: colors.brandSoft, borderWidth: 2, borderColor: palette.ink }]}
        >
          {stop.isAlight && <Text style={[type.smallBold, styles.ink]}>{shortTime(leg.arrivalTime)}</Text>}
          <Text style={[stop.isAlight ? type.bodyBold : type.body, styles.ink, { flex: 1 }]}>
            {stop.ringBellAfter ? `${stop.name}: press the bell after this stop` : stop.name}
          </Text>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  ink: { color: palette.ink },
  center: { textAlign: 'center' },
  walkRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  number: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  waitCenter: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingTop: 80 },
  lineBadge: {
    minWidth: 160,
    height: 120,
    paddingHorizontal: 20,
    borderRadius: 24,
    backgroundColor: palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lineText: { fontFamily: 'Lato_900Black', fontSize: 64, lineHeight: 72, color: palette.surface },
  rideHead: { paddingHorizontal: 24, paddingTop: 6, gap: 2 },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.borderSoft,
    borderRadius: 14,
  },
});

