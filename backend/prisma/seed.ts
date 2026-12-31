import { PrismaClient } from '@prisma/client';
import { BootstrapService } from '../src/common/auth/bootstrap.service';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  try {
    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await prisma.employeeAssignment.deleteMany();
    await prisma.organizationTreeNode.deleteMany();
    await prisma.organizationTreeVersion.deleteMany();
    await prisma.organizationTree.deleteMany();
    await prisma.position.deleteMany();
    await prisma.grade.deleteMany();
    await prisma.job.deleteMany();
    await prisma.jobFamily.deleteMany();
    await prisma.user.deleteMany();
    await prisma.employee.deleteMany();
    await prisma.department.deleteMany();
    await prisma.location.deleteMany();
    await prisma.costCenter.deleteMany();
    await prisma.division.deleteMany();
    await prisma.businessUnit.deleteMany();
    await prisma.branch.deleteMany();
    await prisma.company.deleteMany();
    await prisma.organization.deleteMany();

    // Create Demo Organization
    console.log('📊 Creating demo organization...');
    const organization = await prisma.organization.create({
      data: {
        name: 'Demo Corporation',
        abbreviation: 'DEMO',
        email: 'info@democorp.com',
        phone: '+1-555-0100',
        address: '123 Business Avenue',
        city: 'New York',
        state: 'NY',
        country: 'USA',
        postal_code: '10001',
        website: 'https://democorp.com',
        ownership: 'Private',
        org_size: '100-500',
        industry_type: 'Technology',
      },
    });
    console.log('✅ Organization created:', organization.name);

    // Create Demo Company
    console.log('🏢 Creating demo company...');
    const company = await prisma.company.create({
      data: {
        organization_id: organization.id,
        name: 'Demo Tech Solutions',
        code: 'DTS',
        description: 'Technology Solutions Division',
        registration_number: 'REG-2024-001',
        tax_id: 'TAX-123456',
        industry: 'Technology',
        business_type: 'Private',
        address: '456 Tech Street',
        city: 'San Francisco',
        state: 'CA',
        country: 'USA',
        postal_code: '94102',
        email: 'company@democorp.com',
        phone: '+1-555-0200',
        website: 'https://tech.democorp.com',
        currency: 'USD',
        timezone: 'America/Los_Angeles',
      },
    });
    console.log('✅ Company created:', company.name);

    // Create Demo Location
    console.log('📍 Creating demo location...');
    const location = await prisma.location.create({
      data: {
        company_id: company.id,
        code: 'SF-HO',
        name: 'San Francisco Head Office',
        location_type: 'HEAD_OFFICE',
        country: 'USA',
        state: 'CA',
        city: 'San Francisco',
        street_address: '789 Innovation Drive',
        postal_code: '94105',
        email: 'sf@democorp.com',
        phone: '+1-555-0300',
        time_zone: 'America/Los_Angeles',
      },
    });
    console.log('✅ Location created:', location.name);

    // Create Business Unit
    console.log('🏢 Creating business unit...');
    const businessUnit = await prisma.businessUnit.create({
      data: {
        organization_id: organization.id,
        scope_type: 'COMPANY',
        company_id: company.id,
        name: 'Technology Services',
        code: 'BU-TECH',
        description: 'Technology Services Business Unit',
      },
    });
    console.log('✅ Business Unit created:', businessUnit.name);

    // Create Divisions
    console.log('📊 Creating divisions...');
    const techDivision = await prisma.division.create({
      data: {
        company_id: company.id,
        business_unit_id: businessUnit.id,
        name: 'Technology Division',
        code: 'DIV-TECH',
        description: 'Technology and Engineering Division',
      },
    });

    const operationsDivision = await prisma.division.create({
      data: {
        company_id: company.id,
        business_unit_id: businessUnit.id,
        name: 'Operations Division',
        code: 'DIV-OPS',
        description: 'Operations and Support Division',
      },
    });
    console.log('✅ Divisions created');

    // Create Demo Branch
    console.log('🏭 Creating demo branch...');
    const branch = await prisma.branch.create({
      data: {
        company_id: company.id,
        location_id: location.id,
        name: 'San Francisco Office',
        code: 'SF-01',
        address: '789 Innovation Drive',
        city: 'San Francisco',
        state: 'CA',
        country: 'USA',
        postal_code: '94105',
        email: 'sf@democorp.com',
        phone: '+1-555-0300',
      },
    });
    console.log('✅ Branch created:', branch.name);

    // Create Cost Center
    console.log('💰 Creating cost center...');
    const costCenter = await prisma.costCenter.create({
      data: {
        company_id: company.id,
        code: 'CC-ENG',
        name: 'Engineering Cost Center',
        description: 'Main engineering cost center',
      },
    });
    console.log('✅ Cost Center created:', costCenter.name);

    // Create Demo Departments
    console.log('🏗️  Creating demo departments...');
    const deptEngineering = await prisma.department.create({
      data: {
        company_id: company.id,
        division_id: techDivision.id,
        branch_id: branch.id,
        name: 'Engineering',
        code: 'ENG',
        description: 'Engineering and Development',
        cost_center_id: costCenter.id,
        default_location_id: location.id,
      },
    });

    const deptHR = await prisma.department.create({
      data: {
        company_id: company.id,
        division_id: operationsDivision.id,
        branch_id: branch.id,
        name: 'Human Resources',
        code: 'HR',
        description: 'Human Resources Department',
        default_location_id: location.id,
      },
    });

    const deptSales = await prisma.department.create({
      data: {
        company_id: company.id,
        division_id: techDivision.id,
        branch_id: branch.id,
        name: 'Sales',
        code: 'SALES',
        description: 'Sales and Business Development',
        default_location_id: location.id,
      },
    });

    console.log('✅ Departments created');

    // Create Job Family
    console.log('💼 Creating job family...');
    const jobFamily = await prisma.jobFamily.create({
      data: {
        company_id: company.id,
        code: 'JF-ENG',
        name: 'Engineering',
        description: 'Software Engineering positions',
      },
    });
    console.log('✅ Job Family created:', jobFamily.name);

    // Create Jobs
    console.log('📋 Creating jobs...');
    const jobSWE = await prisma.job.create({
      data: {
        job_family_id: jobFamily.id,
        company_id: company.id,
        code: 'JOB-SWE',
        title: 'Software Engineer',
        job_level: 'INTERMEDIATE',
        management_level: 'INDIVIDUAL_CONTRIBUTOR',
        min_salary: 60000,
        max_salary: 100000,
      },
    });

    const jobSeniorSWE = await prisma.job.create({
      data: {
        job_family_id: jobFamily.id,
        company_id: company.id,
        code: 'JOB-SENIOR-SWE',
        title: 'Senior Software Engineer',
        job_level: 'SENIOR',
        management_level: 'MANAGER',
        min_salary: 100000,
        max_salary: 160000,
      },
    });
    console.log('✅ Jobs created');

    // Create Grades
    console.log('💎 Creating grades...');
    const gradeJunior = await prisma.grade.create({
      data: {
        company_id: company.id,
        code: 'G1',
        name: 'Junior',
        level: 1,
        min_salary: 25000,
        max_salary: 40000,
        currency: 'USD',
      },
    });

    const gradeSenior = await prisma.grade.create({
      data: {
        company_id: company.id,
        code: 'G3',
        name: 'Senior',
        level: 3,
        min_salary: 65000,
        max_salary: 100000,
        currency: 'USD',
      },
    });

    const gradeManager = await prisma.grade.create({
      data: {
        company_id: company.id,
        code: 'G4',
        name: 'Manager',
        level: 4,
        min_salary: 100000,
        max_salary: 160000,
        currency: 'USD',
      },
    });
    console.log('✅ Grades created');

    // Create Positions
    console.log('📍 Creating positions...');
    const posSWE001 = await prisma.position.create({
      data: {
        company_id: company.id,
        department_id: deptEngineering.id,
        location_id: location.id,
        job_id: jobSWE.id,
        grade_id: gradeSenior.id,
        code: 'POS-SWE-001',
        name: 'Senior Software Engineer - San Francisco',
        position_type: 'PERMANENT',
        headcount: 1,
        hiring_status: 'OPEN',
        min_salary: 90000,
        max_salary: 120000,
      },
    });

    const posManager001 = await prisma.position.create({
      data: {
        company_id: company.id,
        department_id: deptEngineering.id,
        location_id: location.id,
        job_id: jobSeniorSWE.id,
        grade_id: gradeManager.id,
        code: 'POS-ENG-MGR-001',
        name: 'Engineering Manager',
        position_type: 'PERMANENT',
        headcount: 1,
        hiring_status: 'FILLED',
        min_salary: 120000,
        max_salary: 160000,
      },
    });
    console.log('✅ Positions created');

    // Create Demo Employees
    console.log('👥 Creating demo employees...');

    // CEO
    const ceo = await prisma.employee.create({
      data: {
        company_id: company.id,
        branch_id: branch.id,
        department_id: deptHR.id,
        first_name: 'John',
        last_name: 'Smith',
        email: 'john.smith@democorp.com',
        personal_email: 'john.smith@email.com',
        phone: '+1-555-0101',
        mobile: '+1-555-0102',
        date_of_birth: new Date('1980-01-15'),
        gender: 'Male',
        nationality: 'American',
        id_number: 'SSN-123456',
        id_type: 'SSN',
        current_address: '123 Main Street',
        current_city: 'San Francisco',
        current_state: 'CA',
        current_country: 'USA',
        current_postal: '94102',
        employee_id: 'DTS202400001',
        employment_type: 'FULL_TIME',
        job_title: 'Chief Executive Officer',
        job_level: 'EXECUTIVE',
        joined_date: new Date('2020-01-01'),
        employment_status: 'ACTIVE',
        work_location: 'San Francisco',
        office_email: 'john.smith@democorp.com',
      },
    });

    // HR Manager
    const hrManager = await prisma.employee.create({
      data: {
        company_id: company.id,
        branch_id: branch.id,
        department_id: deptHR.id,
        first_name: 'Sarah',
        last_name: 'Johnson',
        email: 'sarah.johnson@democorp.com',
        personal_email: 'sarah.johnson@email.com',
        phone: '+1-555-0201',
        mobile: '+1-555-0202',
        date_of_birth: new Date('1985-03-20'),
        gender: 'Female',
        nationality: 'American',
        id_number: 'SSN-234567',
        id_type: 'SSN',
        current_address: '456 Oak Avenue',
        current_city: 'San Francisco',
        current_state: 'CA',
        current_country: 'USA',
        current_postal: '94103',
        employee_id: 'DTS202400002',
        employment_type: 'FULL_TIME',
        job_title: 'HR Manager',
        job_level: 'SENIOR',
        reporting_to_id: ceo.id,
        joined_date: new Date('2021-03-15'),
        employment_status: 'ACTIVE',
        work_location: 'San Francisco',
        office_email: 'sarah.johnson@democorp.com',
      },
    });

    // Engineering Manager
    const engManager = await prisma.employee.create({
      data: {
        company_id: company.id,
        branch_id: branch.id,
        department_id: deptEngineering.id,
        first_name: 'Michael',
        last_name: 'Chen',
        email: 'michael.chen@democorp.com',
        personal_email: 'michael.chen@email.com',
        phone: '+1-555-0301',
        mobile: '+1-555-0302',
        date_of_birth: new Date('1988-05-10'),
        gender: 'Male',
        nationality: 'American',
        id_number: 'SSN-345678',
        id_type: 'SSN',
        current_address: '789 Pine Road',
        current_city: 'San Francisco',
        current_state: 'CA',
        current_country: 'USA',
        current_postal: '94104',
        employee_id: 'DTS202400003',
        employment_type: 'FULL_TIME',
        job_title: 'Engineering Manager',
        job_level: 'SENIOR',
        reporting_to_id: ceo.id,
        joined_date: new Date('2021-06-01'),
        employment_status: 'ACTIVE',
        work_location: 'San Francisco',
        office_email: 'michael.chen@democorp.com',
      },
    });

    // Senior Engineer
    await prisma.employee.create({
      data: {
        company_id: company.id,
        branch_id: branch.id,
        department_id: deptEngineering.id,
        first_name: 'Emily',
        last_name: 'Davis',
        email: 'emily.davis@democorp.com',
        personal_email: 'emily.davis@email.com',
        phone: '+1-555-0401',
        mobile: '+1-555-0402',
        date_of_birth: new Date('1990-07-25'),
        gender: 'Female',
        nationality: 'American',
        id_number: 'SSN-456789',
        id_type: 'SSN',
        current_address: '321 Elm Street',
        current_city: 'San Francisco',
        current_state: 'CA',
        current_country: 'USA',
        current_postal: '94105',
        employee_id: 'DTS202400004',
        employment_type: 'FULL_TIME',
        job_title: 'Senior Engineer',
        job_level: 'SENIOR',
        reporting_to_id: engManager.id,
        joined_date: new Date('2022-02-01'),
        employment_status: 'ACTIVE',
        work_location: 'San Francisco',
        office_email: 'emily.davis@democorp.com',
      },
    });

    // Sales Manager
    const salesManager = await prisma.employee.create({
      data: {
        company_id: company.id,
        branch_id: branch.id,
        department_id: deptSales.id,
        first_name: 'Robert',
        last_name: 'Wilson',
        email: 'robert.wilson@democorp.com',
        personal_email: 'robert.wilson@email.com',
        phone: '+1-555-0501',
        mobile: '+1-555-0502',
        date_of_birth: new Date('1987-09-12'),
        gender: 'Male',
        nationality: 'American',
        id_number: 'SSN-567890',
        id_type: 'SSN',
        current_address: '654 Maple Lane',
        current_city: 'San Francisco',
        current_state: 'CA',
        current_country: 'USA',
        current_postal: '94106',
        employee_id: 'DTS202400005',
        employment_type: 'FULL_TIME',
        job_title: 'Sales Manager',
        job_level: 'SENIOR',
        reporting_to_id: ceo.id,
        joined_date: new Date('2021-09-15'),
        employment_status: 'ACTIVE',
        work_location: 'San Francisco',
        office_email: 'robert.wilson@democorp.com',
      },
    });

    console.log('✅ Employees created');

    // Create Employee Assignments
    console.log('📌 Creating employee assignments...');
    await prisma.employeeAssignment.create({
      data: {
        employee_id: engManager.id,
        position_id: posManager001.id,
        assignment_type: 'CURRENT',
        effective_start: new Date('2021-06-01'),
      },
    });
    console.log('✅ Employee Assignments created');

    // Create Demo User for Login
    console.log('🔐 Creating demo user account...');
    const demoUser = await prisma.user.create({
      data: {
        username: 'admin',
        email: 'admin@democorp.com',
        password_hash: await hash('password123', 12),
        first_name: 'Admin',
        last_name: 'User',
        is_active: true,
        email_verified: true,
      },
    });
    console.log('✅ Demo user created');
    // Roles and permissions; this makes the demo user the administrator.
    await new BootstrapService(prisma as any).onApplicationBootstrap();
    console.log('   Username: admin');
    console.log('   Password: password123');

    console.log('\n✨ Database seeding completed successfully!');
    console.log('\n📊 Created:');
    console.log('   • 1 Organization');
    console.log('   • 1 Company');
    console.log('   • 1 Business Unit');
    console.log('   • 2 Divisions');
    console.log('   • 1 Location');
    console.log('   • 1 Branch');
    console.log('   • 1 Cost Center');
    console.log('   • 3 Departments');
    console.log('   • 1 Job Family');
    console.log('   • 2 Jobs');
    console.log('   • 3 Grades');
    console.log('   • 2 Positions');
    console.log('   • 6 Employees');
    console.log('   • 1 Demo User (admin/password123)');
    console.log('\n🚀 You can now login with:');
    console.log('   Username: admin');
    console.log('   Password: password123');
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((e) => {
    console.error('Fatal error:', e);
    process.exit(1);
  });
