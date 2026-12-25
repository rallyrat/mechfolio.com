import { apiRequest } from './client';
import type { Client, Paginated } from './types';

export async function listClients(params?: { archived?: boolean; page?: number }) {
  const search = new URLSearchParams();
  if (params?.archived) search.set('archived', '1');
  if (params?.page) search.set('page', String(params.page));
  const qs = search.toString();
  const { data } = await apiRequest<Paginated<Client>>(`/clients${qs ? `?${qs}` : ''}`);
  return data;
}

export async function getClient(id: number): Promise<Client> {
  const { data } = await apiRequest<Client>(`/clients/${id}`);
  return data;
}

export async function createClient(payload: {
  first_name: string;
  surname: string;
  address?: string;
  email?: string;
  phone?: string;
  notes?: string;
  service_email_preference?: 'enabled' | 'disabled';
  accept_duplicate?: boolean;
}, requestKey: string): Promise<Client> {
  const { data } = await apiRequest<Client>('/clients', { method: 'POST', body: payload, requestKey });
  return data;
}

export async function updateClient(
  id: number,
  payload: Partial<{
    first_name: string;
    surname: string;
    address: string | null;
    email: string | null;
    phone: string | null;
    notes: string | null;
    service_email_preference: 'enabled' | 'disabled';
    version: number;
  }>,
): Promise<Client> {
  const { data } = await apiRequest<Client>(`/clients/${id}`, {
    method: 'PATCH',
    body: payload,
  });
  return data;
}

export async function archiveClient(id: number, version: number): Promise<Client> {
  const { data } = await apiRequest<Client>(`/clients/${id}/archive`, {
    method: 'POST',
    body: { version },
  });
  return data;
}

export async function restoreClient(id: number, version: number): Promise<Client> {
  const { data } = await apiRequest<Client>(`/clients/${id}/restore`, {
    method: 'POST',
    body: { version },
  });
  return data;
}
