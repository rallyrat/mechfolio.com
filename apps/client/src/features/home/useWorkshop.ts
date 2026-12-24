import { listJobs } from '@/src/api/jobs';
import { listReminders } from '@/src/api/reminders';
import type { ReminderDelivery, WorkJob } from '@/src/api/types';
import { useResource } from '@/src/hooks/useResource';
import { todayIso } from '@/src/utils/format';

export type Workshop = {
  inProgress: WorkJob[];
  inProgressTotal: number;
  drafts: WorkJob[];
  draftsTotal: number;
  services: ReminderDelivery[];
};

/**
 * The next services by due date. The API lists reminders newest-first with no date filter, so this
 * reads both ends of the pending list plus the latest sent and unsent ones, and keeps the newest
 * record per vehicle. See "Backend recommendations" in DESIGN.md.
 */
async function nextServices(): Promise<ReminderDelivery[]> {
  const [pending, accepted, attention] = await Promise.all([
    listReminders({ status: 'pending' }),
    listReminders({ status: 'accepted' }),
    listReminders({ status: 'needs_attention' }),
  ]);
  const last = pending.last_page > 1 ? await listReminders({ status: 'pending', page: pending.last_page }) : null;
  const newest = new Map<number, ReminderDelivery>();
  for (const r of [...pending.data, ...(last?.data ?? []), ...accepted.data, ...attention.data]) {
    const known = newest.get(r.vehicle_id);
    if (!known || r.id > known.id) newest.set(r.vehicle_id, r);
  }
  const today = todayIso();
  return [...newest.values()]
    // A sent reminder with a past date usually means the service was done or declined.
    .filter((r) => r.status !== 'accepted' || r.due_on.slice(0, 10) >= today)
    .sort((a, b) => a.due_on.localeCompare(b.due_on));
}

export function useWorkshop() {
  return useResource<Workshop>(
    async () => {
      const [active, drafts, services] = await Promise.all([
        listJobs({ status: 'in_progress' }),
        listJobs({ status: 'draft' }),
        nextServices(),
      ]);
      return {
        inProgress: active.data,
        inProgressTotal: active.total,
        drafts: drafts.data,
        draftsTotal: drafts.total,
        services,
      };
    },
    [],
    'Today’s work didn’t load.',
  );
}
