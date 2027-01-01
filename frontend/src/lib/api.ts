import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { clearSession, getAccessToken, getRefreshToken, saveSession } from './session';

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
      const token = getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // An expired access token is renewed once, then the request is repeated.
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const config = error.config as (AxiosRequestConfig & { retried?: boolean }) | undefined;
        const signingIn = /\/auth\/(login|register|refresh|forgot-password|reset-password)/.test(config?.url ?? '');
        // The account still has a temporary password: nothing else is allowed until it is replaced.
        if (error.response?.data?.code === 'PASSWORD_CHANGE_REQUIRED' && window.location.pathname !== '/account/password') {
          window.location.href = '/account/password';
        }
        if (error.response?.status !== 401 || !config || signingIn) return Promise.reject(error);

        const sent = String(config.headers?.Authorization ?? '').replace('Bearer ', '');
        if (!config.retried && (await this.renew(sent))) {
          config.retried = true;
          return this.client.request(config);
        }
        clearSession();
        if (!window.location.pathname.startsWith('/auth/')) window.location.href = '/auth/login';
        return Promise.reject(error);
      }
    );
  }

  private renewing: Promise<boolean> | null = null;

  /** One refresh at a time, also across tabs, because each refresh token works once. */
  private renew(failedToken: string): Promise<boolean> {
    const exchange = async () => {
      const current = getAccessToken();
      if (current && current !== failedToken) return true; // another tab already did it
      const refreshToken = getRefreshToken();
      if (!refreshToken) return false;
      try {
        const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
        saveSession(data);
        return true;
      } catch {
        return false;
      }
    };
    const locked = async (): Promise<boolean> =>
      navigator.locks ? await navigator.locks.request('hrms-refresh', exchange) : await exchange();
    this.renewing ??= locked().finally(() => {
      this.renewing = null;
    });
    return this.renewing;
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

  async logout() {
    return this.client.post('/auth/logout');
  }

  async forgotPassword(email: string) {
    return this.client.post('/auth/forgot-password', { email });
  }

  async resetPassword(token: string, password: string) {
    return this.client.post('/auth/reset-password', { token, password });
  }

  async changePassword(currentPassword: string, newPassword: string) {
    return this.client.post('/auth/change-password', { currentPassword, newPassword });
  }

  // Access levels
  async getAccessLevels() {
    return this.client.get('/access-levels');
  }

  async importAccessLevels(levels: unknown[]) {
    return this.client.post('/access-levels/import', { levels });
  }

  async createAccessLevel(data: object) {
    return this.client.post('/access-levels', data);
  }

  async updateAccessLevel(id: string, data: object) {
    return this.client.put(`/access-levels/${id}`, data);
  }

  async deleteAccessLevel(id: string) {
    return this.client.delete(`/access-levels/${id}`);
  }

  async setAccessLevelMembers(id: string, employeeIds: string[]) {
    return this.client.put(`/access-levels/${id}/members`, { employee_ids: employeeIds });
  }

  // Users, roles and audit
  async getUser(id: string) {
    return this.client.get(`/users/${id}`);
  }

  async signOutUser(id: string) {
    return this.client.put(`/users/${id}/sign-out`);
  }

  async getUsers() {
    return this.client.get('/users');
  }

  async createUser(data: any) {
    return this.client.post('/users', data);
  }

  async updateUser(id: string, data: any) {
    return this.client.patch(`/users/${id}`, data);
  }

  async getAuditLogs(params: Record<string, string | number>) {
    return this.client.get('/audit-logs', { params });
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

  // Time & Attendance: devices, connectors (backend/src/modules/attendance)
  async getAttendanceDevices(companyId?: string) {
    return this.client.get('/attendance/devices', { params: companyId ? { companyId } : undefined });
  }

  async createAttendanceDevice(data: any) {
    return this.client.post('/attendance/devices', data);
  }

  async updateAttendanceDevice(id: string, data: any) {
    return this.client.patch(`/attendance/devices/${id}`, data);
  }

  async getAttendancePolicies(companyId: string) {
    return this.client.get('/attendance/policy', { params: { companyId } });
  }

  async saveAttendancePolicy(data: object) {
    return this.client.put('/attendance/policy', data);
  }

  async removeAttendancePolicy(id: string, companyId: string) {
    return this.client.delete(`/attendance/policy/${id}`, { params: { companyId } });
  }

  async getBreakPolicies(companyId: string) {
    return this.client.get('/attendance/break-policies', { params: { companyId } });
  }

  async createBreakPolicy(data: object) {
    return this.client.post('/attendance/break-policies', data);
  }

  async updateBreakPolicy(id: string, data: object) {
    return this.client.patch(`/attendance/break-policies/${id}`, data);
  }

  async removeBreakPolicy(id: string) {
    return this.client.delete(`/attendance/break-policies/${id}`);
  }

  async getShiftTemplates(companyId: string) {
    return this.client.get('/attendance/shift-templates', { params: { companyId } });
  }

  async checkShiftTemplate(data: object) {
    return this.client.post('/attendance/shift-templates/check', data);
  }

  async createShiftTemplate(data: object) {
    return this.client.post('/attendance/shift-templates', data);
  }

  async updateShiftTemplate(id: string, data: object) {
    return this.client.patch(`/attendance/shift-templates/${id}`, data);
  }

  async setShiftTemplateActive(id: string, isActive: boolean) {
    return this.client.patch(`/attendance/shift-templates/${id}/status`, { is_active: isActive });
  }

  async removeShiftTemplate(id: string) {
    return this.client.delete(`/attendance/shift-templates/${id}`);
  }

  async getRotations(companyId: string) {
    return this.client.get('/attendance/rotations', { params: { companyId } });
  }

  async createRotation(data: object) {
    return this.client.post('/attendance/rotations', data);
  }

  async updateRotation(id: string, data: object) {
    return this.client.patch(`/attendance/rotations/${id}`, data);
  }

  async setRotationActive(id: string, isActive: boolean) {
    return this.client.patch(`/attendance/rotations/${id}/status`, { is_active: isActive });
  }

  async getShiftAssignments(companyId: string) {
    return this.client.get('/attendance/shift-assignments', { params: { companyId } });
  }

  async getShiftTargets(companyId: string) {
    return this.client.get('/attendance/shift-assignments/targets', { params: { companyId } });
  }

  async createShiftAssignment(data: object) {
    return this.client.post('/attendance/shift-assignments', data);
  }

  async updateShiftAssignment(id: string, data: object) {
    return this.client.patch(`/attendance/shift-assignments/${id}`, data);
  }

  async setScheduleDays(data: object) {
    return this.client.post('/attendance/schedule/days', data);
  }

  async removeShiftAssignment(id: string) {
    return this.client.delete(`/attendance/shift-assignments/${id}`);
  }

  async getSchedule(companyId: string, from: string, days: number) {
    return this.client.get('/attendance/schedule', { params: { companyId, from, days } });
  }

  async getHolidays(companyId: string, year: number) {
    return this.client.get('/holidays', { params: { companyId, year } });
  }

  async addHolidays(companyId: string, holidays: object[]) {
    // The API takes 200 at a time; several countries can be more than that.
    const total = { added: 0, skipped: 0 };
    for (let i = 0; i < holidays.length; i += 200) {
      const { data } = await this.client.post('/holidays', { company_id: companyId, holidays: holidays.slice(i, i + 200) });
      total.added += data.added;
      total.skipped += data.skipped;
    }
    return { data: total };
  }

  async updateHoliday(id: string, data: object) {
    // Target names are for display; the API takes type and id.
    const { targets, ...rest } = data as { targets?: { type: string; target_id: string }[] };
    return this.client.patch(`/holidays/${id}`, { ...rest, targets: targets?.map(({ type, target_id }) => ({ type, target_id })) });
  }

  async removeHoliday(id: string) {
    return this.client.delete(`/holidays/${id}`);
  }

  async getAttendanceDay(companyId: string, date: string) {
    return this.client.get('/attendance/daily', { params: { companyId, date } });
  }

  async getAttendanceMonth(companyId: string, from: string, to: string) {
    return this.client.get('/attendance/daily/month', { params: { companyId, from, to } });
  }

  async markLeave(data: object) {
    return this.client.post('/attendance/daily/leave', data);
  }

  async removeLeave(id: string, companyId: string) {
    return this.client.delete(`/attendance/daily/leave/${id}`, { params: { companyId } });
  }

  async addPunch(data: object) {
    return this.client.post('/attendance/daily/punches', data);
  }

  async changePunch(id: string, data: object) {
    return this.client.patch(`/attendance/daily/punches/${id}`, data);
  }

  async getEnrollmentOverview(companyId: string) {
    return this.client.get('/attendance/enrollments/overview', { params: { companyId } });
  }

  async createEnrollment(data: { employee_id: string; device_pin: string; start_date: string }) {
    return this.client.post('/attendance/enrollments', data);
  }

  async removeEnrollment(id: string) {
    return this.client.delete(`/attendance/enrollments/${id}`);
  }

  async getConnectorReleases() {
    return this.client.get('/attendance/connectors/releases');
  }

  async downloadConnector(version: string) {
    return this.client.get(`/attendance/connectors/releases/${encodeURIComponent(version)}/download`, { responseType: 'blob' });
  }

  async getConnectors(companyId?: string) {
    return this.client.get('/attendance/connectors', { params: companyId ? { companyId } : undefined });
  }

  async createConnectorToken(data: { company_id: string; location_id?: string }) {
    return this.client.post('/attendance/connectors/tokens', data);
  }

  async revokeConnector(id: string) {
    return this.client.post(`/attendance/connectors/${id}/revoke`);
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

  // Company directory endpoints
  async getLoginPage() {
    return this.client.get('/login-page');
  }

  async saveLoginPage(data: unknown) {
    return this.client.put('/login-page', data);
  }

  async getDirectorySettings() {
    return this.client.get('/directory/settings');
  }

  async saveDirectorySettings(data: unknown) {
    return this.client.put('/directory/settings', data);
  }

  async getDirectoryPeople() {
    return this.client.get('/directory/people');
  }

  async getDirectoryOrgChart() {
    return this.client.get('/directory/org-chart');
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

  async downloadEmployeeDocument(id: string, documentId: string) {
    return this.client.get(`/employees/${id}/documents/${documentId}/file`, { responseType: 'blob' });
  }

  async getMyFieldAccess() {
    return this.client.get('/access-levels/my-fields');
  }

  async getAddEmployeeFormCatalog() {
    return this.client.get('/add-employee-form/catalog');
  }

  async saveAddEmployeeFormSelection(keys: string[]) {
    return this.client.put('/add-employee-form/selection', { keys });
  }

  async getEmployeeDrafts() {
    return this.client.get('/employee-drafts');
  }

  async getEmployeeDraft(id: string) {
    return this.client.get(`/employee-drafts/${id}`);
  }

  async createEmployeeDraft(data: any) {
    return this.client.post('/employee-drafts', { data });
  }

  async updateEmployeeDraft(id: string, data: any) {
    return this.client.put(`/employee-drafts/${id}`, { data });
  }

  async deleteEmployeeDraft(id: string) {
    return this.client.delete(`/employee-drafts/${id}`);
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
