export type UserRole = 'admin' | 'headmaster' | 'teacher';

export interface User {
  id: string;
  username: string;
  password?: string;
  role: UserRole;
  name: string;
  schoolId?: string;
  institutionId?: string;
  teacherId?: string;
  active: boolean;
  createdAt: string;
}

export interface Institution {
  id: string;
  name: string;
  motto?: string;
  logoUrl?: string;
  address?: string;
  contact?: string;
  createdAt: string;
}

export interface School {
  id: string;
  institutionId?: string;
  name: string;
  address: string;
  udiseNo?: string;
  logoUrl?: string;
  headmasterName?: string;
  contact?: string;
  academicYear: string;
  createdAt: string;
  showInstitutionInHeader?: boolean;
  showMottoInHeader?: boolean;
}

export interface Teacher {
  id: string;
  userId: string;
  schoolId: string;
  fullName: string;
  empNo: string;
  designation: string;
  mobile: string;
  subjects: string[];
  classes: string[];
  sections: string[];
  username: string;
  joiningDate?: string;
  active: boolean;
  createdAt: string;
}

export interface TeachingDiaryEntry {
  id: string;
  schoolId: string;
  teacherId: string;
  teacherName?: string;
  academicYear: string;
  date: string; // YYYY-MM-DD
  dayOfWeek: string;
  periodNo: number;
  className: string;
  section: string;
  subject: string;
  unitName: string;
  content: string;
  learningOutcomes: string;
  methods: string;
  materials: string;
  isLocked?: boolean;
  createdAt: string;
  updatedAt: string;
  hmRemark?: string;
  hmRemarkDate?: string;
  hmName?: string;
  teacherSigned?: boolean;
  teacherSignedAt?: string;
  teacherSignature?: string;
  hmApproved?: boolean;
  hmApprovedAt?: string;
  hmSignature?: string;
  submissionStatus?: 'draft' | 'submitted' | 'approved';
}

export interface HeadmasterRemark {
  id: string;
  diaryId: string;
  schoolId: string;
  headmasterId: string;
  headmasterName: string;
  remark: string;
  createdAt: string;
  updatedAt?: string;
}

export interface LeaveRecord {
  id: string;
  schoolId: string;
  teacherId: string;
  teacherName?: string;
  startDate: string;
  endDate: string;
  leaveType: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  headmasterRemark?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface SchoolHoliday {
  id: string;
  schoolId: string;
  date: string;
  title: string;
  description?: string;
}

export interface AuditLog {
  id: string;
  schoolId?: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface AuthResponse {
  user: User;
  token: string;
  school?: School | null;
  institution?: Institution | null;
  teacher?: Teacher | null;
}

export interface AppDeveloperInfo {
  developerName: string;
  role: string;
  organization: string;
  bio: string;
  vision: string;
  email: string;
  phone: string;
  whatsapp?: string;
  location: string;
  appVersion: string;
  releaseDate: string;
  copyright: string;
  photoUrl?: string;
  appLogoUrl?: string;
  features: string[];
}
