import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor to include token
    this.client.interceptors.request.use((config) => {
      const token = this.getToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Clear token and redirect to login
          this.removeToken();
          window.location.href = '/auth/login';
        }
        return Promise.reject(error);
      }
    );
  }

  private getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('token');
    }
    return null;
  }

  private removeToken(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
    }
  }

  setToken(token: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token);
    }
  }

  // Authentication endpoints
  async register(data: any) {
    return this.client.post('/auth/register', data);
  }

  async login(data: any) {
    return this.client.post('/auth/login', data);
  }

  async getCurrentUser() {
    return this.client.get('/auth/me');
  }

  // Organizations endpoints
  async getOrganizations() {
    return this.client.get('/organizations');
  }

  async getOrganization(id: string) {
    return this.client.get(`/organizations/${id}`);
  }

  async createOrganization(data: any) {
    return this.client.post('/organizations', data);
  }

  async updateOrganization(id: string, data: any) {
    return this.client.patch(`/organizations/${id}`, data);
  }

  async deleteOrganization(id: string) {
    return this.client.delete(`/organizations/${id}`);
  }

  // Fiscal years
  async getFiscalYears(organizationId: string) {
    return this.client.get(`/organizations/${organizationId}/fiscal-years`);
  }

  async createFiscalYear(organizationId: string, data: any) {
    return this.client.post(`/organizations/${organizationId}/fiscal-years`, data);
  }

  async updateFiscalYear(organizationId: string, id: string, data: any) {
    return this.client.patch(`/organizations/${organizationId}/fiscal-years/${id}`, data);
  }

  async deleteFiscalYear(organizationId: string, id: string) {
    return this.client.delete(`/organizations/${organizationId}/fiscal-years/${id}`);
  }

  // Skills
  async getSkills(organizationId: string, companyId?: string) {
    const params = companyId ? `?companyId=${encodeURIComponent(companyId)}` : '';
    return this.client.get(`/organizations/${organizationId}/skills${params}`);
  }

  async createSkill(organizationId: string, data: any) {
    return this.client.post(`/organizations/${organizationId}/skills`, data);
  }

  async updateSkill(organizationId: string, id: string, data: any) {
    return this.client.patch(`/organizations/${organizationId}/skills/${id}`, data);
  }

  async deleteSkill(organizationId: string, id: string) {
    return this.client.delete(`/organizations/${organizationId}/skills/${id}`);
  }

  // Job profiles
  async getJobProfiles(organizationId: string) {
    return this.client.get(`/organizations/${organizationId}/job-profiles`);
  }

  async createJobProfile(organizationId: string, data: any) {
    return this.client.post(`/organizations/${organizationId}/job-profiles`, data);
  }

  async updateJobProfile(organizationId: string, id: string, data: any) {
    return this.client.patch(`/organizations/${organizationId}/job-profiles/${id}`, data);
  }

  async deleteJobProfile(organizationId: string, id: string) {
    return this.client.delete(`/organizations/${organizationId}/job-profiles/${id}`);
  }

  // Job families
  async getJobFamilies(organizationId: string, companyId?: string) {
    const params = companyId ? `?companyId=${encodeURIComponent(companyId)}` : '';
    return this.client.get(`/organizations/${organizationId}/job-families${params}`);
  }

  async createJobFamily(organizationId: string, data: any) {
    return this.client.post(`/organizations/${organizationId}/job-families`, data);
  }

  async updateJobFamily(organizationId: string, id: string, data: any) {
    return this.client.patch(`/organizations/${organizationId}/job-families/${id}`, data);
  }

  async deleteJobFamily(organizationId: string, id: string) {
    return this.client.delete(`/organizations/${organizationId}/job-families/${id}`);
  }

  // Business units
  async getBusinessUnits(organizationId: string, companyId?: string) {
    const params = companyId ? `?companyId=${encodeURIComponent(companyId)}` : '';
    return this.client.get(`/organizations/${organizationId}/business-units${params}`);
  }

  async createBusinessUnit(organizationId: string, data: any) {
    return this.client.post(`/organizations/${organizationId}/business-units`, data);
  }

  async updateBusinessUnit(organizationId: string, id: string, data: any) {
    return this.client.patch(`/organizations/${organizationId}/business-units/${id}`, data);
  }

  async deleteBusinessUnit(organizationId: string, id: string) {
    return this.client.delete(`/organizations/${organizationId}/business-units/${id}`);
  }

  // Divisions
  async getDivisions(organizationId: string, companyId?: string) {
    const params = companyId ? `?companyId=${encodeURIComponent(companyId)}` : '';
    return this.client.get(`/organizations/${organizationId}/divisions${params}`);
  }

  async createDivision(organizationId: string, data: any) {
    return this.client.post(`/organizations/${organizationId}/divisions`, data);
  }

  async updateDivision(organizationId: string, id: string, data: any) {
    return this.client.patch(`/organizations/${organizationId}/divisions/${id}`, data);
  }

  async deleteDivision(organizationId: string, id: string) {
    return this.client.delete(`/organizations/${organizationId}/divisions/${id}`);
  }

  // Departments (organization-scoped)
  async getOrgDepartments(organizationId: string, companyId?: string) {
    const params = companyId ? `?companyId=${encodeURIComponent(companyId)}` : '';
    return this.client.get(`/organizations/${organizationId}/departments${params}`);
  }

  async createOrgDepartment(organizationId: string, data: any) {
    return this.client.post(`/organizations/${organizationId}/departments`, data);
  }

  async updateOrgDepartment(organizationId: string, id: string, data: any) {
    return this.client.patch(`/organizations/${organizationId}/departments/${id}`, data);
  }

  async deleteOrgDepartment(organizationId: string, id: string) {
    return this.client.delete(`/organizations/${organizationId}/departments/${id}`);
  }

  async getCostCenters(organizationId: string) {
    return this.client.get(`/organizations/${organizationId}/cost-centers`);
  }

  // Locations
  async getLocations(organizationId: string, companyId?: string) {
    const params = companyId ? `?companyId=${encodeURIComponent(companyId)}` : '';
    return this.client.get(`/organizations/${organizationId}/locations${params}`);
  }

  async createLocation(organizationId: string, data: any) {
    return this.client.post(`/organizations/${organizationId}/locations`, data);
  }

  async updateLocation(organizationId: string, id: string, data: any) {
    return this.client.patch(`/organizations/${organizationId}/locations/${id}`, data);
  }

  async deleteLocation(organizationId: string, id: string) {
    return this.client.delete(`/organizations/${organizationId}/locations/${id}`);
  }

  // Companies endpoints
  async getCompanies(organizationId: string) {
    return this.client.get(`/organizations/${organizationId}/companies`);
  }

  async getCompany(id: string) {
    return this.client.get(`/organizations/*/companies/${id}`);
  }

  async createCompany(organizationId: string, data: any) {
    return this.client.post(`/organizations/${organizationId}/companies`, data);
  }

  async updateCompany(id: string, data: any) {
    return this.client.patch(`/organizations/*/companies/${id}`, data);
  }

  async deleteCompany(id: string) {
    return this.client.delete(`/organizations/*/companies/${id}`);
  }

  async getCompanyHierarchy(companyId: string) {
    return this.client.get(`/organizations/*/companies/${companyId}/hierarchy`);
  }

  async getChildCompanies(parentCompanyId: string) {
    return this.client.get(`/organizations/*/companies/${parentCompanyId}/children`);
  }

  async getParentCompanies(organizationId: string) {
    return this.client.get(`/organizations/${organizationId}/companies/hierarchy/parent-companies`);
  }

  // Departments endpoints
  async getDepartments(companyId?: string, branchId?: string) {
    const params = new URLSearchParams();
    if (companyId) params.append('companyId', companyId);
    if (branchId) params.append('branchId', branchId);
    return this.client.get(`/departments?${params}`);
  }

  async getDepartment(id: string) {
    return this.client.get(`/departments/${id}`);
  }

  async createDepartment(data: any) {
    return this.client.post('/departments', data);
  }

  async updateDepartment(id: string, data: any) {
    return this.client.patch(`/departments/${id}`, data);
  }

  async getDepartmentHierarchy(companyId: string) {
    return this.client.get(`/departments/company/${companyId}/hierarchy`);
  }

  async getDepartmentStats(id: string) {
    return this.client.get(`/departments/${id}/stats`);
  }

  // Employees endpoints
  async getEmployees(companyId?: string, departmentId?: string) {
    const params = new URLSearchParams();
    if (companyId) params.append('companyId', companyId);
    if (departmentId) params.append('departmentId', departmentId);
    return this.client.get(`/employees?${params}`);
  }

  async getEmployee(id: string) {
    return this.client.get(`/employees/${id}`);
  }

  async getEmployeeByEmail(email: string) {
    return this.client.get(`/employees/email/${email}`);
  }

  async getNextEmployeeId() {
    return this.client.get('/employees/next-id');
  }

  async uploadEmployeeDocument(id: string, documentType: string, file: File) {
    const form = new FormData();
    form.append('document_type', documentType);
    form.append('file', file);
    return this.client.post(`/employees/${id}/documents`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
  }

  async createQuickEmployee(data: any) {
    return this.client.post('/employees/quick', data);
  }

  async createEmployee(data: any) {
    return this.client.post('/employees', data);
  }

  async updateEmployee(id: string, data: any) {
    return this.client.patch(`/employees/${id}`, data);
  }

  async deleteEmployee(id: string) {
    return this.client.delete(`/employees/${id}`);
  }

  async getDirectReports(managerId: string) {
    return this.client.get(`/employees/${managerId}/direct-reports`);
  }

  async getDepartmentHeadcount(departmentId: string) {
    return this.client.get(`/employees/department/${departmentId}/headcount`);
  }
}

export const apiClient = new ApiClient();

export function getErrorMessage(err: unknown, fallback: string): string {
  const message = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  return message || fallback;
}
