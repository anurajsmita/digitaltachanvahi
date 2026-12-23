import fs from 'fs';
import path from 'path';
import { 
  User, Institution, School, Teacher, 
  TeachingDiaryEntry, HeadmasterRemark, 
  LeaveRecord, SchoolHoliday, AuditLog,
  AppDeveloperInfo
} from '../src/types/index.ts';

export interface DatabaseSchema {
  users: User[];
  institutions: Institution[];
  schools: School[];
  teachers: Teacher[];
  diaries: TeachingDiaryEntry[];
  remarks: HeadmasterRemark[];
  leaves: LeaveRecord[];
  holidays: SchoolHoliday[];
  auditLogs: AuditLog[];
  appInfo: AppDeveloperInfo;
}

const DB_FILE = path.resolve(process.cwd(), 'data', 'teaching_diary.json');

// Ensure data directory exists
const dataDir = path.dirname(DB_FILE);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initial seed data with authentic Marathi school details
function getInitialData(): DatabaseSchema {
  const institution1: Institution = {
    id: 'inst-1',
    name: 'श्री छत्रपती शिवाजी शिक्षण प्रसारक मंडळ, पुणे',
    motto: 'ज्ञान, विज्ञान आणि सुसंस्कार यांतून प्रगती',
    logoUrl: '',
    address: 'सदाशिव पेठ, पुणे - ४११०३०',
    contact: '०२०-२४४५५६६७',
    createdAt: new Date().toISOString()
  };

  const school1: School = {
    id: 'school-1',
    institutionId: 'inst-1',
    name: 'छत्रपती शिवाजी विद्यालय व उच्च माध्यमिक विद्यालय, हडपसर, पुणे',
    address: 'हडपसर-मांजरी रोड, पुणे - ४११०२८',
    udiseNo: '27251800101',
    logoUrl: '',
    headmasterName: 'श्री. रमेश वि. पाटील (M.A., M.Ed.)',
    contact: '९८२२१२३४५६',
    academicYear: '2026-2027',
    showInstitutionInHeader: true,
    showMottoInHeader: true,
    createdAt: new Date().toISOString()
  };

  const school2: School = {
    id: 'school-2',
    name: 'सरस्वती विद्यामंदिर हायस्कूल, नाशिक (स्वतंत्र शाळा)',
    address: 'गंगापूर रोड, नाशिक - ४२२००२',
    udiseNo: '27200500202',
    logoUrl: '',
    headmasterName: 'सौ. वंदना रा. कुलकर्णी (M.Sc., B.Ed.)',
    contact: '९८२३४५६७८९',
    academicYear: '2026-2027',
    showInstitutionInHeader: false,
    showMottoInHeader: false,
    createdAt: new Date().toISOString()
  };

  const users: User[] = [
    {
      id: 'user-admin',
      username: 'admin',
      password: 'password123',
      role: 'admin',
      name: 'प्रशासक (मुख्य कार्यालय)',
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'user-hm-1',
      username: 'hm_pune',
      password: 'password123',
      role: 'headmaster',
      name: 'श्री. रमेश वि. पाटील',
      schoolId: 'school-1',
      institutionId: 'inst-1',
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'user-hm-2',
      username: 'hm_nashik',
      password: 'password123',
      role: 'headmaster',
      name: 'सौ. वंदना रा. कुलकर्णी',
      schoolId: 'school-2',
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'user-teacher-1',
      username: 'teacher_joshi',
      password: 'password123',
      role: 'teacher',
      name: 'सौ. सुजाता अ. जोशी',
      schoolId: 'school-1',
      teacherId: 'teacher-1',
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'user-teacher-2',
      username: 'teacher_deshmukh',
      password: 'password123',
      role: 'teacher',
      name: 'श्री. विजय स. देशमुख',
      schoolId: 'school-1',
      teacherId: 'teacher-2',
      active: true,
      createdAt: new Date().toISOString()
    }
  ];

  const teachers: Teacher[] = [
    {
      id: 'teacher-1',
      userId: 'user-teacher-1',
      schoolId: 'school-1',
      fullName: 'सौ. सुजाता अरुण जोशी',
      empNo: 'T-1042',
      designation: 'सहायक शिक्षक (भाषा)',
      mobile: '९८८१२३४५६७',
      subjects: ['मराठी', 'इंग्रजी'],
      classes: ['इ. ८ वी', 'इ. ९ वी'],
      sections: ['अ', 'ब'],
      username: 'teacher_joshi',
      joiningDate: '2015-06-15',
      active: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'teacher-2',
      userId: 'user-teacher-2',
      schoolId: 'school-1',
      fullName: 'श्री. विजय सुरेश देशमुख',
      empNo: 'T-1088',
      designation: 'सहायक शिक्षक (गणित व विज्ञान)',
      mobile: '९८९०१२३४५६',
      subjects: ['गणित', 'विज्ञान आणि तंत्रज्ञान'],
      classes: ['इ. ९ वी', 'इ. १० वी'],
      sections: ['अ', 'क'],
      username: 'teacher_deshmukh',
      joiningDate: '2018-08-01',
      active: true,
      createdAt: new Date().toISOString()
    }
  ];

  const todayStr = '2026-10-12';
  const yesterdayStr = '2026-10-11';
  const prevDateStr = '2026-10-10';

  const diaries: TeachingDiaryEntry[] = [
    {
      id: 'diary-1',
      schoolId: 'school-1',
      teacherId: 'teacher-1',
      teacherName: 'सौ. सुजाता अरुण जोशी',
      academicYear: '2026-2027',
      date: todayStr,
      dayOfWeek: 'सोमवार',
      periodNo: 1,
      className: 'इ. ९ वी',
      section: 'अ',
      subject: 'मराठी',
      unitName: 'पाठ क्र. ४ - उपास (पु. ल. देशपांडे)',
      content: 'लेखकाचा वजन कमी करण्याचा संकल्प, कुटुंबियांची प्रतिक्रिया व आहार नियंत्रण प्रसंग वाचन व चर्चा.',
      learningOutcomes: 'विद्यार्थी विनोदी साहित्यातील भाषिक सौंदर्य समजून घेतात व स्वतःच्या शब्दांत विचार मांडतात.',
      methods: 'प्रकट वाचन, व्याख्यान व प्रश्नोत्तरे पद्धती.',
      materials: 'पाठ्यपुस्तक, पु. ल. देशपांडे यांचे चित्र व शब्दार्थ तक्ता.',
      createdAt: `${todayStr}T09:15:00.000Z`,
      updatedAt: `${todayStr}T09:15:00.000Z`,
      hmRemark: 'उत्कृष्ट तासिका नियोजन. विद्यार्थ्यांचा सहभाग उल्लेखनीय.',
      hmRemarkDate: `${todayStr}T14:30:00.000Z`,
      hmName: 'श्री. रमेश वि. पाटील'
    },
    {
      id: 'diary-2',
      schoolId: 'school-1',
      teacherId: 'teacher-1',
      teacherName: 'सौ. सुजाता अरुण जोशी',
      academicYear: '2026-2027',
      date: todayStr,
      dayOfWeek: 'सोमवार',
      periodNo: 3,
      className: 'इ. ८ वी',
      section: 'ब',
      subject: 'इंग्रजी',
      unitName: 'Unit 2: The Boy Who Broke the Bank',
      content: 'Paragraph 1 to 3 reading, new vocabulary words discussion and comprehension questions.',
      learningOutcomes: 'Students learn new vocabulary and understand rumour spreading cause and effect.',
      methods: 'Interactive Reading & Group Discussion.',
      materials: 'Textbook, Flashcards with new words, Blackboard.',
      createdAt: `${todayStr}T11:45:00.000Z`,
      updatedAt: `${todayStr}T11:45:00.000Z`
    },
    {
      id: 'diary-3',
      schoolId: 'school-1',
      teacherId: 'teacher-2',
      teacherName: 'श्री. विजय सुरेश देशमुख',
      academicYear: '2026-2027',
      date: todayStr,
      dayOfWeek: 'सोमवार',
      periodNo: 2,
      className: 'इ. १० वी',
      section: 'अ',
      subject: 'गणित',
      unitName: 'प्रकरण २: वर्गसमीकरणे',
      content: 'वर्गसमीकरणाचे सामान्य रूप ax² + bx + c = 0 आणि अवयव पद्धतीने वर्गसमीकरण सोडवणे.',
      learningOutcomes: 'विद्यार्थी वर्गसमीकरण ओळखतात आणि अवयव पाडून मुळे (Roots) शोधू शकतात.',
      methods: 'समस्या निराकरण व फलक लेखन.',
      materials: 'पाठ्यपुस्तक, सूत्र तक्ता, आलेख फलक.',
      createdAt: `${todayStr}T10:30:00.000Z`,
      updatedAt: `${todayStr}T10:30:00.000Z`,
      hmRemark: 'विद्यार्थ्यांना गृहपाठाचा सराव अधिक द्यावा.',
      hmRemarkDate: `${todayStr}T15:00:00.000Z`,
      hmName: 'श्री. रमेश वि. पाटील'
    },
    {
      id: 'diary-4',
      schoolId: 'school-1',
      teacherId: 'teacher-1',
      teacherName: 'सौ. सुजाता अरुण जोशी',
      academicYear: '2026-2027',
      date: prevDateStr,
      dayOfWeek: 'शनिवार',
      periodNo: 2,
      className: 'इ. ९ वी',
      section: 'अ',
      subject: 'मराठी',
      unitName: 'कविता क्र. ३ - कीर्तीचा कठीण गाठू',
      content: 'संत नामदेव महाराजांचे विचार व भावानुवाद समजून घेणे.',
      learningOutcomes: 'कवितेचा आशय समजणे व काव्यसौंदर्य अनुभवणे.',
      methods: 'काव्यगायन व रसास्वाद पद्धती.',
      materials: 'पाठ्यपुस्तक, ऑडिओ क्लिप.',
      createdAt: `${prevDateStr}T10:00:00.000Z`,
      updatedAt: `${prevDateStr}T10:00:00.000Z`,
      hmRemark: 'छान नियोजन.',
      hmRemarkDate: `${prevDateStr}T16:00:00.000Z`,
      hmName: 'श्री. रमेश वि. पाटील'
    }
  ];

  const remarks: HeadmasterRemark[] = [
    {
      id: 'rem-1',
      diaryId: 'diary-1',
      schoolId: 'school-1',
      headmasterId: 'user-hm-1',
      headmasterName: 'श्री. रमेश वि. पाटील',
      remark: 'उत्कृष्ट तासिका नियोजन. विद्यार्थ्यांचा सहभाग उल्लेखनीय.',
      createdAt: `${todayStr}T14:30:00.000Z`
    },
    {
      id: 'rem-2',
      diaryId: 'diary-3',
      schoolId: 'school-1',
      headmasterId: 'user-hm-1',
      headmasterName: 'श्री. रमेश वि. पाटील',
      remark: 'विद्यार्थ्यांना गृहपाठाचा सराव अधिक द्यावा.',
      createdAt: `${todayStr}T15:00:00.000Z`
    }
  ];

  const leaves: LeaveRecord[] = [
    {
      id: 'leave-1',
      schoolId: 'school-1',
      teacherId: 'teacher-2',
      teacherName: 'श्री. विजय सुरेश देशमुख',
      startDate: '2026-10-15',
      endDate: '2026-10-15',
      leaveType: 'किरकोळ रजा (CL)',
      reason: 'कौटुंबिक महत्त्वाच्या कामासाठी एक दिवसाची रजा हवी आहे.',
      status: 'approved',
      headmasterRemark: 'रजा मंजूर करण्यात येत आहे. पर्यायी व्यवस्था करावी.',
      reviewedAt: '2026-10-12T11:00:00.000Z',
      createdAt: '2026-10-11T16:00:00.000Z'
    }
  ];

  const holidays: SchoolHoliday[] = [
    {
      id: 'hol-1',
      schoolId: 'school-1',
      date: '2026-10-02',
      title: 'महात्मा गांधी जयंती',
      description: 'शासकीय सुट्टी'
    },
    {
      id: 'hol-2',
      schoolId: 'school-1',
      date: '2026-10-19',
      title: 'दसरा / विजयादशमी',
      description: 'सणांची सार्वजनिक सुट्टी'
    },
    {
      id: 'hol-3',
      schoolId: 'school-1',
      date: '2026-11-08',
      title: 'दिवाळी सुट्टी प्रारंभ',
      description: 'दिवाळी सुट्टी'
    }
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'audit-1',
      schoolId: 'school-1',
      userId: 'user-admin',
      userName: 'प्रशासक (मुख्य कार्यालय)',
      action: 'संस्था व शाळा नोंदणी',
      details: 'श्री छत्रपती शिवाजी शिक्षण प्रसारक मंडळ व संबंधित शाळांची नोंदणी पूर्ण केली.',
      timestamp: new Date().toISOString()
    },
    {
      id: 'audit-2',
      schoolId: 'school-1',
      userId: 'user-hm-1',
      userName: 'श्री. रमेश वि. पाटील',
      action: 'शिक्षक खाते तयार केले',
      details: 'सौ. सुजाता अरुण जोशी व श्री. विजय सुरेश देशमुख यांची खाती सक्रिय केली.',
      timestamp: new Date().toISOString()
    }
  ];

  const defaultDeveloperInfo: AppDeveloperInfo = {
    developerName: 'श्री. राहुल जाधव (Rahul Jadhav)',
    role: 'सिस्टीम आर्किटेक्ट व मुख्य सॉफ्टवेअर अभियंता (Lead Full-Stack EdTech Developer)',
    organization: 'डिजिटल शालेय शिक्षण तंत्रज्ञान मंच, महाराष्ट्र',
    bio: 'शालेय शिक्षण, शिक्षक कार्यप्रणाली व तंत्रज्ञान संलग्नीकरणात विशेष कार्य. महाराष्ट्रातील सर्व शाळा व शिक्षकांना १००% मोफत, सुलभ, डिजिटल व पर्यावरणपूरक पेपरलेस टाचण वही मिळावी या हेतूने हे अ‍ॅप विकसित केले आहे.',
    vision: 'शिक्षकांचा दैनंदिन नोंदींचा व प्रशासकीय वेळेचा अपव्यय थांबवणे, तासिका नियोजनात पारदर्शकता आणणे, एका क्लिकवर परिपूर्ण शासकीय A4 प्रिंटिंग उपलब्ध करून देणे.',
    email: 'rj28915@gmail.com',
    phone: '+91 9975720818',
    whatsapp: '+91 9975720818',
    location: 'सोनी ता - मिरज, जि - सांगली, महाराष्ट्र, भारत',
    appVersion: 'v2.5.0 (मार्च २०२६)',
    releaseDate: 'मार्च २०२६',
    copyright: '© २०२६ सर्व हक्क सुरक्षित. महाराष्ट्र शालेय शिक्षण विभाग, शिक्षक व शाळांसाठी समर्पित.',
    photoUrl: '/assets/aistudio/new_my_9fb602da.png',
    appLogoUrl: '/assets/aistudio/Digital_Notebook_Marathi_App_Icon_c69137f9.png',
    features: [
      'दैनंदिन तासिका नोंदणी व नियोजन वही (Daily Teaching Diary)',
      'शासकीय मानकांनुसार परिपूर्ण A4 पोर्ट्रेट व लँडस्केप मुद्रण (A4 Print Ready)',
      'शाळा व संस्थेचा लोगो, ब्रीदवाक्य व UDISE क्रमांकासह शीर्षपट्टी',
      'मुख्याध्यापक ऑनलाइन संनियंत्रण, डिजिटल स्वाक्षरी व शेरा नोंद',
      'शिक्षक रजा अर्ज, रजा शिल्लक व मंजुरी कार्यप्रणाली (Leave Management)',
      'संस्था, शाळा, शिक्षक व मुख्याध्यापक खाते व्यवस्थापन व सुरक्षा (Admin Control)',
      'मराठी युनिकोड फॉन्ट सुसंगतता व उच्च दर्जाची PDF जनरेशन'
    ]
  };

  return {
    users,
    institutions: [institution1],
    schools: [school1, school2],
    teachers,
    diaries,
    remarks,
    leaves,
    holidays,
    auditLogs,
    appInfo: defaultDeveloperInfo
  };
}

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.load();
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        if (!parsed.appInfo) {
          parsed.appInfo = getInitialData().appInfo;
          this.save(parsed);
        } else {
          let modified = false;
          if (parsed.appInfo.developerName?.includes('सचिन')) {
            parsed.appInfo.developerName = 'श्री. राहुल जाधव (Rahul Jadhav)';
            modified = true;
          }
          if (!parsed.appInfo.email || parsed.appInfo.email.includes('sachin')) {
            parsed.appInfo.email = 'rj28915@gmail.com';
            modified = true;
          }
          if (!parsed.appInfo.phone || parsed.appInfo.phone.includes('98220')) {
            parsed.appInfo.phone = '+91 9975720818';
            parsed.appInfo.whatsapp = '+91 9975720818';
            modified = true;
          }
          if (!parsed.appInfo.appLogoUrl) {
            parsed.appInfo.appLogoUrl = '/assets/aistudio/Digital_Notebook_Marathi_App_Icon_c69137f9.png';
            modified = true;
          }
          if (!parsed.appInfo.photoUrl) {
            parsed.appInfo.photoUrl = '/assets/aistudio/new_my_9fb602da.png';
            modified = true;
          }
          if (typeof parsed.appInfo.bio === 'string' && parsed.appInfo.bio.includes('तासिका वही')) {
            parsed.appInfo.bio = parsed.appInfo.bio.replace(/तासिका वही/g, 'टाचण वही');
            modified = true;
          }
          if (modified) {
            this.save(parsed);
          }
        }
        return parsed;
      }
    } catch (e) {
      console.error('Error reading database file, resetting to initial seed:', e);
    }
    const initial = getInitialData();
    this.save(initial);
    return initial;
  }

  private save(data: DatabaseSchema) {
    try {
      const tempPath = `${DB_FILE}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
      fs.renameSync(tempPath, DB_FILE);
    } catch (e) {
      console.error('Error saving database:', e);
    }
  }

  public getData(): DatabaseSchema {
    return this.data;
  }

  public mutate(fn: (data: DatabaseSchema) => void): DatabaseSchema {
    fn(this.data);
    this.save(this.data);
    return this.data;
  }
}

export const db = new Database();
