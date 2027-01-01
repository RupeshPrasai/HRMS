interface Props {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Read by screen readers, and shown on hover. */
  label: string;
  disabled?: boolean;
}

/** An on/off toggle. */
export default function Switch({ checked, onChange, label, disabled }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-5 shrink-0 rounded-full align-middle transition disabled:opacity-50 ${checked ? 'bg-indigo-600' : 'bg-gray-300'}`}
    >
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${checked ? 'left-5' : 'left-0.5'}`} />
    </button>
  );
}
