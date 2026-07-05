import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';

export default function Coach() {
  return (
    <Screen scroll={false}>
      <EmptyState
        icon="chatbubble-ellipses-outline"
        title="Jack is warming up"
        description="Text and voice conversations with your AI coach are coming soon. He'll remember what matters to you and adapt as you go."
      />
    </Screen>
  );
}
