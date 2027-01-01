export interface UserDetail {
  last_login: string | null;
  created_at: string;
  must_change_password: boolean;
  deactivated_at: string | null;
  deactivation_reason: string | null;
  permissions: string[];
  data_access: string;
  sessions: { id: string; signed_in: string; last_active: string }[];
  activity: { id: string; entity_type: string; action: string; performed_by: string; created_at: string }[];
}

const when = (value: string | null) => (value ? new Date(value).toLocaleString() : 'Never');
const title = 'header-text text-sm font-bold';
const card = 'rounded-xl border border-gray-200 p-5';

/** What is known about a login beyond the fields of its form. */
export default function UserActivity({ user, showActivity, onSignOut }: { user: UserDetail; showActivity: boolean; onSignOut?: () => void }) {
  const fact = (label: string, value: string) => (
    <div><dt className="text-xs text-gray-500">{label}</dt><dd className="font-semibold text-gray-900">{value}</dd></div>
  );
  // "EMPLOYEE:READ" and the like, gathered by module.
  const modules = new Map<string, string[]>();
  for (const [module, action] of user.permissions.map((p) => p.split(':'))) {
    modules.set(module, [...(modules.get(module) ?? []), action.toLowerCase()]);
  }

  return (
    <>
      <section className={card}>
        <h4 className={title}>Account history</h4>
        <dl className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
          {fact('Last sign-in', when(user.last_login))}
          {fact('Created', when(user.created_at))}
          {fact('Password', user.must_change_password ? 'Temporary, not yet changed' : 'Set')}
          {user.deactivated_at && fact('Deactivated', `${when(user.deactivated_at)}${user.deactivation_reason ? ` · ${user.deactivation_reason}` : ''}`)}
        </dl>
      </section>

      <section className={card}>
        <h4 className={title}>What they can do</h4>
        <p className="mt-2 text-sm text-gray-600">Whose records: <span className="font-semibold text-gray-900">{user.data_access}</span></p>
        <dl className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          {[...modules].map(([module, actions]) => (
            <div key={module}><dt className="text-xs text-gray-500 capitalize">{module.toLowerCase()}</dt><dd className="font-semibold text-gray-900 capitalize">{actions.join(', ')}</dd></div>
          ))}
        </dl>
      </section>

      <section className={card}>
        <div className="flex items-center justify-between gap-3">
          <h4 className={title}>Signed in now ({user.sessions.length})</h4>
          {onSignOut && user.sessions.length > 0 && (
            <button type="button" onClick={onSignOut}
              className="px-4 py-2 border border-red-300 bg-white text-red-700 rounded-full text-sm font-semibold hover:bg-red-50">
              Sign out of all sessions
            </button>
          )}
        </div>
        {!user.sessions.length && <p className="mt-2 text-sm text-gray-500">No open sessions.</p>}
        <ul className="mt-2 text-sm divide-y">
          {user.sessions.map((s) => (
            <li key={s.id} className="py-2">Signed in {when(s.signed_in)} · last active {when(s.last_active)}</li>
          ))}
        </ul>
      </section>

      {showActivity && (
        <section className={card}>
          <h4 className={title}>Recent activity</h4>
          {!user.activity.length && <p className="mt-2 text-sm text-gray-500">Nothing recorded yet.</p>}
          <ul className="mt-2 text-sm divide-y">
            {user.activity.map((a) => (
              <li key={a.id} className="py-2">
                {when(a.created_at)} · {a.performed_by}: {a.action.toLowerCase()} {a.entity_type.toLowerCase().replace(/_/g, ' ')}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
