import { router } from 'expo-router';
import { Button, HeroScreen, Icon, IconBadge } from '@/components/ui';
import { useProfile } from '@/profile/ProfileContext';

/** 11 Ready */
export default function Ready() {
  const { updateLocal } = useProfile();
  const start = async () => {
    await updateLocal({ onboarded: true });
    router.dismissAll();
    router.replace('/home');
  };
  return (
    <HeroScreen
      art={
        <IconBadge>
          <Icon name="checkLarge" size={64} />
        </IconBadge>
      }
      title="You are ready to go!"
      body="Your places and helpers come from your parent. Ask them if something is missing."
      footer={<Button label="Start" onPress={start} />}
    />
  );
}
