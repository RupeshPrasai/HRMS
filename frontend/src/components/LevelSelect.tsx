import SearchSelect from '@/components/SearchSelect';

export interface Level { id: string; type: string; name: string; is_default: boolean; member_ids: string[] }

const GROUPS = [['employee', 'Employee Levels'], ['manager', 'Manager Levels'], ['custom', 'Custom Levels']];

/** Access level picker, grouped by level type. */
export default function LevelSelect({ levels, value, placeholder, disabled, onChange }: {
  levels: Level[]; value?: Level; placeholder: string; disabled?: boolean; onChange: (id: string) => void;
}) {
  const groups = GROUPS.map(([type, title]) => {
    const group = levels.filter((l) => l.type === type);
    return {
      title: `${title} (${group.length})`,
      empty: 'No levels yet',
      options: group.map((l) => ({ id: l.id, label: `${l.name} (${l.member_ids.length})` })),
    };
  });
  return <SearchSelect name="Role" groups={groups} value={value?.id ?? ''} display={value?.name ?? placeholder} disabled={disabled} onChange={onChange} />;
}
