/** A rough guide only; the server's rule is the length. */
export default function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const points = [
    password.length >= 12,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  const [score, title, bar, text] =
    password.length < 8 ? [1, 'Too short', 'bg-red-500', 'text-red-600']
    : points <= 1 ? [1, 'Weak', 'bg-red-500', 'text-red-600']
    : points === 2 ? [2, 'Fair', 'bg-amber-500', 'text-amber-600']
    : points === 3 ? [3, 'Good', 'bg-lime-500', 'text-lime-700']
    : [4, 'Strong', 'bg-green-600', 'text-green-700'];
  return (
    <div role="status" className="flex items-center gap-3">
      <div aria-hidden className="flex flex-1 gap-1">
        {[1, 2, 3, 4].map((n) => <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= score ? bar : 'bg-gray-200'}`} />)}
      </div>
      <span className={`text-xs font-semibold ${text}`}>{title}</span>
    </div>
  );
}
