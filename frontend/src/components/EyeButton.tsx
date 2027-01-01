/** Shows or hides a password. */
export default function EyeButton({ shown, onClick }: { shown: boolean; onClick: () => void }) {
  const label = shown ? 'Hide password' : 'Show password';
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="shrink-0 p-2 text-gray-500 hover:text-gray-900">
      <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
        {shown && <path d="M3 3l18 18" />}
      </svg>
    </button>
  );
}
