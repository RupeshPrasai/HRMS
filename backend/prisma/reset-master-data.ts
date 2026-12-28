/**
 * Empties the organisation data and loads default master data:
 * company info, fiscal years, locations, business units, divisions,
 * departments, job families, job profiles and skills.
 *
 * Login accounts, roles, permissions and the audit log are kept.
 * Run with reset-master-data.bat from the project root.
 */
import { Prisma, PrismaClient } from '@prisma/client';
import { mkdirSync } from 'fs';
import { dirname, join } from 'path';

const prisma = new PrismaClient();
type Tx = Prisma.TransactionClient;

const date = (d: string) => new Date(`${d}T00:00:00.000Z`);

async function backup() {
  const files = await prisma.$queryRawUnsafe<{ name: string; file: string }[]>('PRAGMA database_list');
  const file = files.find((f) => f.name === 'main')!.file;
  const folder = join(dirname(file), 'backups');
  mkdirSync(folder, { recursive: true });
  const target = join(folder, `before-reset-${new Date().toISOString().replace(/[:.]/g, '-')}.db`);
  await prisma.$executeRawUnsafe(`VACUUM INTO '${target.replace(/'/g, "''")}'`);
  console.log(`Backup saved: ${target}`);
}

/** Children first. Employees, positions, etc. cannot exist without departments and companies. */
async function clear(tx: Tx) {
  await tx.employeeAssignment.deleteMany();
  await tx.organizationTreeNode.deleteMany();
  await tx.organizationTreeVersion.deleteMany();
  await tx.organizationTree.deleteMany();
  await tx.position.deleteMany();
  await tx.job.deleteMany();
  await tx.grade.deleteMany();
  await tx.jobProfileSkill.deleteMany();
  await tx.jobProfile.deleteMany();
  await tx.skill.deleteMany();
  await tx.jobFamily.deleteMany();
  await tx.user.updateMany({ data: { employee_id: null } });
  await tx.employee.deleteMany();
  await tx.department.deleteMany();
  await tx.division.deleteMany();
  await tx.businessUnit.deleteMany();
  await tx.branch.deleteMany();
  await tx.location.deleteMany();
  await tx.costCenter.deleteMany();
  await tx.fiscalYearMonth.deleteMany();
  await tx.fiscalYear.deleteMany();
  await tx.company.deleteMany();
  await tx.organization.deleteMany();
}

// ------------------------------------------------------------ company info

async function seedCompanies(tx: Tx) {
  const address = { city: 'Kathmandu', state: 'Bagmati', country: 'Nepal', postal_code: '44600' };

  const organization = await tx.organization.create({
    data: {
      ...address,
      name: 'Himalaya Digital Group',
      abbreviation: 'HDG',
      description: 'Technology group providing software, cloud and business services.',
      email: 'info@himalayadigital.example',
      phone: '+977-1-5550100',
      website: 'https://himalayadigital.example',
      address: 'Durbar Marg, Kathmandu',
      ownership: 'Private',
      org_size: '100-500',
      industry_type: 'Information Technology',
      established_on: date('2015-04-14'),
    },
  });

  const common = {
    ...address,
    organization_id: organization.id,
    industry: 'Information Technology',
    ownership: 'Private',
    currency: 'NPR',
    timezone: 'Asia/Kathmandu',
    fiscal_year_start: '07-17',
  };

  const parent = await tx.company.create({
    data: {
      ...common,
      name: 'Himalaya Digital Group Pvt. Ltd.',
      legal_name: 'Himalaya Digital Group Private Limited',
      abbreviation: 'HDG',
      code: 'HDG',
      description: 'Holding company with the shared corporate functions.',
      address: 'Durbar Marg, Kathmandu',
      email: 'corporate@himalayadigital.example',
      phone: '+977-1-5550100',
      website: 'https://himalayadigital.example',
      org_size: '100-500',
      established_on: date('2015-04-14'),
    },
  });

  const software = await tx.company.create({
    data: {
      ...common,
      parent_company_id: parent.id,
      name: 'Himalaya Software Solutions Pvt. Ltd.',
      legal_name: 'Himalaya Software Solutions Private Limited',
      abbreviation: 'HSS',
      code: 'HSS',
      description: 'Software product development and client services.',
      address: 'Jhamsikhel, Lalitpur',
      city: 'Lalitpur',
      postal_code: '44700',
      email: 'hello@himalayasoftware.example',
      phone: '+977-1-5550200',
      website: 'https://himalayasoftware.example',
      org_size: '50-100',
      established_on: date('2018-07-17'),
    },
  });

  return { organization, parent, software };
}

// ------------------------------------------------------------ fiscal years

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

async function seedFiscalYears(tx: Tx, organizationId: string) {
  // The year that contains today, and the one after it. Years start on 17 July.
  const today = new Date();
  const first = today >= new Date(Date.UTC(today.getUTCFullYear(), 6, 17))
    ? today.getUTCFullYear()
    : today.getUTCFullYear() - 1;

  for (const year of [first, first + 1]) {
    const months = Array.from({ length: 12 }, (_, i) => {
      const start = new Date(Date.UTC(year, 6 + i, 17));
      return {
        month_no: i + 1,
        display_name: MONTHS[start.getUTCMonth()],
        start_date: start,
        end_date: new Date(Date.UTC(year, 7 + i, 16)),
      };
    });
    const start = months[0].start_date;
    const end = months[11].end_date;
    await tx.fiscalYear.create({
      data: {
        organization_id: organizationId,
        name: `FY ${year}/${String(year + 1).slice(2)}`,
        start_date: start,
        end_date: end,
        applicable_from: start,
        applicable_to: end,
        category: 'Global',
        months: { create: months },
      },
    });
  }
}

// ------------------------------------------------------------ locations

async function seedLocations(tx: Tx, parentId: string, softwareId: string) {
  const common = {
    country: 'Nepal',
    time_zone: 'Asia/Kathmandu',
    working_days: 'SUN,MON,TUE,WED,THU,FRI',
    weekly_hours: 48,
  };
  const make = (data: Omit<Prisma.LocationUncheckedCreateInput, keyof typeof common>) =>
    tx.location.create({ data: { ...common, ...data } });

  return {
    head: await make({
      company_id: parentId, code: 'KTM-HO', name: 'Kathmandu Head Office', location_type: 'HEAD_OFFICE',
      state: 'Bagmati', district: 'Kathmandu', city: 'Kathmandu', street_address: 'Durbar Marg',
      postal_code: '44600', phone: '+977-1-5550100', email: 'kathmandu@himalayadigital.example',
    }),
    development: await make({
      company_id: softwareId, code: 'LTP-DC', name: 'Lalitpur Development Center', location_type: 'BRANCH',
      state: 'Bagmati', district: 'Lalitpur', city: 'Lalitpur', street_address: 'Jhamsikhel',
      postal_code: '44700', phone: '+977-1-5550200', email: 'lalitpur@himalayadigital.example',
    }),
    pokhara: await make({
      company_id: softwareId, code: 'PKR-BR', name: 'Pokhara Branch Office', location_type: 'BRANCH',
      state: 'Gandaki', district: 'Kaski', city: 'Pokhara', street_address: 'Lakeside',
      postal_code: '33700', phone: '+977-61-555300', email: 'pokhara@himalayadigital.example',
    }),
  };
}

// ------------------------------------------------------------ business units, divisions, departments

async function seedStructure(
  tx: Tx,
  organizationId: string,
  parentId: string,
  softwareId: string,
  headOfficeId: string,
  developmentId: string,
) {
  const unit = (company_id: string, code: string, name: string, description: string) =>
    tx.businessUnit.create({
      data: { organization_id: organizationId, scope_type: 'COMPANY', company_id, code, name, description },
    });

  const corporate = await unit(parentId, 'BU-CORP', 'Corporate Services', 'People, finance and administration for the group.');
  const products = await unit(softwareId, 'BU-PROD', 'Software Products', 'Design and development of software products.');
  const services = await unit(softwareId, 'BU-SERV', 'Client Services', 'Implementation, support and sales for clients.');

  const divisions: [string, { id: string }, string, string, string, [string, string, string][]][] = [
    [parentId, corporate, 'DIV-PPL', 'People & Administration', 'Functional', [
      ['HR', 'Human Resources', 'Administrative'],
      ['ADMIN', 'General Administration', 'Administrative'],
    ]],
    [parentId, corporate, 'DIV-FIN', 'Finance & Legal', 'Functional', [
      ['FIN', 'Finance & Accounts', 'Support'],
      ['LEGAL', 'Legal & Compliance', 'Support'],
    ]],
    [softwareId, products, 'DIV-ENG', 'Engineering', 'Product', [
      ['DEV', 'Software Development', 'Technical'],
      ['QA', 'Quality Assurance', 'Technical'],
      ['INFRA', 'Cloud & Infrastructure', 'Technical'],
    ]],
    [softwareId, products, 'DIV-DES', 'Product & Design', 'Product', [
      ['PM', 'Product Management', 'Operational'],
      ['UXD', 'User Experience Design', 'Technical'],
    ]],
    [softwareId, services, 'DIV-CUS', 'Sales & Customer Success', 'Customer', [
      ['SALES', 'Sales & Marketing', 'Sales & Marketing'],
      ['SUPPORT', 'Customer Support', 'Support'],
    ]],
  ];

  for (const [company_id, businessUnit, code, name, division_type, departments] of divisions) {
    const location = company_id === parentId ? headOfficeId : developmentId;
    const division = await tx.division.create({
      data: {
        company_id,
        business_unit_id: businessUnit.id,
        code,
        name,
        division_type,
        description: `${name} division`,
        default_location_id: location,
      },
    });
    for (const [departmentCode, departmentName, department_type] of departments) {
      await tx.department.create({
        data: {
          company_id,
          division_id: division.id,
          code: departmentCode,
          name: departmentName,
          department_type,
          description: `${departmentName} department`,
          default_location_id: location,
        },
      });
    }
  }
}

// ------------------------------------------------------------ job families

async function seedJobFamilies(tx: Tx, companyId: string) {
  const families: [string, string, string, string][] = [
    ['JF-ENG', 'Software Engineering', 'Professional', 'Building and maintaining software.'],
    ['JF-QA', 'Quality Engineering', 'Professional', 'Testing and quality of software.'],
    ['JF-PRD', 'Product & Design', 'Professional', 'Product direction and user experience.'],
    ['JF-HR', 'Human Resources', 'Support', 'Hiring, development and employee relations.'],
    ['JF-FIN', 'Finance & Accounting', 'Support', 'Accounting, budgeting and compliance.'],
    ['JF-SAL', 'Sales & Customer Success', 'Professional', 'Winning and supporting customers.'],
    ['JF-MGT', 'Management & Leadership', 'Management', 'Leading teams and functions.'],
  ];
  for (const [code, name, job_family_type, description] of families) {
    await tx.jobFamily.create({ data: { company_id: companyId, code, name, job_family_type, description } });
  }
}

// ------------------------------------------------------------ skills

const LEVELS = JSON.stringify(
  ['Awareness', 'Basic', 'Working', 'Advanced', 'Expert'].map((name, i) => ({ level: i + 1, name, description: '' })),
);

async function seedSkills(tx: Tx, organizationId: string, companyId: string) {
  const skills: [string, string, string, string, string][] = [
    ['SK-JS', 'JavaScript & TypeScript', 'Technical', 'Programming', 'Writing reliable JavaScript and TypeScript applications.'],
    ['SK-REACT', 'React', 'Technical', 'Programming', 'Building web interfaces with React.'],
    ['SK-SQL', 'SQL & Database Design', 'Technical', 'Data & Analytics', 'Modelling data and writing efficient queries.'],
    ['SK-CLOUD', 'Cloud Infrastructure', 'Technical', 'Infrastructure', 'Deploying and operating services in the cloud.'],
    ['SK-TEST', 'Software Testing', 'Technical', 'Technical Skills', 'Planning and automating tests.'],
    ['SK-UX', 'UI/UX Design', 'Technical', 'Design', 'Researching users and designing interfaces.'],
    ['SK-COMM', 'Communication', 'Behavioral', 'Communication', 'Sharing information clearly in speech and writing.'],
    ['SK-TEAM', 'Teamwork', 'Behavioral', 'Teamwork', 'Working well with others towards a shared goal.'],
    ['SK-PROB', 'Problem Solving', 'Behavioral', 'Problem Solving', 'Finding the cause of problems and fixing them.'],
    ['SK-LEAD', 'People Management', 'Leadership', 'People Management', 'Coaching, delegating and developing a team.'],
    ['SK-REC', 'Recruitment', 'Functional', 'Human Resources', 'Sourcing, interviewing and selecting candidates.'],
    ['SK-ACC', 'Financial Accounting', 'Functional', 'Finance', 'Bookkeeping, reporting and tax compliance.'],
  ];
  const ids: Record<string, string> = {};
  for (const [code, name, skill_type, category, description] of skills) {
    const skill = await tx.skill.create({
      data: {
        organization_id: organizationId,
        company_id: companyId,
        code,
        name,
        skill_type,
        category,
        description,
        proficiency_scale: 5,
        proficiency_levels: LEVELS,
      },
    });
    ids[code] = skill.id;
  }
  return ids;
}

// ------------------------------------------------------------ job profiles

async function seedJobProfiles(tx: Tx, organizationId: string, skillIds: Record<string, string>) {
  // code, title, family, level, category, track, min years, max years, summary, skills with required level
  const profiles: [string, string, string, string, string, string, number, number, string, [string, number][]][] = [
    ['JP-SWE', 'Software Engineer', 'Software Engineering', 'Mid', 'Technical', 'Individual Contributor', 2, 5,
      'Designs, builds and maintains application features.', [['SK-JS', 3], ['SK-SQL', 3], ['SK-PROB', 3]]],
    ['JP-SSWE', 'Senior Software Engineer', 'Software Engineering', 'Senior', 'Technical', 'Technical Specialist', 5, 9,
      'Leads technical design and mentors engineers.', [['SK-JS', 4], ['SK-REACT', 4], ['SK-CLOUD', 3]]],
    ['JP-QAE', 'QA Engineer', 'Quality Engineering', 'Mid', 'Technical', 'Individual Contributor', 2, 5,
      'Verifies that releases meet quality expectations.', [['SK-TEST', 4], ['SK-PROB', 3]]],
    ['JP-UXD', 'UI/UX Designer', 'Product & Design', 'Mid', 'Professional', 'Individual Contributor', 2, 6,
      'Designs clear and usable product experiences.', [['SK-UX', 4], ['SK-COMM', 3]]],
    ['JP-HRO', 'HR Officer', 'Human Resources', 'Junior', 'Administrative', 'Individual Contributor', 1, 3,
      'Supports recruitment, onboarding and employee records.', [['SK-REC', 3], ['SK-COMM', 4]]],
    ['JP-ACC', 'Accountant', 'Finance & Accounting', 'Mid', 'Professional', 'Individual Contributor', 2, 6,
      'Maintains accounts and prepares financial reports.', [['SK-ACC', 4], ['SK-PROB', 3]]],
    ['JP-SE', 'Sales Executive', 'Sales & Customer Success', 'Junior', 'Operational', 'Individual Contributor', 1, 4,
      'Finds prospects and turns them into customers.', [['SK-COMM', 4], ['SK-TEAM', 3]]],
    ['JP-EM', 'Engineering Manager', 'Management & Leadership', 'Manager', 'Managerial', 'Management', 7, 12,
      'Leads an engineering team and its delivery.', [['SK-LEAD', 4], ['SK-COMM', 4], ['SK-CLOUD', 3]]],
  ];
  for (const [code, title, job_family, job_level, job_category, career_track, min, max, summary, skills] of profiles) {
    await tx.jobProfile.create({
      data: {
        organization_id: organizationId,
        code,
        title,
        job_family,
        job_level,
        job_category,
        career_track,
        summary,
        min_experience: min,
        max_experience: max,
        min_education: "Bachelor's Degree",
        has_direct_reports: career_track === 'Management',
        skills: { create: skills.map(([skill, level]) => ({ skill_id: skillIds[skill], required_level: level })) },
      },
    });
  }
}

// ------------------------------------------------------------ run

async function main() {
  await backup();

  // One transaction: if anything fails, the database is left as it was.
  await prisma.$transaction(
    async (tx) => {
      await clear(tx);
      const { organization, parent, software } = await seedCompanies(tx);
      await seedFiscalYears(tx, organization.id);
      const locations = await seedLocations(tx, parent.id, software.id);
      await seedStructure(tx, organization.id, parent.id, software.id, locations.head.id, locations.development.id);
      await seedJobFamilies(tx, parent.id);
      const skillIds = await seedSkills(tx, organization.id, parent.id);
      await seedJobProfiles(tx, organization.id, skillIds);
    },
    { timeout: 60_000 },
  );

  console.table({
    Organizations: await prisma.organization.count(),
    Companies: await prisma.company.count(),
    'Fiscal years': await prisma.fiscalYear.count(),
    Locations: await prisma.location.count(),
    'Business units': await prisma.businessUnit.count(),
    Divisions: await prisma.division.count(),
    Departments: await prisma.department.count(),
    'Job families': await prisma.jobFamily.count(),
    'Job profiles': await prisma.jobProfile.count(),
    Skills: await prisma.skill.count(),
  });
}

main()
  .catch((error) => {
    console.error('Reset failed, no data was changed:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
