// Loads the starting Add Employee form catalog into the database. Safe to re-run: existing rows are left as they are.
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface Def {
  key: string;
  label: string;
  builtin: boolean;
  field_type?: string;
  options?: string[];
  required?: boolean;
  locked?: boolean;
}

/** A field the employee record already has a column for. */
const b = (key: string, label: string, more: Partial<Def> = {}): Def => ({ key, label, builtin: true, ...more });
/** A custom field; its value is kept in the employee's details. */
const c = (key: string, label: string, more: Partial<Def> = {}): Def => ({ key, label, builtin: false, ...more });

const GENDER = ['Male', 'Female', 'Other', 'Prefer not to say'];
const MARITAL = ['Single', 'Married', 'Divorced', 'Widowed'];
const EMPTY = [
  'Time Off', 'Emergency', 'Training', 'Certifications', 'Notes', 'Assets', 'Benefits',
  'Expense Tracking', 'Time in Lieu', 'Job Requisition Form', 'PIP',
];

const CATALOG: { name: string; subcategories: { name: string; fields: Def[] }[] }[] = [
  {
    name: 'Personal',
    subcategories: [
      {
        name: 'Personal',
        fields: [
          b('employee_id', 'Employee #'),
          b('first_name', 'First Name', { required: true, locked: true }),
          b('middle_name', 'Middle Name'),
          b('last_name', 'Last Name', { required: true, locked: true }),
          b('preferred_name', 'Preferred Name'),
          b('birth_date', 'Birth Date', { field_type: 'date' }),
          b('gender', 'Gender', { field_type: 'select', options: GENDER }),
          b('marital_status', 'Marital Status', { field_type: 'select', options: MARITAL }),
          c('personal_status', 'Status'),
          c('nin', 'NIN'),
          c('shirt_size', 'Shirt size *Custom Field*', { field_type: 'select', options: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] }),
          c('bank_details_copy', 'Bank Details Copy', { field_type: 'file' }),
        ],
      },
      {
        name: 'Address',
        fields: [
          b('street1', 'Street 1'),
          b('street2', 'Street 2'),
          b('city', 'City'),
          b('province', 'Province'),
          b('postal_code', 'Postal Code'),
          b('country', 'Country'),
        ],
      },
      {
        name: 'Contact',
        fields: [
          b('work_phone', 'Work Phone'),
          b('work_phone_ext', 'Ext'),
          b('mobile_phone', 'Mobile Phone'),
          b('home_phone', 'Home Phone'),
          b('work_email', 'Work Email', { field_type: 'email', locked: true }),
          b('home_email', 'Home Email', { field_type: 'email' }),
        ],
      },
      {
        name: 'Social Links',
        fields: [c('linkedin_url', 'LinkedIn URL'), c('twitter_feed', 'Twitter Feed')],
      },
    ],
  },
  {
    name: 'Job',
    subcategories: [
      {
        name: 'Job',
        fields: [
          b('hire_date', 'Hire Date', { field_type: 'date', required: true, locked: true }),
          b('employment_status', 'Employment Status', { field_type: 'select', options: ['ACTIVE', 'ON_LEAVE', 'INACTIVE'] }),
          b('job_title', 'Job Title', { required: true, locked: true }),
          b('reports_to_id', 'Reports To', { field_type: 'select' }),
          b('company_id', 'Company', { field_type: 'select', required: true, locked: true }),
          b('department_id', 'Department', { field_type: 'select', required: true, locked: true }),
          b('division_id', 'Division', { field_type: 'select' }),
          b('location', 'Location', { field_type: 'select' }),
        ],
      },
      {
        name: 'Compensation',
        fields: [
          b('pay_schedule', 'Pay Schedule', { field_type: 'select', options: ['Monthly', 'Bi-weekly', 'Weekly'] }),
          b('pay_type', 'Pay Type', { field_type: 'select', options: ['Salary', 'Hourly'] }),
          b('pay_rate', 'Pay Rate (NPR)', { field_type: 'number' }),
          b('pay_period', 'Per', { field_type: 'select', options: ['Month', 'Hour', 'Day'] }),
        ],
      },
    ],
  },
  ...EMPTY.map((name) => ({ name, subcategories: [] as { name: string; fields: Def[] }[] })),
];

async function main() {
  for (const [ci, cat] of CATALOG.entries()) {
    const category = await prisma.addEmployeeFormCategory.upsert({
      where: { name: cat.name },
      update: {},
      create: { name: cat.name, sort_order: ci },
    });
    for (const [si, sub] of cat.subcategories.entries()) {
      const subcategory = await prisma.addEmployeeFormSubcategory.upsert({
        where: { category_id_name: { category_id: category.id, name: sub.name } },
        update: {},
        create: { category_id: category.id, name: sub.name, sort_order: si },
      });
      for (const [fi, f] of sub.fields.entries()) {
        await prisma.addEmployeeFormField.upsert({
          where: { key: f.key },
          update: {},
          create: {
            subcategory_id: subcategory.id,
            key: f.key,
            label: f.label,
            field_type: f.field_type ?? 'text',
            options: f.options ? JSON.stringify(f.options) : null,
            required: !!f.required,
            locked: !!f.locked,
            builtin: f.builtin,
            // Built-in fields start on the form, as before; custom fields start off it.
            on_form: f.builtin || !!f.locked,
            sort_order: fi,
          },
        });
      }
    }
  }
  console.log('Add Employee form catalog loaded.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
