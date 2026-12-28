/** Puts an ✕ beside the arrow of a dropdown that has a value; it goes back to the placeholder. */
export default function Clearable({ value, onClear, label, children }: { value: string; onClear: () => void; label: string; children: React.ReactNode }) {
  return (
    <div className={`relative w-full min-w-0 [&_select]:w-full ${value ? '[&_select]:!pr-20' : ''}`}>
      {children}
      {value && (
        <button
          type="button"
          onClick={onClear}
          aria-label={`Clear ${label}`}
          title="Clear"
          className="absolute right-10 top-2 bottom-2 w-8 border-r border-gray-300 flex items-center justify-center text-gray-500 hover:text-gray-900"
        >
          ✕
        </button>
      )}
    </div>
  );
}
