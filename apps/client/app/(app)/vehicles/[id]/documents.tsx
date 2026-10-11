import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Linking, ScrollView, Text, View } from 'react-native';

import { deleteAttachment, listAttachments, uploadAttachment } from '@/src/api/attachments';
import { ApiError, apiUrl, getStoredToken } from '@/src/api/client';
import type { Attachment, AttachmentCategory } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { ListRow } from '@/src/components/ui/ListRow';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, spacing } from '@/src/theme/tokens';
import { Platform } from 'react-native';

export default function VehicleDocumentsTab() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicleId = Number(id);
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [items, setItems] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Attachment | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await listAttachments({ attachable_type: 'vehicle', attachable_id: vehicleId }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not load documents');
    } finally {
      setLoading(false);
    }
  }, [vehicleId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const pick = async (category: AttachmentCategory) => {
    setMessage(null);
    const doc = await DocumentPicker.getDocumentAsync({ multiple: false });
    if (doc.canceled || !doc.assets?.[0]) return;
    const asset = doc.assets[0];
    try {
      await uploadAttachment({
        attachable_type: 'vehicle',
        attachable_id: vehicleId,
        category,
        file: { uri: asset.uri, name: asset.name, mimeType: asset.mimeType ?? undefined },
      });
      setMessage('Upload complete.');
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Upload failed');
    }
  };

  const openAttachment = async (attachment: Attachment) => {
    const url = apiUrl(`/attachments/${attachment.id}/download`);
    if (Platform.OS === 'web') {
      await Linking.openURL(url);
      return;
    }
    const token = await getStoredToken();
    // Authenticated fetch then open — OS viewers may not send Bearer headers.
    try {
      const res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Download failed');
      Alert.alert('Downloaded', `${attachment.original_name} is ready in the app session.`);
    } catch {
      Alert.alert('Could not open file', 'Check your connection and try again.');
    }
  };

  if (loading && items.length === 0) return <LoadingState />;
  if (error && items.length === 0) return <ErrorState message={error} onRetry={load} />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, gap: spacing.md }}
    >
      <Text style={{ color: colors.mutedText, fontFamily: fontFamily.regular }}>
        Upload logbook, licence, and vehicle photos for this record.
      </Text>
      <View style={{ gap: spacing.sm }}>
        <Button label="Upload logbook" variant="secondary" onPress={() => pick('logbook')} />
        <Button label="Upload licence" variant="secondary" onPress={() => pick('licence')} />
        <Button label="Upload photo" variant="secondary" onPress={() => pick('vehicle_photo')} />
        <Button label="Other document" variant="ghost" onPress={() => pick('other')} />
      </View>
      {message ? <Text style={{ color: colors.success }}>{message}</Text> : null}
      {error ? <Text style={{ color: colors.error }}>{error}</Text> : null}

      {items.length === 0 ? (
        <EmptyState title="No documents yet" message="Add a logbook, licence, or photo to this vehicle." />
      ) : (
        items.map((item) => (
          <View key={item.id} style={{ gap: spacing.xs }}>
            <ListRow
              title={item.original_name}
              subtitle={`${item.category}${item.caption ? ` · ${item.caption}` : ''}`}
              onPress={() => openAttachment(item)}
            />
            <Button label="Delete document" variant="ghost" onPress={() => setPendingDelete(item)} />
          </View>
        ))
      )}

      <ConfirmDialog
        visible={pendingDelete != null}
        title="Delete document?"
        message={
          pendingDelete
            ? `Remove “${pendingDelete.original_name}”? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          await deleteAttachment(pendingDelete.id);
          setPendingDelete(null);
          await load();
        }}
      />
    </ScrollView>
  );
}
