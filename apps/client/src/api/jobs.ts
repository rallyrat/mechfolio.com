import { apiRequest } from './client';
import type {
  ChecklistItemStatus,
  JobChecklistItem,
  JobStatus,
  JobType,
  Paginated,
  WorkJob,
} from './types';

export async function listJobs(params?: {
  vehicle_id?: number;
  status?: JobStatus;
  q?: string;
  page?: number;
}) {
  const search = new URLSearchParams();
  if (params?.vehicle_id) search.set('vehicle_id', String(params.vehicle_id));
  if (params?.status) search.set('status', params.status);
  if (params?.q) search.set('q', params.q);
  if (params?.page) search.set('page', String(params.page));
  const qs = search.toString();
  const { data } = await apiRequest<Paginated<WorkJob>>(`/work-jobs${qs ? `?${qs}` : ''}`);
  return data;
}

export async function getJob(id: number): Promise<WorkJob> {
  const { data } = await apiRequest<WorkJob>(`/work-jobs/${id}`);
  return data;
}

export async function createJob(payload: {
  vehicle_id: number;
  type: JobType;
  performed_on: string;
  mileage?: number;
  mileage_unit?: 'km' | 'mi';
  assigned_to?: number;
  reported_issue?: string;
  notes?: string;
  status?: 'draft' | 'in_progress';
  resets_service_schedule?: boolean;
}, requestKey: string): Promise<WorkJob> {
  const { data } = await apiRequest<WorkJob>('/work-jobs', { method: 'POST', body: payload, requestKey });
  return data;
}

export async function updateJob(
  id: number,
  payload: Partial<{
    type: JobType;
    performed_on: string;
    mileage: number | null;
    mileage_unit: 'km' | 'mi' | null;
    assigned_to: number | null;
    reported_issue: string | null;
    notes: string | null;
    status: JobStatus;
    cancel_reason: string | null;
    resets_service_schedule: boolean;
    version: number;
  }>,
): Promise<WorkJob> {
  const { data } = await apiRequest<WorkJob>(`/work-jobs/${id}`, {
    method: 'PATCH',
    body: payload,
  });
  return data;
}

export async function updateChecklistItem(
  jobId: number,
  itemId: number,
  payload: { status: ChecklistItemStatus; notes?: string | null },
): Promise<JobChecklistItem> {
  const { data } = await apiRequest<JobChecklistItem>(
    `/work-jobs/${jobId}/checklist-items/${itemId}`,
    { method: 'PATCH', body: payload },
  );
  return data;
}

export async function addJobPart(
  jobId: number,
  payload: { description: string; quantity: number },
): Promise<{ id: number; description: string; quantity: number }> {
  const { data } = await apiRequest<{ id: number; description: string; quantity: number }>(
    `/work-jobs/${jobId}/parts`,
    { method: 'POST', body: payload },
  );
  return data;
}

export async function removeJobPart(jobId: number, partId: number): Promise<void> {
  await apiRequest(`/work-jobs/${jobId}/parts/${partId}`, { method: 'DELETE' });
}

export async function addChecklistItem(jobId: number, label: string): Promise<JobChecklistItem> {
  const { data } = await apiRequest<JobChecklistItem>(`/work-jobs/${jobId}/checklist-items`, {
    method: 'POST',
    body: { label },
  });
  return data;
}

export async function completeJob(
  id: number,
  payload?: {
    acknowledge_unresolved?: boolean;
    acknowledge_reason?: string;
    resets_service_schedule?: boolean;
    mileage_correction_reason?: string;
  },
): Promise<WorkJob> {
  const { data } = await apiRequest<WorkJob>(`/work-jobs/${id}/complete`, {
    method: 'POST',
    body: payload ?? {},
  });
  return data;
}

export async function amendJob(
  id: number,
  payload: {
    reason: string;
    mileage?: number;
    performed_on?: string;
    notes?: string;
  },
): Promise<WorkJob> {
  const { data } = await apiRequest<WorkJob>(`/work-jobs/${id}/amend`, {
    method: 'POST',
    body: payload,
  });
  return data;
}
