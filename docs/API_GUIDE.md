# HRMS API Documentation

Complete guide to all available API endpoints in the HRMS system.

## 🔐 Authentication

All API requests (except `/auth/register` and `/auth/login`) require a JWT token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

## 📡 Base URL

- **Development**: `http://localhost:3001`
- **Production**: `{YOUR_DOMAIN}/api`

---

## 🔑 Authentication Endpoints

### Register New User
```
POST /auth/register
Content-Type: application/json

{
  "username": "john.doe",
  "email": "john@example.com",
  "password": "SecurePass123",
  "first_name": "John",
  "last_name": "Doe"
}
```

**Response** (201):
```json
{
  "message": "User registered successfully",
  "user": {
    "id": "uuid",
    "username": "john.doe",
    "email": "john@example.com",
    "first_name": "John",
    "last_name": "Doe"
  },
  "accessToken": "eyJhbGc..."
}
```

### Login
```
POST /auth/login
Content-Type: application/json

{
  "username": "john.doe",
  "password": "SecurePass123"
}
```

**Response** (200):
```json
{
  "message": "Login successful",
  "user": {
    "id": "uuid",
    "username": "john.doe",
    "email": "john@example.com",
    "first_name": "John",
    "last_name": "Doe"
  },
  "accessToken": "eyJhbGc..."
}
```

### Get Current User
```
GET /auth/me
Authorization: Bearer <token>
```

**Response** (200):
```json
{
  "id": "uuid",
  "username": "john.doe",
  "email": "john@example.com",
  "first_name": "John",
  "last_name": "Doe",
  "is_active": true,
  "email_verified": true,
  "roles": []
}
```

### Validate Token
```
POST /auth/validate-token
Content-Type: application/json

{
  "token": "eyJhbGc..."
}
```

---

## 🏢 Organizations Endpoints

### List All Organizations
```
GET /organizations
Authorization: Bearer <token>
```

**Response** (200):
```json
[
  {
    "id": "org-uuid",
    "name": "Acme Corporation",
    "email": "info@acme.com",
    "phone": "+1-555-0100",
    "address": "123 Business Ave",
    "city": "New York",
    "state": "NY",
    "country": "USA",
    "created_at": "2026-01-15T10:30:00Z",
    "companies": []
  }
]
```

### Create Organization
```
POST /organizations
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Acme Corporation",
  "description": "Global technology company",
  "email": "info@acme.com",
  "phone": "+1-555-0100",
  "address": "123 Business Ave",
  "city": "New York",
  "state": "NY",
  "country": "USA",
  "postal_code": "10001",
  "website": "https://acme.com",
  "logo_url": "https://example.com/logo.png"
}
```

### Get Organization by ID
```
GET /organizations/{id}
Authorization: Bearer <token>
```

### Update Organization
```
PATCH /organizations/{id}
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Acme Corporation Updated",
  "phone": "+1-555-0101"
}
```

### Delete Organization
```
DELETE /organizations/{id}
Authorization: Bearer <token>
```

---

## 🏢 Companies Endpoints

### List Companies
```
GET /organizations/{organizationId}/companies
Authorization: Bearer <token>
```

**Query Parameters**:
- None required

### Create Company
```
POST /organizations/{organizationId}/companies
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Acme Tech Solutions",
  "code": "ACME-TECH",
  "description": "Technology division",
  "registration_number": "12345678",
  "tax_id": "98-7654321",
  "industry": "Technology",
  "business_type": "Private",
  "address": "456 Tech Street",
  "city": "San Francisco",
  "state": "CA",
  "country": "USA",
  "postal_code": "94102",
  "email": "tech@acme.com",
  "phone": "+1-555-0200",
  "website": "https://tech.acme.com",
  "fiscal_year_start": "01-01",
  "currency": "USD",
  "timezone": "America/Los_Angeles"
}
```

### Get Company Details
```
GET /organizations/{organizationId}/companies/{id}
Authorization: Bearer <token>
```

### Update Company
```
PATCH /organizations/{organizationId}/companies/{id}
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Acme Tech Solutions Updated",
  "currency": "EUR"
}
```

### Delete Company
```
DELETE /organizations/{organizationId}/companies/{id}
Authorization: Bearer <token>
```

---

## 🏭 Departments Endpoints

### List Departments
```
GET /departments
Authorization: Bearer <token>
```

**Query Parameters**:
- `companyId` (optional): Filter by company
- `branchId` (optional): Filter by branch

### Create Department
```
POST /departments
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Engineering",
  "code": "ENG-001",
  "description": "Engineering Department",
  "company_id": "company-uuid",
  "branch_id": "branch-uuid",
  "parent_id": null,
  "manager_id": "employee-uuid"
}
```

### Get Department Details
```
GET /departments/{id}
Authorization: Bearer <token>
```

**Response** includes:
- Department info
- Sub-departments
- Employees in department
- Manager information

### Update Department
```
PATCH /departments/{id}
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Engineering - Revised",
  "manager_id": "new-manager-id"
}
```

### Delete Department
```
DELETE /departments/{id}
Authorization: Bearer <token>
```

### Get Department Hierarchy
```
GET /departments/company/{companyId}/hierarchy
Authorization: Bearer <token>
```

**Response**: Complete tree structure of departments

### Get Department Statistics
```
GET /departments/{id}/stats
Authorization: Bearer <token>
```

**Response**:
```json
{
  "departmentId": "dept-uuid",
  "name": "Engineering",
  "total_employees": 25,
  "active_employees": 23,
  "by_employment_type": {
    "FULL_TIME": 20,
    "PART_TIME": 3,
    "CONTRACT": 2,
    "TEMPORARY": 0
  },
  "by_status": {
    "ACTIVE": 23,
    "INACTIVE": 1,
    "ON_LEAVE": 1,
    "RESIGNED": 0,
    "TERMINATED": 0
  }
}
```

---

## 👥 Employees Endpoints

### List Employees
```
GET /employees
Authorization: Bearer <token>
```

**Query Parameters**:
- `companyId` (optional): Filter by company
- `departmentId` (optional): Filter by department

### Create Employee
```
POST /employees
Authorization: Bearer <token>
Content-Type: application/json

{
  "first_name": "Jane",
  "middle_name": "Marie",
  "last_name": "Smith",
  "email": "jane.smith@example.com",
  "personal_email": "jane@personal.com",
  "phone": "+1-555-0300",
  "mobile": "+1-555-0301",
  "date_of_birth": "1990-05-15",
  "gender": "Female",
  "nationality": "American",
  "id_number": "123456789",
  "id_type": "SSN",
  
  "current_address": "789 Employee Lane",
  "current_city": "San Francisco",
  "current_state": "CA",
  "current_country": "USA",
  "current_postal": "94102",
  
  "company_id": "company-uuid",
  "branch_id": "branch-uuid",
  "department_id": "dept-uuid",
  "job_title": "Senior Engineer",
  "job_level": "SENIOR",
  "reporting_to_id": "manager-uuid",
  "joined_date": "2023-01-15",
  "employment_type": "FULL_TIME",
  "employment_status": "ACTIVE",
  "work_location": "San Francisco",
  "office_phone": "+1-555-0400",
  "office_email": "jane.smith@company.com",
  "profile_photo_url": "https://example.com/photo.jpg"
}
```

### Get Employee Details
```
GET /employees/{id}
Authorization: Bearer <token>
```

**Response** includes:
- Full employee profile
- Employment history
- Documents
- Emergency contacts
- Family members
- Direct reports (if manager)

### Get Employee by Email
```
GET /employees/email/{email}
Authorization: Bearer <token>
```

### Update Employee
```
PATCH /employees/{id}
Authorization: Bearer <token>
Content-Type: application/json

{
  "job_title": "Lead Engineer",
  "job_level": "LEAD",
  "reporting_to_id": "new-manager-id"
}
```

### Delete Employee
```
DELETE /employees/{id}
Authorization: Bearer <token>
```

**Note**: Employee must have no direct reports

### Get Direct Reports
```
GET /employees/{id}/direct-reports
Authorization: Bearer <token>
```

**Response**: List of employees reporting to this manager

### Get Department Headcount
```
GET /employees/department/{departmentId}/headcount
Authorization: Bearer <token>
```

**Response**:
```json
{
  "departmentId": "dept-uuid",
  "total_headcount": 25,
  "by_employment_type": {
    "FULL_TIME": 20,
    "PART_TIME": 3,
    "CONTRACT": 2,
    "TEMPORARY": 0
  }
}
```

---

## 📋 Common Query Parameters

### Pagination (Coming Soon)
```
GET /endpoint?page=1&limit=20&sort=created_at&order=desc
```

### Filtering
```
GET /endpoint?status=ACTIVE&company_id=xyz&search=john
```

---

## ⚠️ Error Responses

### 400 Bad Request
```json
{
  "statusCode": 400,
  "message": "Invalid request parameters",
  "error": "Bad Request"
}
```

### 401 Unauthorized
```json
{
  "statusCode": 401,
  "message": "Invalid or expired token",
  "error": "Unauthorized"
}
```

### 404 Not Found
```json
{
  "statusCode": 404,
  "message": "Resource not found",
  "error": "Not Found"
}
```

### 409 Conflict
```json
{
  "statusCode": 409,
  "message": "Resource already exists",
  "error": "Conflict"
}
```

### 500 Internal Server Error
```json
{
  "statusCode": 500,
  "message": "Internal server error",
  "error": "Internal Server Error"
}
```

---

## 📚 HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK - Request succeeded |
| 201 | Created - Resource created |
| 204 | No Content - Successful deletion |
| 400 | Bad Request - Invalid parameters |
| 401 | Unauthorized - Missing/invalid token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource doesn't exist |
| 409 | Conflict - Resource already exists |
| 500 | Server Error - Internal server error |

---

## 🧪 Example Workflow

### 1. Register User
```bash
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "email": "admin@example.com",
    "password": "admin123",
    "first_name": "Admin",
    "last_name": "User"
  }'
# Save the token from response
```

### 2. Create Organization
```bash
curl -X POST http://localhost:3001/organizations \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Company",
    "email": "company@example.com",
    "address": "123 Main St",
    "city": "Boston",
    "country": "USA"
  }'
# Save the organization ID
```

### 3. Create Company
```bash
curl -X POST http://localhost:3001/organizations/{org-id}/companies \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Company Inc",
    "code": "MCI",
    "email": "company@example.com",
    "address": "123 Main St",
    "city": "Boston"
  }'
# Save the company ID
```

### 4. Create Department
```bash
curl -X POST http://localhost:3001/departments \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Engineering",
    "code": "ENG",
    "company_id": "{company-id}"
  }'
# Save the department ID
```

### 5. Create Employee
```bash
curl -X POST http://localhost:3001/employees \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "company_id": "{company-id}",
    "department_id": "{department-id}",
    "job_title": "Engineer",
    "joined_date": "2024-01-01",
    "employment_type": "FULL_TIME"
  }'
```

---

**Last Updated**: December 21, 2026
