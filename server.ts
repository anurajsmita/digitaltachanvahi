import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { db } from './server/db.ts';
import { 
  User, Institution, School, Teacher, 
  TeachingDiaryEntry, HeadmasterRemark, LeaveRecord, SchoolHoliday, AuditLog 
} from './src/types/index.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Helper to log audit actions
function logAudit(userId: string, userName: string, action: string, details: string, schoolId?: string) {
  db.mutate(data => {
    data.auditLogs.unshift({
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      schoolId,
      userId,
      userName,
      action,
      details,
      timestamp: new Date().toISOString()
    });
  });
}

// Simple Token-based auth middleware
interface AuthRequest extends Request {
  user?: User;
}

function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'अनधिकृत प्रवेश. कृपया पुन्हा लॉगिन करा.' });
  }

  const token = authHeader.split(' ')[1];
  const data = db.getData();
  // For demo/session, token is "userId:role"
  const [userId] = token.split(':');
  const user = data.users.find(u => u.id === userId);

  if (!user || user.active === false) {
    return res.status(401).json({ error: 'वापरकर्ता निष्क्रीय किंवा अवैध आहे.' });
  }

  req.user = user;
  next();
}

function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'या क्रियेसाठी आपणास परवानगी नाही.' });
    }
    next();
  };
}

// ======================== AUTH ROUTES ========================

app.post('/api/auth/login', (req: Request, res: Response) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'युजरनेम आणि पासवर्ड आवश्यक आहेत.' });
  }

  const data = db.getData();
  const user = data.users.find(u => u.username.toLowerCase() === username.trim().toLowerCase());

  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'चुकीचे युजरनेम किंवा पासवर्ड!' });
  }

  if (!user.active) {
    return res.status(403).json({ error: 'आपले खाते निष्क्रीय करण्यात आले आहे. कृपया प्रशासकाशी संपर्क साधा.' });
  }

  // Generate session token
  const token = `${user.id}:${user.role}:${Date.now()}`;

  // Fetch linked entities
  let school: School | null = null;
  let institution: Institution | null = null;
  let teacher: Teacher | null = null;

  if (user.schoolId) {
    school = data.schools.find(s => s.id === user.schoolId) || null;
    if (school?.institutionId) {
      institution = data.institutions.find(i => i.id === school?.institutionId) || null;
    }
  }

  if (user.teacherId) {
    teacher = data.teachers.find(t => t.id === user.teacherId) || null;
  }

  logAudit(user.id, user.name, 'लॉगिन यशस्वी', `${user.name} (${user.role}) यांनी लॉगिन केले.`, user.schoolId);

  const safeUser = { ...user };
  delete safeUser.password;

  res.json({
    user: safeUser,
    token,
    school,
    institution,
    teacher
  });
});

app.get('/api/auth/me', authMiddleware, (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const data = db.getData();

  let school: School | null = null;
  let institution: Institution | null = null;
  let teacher: Teacher | null = null;

  if (user.schoolId) {
    school = data.schools.find(s => s.id === user.schoolId) || null;
    if (school?.institutionId) {
      institution = data.institutions.find(i => i.id === school?.institutionId) || null;
    }
  }

  if (user.teacherId) {
    teacher = data.teachers.find(t => t.id === user.teacherId) || null;
  }

  const safeUser = { ...user };
  delete safeUser.password;

  res.json({
    user: safeUser,
    school,
    institution,
    teacher
  });
});

app.post('/api/auth/change-password', authMiddleware, (req: AuthRequest, res: Response) => {
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword) {
    return res.status(400).json({ error: 'जुना व नवीन पासवर्ड आवश्यक आहे.' });
  }

  const user = req.user!;
  if (user.password !== oldPassword) {
    return res.status(400).json({ error: 'जुना पासवर्ड चुकीचा आहे.' });
  }

  db.mutate(data => {
    const target = data.users.find(u => u.id === user.id);
    if (target) {
      target.password = newPassword;
    }
  });

  logAudit(user.id, user.name, 'पासवर्ड बदलला', 'वापरकर्त्याने स्वतःचा पासवर्ड यशस्वीरित्या बदलला.', user.schoolId);
  res.json({ success: true, message: 'पासवर्ड यशस्वीरित्या बदलण्यात आला आहे!' });
});

// ======================== ADMIN ROUTES ========================

app.get('/api/admin/summary', authMiddleware, requireRole('admin'), (req: Request, res: Response) => {
  const data = db.getData();
  const summary = {
    totalInstitutions: data.institutions.length,
    totalSchools: data.schools.length,
    totalHeadmasters: data.users.filter(u => u.role === 'headmaster' && u.active).length,
    totalTeachers: data.teachers.filter(t => t.active).length,
    totalDiaries: data.diaries.length,
    totalLeaves: data.leaves.length,
    institutions: data.institutions,
    schools: data.schools.map(s => {
      const inst = data.institutions.find(i => i.id === s.institutionId);
      const hm = data.users.find(u => u.schoolId === s.id && u.role === 'headmaster');
      const teacherCount = data.teachers.filter(t => t.schoolId === s.id).length;
      const diaryCount = data.diaries.filter(d => d.schoolId === s.id).length;
      return {
        ...s,
        institutionName: inst ? inst.name : 'स्वतंत्र शाळा (संस्था नाही)',
        headmasterUsername: hm?.username,
        headmasterActive: hm?.active ?? true,
        teacherCount,
        diaryCount
      };
    })
  };
  res.json(summary);
});

// Institutions CRUD
app.get('/api/admin/institutions', authMiddleware, requireRole('admin'), (req: Request, res: Response) => {
  res.json(db.getData().institutions);
});

app.post('/api/admin/institutions', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const { name, motto, logoUrl, address, contact } = req.body;
  if (!name) return res.status(400).json({ error: 'संस्थेचे नाव आवश्यक आहे.' });

  const newInst: Institution = {
    id: `inst-${Date.now()}`,
    name,
    motto: motto || '',
    logoUrl: logoUrl || '',
    address: address || '',
    contact: contact || '',
    createdAt: new Date().toISOString()
  };

  db.mutate(data => {
    data.institutions.push(newInst);
  });

  logAudit(req.user!.id, req.user!.name, 'नवीन संस्था नोंदणी', `संस्था तयार केली: ${name}`);
  res.status(201).json(newInst);
});

app.put('/api/admin/institutions/:id', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { name, motto, logoUrl, address, contact } = req.body;

  let updated: Institution | null = null;
  db.mutate(data => {
    const inst = data.institutions.find(i => i.id === id);
    if (inst) {
      if (name) inst.name = name;
      if (motto !== undefined) inst.motto = motto;
      if (logoUrl !== undefined) inst.logoUrl = logoUrl;
      if (address !== undefined) inst.address = address;
      if (contact !== undefined) inst.contact = contact;
      updated = inst;
    }
  });

  if (!updated) return res.status(404).json({ error: 'संस्था सापडली नाही.' });
  logAudit(req.user!.id, req.user!.name, 'संस्था माहिती संपादन', `संस्था माहिती अद्ययावत केली: ${(updated as Institution).name}`);
  res.json(updated);
});

// Delete Institution (Admin)
app.delete('/api/admin/institutions/:id', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  let instName = '';

  db.mutate(data => {
    const idx = data.institutions.findIndex(i => i.id === id);
    if (idx !== -1) {
      instName = data.institutions[idx].name;
      // Unlink schools
      data.schools.forEach(s => {
        if (s.institutionId === id) {
          s.institutionId = undefined;
        }
      });
      // Unlink users
      data.users.forEach(u => {
        if (u.institutionId === id) {
          u.institutionId = undefined;
        }
      });
      // Remove institution
      data.institutions.splice(idx, 1);
    }
  });

  if (!instName) return res.status(404).json({ error: 'संस्था सापडली नाही.' });
  logAudit(req.user!.id, req.user!.name, 'संस्था हटवली', `प्रशासकाने संस्था कायमस्वरूपी हटवली: ${instName}`);
  res.json({ success: true, message: `${instName} ही संस्था यशस्वीरित्या हटवण्यात आली.` });
});

// Schools CRUD
app.get('/api/admin/schools', authMiddleware, requireRole('admin'), (req: Request, res: Response) => {
  res.json(db.getData().schools);
});

app.post('/api/admin/schools', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const { institutionId, name, address, udiseNo, logoUrl, headmasterName, contact, academicYear, hmUsername, hmPassword, showInstitutionInHeader, showMottoInHeader } = req.body;
  if (!name || !address) return res.status(400).json({ error: 'शाळेचे नाव आणि पत्ता आवश्यक आहेत.' });

  const schoolId = `school-${Date.now()}`;
  const newSchool: School = {
    id: schoolId,
    institutionId: institutionId || undefined,
    name,
    address,
    udiseNo: udiseNo || '',
    logoUrl: logoUrl || '',
    headmasterName: headmasterName || '',
    contact: contact || '',
    academicYear: academicYear || '2026-2027',
    showInstitutionInHeader: showInstitutionInHeader !== undefined ? !!showInstitutionInHeader : true,
    showMottoInHeader: showMottoInHeader !== undefined ? !!showMottoInHeader : true,
    createdAt: new Date().toISOString()
  };

  db.mutate(data => {
    data.schools.push(newSchool);

    // If headmaster login credentials provided, create headmaster user
    if (hmUsername && hmPassword) {
      const hmUser: User = {
        id: `user-hm-${Date.now()}`,
        username: hmUsername.trim(),
        password: hmPassword,
        role: 'headmaster',
        name: headmasterName || 'मुख्याध्यापक',
        schoolId,
        institutionId: institutionId || undefined,
        active: true,
        createdAt: new Date().toISOString()
      };
      data.users.push(hmUser);
    }
  });

  logAudit(req.user!.id, req.user!.name, 'नवीन शाळा नोंदणी', `शाळा तयार केली: ${name}`);
  res.status(201).json(newSchool);
});

app.put('/api/admin/schools/:id', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { institutionId, name, address, udiseNo, logoUrl, headmasterName, contact, academicYear, showInstitutionInHeader, showMottoInHeader } = req.body;

  let updated: School | null = null;
  db.mutate(data => {
    const s = data.schools.find(sch => sch.id === id);
    if (s) {
      if (name) s.name = name;
      if (address) s.address = address;
      if (udiseNo !== undefined) s.udiseNo = udiseNo;
      if (logoUrl !== undefined) s.logoUrl = logoUrl;
      if (headmasterName !== undefined) s.headmasterName = headmasterName;
      if (contact !== undefined) s.contact = contact;
      if (academicYear) s.academicYear = academicYear;
      if (institutionId !== undefined) s.institutionId = institutionId || undefined;
      if (showInstitutionInHeader !== undefined) s.showInstitutionInHeader = !!showInstitutionInHeader;
      if (showMottoInHeader !== undefined) s.showMottoInHeader = !!showMottoInHeader;
      updated = s;
    }
  });

  if (!updated) return res.status(404).json({ error: 'शाळा सापडली नाही.' });
  logAudit(req.user!.id, req.user!.name, 'शाळा माहिती संपादन', `शाळा अद्ययावत केली: ${(updated as School).name}`);
  res.json(updated);
});

// Delete School (Admin)
app.delete('/api/admin/schools/:id', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  let schoolName = '';

  db.mutate(data => {
    const idx = data.schools.findIndex(s => s.id === id);
    if (idx !== -1) {
      schoolName = data.schools[idx].name;
      // Find teachers in this school
      const schoolTeachers = data.teachers.filter(t => t.schoolId === id);
      const teacherUserIds = new Set(schoolTeachers.map(t => t.userId));

      // Remove teachers and user accounts
      data.teachers = data.teachers.filter(t => t.schoolId !== id);
      data.users = data.users.filter(u => u.schoolId !== id && !teacherUserIds.has(u.id));

      // Remove diaries, leaves, holidays
      data.diaries = data.diaries.filter(d => d.schoolId !== id);
      data.leaves = data.leaves.filter(l => l.schoolId !== id);
      data.holidays = data.holidays.filter(h => h.schoolId !== id);

      // Remove school
      data.schools.splice(idx, 1);
    }
  });

  if (!schoolName) return res.status(404).json({ error: 'शाळा सापडली नाही.' });
  logAudit(req.user!.id, req.user!.name, 'शाळा हटवली', `प्रशासकाने शाळा व संबंधित सर्व खाती हटवली: ${schoolName}`);
  res.json({ success: true, message: `${schoolName} ही शाळा आणि संबंधित खाती यशस्वीरित्या हटवण्यात आली.` });
});

// Headmaster accounts management
app.get('/api/admin/headmasters', authMiddleware, requireRole('admin'), (req: Request, res: Response) => {
  const data = db.getData();
  const hms = data.users.filter(u => u.role === 'headmaster').map(u => {
    const school = data.schools.find(s => s.id === u.schoolId);
    const inst = school?.institutionId ? data.institutions.find(i => i.id === school.institutionId) : null;
    return {
      ...u,
      password: '', // hide
      schoolName: school?.name || 'शाळा जोडलेली नाही',
      institutionName: inst?.name || 'स्वतंत्र'
    };
  });
  res.json(hms);
});

app.post('/api/admin/headmasters', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const { username, password, name, schoolId } = req.body;
  if (!username || !password || !name || !schoolId) {
    return res.status(400).json({ error: 'सर्व फील्ड आवश्यक आहेत.' });
  }

  const data = db.getData();
  if (data.users.some(u => u.username.toLowerCase() === username.trim().toLowerCase())) {
    return res.status(400).json({ error: 'हे युजरनेम आधीच वापरले गेले आहे.' });
  }

  const school = data.schools.find(s => s.id === schoolId);
  const newHM: User = {
    id: `user-hm-${Date.now()}`,
    username: username.trim(),
    password,
    role: 'headmaster',
    name,
    schoolId,
    institutionId: school?.institutionId,
    active: true,
    createdAt: new Date().toISOString()
  };

  db.mutate(d => {
    d.users.push(newHM);
    if (school) {
      school.headmasterName = name;
    }
  });

  logAudit(req.user!.id, req.user!.name, 'नवीन मुख्याध्यापक खाते', `मुख्याध्यापक खाते तयार केले: ${name} (${username})`, schoolId);
  res.status(201).json({ success: true, message: 'मुख्याध्यापक खाते यशस्वीरित्या तयार झाले.' });
});

app.post('/api/admin/headmasters/:id/reset-password', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { newPassword } = req.body;
  if (!newPassword) return res.status(400).json({ error: 'नवीन पासवर्ड आवश्यक आहे.' });

  db.mutate(data => {
    const u = data.users.find(usr => usr.id === id && usr.role === 'headmaster');
    if (u) {
      u.password = newPassword;
      logAudit(req.user!.id, req.user!.name, 'मुख्याध्यापक पासवर्ड रीसेट', `${u.name} यांचा पासवर्ड रीसेट केला.`, u.schoolId);
    }
  });

  res.json({ success: true, message: 'पासवर्ड यशस्वीरित्या रीसेट करण्यात आला आहे.' });
});

app.put('/api/admin/headmasters/:id/toggle-status', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  let status = false;

  db.mutate(data => {
    const u = data.users.find(usr => usr.id === id && usr.role === 'headmaster');
    if (u) {
      u.active = !u.active;
      status = u.active;
      logAudit(req.user!.id, req.user!.name, 'मुख्याध्यापक खाते स्थिती बदल', `${u.name} खाते ${u.active ? 'सक्रिय' : 'निष्क्रिय'} केले.`, u.schoolId);
    }
  });

  res.json({ success: true, active: status });
});

app.get('/api/admin/audit-logs', authMiddleware, requireRole('admin'), (req: Request, res: Response) => {
  res.json(db.getData().auditLogs.slice(0, 100));
});

// ======================== CREDENTIALS DIRECTORY (ADMIN ONLY) ========================
app.get('/api/admin/credentials-directory', authMiddleware, requireRole('admin'), (req: Request, res: Response) => {
  const data = db.getData();

  const credentialsList = data.users.map(u => {
    let school = data.schools.find(s => s.id === u.schoolId);
    let inst = school?.institutionId ? data.institutions.find(i => i.id === school.institutionId) : null;
    if (!inst && u.institutionId) {
      inst = data.institutions.find(i => i.id === u.institutionId) || null;
    }
    const teacher = u.role === 'teacher' ? data.teachers.find(t => t.userId === u.id || t.id === u.teacherId) : null;

    let roleLabel = 'इतर';
    if (u.role === 'admin') roleLabel = 'मुख्य प्रशासक (Super Admin)';
    else if (u.role === 'headmaster') roleLabel = 'मुख्याध्यापक / शाळा';
    else if (u.role === 'teacher') roleLabel = 'सहायक शिक्षक';

    return {
      id: u.id,
      role: u.role,
      roleLabel,
      username: u.username,
      password: u.password || '',
      name: teacher?.fullName || u.name,
      schoolId: u.schoolId || teacher?.schoolId || '',
      schoolName: school?.name || (u.role === 'admin' ? 'सर्व शाळा व संस्था' : 'शाळा जोडलेली नाही'),
      udiseNo: school?.udiseNo || '-',
      institutionId: inst?.id || '',
      institutionName: inst?.name || (u.role === 'admin' ? 'मुख्य कार्यालय' : 'स्वतंत्र शाळा'),
      active: u.active !== undefined ? u.active : true,
      mobile: teacher?.mobile || school?.contact || '-',
      designation: teacher?.designation || (u.role === 'headmaster' ? 'मुख्याध्यापक' : u.role === 'admin' ? 'प्रशासक' : '-'),
      empNo: teacher?.empNo || '-',
      subjects: teacher ? (Array.isArray(teacher.subjects) ? teacher.subjects.join(', ') : teacher.subjects) : '-',
      classes: teacher ? (Array.isArray(teacher.classes) ? teacher.classes.join(', ') : teacher.classes) : '-',
      createdAt: u.createdAt
    };
  });

  // Sort by role: admin first, then headmaster, then teacher, then by schoolName and name
  credentialsList.sort((a, b) => {
    const roleOrder: Record<string, number> = { admin: 1, headmaster: 2, teacher: 3 };
    const rDiff = (roleOrder[a.role] || 4) - (roleOrder[b.role] || 4);
    if (rDiff !== 0) return rDiff;
    return a.name.localeCompare(b.name, 'mr');
  });

  res.json({
    credentials: credentialsList,
    total: credentialsList.length,
    institutionsCount: data.institutions.length,
    schoolsCount: data.schools.length,
    headmastersCount: data.users.filter(u => u.role === 'headmaster').length,
    teachersCount: data.users.filter(u => u.role === 'teacher').length
  });
});

// ======================== ADMIN TEACHERS MANAGEMENT ========================

// List all teachers for admin
app.get('/api/admin/teachers', authMiddleware, requireRole('admin'), (req: Request, res: Response) => {
  const data = db.getData();
  const teachersWithDetails = data.teachers.map(t => {
    const school = data.schools.find(s => s.id === t.schoolId);
    const inst = school?.institutionId ? data.institutions.find(i => i.id === school.institutionId) : null;
    const user = data.users.find(u => u.id === t.userId);
    return {
      ...t,
      schoolName: school?.name || 'शाळा जोडलेली नाही',
      institutionName: inst?.name || 'स्वतंत्र शाळा',
      username: user?.username || t.username,
      active: user?.active !== undefined ? user.active : t.active
    };
  });
  res.json(teachersWithDetails);
});

// Admin Add Teacher
app.post('/api/admin/teachers', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const { schoolId, fullName, empNo, designation, mobile, subjects, classes, sections, joiningDate, username, password } = req.body;
  if (!schoolId || !fullName || !username || !password) {
    return res.status(400).json({ error: 'शाळा, शिक्षकाचे नाव, युजरनेम आणि पासवर्ड आवश्यक आहेत.' });
  }

  const data = db.getData();
  const school = data.schools.find(s => s.id === schoolId);
  if (!school) return res.status(400).json({ error: 'निवडलेली शाळा सापडली नाही.' });

  if (data.users.some(u => u.username.toLowerCase() === username.trim().toLowerCase())) {
    return res.status(400).json({ error: 'हे युजरनेम आधीच वापरले गेले आहे. कृपया दुसरे युजरनेम निवडा.' });
  }

  const teacherId = `teacher-${Date.now()}`;
  const userId = `user-${Date.now()}`;
  const effectiveEmpNo = empNo && empNo.trim() ? empNo.trim() : `T-${Math.floor(1000 + Math.random() * 9000)}`;

  const newTeacher: Teacher = {
    id: teacherId,
    userId,
    schoolId,
    fullName: fullName.trim(),
    empNo: effectiveEmpNo,
    designation: designation || 'सहायक शिक्षक',
    mobile: mobile || '',
    subjects: Array.isArray(subjects) ? subjects : subjects ? subjects.split(',').map((s: string) => s.trim()) : ['मराठी'],
    classes: Array.isArray(classes) ? classes : classes ? classes.split(',').map((c: string) => c.trim()) : ['इ. ५ वी'],
    sections: Array.isArray(sections) ? sections : sections ? sections.split(',').map((s: string) => s.trim()) : ['अ'],
    username: username.trim(),
    joiningDate: joiningDate || new Date().toISOString().split('T')[0],
    active: true,
    createdAt: new Date().toISOString()
  };

  const newUser: User = {
    id: userId,
    username: username.trim(),
    password,
    role: 'teacher',
    name: fullName.trim(),
    schoolId,
    teacherId,
    active: true,
    createdAt: new Date().toISOString()
  };

  db.mutate(d => {
    d.teachers.push(newTeacher);
    d.users.push(newUser);
  });

  logAudit(req.user!.id, req.user!.name, 'शिक्षक नोंदणी (प्रशासक)', `प्रशासकाने शिक्षक जोडला: ${fullName} (${school.name})`, schoolId);
  res.status(201).json(newTeacher);
});

// Admin Delete Teacher
app.delete('/api/admin/teachers/:id', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  let teacherName = '';
  let schoolId = '';

  db.mutate(data => {
    const idx = data.teachers.findIndex(t => t.id === id);
    if (idx !== -1) {
      const teacher = data.teachers[idx];
      teacherName = teacher.fullName;
      schoolId = teacher.schoolId;
      // remove associated user account
      data.users = data.users.filter(u => u.id !== teacher.userId);
      // remove teacher
      data.teachers.splice(idx, 1);
    }
  });

  if (!teacherName) return res.status(404).json({ error: 'शिक्षक सापडला नाही.' });
  logAudit(req.user!.id, req.user!.name, 'शिक्षक खाते हटवले (प्रशासक)', `${teacherName} यांचे खाते प्रशासकाने हटवले.`, schoolId);
  res.json({ success: true, message: `${teacherName} यांचे खाते यशस्वीरित्या हटवण्यात आले आहे.` });
});

// Admin Update Teacher
app.put('/api/admin/teachers/:id', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { schoolId, fullName, empNo, designation, mobile, subjects, classes, sections, joiningDate } = req.body;

  let updatedTeacher: Teacher | null = null;
  db.mutate(data => {
    const t = data.teachers.find(tch => tch.id === id);
    if (t) {
      if (schoolId) t.schoolId = schoolId;
      if (fullName) t.fullName = fullName;
      if (empNo) t.empNo = empNo;
      if (designation) t.designation = designation;
      if (mobile !== undefined) t.mobile = mobile;
      if (subjects) t.subjects = Array.isArray(subjects) ? subjects : subjects.split(',').map((s: string) => s.trim());
      if (classes) t.classes = Array.isArray(classes) ? classes : classes.split(',').map((c: string) => c.trim());
      if (sections) t.sections = Array.isArray(sections) ? sections : sections.split(',').map((s: string) => s.trim());
      if (joiningDate !== undefined) t.joiningDate = joiningDate;
      updatedTeacher = t;

      const u = data.users.find(usr => usr.id === t.userId);
      if (u) {
        if (fullName) u.name = fullName;
        if (schoolId) u.schoolId = schoolId;
      }
    }
  });

  if (!updatedTeacher) return res.status(404).json({ error: 'शिक्षक सापडला नाही.' });
  logAudit(req.user!.id, req.user!.name, 'शिक्षक माहिती संपादन (प्रशासक)', `${(updatedTeacher as Teacher).fullName} यांची माहिती अद्ययावत केली.`);
  res.json(updatedTeacher);
});

// Admin Reset Teacher Password (फक्त प्रशासक शिक्षक व मुख्याध्यापकांचा पासवर्ड रीसेट करू शकतो)
app.post('/api/admin/teachers/:id/reset-password', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { newPassword } = req.body;
  if (!newPassword || newPassword.length < 4) {
    return res.status(400).json({ error: 'नवीन पासवर्ड आवश्यक आहे (किमान ४ अक्षरे).' });
  }

  let teacherName = '';
  let schoolId = '';
  db.mutate(data => {
    const t = data.teachers.find(tch => tch.id === id);
    if (t) {
      teacherName = t.fullName;
      schoolId = t.schoolId;
      const u = data.users.find(usr => usr.id === t.userId);
      if (u) {
        u.password = newPassword;
      }
    }
  });

  if (!teacherName) return res.status(404).json({ error: 'शिक्षक सापडला नाही.' });
  logAudit(req.user!.id, req.user!.name, 'शिक्षक पासवर्ड रीसेट (प्रशासक)', `${teacherName} यांचा पासवर्ड मुख्य प्रशासकाने रीसेट केला.`, schoolId);
  res.json({ success: true, message: `${teacherName} यांचा पासवर्ड यशस्वीरित्या रीसेट करण्यात आला आहे.` });
});

// ======================== APP CREATOR / DEVELOPER INFO ========================

app.get('/api/app-info', (req: Request, res: Response) => {
  const data = db.getData();
  res.json(data.appInfo);
});

app.post('/api/app-info/photo', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const { photoUrl } = req.body;
  if (!photoUrl || typeof photoUrl !== 'string') {
    return res.status(400).json({ error: 'अवैध फोटो डेटा.' });
  }
  let updatedInfo: any = null;
  db.mutate(data => {
    data.appInfo = {
      ...data.appInfo,
      photoUrl
    };
    updatedInfo = data.appInfo;
  });
  logAudit(req.user!.id, req.user!.name, 'अ‍ॅप विकसक फोटो अद्ययावत', 'प्रशासकाने अ‍ॅप निर्मिती व विकसक फोटो बदलला.');
  res.json({ success: true, appInfo: updatedInfo });
});

app.post('/api/app-info/logo', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const { logoUrl } = req.body;
  let updatedInfo: any = null;
  db.mutate(data => {
    data.appInfo = {
      ...data.appInfo,
      appLogoUrl: logoUrl || ''
    };
    updatedInfo = data.appInfo;
  });
  logAudit(req.user!.id, req.user!.name, 'अ‍ॅप लोगो अद्ययावत', 'प्रशासकाने अ‍ॅपचा अधिकृत लोगो (App Logo) बदलला किंवा अद्ययावत केला.');
  res.json({ success: true, appInfo: updatedInfo });
});

app.put('/api/admin/app-info', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const update = req.body;
  let updatedInfo: any = null;

  db.mutate(data => {
    data.appInfo = {
      ...data.appInfo,
      ...update
    };
    updatedInfo = data.appInfo;
  });

  logAudit(req.user!.id, req.user!.name, 'अ‍ॅप विकसक माहिती अद्ययावत', 'प्रशासकाने अ‍ॅप निर्मिती व विकसक तपशील अद्ययावत केले.');
  res.json(updatedInfo);
});

// ======================== HEADMASTER ROUTES ========================

// Headmaster dashboard statistics
app.get('/api/hm/dashboard-stats', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const data = db.getData();

  const teachers = data.teachers.filter(t => t.schoolId === schoolId);
  const activeTeachers = teachers.filter(t => t.active);
  const schoolDiaries = data.diaries.filter(d => d.schoolId === schoolId);
  const schoolLeaves = data.leaves.filter(l => l.schoolId === schoolId);

  // Today's entries
  const today = new Date().toISOString().split('T')[0];
  const todayDiaries = schoolDiaries.filter(d => d.date === today);
  const todayTeacherIds = new Set(todayDiaries.map(d => d.teacherId));

  const submittedTeachersCount = todayTeacherIds.size;
  const pendingTeachersCount = Math.max(0, activeTeachers.length - submittedTeachersCount);

  // Remarks pending (entries without remarks)
  const pendingRemarksCount = schoolDiaries.filter(d => !d.hmRemark).length;

  res.json({
    totalTeachers: teachers.length,
    activeTeachers: activeTeachers.length,
    submittedToday: submittedTeachersCount,
    pendingToday: pendingTeachersCount,
    totalDiaries: schoolDiaries.length,
    pendingRemarks: pendingRemarksCount,
    totalLeaves: schoolLeaves.length,
    pendingLeaves: schoolLeaves.filter(l => l.status === 'pending').length,
    recentDiaries: schoolDiaries.slice(0, 5)
  });
});

// Headmaster school info
app.get('/api/hm/school', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const data = db.getData();
  const school = data.schools.find(s => s.id === schoolId);
  const institution = school?.institutionId ? data.institutions.find(i => i.id === school.institutionId) : null;
  res.json({ school, institution });
});

app.put('/api/hm/school', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const { name, address, udiseNo, logoUrl, contact, academicYear, showInstitutionInHeader, showMottoInHeader } = req.body;

  let updatedSchool: School | null = null;
  db.mutate(data => {
    const s = data.schools.find(sch => sch.id === schoolId);
    if (s) {
      if (name) s.name = name;
      if (address) s.address = address;
      if (udiseNo !== undefined) s.udiseNo = udiseNo;
      if (logoUrl !== undefined) s.logoUrl = logoUrl;
      if (contact !== undefined) s.contact = contact;
      if (academicYear) s.academicYear = academicYear;
      if (showInstitutionInHeader !== undefined) s.showInstitutionInHeader = !!showInstitutionInHeader;
      if (showMottoInHeader !== undefined) s.showMottoInHeader = !!showMottoInHeader;
      updatedSchool = s;
    }
  });

  logAudit(req.user!.id, req.user!.name, 'शाळा माहिती अद्ययावत', `मुख्याध्यापकांनी शाळेची माहिती बदलली.`, schoolId);
  res.json(updatedSchool);
});

// Headmaster teachers management
app.get('/api/hm/teachers', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const teachers = db.getData().teachers.filter(t => t.schoolId === schoolId);
  res.json(teachers);
});

app.post('/api/hm/teachers', authMiddleware, requireRole('headmaster'), (_req: AuthRequest, res: Response) => {
  return res.status(403).json({ 
    error: 'नवीन शिक्षक जोडण्याचा अधिकार फक्त सर्वोच्च प्रशासकाकडे (Admin) आहे. कृपया संस्था/प्रशासकाशी संपर्क साधा.' 
  });
});

// Delete teacher endpoint for headmaster
app.delete('/api/hm/teachers/:id', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const { id } = req.params;

  let teacherName = '';
  db.mutate(data => {
    const idx = data.teachers.findIndex(t => t.id === id && t.schoolId === schoolId);
    if (idx !== -1) {
      const teacher = data.teachers[idx];
      teacherName = teacher.fullName;
      // remove associated user account
      data.users = data.users.filter(u => u.id !== teacher.userId);
      // remove teacher
      data.teachers.splice(idx, 1);
    }
  });

  if (!teacherName) return res.status(404).json({ error: 'शिक्षक सापडला नाही.' });
  logAudit(req.user!.id, req.user!.name, 'शिक्षक खाते हटवले', `${teacherName} यांचे खाते कायमस्वरूपी हटवले.`, schoolId);
  res.json({ success: true, message: `${teacherName} यांचे खाते हटवण्यात आले आहे.` });
});

app.put('/api/hm/teachers/:id', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const { id } = req.params;
  const { fullName, empNo, designation, mobile, subjects, classes, sections, joiningDate } = req.body;

  let updatedTeacher: Teacher | null = null;
  db.mutate(data => {
    const t = data.teachers.find(tch => tch.id === id && tch.schoolId === schoolId);
    if (t) {
      if (fullName) t.fullName = fullName;
      if (empNo) t.empNo = empNo;
      if (designation) t.designation = designation;
      if (mobile !== undefined) t.mobile = mobile;
      if (subjects) t.subjects = Array.isArray(subjects) ? subjects : subjects.split(',').map((s: string) => s.trim());
      if (classes) t.classes = Array.isArray(classes) ? classes : classes.split(',').map((c: string) => c.trim());
      if (sections) t.sections = Array.isArray(sections) ? sections : sections.split(',').map((s: string) => s.trim());
      if (joiningDate !== undefined) t.joiningDate = joiningDate;
      updatedTeacher = t;

      // Update user name as well
      const u = data.users.find(usr => usr.id === t.userId);
      if (u && fullName) u.name = fullName;
    }
  });

  if (!updatedTeacher) return res.status(404).json({ error: 'शिक्षक सापडला नाही.' });
  logAudit(req.user!.id, req.user!.name, 'शिक्षक माहिती संपादन', `शिक्षक माहिती बदलली: ${(updatedTeacher as Teacher).fullName}`, schoolId);
  res.json(updatedTeacher);
});

app.post('/api/hm/teachers/:id/reset-password', authMiddleware, (_req: AuthRequest, res: Response) => {
  return res.status(403).json({ error: 'शिक्षकांचा व मुख्याध्यापकांचा पासवर्ड केवळ मुख्य प्रशासक (Admin) द्वारेच बदलला जाऊ शकतो.' });
});

app.put('/api/hm/teachers/:id/toggle-status', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const { id } = req.params;
  let status = false;
  let teacherName = '';

  db.mutate(data => {
    const t = data.teachers.find(tch => tch.id === id && tch.schoolId === schoolId);
    if (t) {
      t.active = !t.active;
      status = t.active;
      teacherName = t.fullName;
      const u = data.users.find(usr => usr.id === t.userId);
      if (u) u.active = t.active;
    }
  });

  if (!teacherName) return res.status(404).json({ error: 'शिक्षक सापडला नाही.' });
  logAudit(req.user!.id, req.user!.name, 'शिक्षक खाते स्थिती बदल', `${teacherName} खाते ${status ? 'सक्रिय' : 'निष्क्रिय'} केले.`, schoolId);
  res.json({ success: true, active: status });
});

// Headmaster Diaries View & Remarks
app.get('/api/hm/diaries', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const { teacherId, startDate, endDate, className, subject, remarkStatus } = req.query;

  let list = db.getData().diaries.filter(d => d.schoolId === schoolId);

  if (teacherId && teacherId !== 'all') {
    list = list.filter(d => d.teacherId === teacherId);
  }
  if (startDate) {
    list = list.filter(d => d.date >= String(startDate));
  }
  if (endDate) {
    list = list.filter(d => d.date <= String(endDate));
  }
  if (className && className !== 'all') {
    list = list.filter(d => d.className === className);
  }
  if (subject && subject !== 'all') {
    list = list.filter(d => d.subject === subject);
  }
  if (remarkStatus === 'pending') {
    list = list.filter(d => !d.hmRemark);
  } else if (remarkStatus === 'remarked') {
    list = list.filter(d => !!d.hmRemark);
  }

  // Sort descending by date, then period
  list.sort((a, b) => b.date.localeCompare(a.date) || b.periodNo - a.periodNo);

  res.json(list);
});

app.post('/api/hm/diaries/:id/remark', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const { id } = req.params;
  const { remark } = req.body;

  if (!remark || !remark.trim()) {
    return res.status(400).json({ error: 'शेरा मजकूर आवश्यक आहे.' });
  }

  let updatedDiary: TeachingDiaryEntry | null = null;
  db.mutate(data => {
    const d = data.diaries.find(dir => dir.id === id && dir.schoolId === schoolId);
    if (d) {
      d.hmRemark = remark.trim();
      d.hmRemarkDate = new Date().toISOString();
      d.hmName = req.user!.name;
      updatedDiary = d;

      // Add to remarks history
      data.remarks.push({
        id: `rem-${Date.now()}`,
        diaryId: d.id,
        schoolId,
        headmasterId: req.user!.id,
        headmasterName: req.user!.name,
        remark: remark.trim(),
        createdAt: new Date().toISOString()
      });
    }
  });

  if (!updatedDiary) return res.status(404).json({ error: 'तासिका नोंद सापडली नाही.' });
  logAudit(req.user!.id, req.user!.name, 'तासिका नोंदीवर शेरा दिला', `तासिका नोंद ${id} वर मुख्याध्यापक शेरा नोंदवला.`, schoolId);
  res.json(updatedDiary);
});

app.post('/api/hm/diaries/:id/toggle-lock', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const { id } = req.params;

  let status = false;
  db.mutate(data => {
    const d = data.diaries.find(dir => dir.id === id && dir.schoolId === schoolId);
    if (d) {
      d.isLocked = !d.isLocked;
      status = !!d.isLocked;
    }
  });

  res.json({ success: true, isLocked: status });
});

// Headmaster Leaves Review
app.get('/api/hm/leaves', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const leaves = db.getData().leaves.filter(l => l.schoolId === schoolId);
  leaves.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(leaves);
});

app.post('/api/hm/leaves/:id/review', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const { id } = req.params;
  const { status, headmasterRemark } = req.body;

  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'अवैध स्थिती.' });
  }

  let updatedLeave: LeaveRecord | null = null;
  db.mutate(data => {
    const l = data.leaves.find(lv => lv.id === id && lv.schoolId === schoolId);
    if (l) {
      l.status = status;
      l.headmasterRemark = headmasterRemark || '';
      l.reviewedAt = new Date().toISOString();
      updatedLeave = l;
    }
  });

  if (!updatedLeave) return res.status(404).json({ error: 'रजेची नोंद सापडली नाही.' });
  logAudit(req.user!.id, req.user!.name, 'रजा प्रक्रिया केली', `रजा ${status === 'approved' ? 'मंजूर' : 'नामंजूर'} केली: ${(updatedLeave as LeaveRecord).teacherName}`, schoolId);
  res.json(updatedLeave);
});

// Headmaster Holidays & Calendar
app.get('/api/hm/holidays', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const holidays = db.getData().holidays.filter(h => h.schoolId === schoolId);
  res.json(holidays);
});

app.post('/api/hm/holidays', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const { date, title, description } = req.body;
  if (!date || !title) return res.status(400).json({ error: 'दिनांक आणि सुट्टीचे नाव आवश्यक आहे.' });

  const newHoliday: SchoolHoliday = {
    id: `hol-${Date.now()}`,
    schoolId,
    date,
    title,
    description: description || ''
  };

  db.mutate(d => d.holidays.push(newHoliday));
  res.status(201).json(newHoliday);
});

app.delete('/api/hm/holidays/:id', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const { id } = req.params;

  db.mutate(d => {
    d.holidays = d.holidays.filter(h => !(h.id === id && h.schoolId === schoolId));
  });

  res.json({ success: true });
});

// Headmaster Reports
app.get('/api/hm/reports', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const data = db.getData();

  const teachers = data.teachers.filter(t => t.schoolId === schoolId);
  const diaries = data.diaries.filter(d => d.schoolId === schoolId);
  const leaves = data.leaves.filter(l => l.schoolId === schoolId);

  // Per teacher summary
  const teacherStats = teachers.map(t => {
    const teacherDiaries = diaries.filter(d => d.teacherId === t.id);
    const teacherLeaves = leaves.filter(l => l.teacherId === t.id);
    const dates = teacherDiaries.map(d => d.date).sort();
    const lastDate = dates.length > 0 ? dates[dates.length - 1] : 'नोंद नाही';
    const pendingRemarks = teacherDiaries.filter(d => !d.hmRemark).length;

    return {
      teacherId: t.id,
      fullName: t.fullName,
      empNo: t.empNo,
      subjects: t.subjects,
      classes: t.classes,
      totalEntries: teacherDiaries.length,
      lastEntryDate: lastDate,
      pendingRemarks,
      totalLeaves: teacherLeaves.length,
      approvedLeaves: teacherLeaves.filter(l => l.status === 'approved').length
    };
  });

  res.json({
    teacherStats,
    totalDiaries: diaries.length,
    totalLeaves: leaves.length,
    holidays: data.holidays.filter(h => h.schoolId === schoolId)
  });
});

// Headmaster Daily Tachan Overview (All teachers for a date)
app.get('/api/hm/daily-tachan', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const date = (req.query.date as string) || new Date().toISOString().split('T')[0];
  const data = db.getData();

  const teachers = data.teachers.filter(t => t.schoolId === schoolId && t.active);
  const dayDiaries = data.diaries.filter(d => d.schoolId === schoolId && d.date === date);
  const dayLeaves = data.leaves.filter(l => l.schoolId === schoolId && l.startDate <= date && (l.endDate || l.startDate) >= date && l.status === 'approved');

  const result = teachers.map(t => {
    const teacherEntries = dayDiaries.filter(d => d.teacherId === t.id);
    teacherEntries.sort((a, b) => a.periodNo - b.periodNo);
    const leave = dayLeaves.find(l => l.teacherId === t.id);
    const hasRemark = teacherEntries.some(e => !!e.hmRemark);
    const hmRemark = teacherEntries.find(e => !!e.hmRemark)?.hmRemark || '';
    const hmName = teacherEntries.find(e => !!e.hmRemark)?.hmName || '';
    const isTeacherSigned = teacherEntries.some(e => e.teacherSigned);
    const teacherSignedAt = teacherEntries.find(e => e.teacherSigned)?.teacherSignedAt || '';
    const teacherSignature = teacherEntries.find(e => e.teacherSigned)?.teacherSignature || t.fullName;
    const isHMApproved = teacherEntries.some(e => e.hmApproved);
    const hmApprovedAt = teacherEntries.find(e => e.hmApproved)?.hmApprovedAt || '';
    const hmSignature = teacherEntries.find(e => e.hmApproved)?.hmSignature || '';
    const submissionStatus = isHMApproved ? 'approved' : (teacherEntries.length > 0 ? 'submitted' : 'draft');

    return {
      teacher: t,
      entries: teacherEntries,
      entryCount: teacherEntries.length,
      isOnLeave: !!leave,
      leaveDetails: leave || null,
      hasRemark,
      hmRemark,
      hmName,
      teacherSigned: isTeacherSigned,
      teacherSignedAt,
      teacherSignature,
      hmApproved: isHMApproved,
      hmApprovedAt,
      hmSignature,
      submissionStatus,
      status: leave ? 'रजा' : isHMApproved ? 'स्वाक्षरीसह मंजूर' : teacherEntries.length > 0 ? `${teacherEntries.length} तासिका भरल्या` : 'नोंद बाकी'
    };
  });

  res.json({
    date,
    totalTeachers: teachers.length,
    submittedCount: result.filter(r => r.entryCount > 0).length,
    approvedCount: result.filter(r => r.hmApproved).length,
    leaveCount: result.filter(r => r.isOnLeave).length,
    pendingCount: result.filter(r => r.entryCount === 0 && !r.isOnLeave).length,
    teachers: result
  });
});

// Headmaster approve daily tachan with digital signature (remark is optional!)
app.post('/api/hm/daily-tachan/approve', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const { teacherId, date, remark } = req.body;
  if (!teacherId || !date) {
    return res.status(400).json({ error: 'शिक्षक आणि दिनांक आवश्यक आहेत.' });
  }

  const hmName = req.user!.name;
  const now = new Date().toISOString();

  db.mutate(data => {
    const entries = data.diaries.filter(d => d.schoolId === schoolId && d.teacherId === teacherId && d.date === date);
    if (entries.length > 0) {
      entries.forEach(e => {
        e.hmApproved = true;
        e.hmApprovedAt = now;
        e.hmSignature = hmName;
        e.hmName = hmName;
        e.submissionStatus = 'approved';
        if (remark && remark.trim()) {
          e.hmRemark = remark.trim();
          e.hmRemarkDate = now;
        }
      });
    }
  });

  logAudit(req.user!.id, req.user!.name, 'दैनिक टाचण मंजूर', `${date} रोजीचे दैनिक टाचण मुख्याध्यापक सहीसह मंजूर केले.`, schoolId);
  res.json({ success: true, message: 'दैनिक टाचण स्वाक्षरीसह मंजूर करण्यात आले आणि शिक्षकांच्या डॅशबोर्डवर उपलब्ध झाले!' });
});

app.post('/api/hm/daily-tachan/remark', authMiddleware, requireRole('headmaster'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const { teacherId, date, remark } = req.body;
  if (!teacherId || !date) {
    return res.status(400).json({ error: 'शिक्षक आणि दिनांक आवश्यक आहेत.' });
  }

  const hmName = req.user!.name;
  const now = new Date().toISOString();
  db.mutate(data => {
    const entries = data.diaries.filter(d => d.schoolId === schoolId && d.teacherId === teacherId && d.date === date);
    if (entries.length > 0) {
      entries.forEach(e => {
        if (remark && remark.trim()) {
          e.hmRemark = remark.trim();
          e.hmRemarkDate = now;
        }
        e.hmName = hmName;
      });
    }
  });

  res.json({ success: true, message: 'मुख्याध्यापक शेरा जतन केला.' });
});

// ======================== TEACHER ROUTES ========================

// Teacher Dashboard
app.get('/api/teacher/dashboard-stats', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const teacherId = req.user!.teacherId!;
  const schoolId = req.user!.schoolId!;
  const data = db.getData();

  const teacherDiaries = data.diaries.filter(d => d.teacherId === teacherId);
  const today = new Date().toISOString().split('T')[0];
  const todayDiaries = teacherDiaries.filter(d => d.date === today);

  const teacherLeaves = data.leaves.filter(l => l.teacherId === teacherId);
  const remarkedDiaries = teacherDiaries.filter(d => !!d.hmRemark);

  res.json({
    totalDiaries: teacherDiaries.length,
    todayDiariesCount: todayDiaries.length,
    todayDiaries,
    totalLeaves: teacherLeaves.length,
    pendingLeaves: teacherLeaves.filter(l => l.status === 'pending').length,
    remarksReceived: remarkedDiaries.length,
    recentDiaries: teacherDiaries.slice(0, 5)
  });
});

// Teacher Diaries
app.get('/api/teacher/diaries', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const teacherId = req.user!.teacherId!;
  const { startDate, endDate, className, subject } = req.query;

  let list = db.getData().diaries.filter(d => d.teacherId === teacherId);

  if (startDate) list = list.filter(d => d.date >= String(startDate));
  if (endDate) list = list.filter(d => d.date <= String(endDate));
  if (className && className !== 'all') list = list.filter(d => d.className === className);
  if (subject && subject !== 'all') list = list.filter(d => d.subject === subject);

  list.sort((a, b) => b.date.localeCompare(a.date) || b.periodNo - a.periodNo);
  res.json(list);
});

// Teacher get daily tachan by date
app.get('/api/teacher/daily-tachan', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const teacherId = req.user!.teacherId!;
  const schoolId = req.user!.schoolId!;
  const date = (req.query.date as string) || new Date().toISOString().split('T')[0];
  const data = db.getData();

  const entries = data.diaries.filter(d => d.teacherId === teacherId && d.date === date);
  entries.sort((a, b) => a.periodNo - b.periodNo);

  const leave = data.leaves.find(l => l.teacherId === teacherId && l.startDate <= date && (l.endDate || l.startDate) >= date && l.status === 'approved');

  const firstEntry = entries[0];
  const isTeacherSigned = entries.some(e => e.teacherSigned);
  const isHMApproved = entries.some(e => e.hmApproved);

  res.json({
    date,
    entries,
    leave: leave || null,
    hmRemark: entries.find(e => !!e.hmRemark)?.hmRemark || '',
    hmName: entries.find(e => !!e.hmRemark)?.hmName || '',
    teacherSigned: isTeacherSigned,
    teacherSignedAt: firstEntry?.teacherSignedAt || '',
    teacherSignature: firstEntry?.teacherSignature || '',
    hmApproved: isHMApproved,
    hmApprovedAt: firstEntry?.hmApprovedAt || '',
    hmSignature: firstEntry?.hmSignature || '',
    submissionStatus: isHMApproved ? 'approved' : (entries.length > 0 ? 'submitted' : 'draft')
  });
});

// Teacher batch save daily tachan for a date
app.post('/api/teacher/daily-tachan', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const teacherId = req.user!.teacherId!;
  const schoolId = req.user!.schoolId!;
  const teacherName = req.user!.name;
  const { date, dayOfWeek, entries } = req.body;

  if (!date || !Array.isArray(entries)) {
    return res.status(400).json({ error: 'दिनांक व नोंदी आवश्यक आहेत.' });
  }

  const now = new Date().toISOString();
  db.mutate(data => {
    // Keep existing HM remarks/approvals if any
    const existingRemarksMap = new Map<number, { remark?: string; date?: string; name?: string; hmApproved?: boolean; hmApprovedAt?: string; hmSignature?: string }>();
    data.diaries.filter(d => d.teacherId === teacherId && d.date === date).forEach(d => {
      existingRemarksMap.set(d.periodNo, { 
        remark: d.hmRemark, 
        date: d.hmRemarkDate, 
        name: d.hmName,
        hmApproved: d.hmApproved,
        hmApprovedAt: d.hmApprovedAt,
        hmSignature: d.hmSignature
      });
    });

    // Remove existing entries for this teacher on this date
    data.diaries = data.diaries.filter(d => !(d.teacherId === teacherId && d.date === date));

    // Add each period that has subject, unitName or content
    entries.forEach((item: any) => {
      if (item.subject || item.unitName || item.content) {
        const existingData = existingRemarksMap.get(Number(item.periodNo));
        data.diaries.push({
          id: `diary-${Date.now()}-${Math.random().toString(36).substr(2, 4)}-${item.periodNo}`,
          schoolId,
          teacherId,
          teacherName,
          academicYear: item.academicYear || '2026-2027',
          date,
          dayOfWeek: dayOfWeek || 'सोमवार',
          periodNo: Number(item.periodNo),
          className: item.className || '',
          section: item.section || '',
          subject: item.subject || '',
          unitName: item.unitName || '',
          content: item.content || '',
          learningOutcomes: item.learningOutcomes || '',
          methods: item.methods || '',
          materials: item.materials || '',
          createdAt: now,
          updatedAt: now,
          teacherSigned: true,
          teacherSignedAt: now,
          teacherSignature: teacherName,
          submissionStatus: existingData?.hmApproved ? 'approved' : 'submitted',
          hmRemark: existingData?.remark,
          hmRemarkDate: existingData?.date,
          hmName: existingData?.name,
          hmApproved: existingData?.hmApproved,
          hmApprovedAt: existingData?.hmApprovedAt,
          hmSignature: existingData?.hmSignature
        });
      }
    });
  });

  logAudit(req.user!.id, req.user!.name, 'दैनिक टाचण वही सादर', `${date} रोजीचे दैनिक टाचण स्वाक्षरीसह मुख्याध्यापकांकडे सादर केले.`, schoolId);
  res.json({ success: true, message: 'दैनिक टाचण वही शिक्षकांच्या स्वाक्षरीसह यशस्वीरित्या जतन झाली व मुख्याध्यापकांच्या खात्याला सादर केली!' });
});

// Create new diary entry
app.post('/api/teacher/diaries', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const teacherId = req.user!.teacherId!;
  const schoolId = req.user!.schoolId!;
  const teacherName = req.user!.name;

  const {
    academicYear, date, dayOfWeek, periodNo,
    className, section, subject, unitName, content,
    learningOutcomes, methods, materials
  } = req.body;

  if (!date || !periodNo || !className || !subject || !unitName || !content) {
    return res.status(400).json({ error: 'दिनांक, तासिका क्रमांक, वर्ग, विषय, घटकाचे नाव व पाठ्यांश आवश्यक आहेत.' });
  }

  const periodNumber = Number(periodNo);
  const data = db.getData();

  // Check duplicate: same teacher, same date, same period number
  const existing = data.diaries.find(d => 
    d.teacherId === teacherId && 
    d.date === date && 
    d.periodNo === periodNumber
  );

  if (existing) {
    return res.status(400).json({ 
      error: `या दिनांकास (${date}) तासिका क्रमांक ${periodNumber} ची नोंद आधीच अस्तित्वात आहे. कृपया इतर तासिका क्रमांक निवडा किंवा आधीची नोंद संपादित करा.` 
    });
  }

  const newEntry: TeachingDiaryEntry = {
    id: `diary-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    schoolId,
    teacherId,
    teacherName,
    academicYear: academicYear || '2026-2027',
    date,
    dayOfWeek: dayOfWeek || 'सोमवार',
    periodNo: periodNumber,
    className,
    section: section || 'अ',
    subject,
    unitName,
    content,
    learningOutcomes: learningOutcomes || '',
    methods: methods || '',
    materials: materials || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  db.mutate(d => {
    d.diaries.unshift(newEntry);
  });

  logAudit(req.user!.id, req.user!.name, 'नवीन तासिका नोंद', `${date} तासिका क्र. ${periodNumber} (${subject}) नोंदवली.`, schoolId);
  res.status(201).json(newEntry);
});

// Edit diary entry
app.put('/api/teacher/diaries/:id', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const teacherId = req.user!.teacherId!;
  const { id } = req.params;
  const {
    className, section, subject, unitName, content,
    learningOutcomes, methods, materials
  } = req.body;

  let updated: TeachingDiaryEntry | null = null;
  let errorMsg = '';

  db.mutate(data => {
    const d = data.diaries.find(dir => dir.id === id && dir.teacherId === teacherId);
    if (!d) {
      errorMsg = 'तासिका नोंद सापडली नाही.';
      return;
    }
    if (d.isLocked) {
      errorMsg = 'मुख्याध्यापकांनी ही नोंद लॉक केली असल्याने संपादन करता येत नाही.';
      return;
    }

    if (className) d.className = className;
    if (section) d.section = section;
    if (subject) d.subject = subject;
    if (unitName) d.unitName = unitName;
    if (content) d.content = content;
    if (learningOutcomes !== undefined) d.learningOutcomes = learningOutcomes;
    if (methods !== undefined) d.methods = methods;
    if (materials !== undefined) d.materials = materials;
    d.updatedAt = new Date().toISOString();
    updated = d;
  });

  if (errorMsg) return res.status(400).json({ error: errorMsg });
  if (!updated) return res.status(404).json({ error: 'नोंद सापडली नाही.' });

  res.json(updated);
});

// Delete diary entry
app.delete('/api/teacher/diaries/:id', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const teacherId = req.user!.teacherId!;
  const { id } = req.params;

  let errorMsg = '';
  db.mutate(data => {
    const idx = data.diaries.findIndex(dir => dir.id === id && dir.teacherId === teacherId);
    if (idx === -1) {
      errorMsg = 'नोंद सापडली नाही.';
      return;
    }
    if (data.diaries[idx].isLocked) {
      errorMsg = 'ही नोंद मुख्याध्यापकांनी लॉक केली असल्याने हटवता येत नाही.';
      return;
    }
    data.diaries.splice(idx, 1);
  });

  if (errorMsg) return res.status(400).json({ error: errorMsg });
  res.json({ success: true, message: 'तासिका नोंद हटवली गेली.' });
});

// Teacher Leaves
app.get('/api/teacher/leaves', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const teacherId = req.user!.teacherId!;
  const leaves = db.getData().leaves.filter(l => l.teacherId === teacherId);
  leaves.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(leaves);
});

app.post('/api/teacher/leaves', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const teacherId = req.user!.teacherId!;
  const schoolId = req.user!.schoolId!;
  const teacherName = req.user!.name;

  const { startDate, endDate, leaveType, reason } = req.body;
  if (!startDate || !leaveType || !reason) {
    return res.status(400).json({ error: 'रजेचा दिनांक, प्रकार आणि कारण आवश्यक आहे.' });
  }

  const newLeave: LeaveRecord = {
    id: `leave-${Date.now()}`,
    schoolId,
    teacherId,
    teacherName,
    startDate,
    endDate: endDate || startDate,
    leaveType,
    reason,
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  db.mutate(d => d.leaves.unshift(newLeave));
  logAudit(req.user!.id, req.user!.name, 'रजेचा अर्ज केला', `${startDate} साठी ${leaveType} चा अर्ज केला.`, schoolId);
  res.status(201).json(newLeave);
});

// Teacher Holidays
app.get('/api/teacher/holidays', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const schoolId = req.user!.schoolId!;
  const holidays = db.getData().holidays.filter(h => h.schoolId === schoolId);
  res.json(holidays);
});

// ======================== STATIC & VITE SERVE ========================

async function start() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve('dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve('dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server started on http://0.0.0.0:${PORT}`);
  });
}

start();
