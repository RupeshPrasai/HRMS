// Used by the Add Employee form and by the edit mode of an employee's record.

export type Option = { value: string; label: string };

export interface Field {
  name: string;
  label: string;
  type: 'text' | 'email' | 'number' | 'date' | 'select' | 'area' | 'check' | 'file';
  required?: boolean;
  options?: Option[];
}

export interface Group {
  title?: string;
  fields: Field[];
}

const same = (list: string[]): Option[] => list.map((x) => ({ value: x, label: x }));

/** ACTIVE -> Active, ON_LEAVE -> On leave. */
export const optionLabel = (o: string) => (o === o.toUpperCase() ? o.charAt(0) + o.slice(1).toLowerCase().replace(/_/g, ' ') : o);

// Current address is kept the same as the permanent address; the form does not ask for it twice.
export const MIRROR: [string, string][] = [
  ['permanent_address', 'current_address'],
  ['permanent_city', 'current_city'],
  ['permanent_state', 'current_state'],
  ['permanent_postal', 'current_postal'],
  ['permanent_country', 'current_country'],
];

/** What the access fields start with, until something else is saved. */
export const ACCESS_DEFAULTS: Record<string, string> = {
  access: 'none',
  system_role: 'Employee',
  perm_view_info: 'yes',
  perm_leave: 'yes',
  perm_payslips: 'yes',
  perm_contact: 'yes',
  perm_attendance: 'yes',
  send_invitation: 'yes',
  require_password_setup: 'yes',
};

// Fixed sections: access is not part of the catalog.
export const ACCESS_GROUPS: Group[] = [
  {
    fields: [
      { name: 'access', label: 'Self-Service Access', type: 'select', options: [{ value: 'allow', label: 'Allow access' }, { value: 'none', label: 'No access' }] },
      { name: 'login_email', label: 'Login Email', type: 'email', required: true },
      { name: 'username', label: 'Username', type: 'text' },
      { name: 'system_role', label: 'System Role', type: 'select', required: true, options: same(['Employee', 'Manager', 'HR', 'Payroll', 'Admin']) },
      { name: 'access_scope', label: 'Access Scope', type: 'select', options: same(['Self only', 'Team', 'Department', 'Company']) },
    ],
  },
  {
    title: 'Employee Self-Service Permissions',
    fields: [
      { name: 'perm_view_info', label: 'View personal information', type: 'check' },
      { name: 'perm_leave', label: 'Apply for leave', type: 'check' },
      { name: 'perm_payslips', label: 'View payslips', type: 'check' },
      { name: 'perm_contact', label: 'Update contact information', type: 'check' },
      { name: 'perm_attendance', label: 'View attendance', type: 'check' },
    ],
  },
  {
    title: 'Account Activation',
    fields: [
      { name: 'send_invitation', label: 'Send account invitation after employee creation', type: 'check' },
      { name: 'require_password_setup', label: 'Require password setup on first login', type: 'check' },
    ],
  },
];
export const ACCESS_KEYS = ACCESS_GROUPS.flatMap((g) => g.fields.map((f) => f.name));

/** Resizes the chosen image to a small square so it can be stored with the employee record. */
export function toThumbnail(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      const side = Math.min(img.width, img.height);
      canvas.getContext('2d')!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('Could not read the image'));
    img.src = URL.createObjectURL(file);
  });
}
