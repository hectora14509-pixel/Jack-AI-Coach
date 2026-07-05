import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';

export default function Workouts() {
  return (
    <Screen scroll={false}>
      <EmptyState
        icon="barbell-outline"
        title="Your workouts will live here"
        description="Once Jack builds your training plan, you'll track every session, set, and rep from this tab."
      />
    </Screen>
  );
}
