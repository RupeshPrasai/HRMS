export const AUDIENCES = ['Everyone', 'Admin', 'HR', 'Manager', 'Payroll'] as const;
export type Audience = (typeof AUDIENCES)[number];

export const FIELDS = [
  'location', 'mobile', 'email', 'workExt', 'workPhone',
  'department', 'directReports', 'division', 'manager',
  'facebook', 'linkedin', 'twitter',
] as const;
export type Field = (typeof FIELDS)[number];

export interface DirectoryConfig {
  orgChartEnabled: boolean;
  orgChartAudience: Audience;
  directoryEnabled: boolean;
  directoryAudience: Audience;
  fields: Record<Field, boolean>;
}

export const DEFAULT_CONFIG: DirectoryConfig = {
  orgChartEnabled: true,
  orgChartAudience: 'Everyone',
  directoryEnabled: true,
  directoryAudience: 'Everyone',
  fields: Object.fromEntries(FIELDS.map((f) => [f, true])) as Record<Field, boolean>,
};
