// Sample data: there is no agent backend yet. Replace with API calls when one exists.

export type AgentStatus = 'Running' | 'Paused' | 'Error' | 'Idle';

export interface Agent {
  id: string;
  name: string;
  role: string;
  task: string;
  status: AgentStatus;
  confidence: number | null;
  lastInput: string;
  input: string;
  output: string;
  started: string;
  tools: string[];
  trace: { time: string; text: string }[];
}

export function agent(
  name: string,
  role: string,
  task: string,
  status: AgentStatus,
  confidence: number | null,
  lastInput: string,
  input: string,
  output: string,
  tools: string[],
  steps: string[],
): Agent {
  const idle = status === 'Idle';
  return {
    id: name.toLowerCase().replace(/\s+/g, '-'),
    name,
    role,
    task,
    status,
    confidence,
    lastInput,
    input,
    output,
    started: idle ? 'Not started' : '14:08',
    tools,
    trace: idle ? [] : steps.map((text, i) => ({ time: `14:${String(8 + i).padStart(2, '0')}`, text })),
  };
}

export const SAMPLE_AGENTS: Agent[] = [
  agent('Agent Alpha', 'Recruiter', 'Resume Screening', 'Running', 92, 'Shortlisting applicants for the Software Engineer opening.', 'applications_q4.zip', '/hiring/shortlist_v1.xlsx', ['ResumeParser', 'SkillMatcher'], ['Received task: Resume Screening', 'Parsed 48 resumes', 'Ranking candidates...']),
  agent('Agent Beta', 'Onboarding Guide', 'New Hire Checklist', 'Paused', 85, 'Tracking pending documents for new joiners.', 'new_hires.csv', '/onboarding/checklist_status.pdf', ['DocTracker', 'Mailer'], ['Received task: New Hire Checklist', 'Found 6 missing documents']),
  agent('Agent Gamma', 'Help Desk', 'Employee Queries', 'Error', 84, 'Answering a leave balance question.', 'helpdesk_queue', '/helpdesk/replies', ['PolicySearch', 'LeaveLookup'], ['Received task: Employee Queries', 'Looked up leave policy', 'Failed to read leave balance']),
  agent('Agent Delta', 'Attrition Analyst', 'Retention Risk Scan', 'Running', 94, 'Reviewing exit trends by department.', 'exits_2026.csv', '/insights/retention_risk.docx', ['TrendModel', 'SurveyReader'], ['Received task: Retention Risk Scan', 'Compared exits by department', 'Writing summary...']),
  agent('Agent Echo', 'Summary Writer', 'HR Report Draft', 'Running', 86, 'Parsing headcount data for trends, risks, and growth indicators.', 'q4_headcount.pdf', '/summaries/q4_hr_draft_v1.docx', ['PDFParser', 'KPIModel', 'TextRank'], ['Received task: HR Report Draft', 'Extracted headcount metrics', 'Summarized top 3 risks', 'Generated draft text', 'Output in progress...']),
  agent('Agent Zeta', 'Automation Admin', 'Workflow QA Cycle', 'Idle', null, '', '-', '-', [], []),
  agent('Agent Theta', 'Visualizer', 'Org Chart Generation', 'Paused', 91, 'Drawing the reporting lines for each division.', 'positions.csv', '/charts/org_chart.svg', ['ChartBuilder'], ['Received task: Org Chart Generation', 'Loaded positions']),
  agent('Agent Sigma', 'Compliance Bot', 'Policy Violation Scan', 'Running', 88, 'Checking employee records for missing consent forms.', 'employee_records', '/compliance/findings.pdf', ['RuleEngine', 'AuditReader'], ['Received task: Policy Violation Scan', 'Checked 1,248 records', 'Flagging exceptions...']),
  agent('Agent Orion', 'Outreach Agent', 'Candidate Email Campaign', 'Paused', 83, 'Drafting interview invitations.', 'shortlist.xlsx', '/hiring/invitations', ['Mailer', 'Calendar'], ['Received task: Candidate Email Campaign', 'Drafted 12 invitations']),
  agent('Agent Nova', 'Payroll Checker', 'Payroll Audit', 'Running', 95, 'Comparing this month\'s payroll with the last run.', 'payroll_dec.xlsx', '/payroll/variance.xlsx', ['PayrollReader', 'DiffCheck'], ['Received task: Payroll Audit', 'Compared pay runs', 'Reviewing variances...']),
  agent('Agent Vega', 'Attendance Monitor', 'Anomaly Detection', 'Running', 89, 'Scanning clock-in data for unusual patterns.', 'attendance_dec.csv', '/attendance/anomalies.csv', ['AnomalyModel'], ['Received task: Anomaly Detection', 'Loaded attendance data', 'Scanning...']),
  agent('Agent Luna', 'Survey Analyst', 'Engagement Survey Review', 'Idle', null, '', '-', '-', [], []),
];
