import { listJobs } from '@/src/api/jobs';
import type { WorkJob } from '@/src/api/types';
import { useResource } from '@/src/hooks/useResource';

export type Workshop = {
  inProgress: WorkJob[];
  inProgressTotal: number;
  drafts: WorkJob[];
  draftsTotal: number;
};

export function useWorkshop() {
  return useResource<Workshop>(
    async () => {
      const [active, drafts] = await Promise.all([listJobs({ status: 'in_progress' }), listJobs({ status: 'draft' })]);
      return {
        inProgress: active.data,
        inProgressTotal: active.total,
        drafts: drafts.data,
        draftsTotal: drafts.total,
      };
    },
    [],
    'Today’s work didn’t load.',
  );
}
