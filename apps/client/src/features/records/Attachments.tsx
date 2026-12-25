import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import React, { useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';

import { attachmentDownloadPath, deleteAttachment, listAttachments, uploadAttachment } from '@/src/api/attachments';
import { ApiError, getStoredToken } from '@/src/api/client';
import type { Attachment, AttachmentCategory } from '@/src/api/types';
import { listJobFiles } from '@/src/api/vehicles';
import { Button, IconButton } from '@/src/components/ui/Button';
import { ConfirmDialog, Dialog } from '@/src/components/ui/ConfirmDialog';
import {
  CameraIcon,
  DownloadSimpleIcon,
  FileTextIcon,
  type Icon,
  IdentificationCardIcon,
  ImageIcon,
  NoteIcon,
  PlusIcon,
  TrashIcon,
} from '@/src/components/ui/icons';
import { ListGroup, Section } from '@/src/components/ui/List';
import { ListFooter } from '@/src/components/ui/ListFooter';
import { ListRow } from '@/src/components/ui/ListRow';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/src/components/ui/States';
import { TextLink } from '@/src/components/ui/TextLink';
import { useToast } from '@/src/components/ui/Toast';
import { usePagedList } from '@/src/hooks/usePagedList';
import { useResource } from '@/src/hooks/useResource';
import { useTheme } from '@/src/theme/ThemeProvider';
import { radius, spacing } from '@/src/theme/tokens';
import { errorMessage } from '@/src/utils/errors';
import { formatDate, formatFileSize, jobTypeLabel } from '@/src/utils/format';

type Target = 'vehicle' | 'work_job';
type Source = 'camera' | 'library' | 'file';
type Choice = { label: string; hint?: string; icon: Icon; category: AttachmentCategory; source: Source };

const CATEGORY: Record<AttachmentCategory, { label: string; icon: Icon }> = {
  logbook: { label: 'Logbook', icon: NoteIcon },
  licence: { label: 'Licence', icon: IdentificationCardIcon },
  vehicle_photo: { label: 'Vehicle photo', icon: ImageIcon },
  work_photo: { label: 'Work photo', icon: ImageIcon },
  other: { label: 'Document', icon: FileTextIcon },
};
// Same limits as the API, checked before a long upload on a phone connection.
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_BYTES = 15 * 1024 * 1024;
const native = Platform.OS !== 'web';

function choicesFor(target: Target): Choice[] {
  const photo: AttachmentCategory = target === 'vehicle' ? 'vehicle_photo' : 'work_photo';
  return [
    ...(native ? [{ label: 'Take a photo', icon: CameraIcon, category: photo, source: 'camera' as const }] : []),
    { label: native ? 'Choose a photo' : 'Photo', hint: 'JPG, PNG or WebP', icon: ImageIcon, category: photo, source: 'library' },
    ...(target === 'vehicle'
      ? [
          { label: 'Logbook', hint: 'Photo or PDF', icon: NoteIcon, category: 'logbook' as const, source: 'file' as const },
          { label: 'Licence', hint: 'Photo or PDF', icon: IdentificationCardIcon, category: 'licence' as const, source: 'file' as const },
        ]
      : []),
    { label: 'Other document', hint: 'Photo or PDF', icon: FileTextIcon, category: 'other', source: 'file' },
  ];
}

type Picked = { uri: string; name: string; mimeType?: string; size?: number };

async function pick(source: Source): Promise<Picked | 'denied' | null> {
  if (source === 'file') {
    const doc = await DocumentPicker.getDocumentAsync({ multiple: false, type: TYPES });
    const a = doc.canceled ? null : doc.assets?.[0];
    return a ? { uri: a.uri, name: a.name, mimeType: a.mimeType ?? undefined, size: a.size ?? undefined } : null;
  }
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return 'denied';
  }
  const open = source === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const res = await open({ quality: 0.8 });
  const a = res.canceled ? null : res.assets?.[0];
  return a ? { uri: a.uri, name: a.fileName ?? 'photo.jpg', mimeType: a.mimeType ?? 'image/jpeg', size: a.fileSize ?? undefined } : null;
}

export function useAttachments(type: Target, id: number) {
  return useResource(
    () => listAttachments({ attachable_type: type, attachable_id: id }),
    [type, id],
    'The files didn’t load.',
  );
}

const categoryOf = (f: Attachment) => CATEGORY[f.category] ?? CATEGORY.other;
const fileDetails = (f: Attachment) => [categoryOf(f).label, formatDate(f.created_at), formatFileSize(f.size), f.caption].filter(Boolean).join(' · ');

/** Shows a photo in a dialog, and opens anything else in the browser. */
function useFileViewer() {
  const { colors } = useTheme();
  const toast = useToast();
  const [viewing, setViewing] = useState<{ file: Attachment; token: string | null } | null>(null);

  const open = async (file: Attachment) => {
    if (file.mime.startsWith('image/')) {
      setViewing({ file, token: await getStoredToken() });
      return;
    }
    if (native) {
      // System viewers can't send the sign-in token. See "Backend recommendations" in DESIGN.md.
      toast.error('PDFs open in the web version for now.');
      return;
    }
    await Linking.openURL(attachmentDownloadPath(file.id));
  };

  const dialog = (
    <Dialog
      visible={!!viewing}
      title={viewing?.file.original_name ?? ''}
      onClose={() => setViewing(null)}
      footer={[
        native ? null : (
          <Button
            key="download"
            label="Download"
            icon={DownloadSimpleIcon}
            variant="secondary"
            onPress={() => viewing && Linking.openURL(attachmentDownloadPath(viewing.file.id))}
          />
        ),
        <Button key="close" label="Close" onPress={() => setViewing(null)} />,
      ]}
    >
      {viewing ? (
        <Image
          accessibilityLabel={viewing.file.caption ?? CATEGORY[viewing.file.category]?.label ?? 'Photo'}
          source={{
            uri: attachmentDownloadPath(viewing.file.id),
            headers: viewing.token ? { Authorization: `Bearer ${viewing.token}` } : undefined,
          }}
          resizeMode="contain"
          style={[styles.photo, { backgroundColor: colors.surfaceMuted }]}
        />
      ) : null}
    </Dialog>
  );
  return { open, dialog };
}

type Props = {
  type: Target;
  id: number;
  title: string;
  emptyMessage: string;
  files: ReturnType<typeof useAttachments>;
};

/** Photos and documents on a vehicle or job: add, view, delete. */
export function Attachments({ type, id, title, emptyMessage, files }: Props) {
  const toast = useToast();
  const viewer = useFileViewer();
  const [choosing, setChoosing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<Attachment | null>(null);
  const [busy, setBusy] = useState(false);
  const { data, error, retry, reload } = files;

  const add = async (choice: Choice) => {
    setChoosing(false);
    try {
      const file = await pick(choice.source);
      if (!file) return;
      if (file === 'denied') {
        toast.error('Allow camera access in your phone’s settings to take photos.');
        return;
      }
      if (file.mimeType && !TYPES.includes(file.mimeType)) {
        toast.error('Only JPG, PNG, WebP and PDF files can be added.');
        return;
      }
      if (file.size && file.size > MAX_BYTES) {
        toast.error(`That file is ${formatFileSize(file.size)}. The limit is 15 MB.`);
        return;
      }
      setUploading(true);
      await uploadAttachment({ attachable_type: type, attachable_id: id, category: choice.category, file });
      toast.success(`${CATEGORY[choice.category].label} added.`);
      await reload();
    } catch (e) {
      toast.error(errorMessage(e, 'The file wasn’t added.'));
    } finally {
      setUploading(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteAttachment(deleting.id);
      toast.success('File deleted.');
      await reload();
    } catch (e) {
      toast.error(
        e instanceof ApiError && e.status === 403
          ? 'Only the person who added this file, or a manager, can delete it.'
          : errorMessage(e, 'The file wasn’t deleted.'),
      );
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  };

  return (
    <Section
      title={title}
      action={
        data?.length ? (
          <Button label="Add file" icon={PlusIcon} variant="secondary" loading={uploading} onPress={() => setChoosing(true)} />
        ) : undefined
      }
    >
      {!data ? (
        error ? (
          <ErrorState message={error} onRetry={retry} />
        ) : (
          <ListSkeleton rows={2} plate={false} />
        )
      ) : data.length ? (
        <ListGroup>
          {data.map((f) => {
            const c = categoryOf(f);
            return (
              <View key={f.id} style={styles.file}>
                <View style={styles.fill}>
                  <ListRow icon={c.icon} title={f.original_name} subtitle={fileDetails(f)} onPress={() => viewer.open(f)} />
                </View>
                <IconButton icon={TrashIcon} label={`Delete ${f.original_name}`} onPress={() => setDeleting(f)} style={styles.trash} />
              </View>
            );
          })}
        </ListGroup>
      ) : (
        <EmptyState
          title="No files yet"
          message={emptyMessage}
          action={<Button label="Add file" icon={PlusIcon} variant="secondary" loading={uploading} onPress={() => setChoosing(true)} />}
        />
      )}

      <Dialog visible={choosing} title="What are you adding?" onClose={() => setChoosing(false)}>
        <ListGroup>
          {choicesFor(type).map((c) => (
            <ListRow key={c.label} icon={c.icon} title={c.label} subtitle={c.hint} onPress={() => add(c)} />
          ))}
        </ListGroup>
      </Dialog>

      {viewer.dialog}

      <ConfirmDialog
        visible={!!deleting}
        title="Delete this file?"
        message={`${deleting?.original_name ?? ''} will be removed for everyone. This can’t be undone.`}
        confirmLabel="Delete"
        destructive
        loading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={remove}
      />
    </Section>
  );
}

/** Files that were added to this vehicle’s jobs. They are managed on the job, so here they only open. */
export function JobFiles({ files }: { files: ReturnType<typeof useJobFiles> }) {
  const viewer = useFileViewer();
  const { items, total, error, retry } = files;
  if (!items) return error ? <ErrorState message={error} onRetry={retry} /> : null;
  if (!items.length) return null;
  return (
    <Section title="From jobs">
      <ListGroup>
        {items.map((f) => {
          const job = f.job && `${jobTypeLabel(f.job.type)}, ${formatDate(f.job.performed_on)}`;
          return (
            <View key={f.id} style={styles.file}>
              <View style={styles.fill}>
                <ListRow
                  icon={categoryOf(f).icon}
                  title={f.original_name}
                  subtitle={[job, fileDetails(f)].filter(Boolean).join('\n')}
                  subtitleLines={4}
                  onPress={() => viewer.open(f)}
                />
              </View>
              {f.job ? (
                <View style={styles.job}>
                  <TextLink label="Open job" accessibilityLabel={`Open job: ${job}`} href={`/jobs/${f.job.id}`} />
                </View>
              ) : null}
            </View>
          );
        })}
      </ListGroup>
      <ListFooter shown={items.length} total={total} noun={['file', 'files']} hasMore={files.hasMore} loading={files.loadingMore} onMore={files.loadMore} />
      {viewer.dialog}
    </Section>
  );
}

export const useJobFiles = (vehicleId: number) =>
  usePagedList((page) => listJobFiles(vehicleId, page), [vehicleId], 'The files from jobs didn’t load.');

const styles = StyleSheet.create({
  file: { flexDirection: 'row', alignItems: 'center' },
  fill: { flex: 1, minWidth: 0 },
  trash: { marginRight: spacing.sm },
  job: { paddingRight: spacing.lg },
  photo: { width: '100%', height: 360, borderRadius: radius.control },
});
