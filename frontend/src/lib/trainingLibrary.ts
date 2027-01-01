// Sample ready-made courses, which have no content behind them yet, and courses added from a link.

export interface Course {
  name: string;
  topic: string;
  /** Industries it is aimed at; empty for all of them. */
  industries: string[];
  /** Places it is specific to; empty for anywhere. */
  regions: string[];
  minutes: number;
  icon: string;
  description: string;
  learn: string[];
  /** Where the content is; only courses added from a link have one. */
  url?: string;
}

export const INDUSTRIES = [
  'Construction',
  'Education',
  'Government and Public Administration',
  'Healthcare',
  'Lodging, Travel, and Tourism',
  'Manufacturing, Logistics, and Industrial',
  'Professional Services (Office)',
  'Remote',
];

export const REGIONS: Record<string, string[]> = {
  Nepal: ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'],
  'United States': ['California', 'Colorado', 'Connecticut', 'Delaware', 'Florida', 'Illinois', 'Maine'],
};

const course = (name: string, topic: string, icon: string, minutes: number, description: string, learn: string[], industries: string[] = [], regions: string[] = []): Course => ({
  name,
  topic,
  icon,
  minutes,
  description,
  learn,
  industries,
  regions,
});

export const COURSES: Course[] = [
  course('Active Listening at Work', 'Communication', '👂', 10, 'How to listen with full attention, check what you understood and respond in a way that helps the conversation.', ['Habits that get in the way of listening', 'Asking open questions', 'Summarising what you heard']),
  course('AI and Data Privacy', 'Data Privacy', '🔒', 20, 'What counts as sensitive information and how to keep it out of AI tools that should not have it.', ['Recognising sensitive data', 'What to check before using an AI tool', 'Reporting a mistake'], ['Professional Services (Office)', 'Remote']),
  course('Anti-Bribery and Corruption', 'Anti-Bribery and Anti-Corruption', '⚖️', 30, 'How to recognise bribes and conflicts of interest, and what to do about gifts, hospitality and pressure from third parties.', ['What counts as a bribe', 'Gifts and hospitality limits', 'How to report a concern']),
  course('Cybersecurity Awareness', 'Cybersecurity', '🛡️', 25, 'Everyday steps that protect accounts and devices from phishing, weak passwords and other common attacks.', ['Spotting phishing messages', 'Passwords and two-step login', 'What to do after a suspicious click']),
  course('Data Privacy Basics', 'Data Privacy', '🗄️', 20, 'The principles of collecting, storing and sharing personal information responsibly.', ['What personal data is', 'Collecting only what is needed', 'Handling a data request']),
  course('Diversity and Inclusion', 'Diversity and Inclusion', '🤝', 25, 'Building a team where people with different backgrounds are heard and treated fairly.', ['Noticing unconscious bias', 'Inclusive meetings', 'Speaking up for colleagues']),
  course('Fire Safety', 'Health and Safety', '🔥', 15, 'Preventing workplace fires and leaving the building safely when the alarm sounds.', ['Common fire hazards', 'Evacuation routes and assembly points', 'When not to use an extinguisher']),
  course('Manager Essentials', 'Leadership', '🧭', 45, 'The basics for new managers: setting expectations, giving feedback and handling one-to-one meetings.', ['Setting clear goals', 'Giving useful feedback', 'Running one-to-ones']),
  course('Manual Handling', 'Health and Safety', '📦', 15, 'Lifting and moving loads without hurting your back or the people around you.', ['Assessing a load', 'Safe lifting technique', 'When to ask for help or equipment'], ['Construction', 'Manufacturing, Logistics, and Industrial']),
  course('Patient Confidentiality', 'Data Privacy', '🏥', 20, 'Keeping patient information private in conversations, records and on screens.', ['Who may see a record', 'Avoiding accidental disclosure', 'Reporting a breach'], ['Healthcare']),
  course('Preventing Workplace Harassment', 'Harassment', '🚫', 35, 'What harassment looks like, how to respond to it and how to report it safely.', ['Recognising harassment', 'Supporting a colleague', 'Reporting without retaliation']),
  course('Working Safely at Height', 'Health and Safety', '🪜', 20, 'Planning work on ladders, scaffolds and roofs so that nobody falls.', ['Choosing the right equipment', 'Checks before climbing', 'Rescue planning'], ['Construction']),
];

const ADDED_KEY = 'hrms.training.library-added';

export function loadAddedCourses(): Course[] {
  try {
    return JSON.parse(window.localStorage.getItem(ADDED_KEY) || '[]') as Course[];
  } catch {
    return [];
  }
}

export function saveAddedCourses(courses: Course[]) {
  window.localStorage.setItem(ADDED_KEY, JSON.stringify(courses));
}

/** The address if it is a web link, otherwise ''. Other kinds, such as javascript:, are refused. */
export function webUrl(text: string) {
  try {
    const url = new URL(text.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

/** The video id of a YouTube link, or '' for any other link. */
export function youtubeId(link: string) {
  if (!webUrl(link)) return '';
  const url = new URL(link);
  const host = url.hostname.replace(/^(www|m)\./, '');
  let id: string | null | undefined = '';
  if (host === 'youtu.be') id = url.pathname.split('/')[1];
  else if (host === 'youtube.com') id = url.searchParams.get('v') ?? url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
  return id && /^[\w-]{11}$/.test(id) ? id : '';
}

const DELETED_KEY = 'hrms.training.library-deleted';

/** Names of the sample courses deleted from the library. */
export function loadDeletedSamples(): string[] {
  try {
    return JSON.parse(window.localStorage.getItem(DELETED_KEY) || '[]') as string[];
  } catch {
    return [];
  }
}

export function saveDeletedSamples(names: string[]) {
  window.localStorage.setItem(DELETED_KEY, JSON.stringify(names));
}
