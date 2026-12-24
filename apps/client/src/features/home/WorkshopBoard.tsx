import { useRouter } from 'expo-router';
import React from 'react';

import { Button } from '@/src/components/ui/Button';
import { PlusIcon } from '@/src/components/ui/icons';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { NextServices, OpenJobs } from '@/src/features/home/WorkshopSections';
import { useWorkshop } from '@/src/features/home/useWorkshop';
import { spacing } from '@/src/theme/tokens';

/** Desktop home, beside search: what the workshop is working on. */
export function WorkshopBoard() {
  const router = useRouter();
  const workshop = useWorkshop();
  return (
    <Screen gap={spacing.xxl}>
      <ScreenHeader
        title="Workshop"
        actions={<Button label="New job" icon={PlusIcon} onPress={() => router.push('/jobs/new')} />}
      />
      <OpenJobs workshop={workshop} limit={8} />
      <NextServices workshop={workshop} limit={5} />
    </Screen>
  );
}
