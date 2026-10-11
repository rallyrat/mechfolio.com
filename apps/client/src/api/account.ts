import { apiRequest } from './client';
import type { User } from './types';

export async function getAccount(): Promise<User> {
  const { data } = await apiRequest<User>('/account');
  return data;
}

export async function updateAccount(payload: {
  name?: string;
  password?: string;
  password_confirmation?: string;
  current_password?: string;
}): Promise<void> {
  await apiRequest('/account', { method: 'PATCH', body: payload });
}
