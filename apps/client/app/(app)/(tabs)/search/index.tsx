import { SearchPanel } from '@/src/features/home/SearchPanel';
import { WorkshopBoard } from '@/src/features/home/WorkshopBoard';
import { useResponsive } from '@/src/hooks/useResponsive';

export default function SearchIndex() {
  const { isDesktop } = useResponsive();
  return isDesktop ? <WorkshopBoard /> : <SearchPanel />;
}
