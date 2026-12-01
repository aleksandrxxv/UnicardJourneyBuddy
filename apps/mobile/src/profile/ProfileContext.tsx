import type { EmergencyContact, SavedDestination } from '@journeybuddy/shared';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { signOut as firebaseSignOut } from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '@/services/api';
import { auth } from '@/services/firebase';
import { DEFAULT_SWATCH } from '@/theme';
import { ThemeProvider } from '@/theme/ThemeContext';
import type { ChildProfile, ConnectedChild, Helper, LocalSettings, Place, PlaceIcon } from './types';

// The child's phone is paired with a code from the parent portal (ADR-0003). The name,
// places and helpers come from the API; picture, colour and recent trips stay on the phone.

const LOCAL_KEY = 'jb.local';
const CONNECTED_KEY = 'jb.connected';

const defaultLocal: LocalSettings = { colour: DEFAULT_SWATCH, onboarded: false, recentTrips: [], tripSummaries: {} };

const placeIcons: PlaceIcon[] = ['home', 'school', 'pool', 'pin'];

function toPlace(d: SavedDestination): Place {
  const icon = placeIcons.includes(d.icon as PlaceIcon) ? (d.icon as PlaceIcon) : 'pin';
  return { id: d.id, label: d.label, icon, area: d.address, location: d.location };
}

function toHelper(c: EmergencyContact): Helper {
  return { id: c.id, name: c.name, phone: c.phone };
}

interface ProfileContextValue {
  ready: boolean;
  /** Null until the phone is paired with a parent. */
  profile: ChildProfile | null;
  local: LocalSettings;
  updateLocal: (patch: Partial<LocalSettings>) => Promise<void>;
  /** Uses the parent's 6-digit code. Throws with a child-friendly message if it doesn't work. */
  pair: (code: string) => Promise<void>;
  /** Reloads places and helpers; clears the profile if the parent disconnected this phone. */
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
  recordTrip: (placeId: string, summary: string) => Promise<void>;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [local, setLocal] = useState<LocalSettings>(defaultLocal);
  const [connected, setConnected] = useState<ConnectedChild | null>(null);

  const saveLocal = useCallback(async (next: LocalSettings) => {
    setLocal(next);
    await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(next));
  }, []);

  const saveConnected = useCallback(async (next: ConnectedChild | null) => {
    setConnected(next);
    if (next) await AsyncStorage.setItem(CONNECTED_KEY, JSON.stringify(next));
    else await AsyncStorage.removeItem(CONNECTED_KEY);
  }, []);

  const load = useCallback(async (childId: string, name: string) => {
    const [destinations, contacts] = await Promise.all([api.approvedDestinations(childId), api.contacts(childId)]);
    await saveConnected({ childId, name, places: destinations.map(toPlace), helpers: contacts.map(toHelper) });
  }, [saveConnected]);

  const refresh = useCallback(async () => {
    const me = await api.me();
    if (me.role !== 'child') {
      await saveConnected(null);
      await saveLocal(defaultLocal);
      return;
    }
    await load(me.child.id, me.child.name);
  }, [load, saveConnected, saveLocal]);

  // Start from the cached copy so the app works offline, then refresh in the background.
  useEffect(() => {
    (async () => {
      try {
        const [l, c] = await AsyncStorage.multiGet([LOCAL_KEY, CONNECTED_KEY]);
        if (l[1]) setLocal({ ...defaultLocal, ...JSON.parse(l[1]) });
        if (c[1]) setConnected(JSON.parse(c[1]));
      } finally {
        setReady(true);
      }
      refresh().catch(() => undefined);
    })();
  }, [refresh]);

  const value = useMemo<ProfileContextValue>(
    () => ({
      ready,
      profile: connected ? { ...connected, ...local } : null,
      local,
      updateLocal: (patch) => saveLocal({ ...local, ...patch }),
      pair: async (code) => {
        const me = await api.claimPairingCode(code);
        if (me.role !== 'child') throw new Error('That code didn’t work. Ask your parent for a new one.');
        await load(me.child.id, me.child.name);
      },
      refresh,
      signOut: async () => {
        await api.leave().catch(() => undefined);
        await firebaseSignOut(auth).catch(() => undefined);
        await saveConnected(null);
        await saveLocal(defaultLocal);
      },
      recordTrip: (placeId, summary) =>
        saveLocal({
          ...local,
          recentTrips: [placeId, ...local.recentTrips.filter((id) => id !== placeId)].slice(0, 3),
          tripSummaries: { ...local.tripSummaries, [placeId]: summary },
        }),
    }),
    [ready, connected, local, saveLocal, saveConnected, load, refresh],
  );

  return (
    <ProfileContext.Provider value={value}>
      {/* The chosen colour applies everywhere straight away, also during onboarding. */}
      <ThemeProvider swatch={local.colour}>{children}</ThemeProvider>
    </ProfileContext.Provider>
  );
}

export function useProfile(): ProfileContextValue {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>');
  return ctx;
}
