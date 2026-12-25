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
