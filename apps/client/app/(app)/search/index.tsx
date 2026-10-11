import { SearchPanel } from '@/src/features/search/SearchPanel';
import { useResponsive } from '@/src/hooks/useResponsive';

export default function SearchIndex() {
  const { isDesktop } = useResponsive();
  if (isDesktop) return null;
  return <SearchPanel />;
}
