import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { CodeInput } from '@/components/CodeInput';
import { FieldError } from '@/components/FieldError';
import { Button, Header, Screen } from '@/components/ui';
import { ONBOARDING_STEPS } from '@/constants/onboarding';
import { useProfile } from '@/profile/ProfileContext';
import { ApiError } from '@/services/api';
import { palette, type } from '@/theme';

/**
 * 05 Enter your code — step 1. The code comes from the parent's Journey Buddy page (US-16),
 * so the child never needs a phone number, email or password (ADR-0003).
 */
export default function Code() {
  const { mode } = useLocalSearchParams<{ mode: 'setup' | 'signin' }>();
  const { pair, updateLocal } = useProfile();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const next = async () => {
    if (code.length !== 6) return setError('Type all 6 numbers.');
    setBusy(true);
    setError(undefined);
    try {
      await pair(code);
      if (mode === 'signin') {
        await updateLocal({ onboarded: true });
        router.dismissAll();
        router.replace('/home');
      } else {
        router.push('/onboarding/avatar');
      }
    } catch (err) {
      setError(
        err instanceof ApiError && err.status < 500
          ? 'That code didn’t work. Ask your parent for a new one.'
          : 'We couldn’t connect. Check you have internet and try again.',
      );
      setBusy(false);
    }
  };

  return (
    <Screen
      header={<Header title="Enter your code" step={mode === 'signin' ? undefined : { step: 1, of: ONBOARDING_STEPS }} />}
      footer={<Button label={busy ? 'Checking…' : 'Next'} onPress={next} disabled={busy} />}
    >
      <Text style={[type.body, { color: palette.ink }]}>Ask your parent for the 6-digit code on their Journey Buddy page.</Text>
      <CodeInput value={code} onChange={setCode} />
      <Text style={[type.small, { color: palette.inkMuted }]}>The code works for 10 minutes. Your parent can make a new one.</Text>
      <FieldError message={error} />
    </Screen>
  );
}
