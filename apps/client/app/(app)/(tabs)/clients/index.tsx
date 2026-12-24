import { useRouter } from 'expo-router';
import React from 'react';

import { listClients } from '@/src/api/clients';
import type { Client } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { type Column, DataTable } from '@/src/components/ui/DataTable';
import { PlusIcon, UsersIcon } from '@/src/components/ui/icons';
import { Txt } from '@/src/components/ui/Txt';
import { DirectoryScreen } from '@/src/features/records/DirectoryScreen';
import { ClientRow } from '@/src/features/records/rows';
import { usePagedList } from '@/src/hooks/usePagedList';
import { clientDisplayName } from '@/src/utils/format';

const COLUMNS: Column<Client>[] = [
  { key: 'name', title: 'Name', flex: 1.2, render: (c) => <Txt variant="label" numberOfLines={1}>{clientDisplayName(c)}</Txt> },
  { key: 'phone', title: 'Phone', width: 160, render: (c) => c.phone ?? '—' },
  { key: 'email', title: 'Email', flex: 1.4, render: (c) => c.email ?? '—' },
  {
    key: 'service',
    title: 'Service emails',
    width: 120,
    wideOnly: true,
    render: (c) => (!c.email ? 'No email' : c.service_email_preference === 'disabled' ? 'Off' : 'On'),
  },
];

export default function ClientsIndex() {
  const router = useRouter();
  const list = usePagedList((page) => listClients({ page }), [], 'Clients didn’t load.');
  const add = <Button label="Add client" icon={PlusIcon} onPress={() => router.push('/clients/new')} />;
  return (
    <DirectoryScreen
      title="Clients"
      noun={['client', 'clients']}
      searchPlaceholder="Name, phone or email"
      add={add}
      list={list}
      matches={(r) => r.clients}
      empty={{ icon: UsersIcon, title: 'No clients yet', message: 'Add a client, then the vehicles they bring in.' }}
      render={(items) => (
        <DataTable
          label="Clients"
          items={items}
          columns={COLUMNS}
          keyOf={(c) => c.id}
          href={(c) => `/clients/${c.id}`}
          renderRow={(c) => <ClientRow client={c} href={`/clients/${c.id}`} />}
        />
      )}
    />
  );
}
