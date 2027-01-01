import { useChosenIcons } from './stepIcons';

export interface MenuItem {
  /** Link address for a submenu item, the label for a menu heading. */
  key: string;
  label: string;
  icons: string[];
  sub?: boolean;
}

const item = (key: string, label: string, icons: string, sub = true): MenuItem => ({ key, label, icons: icons.split(' '), sub });
const link = (path: string, label: string, icons: string) => item(`/settings/${path}`, label, icons);

/** The Setup and Settings menus. The first icon of each is the default. */
export const SETTINGS_MENU_ITEMS: MenuItem[] = [
  item('Organization', 'Organization', '🏢 🏛️ 🏬 🌐 🏗️ 🗺️', false),
  link('organization/company', 'Company Info', '🏢 🏛️ ℹ️ 🪧 📇 🏠'),
  link('organization/company-hierarchy', 'Company Hierarchy', '🌳 🪜 🔗 🧬 🗂️ 🏛️'),
  link('organization/fiscal-year', 'Fiscal Year', '📅 🗓️ 📆 ⏳ 💹 🧾'),
  link('organization/locations', 'Locations', '📍 🗺️ 🌍 🧭 🏙️ 📌'),
  link('organization/cost-centers', 'Cost Centers', '💰 💵 🏦 🧾 📊 🪙'),
  link('organization/business-units', 'Business Units', '🧩 🏬 📦 🧱 🏭 💼'),
  link('organization/divisions', 'Divisions', '🗂️ 🔀 🧱 📁 🪓 🔷'),
  link('organization/departments', 'Departments', '👥 🏢 🧑‍🤝‍🧑 🚪 🗄️ 🔶'),
  link('organization/job-families', 'Job Families', '👪 🧬 🗃️ 🎒 🌿 📚'),
  link('organization/job-profile', 'Job Profile', '💼 🪪 📄 🧑‍💼 📋 🔖'),
  link('organization/skills', 'Skills', '🎯 🛠️ 🧠 ⭐ 🏅 💡'),
  item('Access Level', 'Access Level', '🔐 🔑 🛡️ 🔒 🚪 👮', false),
  item('Company Directory', 'Company Directory', '📇 📞 📖 👥 🪪 🔎', false),
  item('Time Off', 'Time Off', '🏖️ 🌴 📅 🗓️ ⏳ ✈️', false),
  item('Holidays', 'Holidays', '🎉 📅 🗓️ 🎊 🏝️ 🌞', false),
  item('Time & Attendance', 'Time & Attendance', '⏱️ 🕒 🗓️ 🧭 📆 🪪', false),
  link('time-attendance/policies', 'Policies', '☕ 🍽️ ⏸️ 🫖 🥪 📋'),
  link('time-attendance/employees', 'Employee enrolment', '🪪 👥 🔢 🧑‍💼 📇 🆔'),
  link('time-attendance/devices', 'Devices & connections', '🖥️ 📟 🔌 🛰️ 🧷 📡'),
  link('time-attendance/connectors', 'Local connectors', '🔗 🛰️ 🧩 🔌 📡 🪝'),
  link('time-attendance/download', 'Download connector', '⬇️ 📥 💾 📦 🧰 🔽'),
  item('Training', 'Training', '🎓 📚 📖 🧑‍🏫 🏅 📝', false),
  item('Appearance', 'Appearance', '🎨 🖌️ ✨ 🌈 👁️ 🪄', false),
  link('appearance/login', 'Sign-in Page', '🔑 🚪 👋 🖥️ 🔓 🪪'),
  link('appearance', 'Button & Header Color', '🎨 🖌️ 🌈 🟦 🪣 ✨'),
  link('appearance/text-box', 'Form Field Style', '🔤 📝 ⌨️ 🔠 📋 ✍️'),
  link('appearance/font', 'Font Style', '🅰️ 🔡 🔤 ✒️ 🖋️ 📰'),
  link('appearance/actions', 'Edit & Delete Buttons', '✏️ 🗑️ 🖊️ 🔧 🖱️ ✂️'),
  link('appearance/toast', 'Toast Messages', '🔔 💬 📣 🍞 ✅ 📨'),
  link('appearance/photo', 'Employee Photo Style', '🖼️ 📷 👤 📸 🤳 🪞'),
  link('appearance/icons', 'Icons', '⭐ 🔣 🧩 😀 🏷️ ✨'),
  item('Administration', 'Administration', '🛡️ ⚙️ 👑 🧰 🔧 🏛️', false),
  link('users', 'Users & Roles', '👤 👥 🧑‍💻 🪪 🔑 🎭'),
  link('audit', 'Audit Log', '📜 🔍 🧾 📖 🕵️ 📋'),
];

/** The left menu. It has its own line drawings, so no emoji is the default. */
export const MAIN_MENU_ITEMS: MenuItem[] = [
  item('main:People', 'People', '👥 👤 🧑‍🤝‍🧑 🙋 🏃 🌟', false),
  item('main:Employees', 'Employees', '👤 🧑‍💼 🪪 👥 📇 🙂'),
  item('main:Agents', 'Agents', '🤖 🧠 ✨ ⚡ 🛰️ 🦾', false),
  item('main:All Agents', 'All Agents', '🤖 📋 🧠 🗂️ 👀 📊'),
  item('main:Add Agent', 'Add Agent', '➕ 🤖 🆕 ✨ 🛠️ 📝'),
  item('main:Administration', 'Administration', '⚙️ 🛡️ 🧰 🔧 👑 🏛️', false),
  item('main:Settings', 'Settings', '⚙️ 🔧 🛠️ 🎛️ 🔩 📐'),
];

const DEFAULTS = Object.fromEntries(SETTINGS_MENU_ITEMS.map((i) => [i.key, i.icons[0]]));

/** Returns a lookup for the Setup and Settings menus ('' for no icon). */
export function useMenuIcons() {
  const chosen = useChosenIcons();
  return (key: string): string => chosen(key) ?? DEFAULTS[key] ?? '';
}
