import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';

export default function Progress() {
  return (
    <Screen scroll={false}>
      <EmptyState
        icon="trending-up-outline"
        title="No progress logged yet"
        description="Weigh-ins, measurements, and habit streaks will show up here once you start tracking."
      />
    </Screen>
  );
}
