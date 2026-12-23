import { 
  AuthResponse, School, Institution, Teacher, 
  TeachingDiaryEntry, LeaveRecord, SchoolHoliday, AuditLog,
  AppDeveloperInfo
} from '../types/index.ts';

const TOKEN_KEY = 'teaching_diary_auth_token';

export const api = {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },

  setToken(token: string) {
    localStorage.setItem(TOKEN_KEY, token);
  },

  clearToken() {
    localStorage.removeItem(TOKEN_KEY);
  },

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {}),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`/api${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      if (response.status === 401) {
        this.clearToken();
      }
      const err = await response.json().catch(() => ({ error: 'सर्व्हर त्रुटी निर्माण झाली.' }));
      throw new Error(err.error || `HTTP ${response.status}`);
    }

    return response.json();
  },

  // Auth
  async login(username: string, password: string): Promise<AuthResponse> {
    const data = await this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    this.setToken(data.token);
    return data;
  },

  async getMe(): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/me');
  },

  async changePassword(oldPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    return this.request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ oldPassword, newPassword }),
    });
  },

  // Admin APIs
  async getAdminSummary() {
    return this.request<any>('/admin/summary');
  },

  async getAdminInstitutions(): Promise<Institution[]> {
    return this.request<Institution[]>('/admin/institutions');
  },

  async createInstitution(data: Partial<Institution>): Promise<Institution> {
    return this.request<Institution>('/admin/institutions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateInstitution(id: string, data: Partial<Institution>): Promise<Institution> {
    return this.request<Institution>(`/admin/institutions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteInstitution(id: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/admin/institutions/${id}`, {
      method: 'DELETE',
    });
  },

  async getAdminSchools(): Promise<School[]> {
    return this.request<School[]>('/admin/schools');
  },

  async createSchool(data: any): Promise<School> {
    return this.request<School>('/admin/schools', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateSchool(id: string, data: Partial<School>): Promise<School> {
    return this.request<School>(`/admin/schools/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteSchool(id: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/admin/schools/${id}`, {
      method: 'DELETE',
    });
  },

  async getAdminHeadmasters() {
    return this.request<any[]>('/admin/headmasters');
  },

  async createHeadmaster(data: any) {
    return this.request<any>('/admin/headmasters', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async resetHeadmasterPassword(id: string, newPassword: string) {
    return this.request<any>(`/admin/headmasters/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    });
  },

  async toggleHeadmasterStatus(id: string) {
    return this.request<{ success: boolean; active: boolean }>(`/admin/headmasters/${id}/toggle-status`, {
      method: 'PUT',
    });
  },

  async getAdminTeachers(): Promise<any[]> {
    return this.request<any[]>('/admin/teachers');
  },

  async getCredentialsDirectory(): Promise<{
    credentials: any[];
    total: number;
    institutionsCount: number;
    schoolsCount: number;
    headmastersCount: number;
    teachersCount: number;
  }> {
    return this.request('/admin/credentials-directory');
  },

  async createAdminTeacher(data: any): Promise<Teacher> {
    return this.request<Teacher>('/admin/teachers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateAdminTeacher(id: string, data: any): Promise<Teacher> {
    return this.request<Teacher>(`/admin/teachers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteAdminTeacher(id: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/admin/teachers/${id}`, {
      method: 'DELETE',
    });
  },

  async resetTeacherPasswordByAdmin(id: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/admin/teachers/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    });
  },

  async getAppInfo(): Promise<AppDeveloperInfo> {
    return this.request<AppDeveloperInfo>('/app-info');
  },

  async uploadDeveloperPhoto(photoUrl: string): Promise<{ success: boolean; appInfo: AppDeveloperInfo }> {
    return this.request<{ success: boolean; appInfo: AppDeveloperInfo }>('/app-info/photo', {
      method: 'POST',
      body: JSON.stringify({ photoUrl }),
    });
  },

  async uploadAppLogo(logoUrl: string): Promise<{ success: boolean; appInfo: AppDeveloperInfo }> {
    return this.request<{ success: boolean; appInfo: AppDeveloperInfo }>('/app-info/logo', {
      method: 'POST',
      body: JSON.stringify({ logoUrl }),
    });
  },

  async updateAppInfo(data: Partial<AppDeveloperInfo>): Promise<AppDeveloperInfo> {
    return this.request<AppDeveloperInfo>('/admin/app-info', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async getAdminAuditLogs(): Promise<AuditLog[]> {
    return this.request<AuditLog[]>('/admin/audit-logs');
  },

  // Headmaster APIs
  async getHMDashboardStats() {
    return this.request<any>('/hm/dashboard-stats');
  },

  async getHMSchool() {
    return this.request<{ school: School; institution: Institution | null }>('/hm/school');
  },

  async updateHMSchool(data: Partial<School>) {
    return this.request<School>('/hm/school', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async getHMTeachers(): Promise<Teacher[]> {
    return this.request<Teacher[]>('/hm/teachers');
  },

  async createHMTeacher(data: any): Promise<Teacher> {
    return this.request<Teacher>('/hm/teachers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateHMTeacher(id: string, data: Partial<Teacher>): Promise<Teacher> {
    return this.request<Teacher>(`/hm/teachers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async resetTeacherPassword(id: string, newPassword: string) {
    return this.request<any>(`/hm/teachers/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    });
  },

  async toggleTeacherStatus(id: string) {
    return this.request<{ success: boolean; active: boolean }>(`/hm/teachers/${id}/toggle-status`, {
      method: 'PUT',
    });
  },

  async getHMDiaries(filters: Record<string, string> = {}): Promise<TeachingDiaryEntry[]> {
    const params = new URLSearchParams(filters).toString();
    return this.request<TeachingDiaryEntry[]>(`/hm/diaries?${params}`);
  },

  async addHMRemark(diaryId: string, remark: string): Promise<TeachingDiaryEntry> {
    return this.request<TeachingDiaryEntry>(`/hm/diaries/${diaryId}/remark`, {
      method: 'POST',
      body: JSON.stringify({ remark }),
    });
  },

  async toggleDiaryLock(diaryId: string): Promise<{ success: boolean; isLocked: boolean }> {
    return this.request<{ success: boolean; isLocked: boolean }>(`/hm/diaries/${diaryId}/toggle-lock`, {
      method: 'POST',
    });
  },

  async getHMLeaves(): Promise<LeaveRecord[]> {
    return this.request<LeaveRecord[]>('/hm/leaves');
  },

  async reviewHMLeave(leaveId: string, status: 'approved' | 'rejected', headmasterRemark: string): Promise<LeaveRecord> {
    return this.request<LeaveRecord>(`/hm/leaves/${leaveId}/review`, {
      method: 'POST',
      body: JSON.stringify({ status, headmasterRemark }),
    });
  },

  async getHMHolidays(): Promise<SchoolHoliday[]> {
    return this.request<SchoolHoliday[]>('/hm/holidays');
  },

  async createHMHoliday(data: { date: string; title: string; description?: string }): Promise<SchoolHoliday> {
    return this.request<SchoolHoliday>('/hm/holidays', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async deleteHMHoliday(id: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/hm/holidays/${id}`, {
      method: 'DELETE',
    });
  },

  async getHMReports(): Promise<any> {
    return this.request<any>('/hm/reports');
  },

  async getHMDailyTachan(date: string) {
    return this.request<any>(`/hm/daily-tachan?date=${encodeURIComponent(date)}`);
  },

  async deleteHMTeacher(id: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/hm/teachers/${id}`, {
      method: 'DELETE',
    });
  },

  async approveHMDailyTachan(teacherId: string, date: string, remark?: string) {
    return this.request<any>('/hm/daily-tachan/approve', {
      method: 'POST',
      body: JSON.stringify({ teacherId, date, remark: remark || '' })
    });
  },

  async addHMDailyTachanRemark(teacherId: string, date: string, remark: string) {
    return this.request<any>('/hm/daily-tachan/remark', {
      method: 'POST',
      body: JSON.stringify({ teacherId, date, remark })
    });
  },

  // Teacher APIs
  async getTeacherDashboardStats() {
    return this.request<any>('/teacher/dashboard-stats');
  },

  async getTeacherDiaries(filters: Record<string, string> = {}): Promise<TeachingDiaryEntry[]> {
    const params = new URLSearchParams(filters).toString();
    return this.request<TeachingDiaryEntry[]>(`/teacher/diaries?${params}`);
  },

  async createTeacherDiary(data: Partial<TeachingDiaryEntry>): Promise<TeachingDiaryEntry> {
    return this.request<TeachingDiaryEntry>('/teacher/diaries', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateTeacherDiary(id: string, data: Partial<TeachingDiaryEntry>): Promise<TeachingDiaryEntry> {
    return this.request<TeachingDiaryEntry>(`/teacher/diaries/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteTeacherDiary(id: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/teacher/diaries/${id}`, {
      method: 'DELETE',
    });
  },

  async getTeacherLeaves(): Promise<LeaveRecord[]> {
    return this.request<LeaveRecord[]>('/teacher/leaves');
  },

  async createTeacherLeave(data: { startDate: string; endDate?: string; leaveType: string; reason: string }): Promise<LeaveRecord> {
    return this.request<LeaveRecord>('/teacher/leaves', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getTeacherHolidays(): Promise<SchoolHoliday[]> {
    return this.request<SchoolHoliday[]>('/teacher/holidays');
  },

  async getTeacherDailyTachan(date: string) {
    return this.request<any>(`/teacher/daily-tachan?date=${encodeURIComponent(date)}`);
  },

  async saveTeacherDailyTachan(data: { date: string; dayOfWeek: string; entries: any[] }) {
    return this.request<any>('/teacher/daily-tachan', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }
};
