import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ScaleSelector } from '@/components/ui/ScaleSelector';
import { Sheet } from '@/components/ui/Sheet';
import { Stepper } from '@/components/ui/Stepper';
import { useSaveCheckIn } from '@/features/progress/hooks/useSaveCheckIn';
import type { Database } from '@/types/database.types';

type CheckIn = Database['public']['Tables']['daily_check_ins']['Row'];

export interface CheckInSheetProps {
  visible: boolean;
  onClose: () => void;
  existing?: CheckIn | null;
}

export function CheckInSheet({ visible, onClose, existing }: CheckInSheetProps) {
  const saveCheckIn = useSaveCheckIn();
  const [mood, setMood] = useState(3);
  const [energy, setEnergy] = useState(3);
  const [motivation, setMotivation] = useState(3);
  const [sleepHours, setSleepHours] = useState(7);
  const [sleepQuality, setSleepQuality] = useState(3);

  useEffect(() => {
    if (visible) {
      setMood(existing?.mood ?? 3);
      setEnergy(existing?.energy ?? 3);
      setMotivation(existing?.motivation ?? 3);
      setSleepHours(existing?.sleep_hours ?? 7);
      setSleepQuality(existing?.sleep_quality ?? 3);
    }
  }, [visible, existing]);

  const handleSave = () => {
    saveCheckIn.mutate(
      { mood, energy, motivation, sleepHours, sleepQuality },
      { onSuccess: () => onClose() }
    );
  };

  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text className="mb-6 font-bold text-xl text-ink dark:text-ink-dark">Daily check-in</Text>
      <ScaleSelector label="Mood" value={mood} onChange={setMood} />
      <ScaleSelector label="Energy" value={energy} onChange={setEnergy} />
      <ScaleSelector label="Motivation" value={motivation} onChange={setMotivation} />
      <View className="mb-4 items-center">
        <Stepper
          label="Sleep (hours)"
          value={sleepHours}
          onChange={setSleepHours}
          min={0}
          max={14}
          step={0.5}
        />
      </View>
      <ScaleSelector label="Sleep quality" value={sleepQuality} onChange={setSleepQuality} />
      <Button label="Save check-in" onPress={handleSave} disabled={saveCheckIn.isPending} />
    </Sheet>
  );
}
