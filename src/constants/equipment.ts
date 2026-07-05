export const EQUIPMENT_OPTIONS = [
  { value: 'gym', label: 'Full gym access' },
  { value: 'home_dumbbells', label: 'Dumbbells at home' },
  { value: 'resistance_bands', label: 'Resistance bands' },
  { value: 'bodyweight', label: 'Bodyweight only' },
] as const;

export const equipmentLabels: Record<string, string> = Object.fromEntries(
  EQUIPMENT_OPTIONS.map((option) => [option.value, option.label])
);
