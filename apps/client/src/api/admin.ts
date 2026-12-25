import { apiRequest } from './client';
import type {
  ChecklistTemplate,
  GarageSettings,
  Invitation,
  User,
} from './types';

export async function getGarageSettings(): Promise<GarageSettings> {
  const { data } = await apiRequest<GarageSettings>('/garage-settings');
  return data;
}

export async function updateGarageSettings(
  payload: Partial<GarageSettings> & { version: number },
): Promise<GarageSettings> {
  const { data } = await apiRequest<GarageSettings>('/garage-settings', {
    method: 'PATCH',
    body: payload,
  });
  return data;
}

export async function listChecklistTemplates(): Promise<ChecklistTemplate[]> {
  const { data } = await apiRequest<ChecklistTemplate[]>('/checklist-templates');
  return data;
}

export async function createChecklistTemplate(payload: {
  name: string;
  items: { label: string; is_required?: boolean }[];
}): Promise<ChecklistTemplate> {
  const { data } = await apiRequest<ChecklistTemplate>('/checklist-templates', {
    method: 'POST',
    body: payload,
  });
  return data;
}

export async function updateChecklistTemplate(
  id: number,
  payload: Partial<{ name: string; is_active: boolean }>,
): Promise<ChecklistTemplate> {
  const { data } = await apiRequest<ChecklistTemplate>(`/checklist-templates/${id}`, {
    method: 'PATCH',
    body: payload,
  });
  return data;
}

export async function listUsers(): Promise<User[]> {
  const { data } = await apiRequest<User[]>('/users');
  return data;
}

export async function deactivateUser(id: number): Promise<void> {
  await apiRequest(`/users/${id}/deactivate`, { method: 'POST' });
}

export async function reactivateUser(id: number): Promise<User> {
  const { data } = await apiRequest<{ user: User }>(`/users/${id}/reactivate`, {
    method: 'POST',
  });
  return data.user;
}

export async function listInvitations(): Promise<Invitation[]> {
  const { data } = await apiRequest<Invitation[]>('/invitations');
  return data;
}

export async function createInvitation(payload: {
  email: string;
  name: string;
}): Promise<Invitation> {
  const { data } = await apiRequest<{ invitation: Invitation }>('/invitations', {
    method: 'POST',
    body: payload,
  });
  return data.invitation;
}

export async function resendInvitation(id: number): Promise<Invitation> {
  const { data } = await apiRequest<{ invitation: Invitation }>(`/invitations/${id}/resend`, { method: 'POST' });
  return data.invitation;
}

export async function revokeInvitation(id: number): Promise<void> {
  await apiRequest(`/invitations/${id}/revoke`, { method: 'POST' });
}
