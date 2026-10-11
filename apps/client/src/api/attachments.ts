import { apiUrl, apiRequest, getStoredToken } from './client';
import type { Attachment, AttachmentCategory } from './types';
import { Platform } from 'react-native';

export async function listAttachments(params: {
  attachable_type: 'vehicle' | 'work_job' | 'client';
  attachable_id: number;
}): Promise<Attachment[]> {
  const search = new URLSearchParams({
    attachable_type: params.attachable_type,
    attachable_id: String(params.attachable_id),
  });
  const { data } = await apiRequest<Attachment[]>(`/attachments?${search}`);
  return data;
}

export async function uploadAttachment(payload: {
  attachable_type: 'vehicle' | 'work_job' | 'client';
  attachable_id: number;
  category: AttachmentCategory;
  file: { uri: string; name: string; mimeType?: string };
  caption?: string;
}): Promise<Attachment> {
  const form = new FormData();
  form.append('attachable_type', payload.attachable_type);
  form.append('attachable_id', String(payload.attachable_id));
  form.append('category', payload.category);
  if (payload.caption) form.append('caption', payload.caption);

  if (Platform.OS === 'web') {
    const blobRes = await fetch(payload.file.uri);
    const blob = await blobRes.blob();
    form.append('file', blob, payload.file.name);
  } else {
    form.append('file', {
      uri: payload.file.uri,
      name: payload.file.name,
      type: payload.file.mimeType ?? 'application/octet-stream',
    } as unknown as Blob);
  }

  const { data } = await apiRequest<Attachment>('/attachments', {
    method: 'POST',
    formData: form,
  });
  return data;
}

export async function getAttachment(id: number): Promise<Attachment> {
  const { data } = await apiRequest<Attachment>(`/attachments/${id}`);
  return data;
}

export async function deleteAttachment(id: number): Promise<void> {
  await apiRequest(`/attachments/${id}`, { method: 'DELETE' });
}

export async function attachmentDownloadUrl(id: number): Promise<string> {
  if (Platform.OS === 'web') {
    return apiUrl(`/attachments/${id}/download`);
  }
  const token = await getStoredToken();
  const url = apiUrl(`/attachments/${id}/download`);
  return token ? `${url}?token=${encodeURIComponent(token)}` : url;
}

/** Authenticated download URL for web (cookies) or native (Bearer via fetch). */
export function attachmentDownloadPath(id: number): string {
  return apiUrl(`/attachments/${id}/download`);
}
