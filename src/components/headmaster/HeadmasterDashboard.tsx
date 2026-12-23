import React, { useState, useEffect } from 'react';
import { 
  School as SchoolIcon, Users, BookOpen, MessageSquare, 
  Calendar, FileText, Printer, Settings, Plus, Edit, 
  Power, Lock, Unlock, CheckCircle2, XCircle, 
  AlertCircle, RefreshCw, X, Download, Filter, Search, Check,
  Trash2, ShieldCheck, Shield
} from 'lucide-react';
import { api } from '../../services/api.ts';
import { 
  School, Institution, Teacher, TeachingDiaryEntry, 
  LeaveRecord, SchoolHoliday 
} from '../../types/index.ts';
import { formatMarathiDate, formatDateTimeMarathi, toMarathiDigits, getMarathiDayOfWeek } from '../../utils/dateUtils.ts';
import { LogoUploader } from '../common/LogoUploader.tsx';
import { PrintDiaryView } from '../common/PrintDiaryView.tsx';
import { DailyTachanView, TeacherDailySheet } from '../common/DailyTachanView.tsx';

interface HeadmasterDashboardProps {
  initialSchool: School | null;
  initialInstitution: Institution | null;
}

export const HeadmasterDashboard: React.FC<HeadmasterDashboardProps> = ({
  initialSchool,
  initialInstitution
}) => {
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'daily_tachan' | 'teachers' | 'diaries' | 'leaves' | 'holidays' | 'reports' | 'pdf' | 'school_settings'
  >('daily_tachan');

  const todayDateStr = new Date().toISOString().split('T')[0];

  const [school, setSchool] = useState<School | null>(initialSchool);
  const [institution, setInstitution] = useState<Institution | null>(initialInstitution);
  const [stats, setStats] = useState<any>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [diaries, setDiaries] = useState<TeachingDiaryEntry[]>([]);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [holidays, setHolidays] = useState<SchoolHoliday[]>([]);
  const [reports, setReports] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', isError: false });

  // School-wide Daily Tachan (Excel screenshot format)
  const [dailyTachanDate, setDailyTachanDate] = useState(todayDateStr);
  const [dailyTachanData, setDailyTachanData] = useState<any>(null);
  const [showDailyPrintModal, setShowDailyPrintModal] = useState(false);
  const [dailyPrintSheets, setDailyPrintSheets] = useState<TeacherDailySheet[]>([]);
  const [selectedTeacherForDailyRemark, setSelectedTeacherForDailyRemark] = useState<any | null>(null);
  const [dailyRemarkText, setDailyRemarkText] = useState('');

  // Filter states for Diaries
  const [diaryFilter, setDiaryFilter] = useState({
    teacherId: 'all',
    startDate: '',
    endDate: '',
    className: 'all',
    subject: 'all',
    remarkStatus: 'all'
  });

  // Remark Modal
  const [selectedDiaryForRemark, setSelectedDiaryForRemark] = useState<TeachingDiaryEntry | null>(null);
  const [remarkText, setRemarkText] = useState('');

  // Teacher Modal
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [editTeacher, setEditTeacher] = useState<Teacher | null>(null);
  const [teacherForm, setTeacherForm] = useState({
    fullName: '',
    empNo: '',
    designation: 'सहायक शिक्षक',
    mobile: '',
    subjects: 'मराठी, इंग्रजी',
    classes: 'इ. ८ वी, इ. ९ वी',
    sections: 'अ, ब',
    username: '',
    password: '',
    joiningDate: ''
  });


  // Leave Review Modal
  const [selectedLeave, setSelectedLeave] = useState<LeaveRecord | null>(null);
  const [leaveStatus, setLeaveStatus] = useState<'approved' | 'rejected'>('approved');
  const [hmLeaveRemark, setHmLeaveRemark] = useState('');

  // Holiday Form
  const [holidayForm, setHolidayForm] = useState({ date: '', title: '', description: '' });

  // Print Modal
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printTeacherId, setPrintTeacherId] = useState<string>('all');
  const [printStartDate, setPrintStartDate] = useState('');
  const [printEndDate, setPrintEndDate] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [statsRes, schoolRes, teachersRes, diariesRes, leavesRes, holidaysRes, reportsRes] = await Promise.all([
        api.getHMDashboardStats(),
        api.getHMSchool(),
        api.getHMTeachers(),
        api.getHMDiaries(diaryFilter),
        api.getHMLeaves(),
        api.getHMHolidays(),
        api.getHMReports()
      ]);

      setStats(statsRes);
      setSchool(schoolRes.school);
      setInstitution(schoolRes.institution);
      setTeachers(teachersRes);
      setDiaries(diariesRes);
      setLeaves(leavesRes);
      setHolidays(holidaysRes);
      setReports(reportsRes);
    } catch (err: any) {
      setMsg({ text: err.message || 'माहिती लोड करताना त्रुटी आली.', isError: true });
    } finally {
      setLoading(false);
    }
  };

  const loadDailyTachan = async (targetDate: string) => {
    try {
      const res = await api.getHMDailyTachan(targetDate);
      setDailyTachanData(res);
    } catch (err: any) {
      console.warn('Daily tachan for school not found or failed to load:', err);
    }
  };

  useEffect(() => {
    loadData();
    loadDailyTachan(dailyTachanDate);
  }, []);

  const handleDailyDateChange = (newDate: string) => {
    setDailyTachanDate(newDate);
    loadDailyTachan(newDate);
  };

  const handleOpenSingleTeacherDailySheet = (teacherItem: any) => {
    const sheet: TeacherDailySheet = {
      teacher: teacherItem.teacher,
      teacherName: teacherItem.teacher.fullName,
      entries: teacherItem.entries || [],
      hmRemark: teacherItem.hmRemark || '',
      hmName: teacherItem.hmName || '',
      teacherSigned: teacherItem.teacherSigned,
      teacherSignedAt: teacherItem.teacherSignedAt,
      teacherSignature: teacherItem.teacherSignature,
      hmApproved: teacherItem.hmApproved,
      hmApprovedAt: teacherItem.hmApprovedAt,
      hmSignature: teacherItem.hmSignature,
      submissionStatus: teacherItem.submissionStatus
    };
    setDailyPrintSheets([sheet]);
    setShowDailyPrintModal(true);
  };

  const handleOpenAllTeachersDailySheet = () => {
    if (!dailyTachanData?.teachers) return;
    const sheets: TeacherDailySheet[] = dailyTachanData.teachers.map((item: any) => ({
      teacher: item.teacher,
      teacherName: item.teacher.fullName,
      entries: item.entries || [],
      hmRemark: item.hmRemark || '',
      hmName: item.hmName || '',
      teacherSigned: item.teacherSigned,
      teacherSignedAt: item.teacherSignedAt,
      teacherSignature: item.teacherSignature,
      hmApproved: item.hmApproved,
      hmApprovedAt: item.hmApprovedAt,
      hmSignature: item.hmSignature,
      submissionStatus: item.submissionStatus
    }));
    setDailyPrintSheets(sheets);
    setShowDailyPrintModal(true);
  };

  const handleApproveDailyTachan = async (teacherId: string, teacherName: string, optionalRemark?: string) => {
    try {
      await api.approveHMDailyTachan(teacherId, dailyTachanDate, optionalRemark);
      setMsg({ text: `${teacherName} यांची दैनिक टाचण स्वाक्षरीसह मंजूर केली आणि शिक्षकांच्या डॅशबोर्डला उपलब्ध झाली!`, isError: false });
      setSelectedTeacherForDailyRemark(null);
      setDailyRemarkText('');
      loadDailyTachan(dailyTachanDate);
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'टाचण मंजूर करताना त्रुटी आली.', isError: true });
    }
  };

  const handleDeleteTeacher = async (id: string, name: string) => {
    if (!window.confirm(`आपण खरोखर '${name}' यांचे शिक्षक खाते कायमस्वरूपी हटवू इच्छिता का? हे खाते हटवल्यानंतर पूर्ववत करता येणार नाही.`)) {
      return;
    }
    try {
      await api.deleteHMTeacher(id);
      setMsg({ text: `'${name}' यांचे शिक्षक खाते यशस्वीरित्या हटवण्यात आले आहे.`, isError: false });
      loadData();
      loadDailyTachan(dailyTachanDate);
    } catch (err: any) {
      setMsg({ text: err.message || 'शिक्षक हटवताना त्रुटी आली.', isError: true });
    }
  };

  const handleSaveTeacherDailyRemark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacherForDailyRemark) return;

    try {
      if (dailyRemarkText.trim()) {
        await api.addHMDailyTachanRemark(
          selectedTeacherForDailyRemark.teacher.id,
          dailyTachanDate,
          dailyRemarkText.trim()
        );
      }
      // Also approve & sign when submitted
      await api.approveHMDailyTachan(
        selectedTeacherForDailyRemark.teacher.id,
        dailyTachanDate,
        dailyRemarkText.trim()
      );
      setMsg({ text: `${selectedTeacherForDailyRemark.teacher.fullName} यांच्या दैनिक टाचणावर स्वाक्षरीसह शेरा नोंदवला व मंजूर केले!`, isError: false });
      setSelectedTeacherForDailyRemark(null);
      setDailyRemarkText('');
      loadDailyTachan(dailyTachanDate);
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'शेरा नोंदवताना त्रुटी.', isError: true });
    }
  };

  const handleApplyDiaryFilter = async () => {
    try {
      setLoading(true);
      const filtered = await api.getHMDiaries(diaryFilter);
      setDiaries(filtered);
    } catch (err: any) {
      setMsg({ text: err.message, isError: true });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveRemark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDiaryForRemark || !remarkText.trim()) return;

    try {
      await api.addHMRemark(selectedDiaryForRemark.id, remarkText.trim());
      setMsg({ text: 'मुख्याध्यापकांचा शेरा यशस्वीरित्या नोंदवला!', isError: false });
      setSelectedDiaryForRemark(null);
      setRemarkText('');
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'शेरा नोंदवताना त्रुटी.', isError: true });
    }
  };

  const handleToggleLock = async (diaryId: string) => {
    try {
      await api.toggleDiaryLock(diaryId);
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message, isError: true });
    }
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherForm.fullName) return;

    try {
      if (editTeacher) {
        await api.updateHMTeacher(editTeacher.id, {
          fullName: teacherForm.fullName,
          designation: teacherForm.designation,
          mobile: teacherForm.mobile,
          subjects: teacherForm.subjects.split(',').map(s => s.trim()),
          classes: teacherForm.classes.split(',').map(c => c.trim()),
          sections: teacherForm.sections.split(',').map(s => s.trim()),
          joiningDate: teacherForm.joiningDate
        });
        setMsg({ text: 'शिक्षकाची माहिती अद्ययावत केली!', isError: false });
      } else {
        await api.createHMTeacher({
          ...teacherForm,
          subjects: teacherForm.subjects.split(',').map(s => s.trim()),
          classes: teacherForm.classes.split(',').map(c => c.trim()),
          sections: teacherForm.sections.split(',').map(s => s.trim())
        });
        setMsg({ text: 'नवीन शिक्षक यशस्वीरित्या समाविष्ट केला!', isError: false });
      }
      setShowTeacherModal(false);
      setEditTeacher(null);
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'त्रुटी निर्माण झाली.', isError: true });
    }
  };


  const handleToggleTeacherStatus = async (teacherId: string) => {
    try {
      await api.toggleTeacherStatus(teacherId);
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message, isError: true });
    }
  };

  const handleReviewLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeave) return;

    try {
      await api.reviewHMLeave(selectedLeave.id, leaveStatus, hmLeaveRemark);
      setMsg({ text: `रजा अर्ज ${leaveStatus === 'approved' ? 'मंजूर' : 'नामंजूर'} केला!`, isError: false });
      setSelectedLeave(null);
      setHmLeaveRemark('');
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message, isError: true });
    }
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayForm.date || !holidayForm.title) return;

    try {
      await api.createHMHoliday(holidayForm);
      setHolidayForm({ date: '', title: '', description: '' });
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message, isError: true });
    }
  };

  const handleDeleteHoliday = async (id: string) => {
    try {
      await api.deleteHMHoliday(id);
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message, isError: true });
    }
  };

  const handleSaveSchoolInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!school) return;

    try {
      const updated = await api.updateHMSchool({
        name: school.name,
        address: school.address,
        udiseNo: school.udiseNo,
        logoUrl: school.logoUrl,
        contact: school.contact,
        academicYear: school.academicYear
      });
      setSchool(updated);
      setMsg({ text: 'शाळेची माहिती आणि लोगो यशस्वीरित्या जतन केला!', isError: false });
    } catch (err: any) {
      setMsg({ text: err.message, isError: true });
    }
  };

  // Get printable entries
  const getPrintableEntries = () => {
    let list = diaries;
    if (printTeacherId !== 'all') {
      list = list.filter(d => d.teacherId === printTeacherId);
    }
    if (printStartDate) {
      list = list.filter(d => d.date >= printStartDate);
    }
    if (printEndDate) {
      list = list.filter(d => d.date <= printEndDate);
    }
    return list;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="dashboard-screen-content space-y-6">
      {/* School Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {school?.logoUrl && (
            <img
              src={school.logoUrl}
              alt="School Logo"
              className="w-16 h-16 object-contain bg-white rounded-2xl p-1.5 border border-white/20 shadow-md"
            />
          )}
          <div>
            {institution?.name && (
              <p className="text-xs text-amber-300 font-semibold">{institution.name}</p>
            )}
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{school?.name}</h2>
            <p className="text-xs text-slate-300 mt-1">
              {school?.address} {school?.udiseNo ? `• UDISE क्र.: ${school.udiseNo}` : ''}
            </p>
          </div>
        </div>

        <button
          onClick={loadData}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>रिफ्रेश</span>
        </button>
      </div>

      {/* Feedback Message */}
      {msg.text && (
        <div className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between ${
          msg.isError ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
        }`}>
          <div className="flex items-center gap-2">
            {msg.isError ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
            <span>{msg.text}</span>
          </div>
          <button onClick={() => setMsg({ text: '', isError: false })} className="cursor-pointer">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Headmaster Navigation Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto gap-1 text-xs sm:text-sm font-semibold text-slate-600">
        <button
          onClick={() => setActiveTab('daily_tachan')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'daily_tachan' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <FileText size={16} className="text-amber-600" />
          <span className="font-extrabold text-indigo-900">दैनिक टाचण वही (शाळा स्तर)</span>
        </button>
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'dashboard' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <SchoolIcon size={16} />
          <span>डॅशबोर्ड</span>
        </button>
        <button
          onClick={() => setActiveTab('teachers')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'teachers' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <Users size={16} />
          <span>शिक्षक व्यवस्थापन ({teachers.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('diaries')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'diaries' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <BookOpen size={16} />
          <span>टाचण वही व शेरा</span>
        </button>
        <button
          onClick={() => setActiveTab('leaves')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'leaves' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <Calendar size={16} />
          <span>रजेच्या नोंदी ({leaves.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('holidays')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'holidays' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <Calendar size={16} />
          <span>सुट्ट्या व दिनदर्शिका</span>
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'reports' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <FileText size={16} />
          <span>रिपोर्ट व विश्लेषण</span>
        </button>
        <button
          onClick={() => setActiveTab('pdf')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'pdf' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <Printer size={16} />
          <span>PDF डाऊनलोड / प्रिंट</span>
        </button>
        <button
          onClick={() => setActiveTab('school_settings')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'school_settings' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <Settings size={16} />
          <span>शाळा सेटिंग्ज व लोगो</span>
        </button>
      </div>

      {/* TAB 0: SCHOOL-WIDE DAILY TACHAN VAHI */}
      {activeTab === 'daily_tachan' && (
        <div className="space-y-5">
          {/* Top Control Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                  <FileText className="text-indigo-600" size={20} />
                  <span>शाळेतील सर्व शिक्षकांची दैनिक टाचण वही तपासणी व PDF</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  प्रत्येक शिक्षकाची त्या दिवसाची स्वतंत्र टाचण किंवा शाळेतील सर्व शिक्षकांची एकत्रित PDF एका क्लिकवर डाऊनलोड करा.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenAllTeachersDailySheet}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer"
                  title="शाळेतील सर्व शिक्षकांची दैनिक टाचण एकत्र A4 नमुन्यात पहा व प्रिंट काढा / PDF डाऊनलोड करा"
                >
                  <Printer size={15} />
                  <span>सर्व शिक्षकांची एकत्रित दैनिक टाचण - प्रिंट प्रिव्ह्यू व प्रिंट</span>
                </button>
              </div>
            </div>

            {/* Date Picker & Day Status */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs items-center">
              <div>
                <label className="block font-bold text-slate-700 mb-1">दिनांक निवडा :</label>
                <input
                  type="date"
                  value={dailyTachanDate}
                  onChange={e => handleDailyDateChange(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white font-bold text-slate-900 focus:outline-hidden"
                />
              </div>

              <div>
                <span className="block font-bold text-slate-700 mb-1">वार (Day) :</span>
                <div className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-black text-indigo-900 text-sm">
                  {getMarathiDayOfWeek(dailyTachanDate)}
                </div>
              </div>

              <div>
                <span className="block font-bold text-slate-700 mb-1">टाचण सादर केलेले शिक्षक :</span>
                <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-lg font-bold text-xs inline-block">
                  {dailyTachanData?.submittedCount || 0} / {dailyTachanData?.totalTeachers || teachers.length} शिक्षक
                </span>
              </div>

              <div>
                <span className="block font-bold text-slate-700 mb-1">नोंद बाकी / रजा :</span>
                <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-lg font-bold text-xs inline-block">
                  बाकी: {dailyTachanData?.pendingCount || 0} • रजा: {dailyTachanData?.leaveCount || 0}
                </span>
              </div>
            </div>
          </div>

          {/* Teachers Daily Sheets Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900">
                शिक्षकनिहाय दैनिक टाचण स्थिती ({formatMarathiDate(dailyTachanDate)})
              </span>
              <span className="text-xs text-slate-500">
                एकूण {dailyTachanData?.teachers?.length || teachers.length} शिक्षक
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-900 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">शिक्षकाचे नाव</th>
                    <th className="px-4 py-3">शिकवले जाणारे विषय व वर्ग</th>
                    <th className="px-4 py-3 text-center">आजच्या तासिका स्थिती</th>
                    <th className="px-4 py-3">मुख्याध्यापक शेरा (ऐच्छिक)</th>
                    <th className="px-4 py-3 text-right">कृती</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dailyTachanData?.teachers?.map((item: any) => (
                    <tr key={item.teacher.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900 text-sm">{item.teacher.fullName}</p>
                        <p className="text-[11px] text-slate-500">{item.teacher.designation || 'सहायक शिक्षक'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{item.teacher.subjects.join(', ')}</p>
                        <p className="text-[11px] text-slate-500">{item.teacher.classes.join(', ')}</p>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                          item.isOnLeave ? 'bg-amber-100 text-amber-800' :
                          item.hmApproved ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' :
                          item.entryCount > 0 ? 'bg-indigo-100 text-indigo-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {item.isOnLeave ? 'रजा' : item.hmApproved ? '✓ मंजूर' : item.entryCount > 0 ? `${item.entryCount} तासिका भरल्या` : 'नोंद बाकी'}
                        </span>
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        {item.hmRemark ? (
                          <div className="bg-amber-50 p-2 rounded border border-amber-200">
                            <p className="italic text-amber-950 font-medium">&ldquo;{item.hmRemark}&rdquo;</p>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">- (शेरा दिलेला नाही)</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenSingleTeacherDailySheet(item)}
                          className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg transition border border-indigo-200 text-xs cursor-pointer inline-flex items-center gap-1"
                          title="या शिक्षकाची सर्व ९ तासिका असलेली दैनिक टाचण प्रिंट प्रिव्ह्यू पहा व प्रिंट/डाऊनलोड करा"
                        >
                          <Printer size={13} />
                          <span>प्रिंट प्रिव्ह्यू व प्रिंट</span>
                        </button>

                        {item.entryCount > 0 && !item.hmApproved && (
                          <button
                            type="button"
                            onClick={() => handleApproveDailyTachan(item.teacher.id, item.teacher.fullName)}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition text-xs shadow-xs cursor-pointer inline-flex items-center gap-1"
                            title="दैनिक टाचण मंजूर करा"
                          >
                            <CheckCircle2 size={13} />
                            <span>मंजूर करा</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTeacherForDailyRemark(item);
                            setDailyRemarkText(item.hmRemark || '');
                          }}
                          className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold rounded-lg transition border border-amber-200 text-xs cursor-pointer inline-flex items-center gap-1"
                          title="शेरा नोंदवा किंवा संपादित करा"
                        >
                          <MessageSquare size={13} />
                          <span>{item.hmRemark ? 'शेरा संपादित करा' : 'शेरा द्या'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: HEADMASTER DASHBOARD OVERVIEW */}
      {activeTab === 'dashboard' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">एकूण शिक्षक</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1">{stats.totalTeachers}</h3>
              <p className="text-[11px] text-emerald-600 font-medium mt-0.5">सक्रिय: {stats.activeTeachers}</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">आज नोंद केलेले शिक्षक</p>
              <h3 className="text-2xl font-black text-emerald-600 mt-1">{stats.submittedToday}</h3>
              <p className="text-[11px] text-amber-600 font-medium mt-0.5">नोंद बाकी: {stats.pendingToday}</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">शेरा बाकी असलेल्या नोंदी</p>
              <h3 className="text-2xl font-black text-rose-600 mt-1">{stats.pendingRemarks}</h3>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">एकूण नोंदी: {stats.totalDiaries}</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">रजा अर्ज</p>
              <h3 className="text-2xl font-black text-indigo-600 mt-1">{stats.totalLeaves}</h3>
              <p className="text-[11px] text-amber-600 font-medium mt-0.5">मंजुरी बाकी: {stats.pendingLeaves}</p>
            </div>
          </div>

          {/* Quick Recent Entries */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 text-sm sm:text-base">अलीकडील तासिका नोंदी (Recent Entries)</h3>
              <button
                onClick={() => setActiveTab('diaries')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                सर्व नोंदी पहा →
              </button>
            </div>

            <div className="divide-y divide-slate-100 mt-2">
              {stats.recentDiaries?.map((d: TeachingDiaryEntry) => (
                <div key={d.id} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-xs sm:text-sm">{d.teacherName}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700">
                        तासिका क्र. {d.periodNo} • {d.className} ({d.section})
                      </span>
                      <span className="text-[11px] font-semibold text-slate-700">{d.subject}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 font-medium">{d.unitName} - {d.content}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="text-[11px] text-slate-500 font-medium block">
                      {formatMarathiDate(d.date)}
                    </span>
                    {d.hmRemark ? (
                      <span className="inline-block mt-1 text-[10px] px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded-full">
                        शेरा दिला
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          setSelectedDiaryForRemark(d);
                          setRemarkText('');
                        }}
                        className="inline-block mt-1 text-[10px] px-2.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 font-bold rounded-full hover:bg-rose-100 cursor-pointer"
                      >
                        शेरा द्या
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TEACHERS MANAGEMENT */}
      {activeTab === 'teachers' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200">
            <div>
              <h3 className="font-bold text-slate-800 text-base">शाळेतील शिक्षक यादी</h3>
              <p className="text-xs text-slate-500">
                सुरक्षा नियम: मुख्याध्यापक व शिक्षक पासवर्ड केवळ मुख्य प्रशासक (Admin) द्वारेच बदलला जाऊ शकतो.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs font-semibold self-start sm:self-auto">
              <Shield size={14} className="text-amber-600" />
              <span>पासवर्ड व्यवस्थापन: केवळ प्रशासक (Admin)</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-900 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">शिक्षकाचे नाव व पद</th>
                    <th className="px-4 py-3">विषय व वर्ग</th>
                    <th className="px-4 py-3">युजरनेम / संपर्क</th>
                    <th className="px-4 py-3 text-center">स्थिती</th>
                    <th className="px-4 py-3 text-right">कृती</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {teachers.map(t => (
                    <tr key={t.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900 text-sm">{t.fullName}</p>
                        <p className="text-[11px] text-slate-500">{t.designation}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-0.5">
                          <p className="font-medium text-slate-900">विषय: {t.subjects.join(', ')}</p>
                          <p className="text-[11px] text-slate-500">वर्ग: {t.classes.join(', ')}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-indigo-700 font-medium">@{t.username}</p>
                        <p className="text-[11px] text-slate-500">{t.mobile || '-'}</p>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          t.active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {t.active ? 'सक्रिय' : 'निष्क्रिय'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => {
                            setEditTeacher(t);
                            setTeacherForm({
                              fullName: t.fullName,
                              empNo: '',
                              designation: t.designation,
                              mobile: t.mobile || '',
                              subjects: t.subjects.join(', '),
                              classes: t.classes.join(', '),
                              sections: t.sections.join(', '),
                              username: t.username,
                              password: '',
                              joiningDate: t.joiningDate || ''
                            });
                            setShowTeacherModal(true);
                          }}
                          className="px-2 py-1 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                          title="माहिती संपादित करा"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          onClick={() => handleToggleTeacherStatus(t.id)}
                          className={`px-2 py-1 rounded-lg transition cursor-pointer ${
                            t.active ? 'text-red-600 hover:bg-red-50' : 'text-emerald-600 hover:bg-emerald-50'
                          }`}
                          title={t.active ? 'खाते निष्क्रिय करा' : 'खाते सक्रिय करा'}
                        >
                          <Power size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteTeacher(t.id, t.fullName)}
                          className="px-2 py-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title="शिक्षक खाते कायमस्वरूपी हटवा"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DIARIES INSPECTION & REMARKS */}
      {activeTab === 'diaries' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">शिक्षक</label>
                <select
                  value={diaryFilter.teacherId}
                  onChange={e => setDiaryFilter({ ...diaryFilter, teacherId: e.target.value })}
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg focus:outline-hidden"
                >
                  <option value="all">सर्व शिक्षक</option>
                  {teachers.map(t => (
                    <option key={t.id} value={t.id}>{t.fullName}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">दिनांक पासून</label>
                <input
                  type="date"
                  value={diaryFilter.startDate}
                  onChange={e => setDiaryFilter({ ...diaryFilter, startDate: e.target.value })}
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">दिनांक पर्यंत</label>
                <input
                  type="date"
                  value={diaryFilter.endDate}
                  onChange={e => setDiaryFilter({ ...diaryFilter, endDate: e.target.value })}
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">वर्ग</label>
                <select
                  value={diaryFilter.className}
                  onChange={e => setDiaryFilter({ ...diaryFilter, className: e.target.value })}
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg focus:outline-hidden"
                >
                  <option value="all">सर्व वर्ग</option>
                  <option value="इ. ५ वी">इ. ५ वी</option>
                  <option value="इ. ६ वी">इ. ६ वी</option>
                  <option value="इ. ७ वी">इ. ७ वी</option>
                  <option value="इ. ८ वी">इ. ८ वी</option>
                  <option value="इ. ९ वी">इ. ९ वी</option>
                  <option value="इ. १० वी">इ. १० वी</option>
                  <option value="इ. ११ वी">इ. ११ वी</option>
                  <option value="इ. १२ वी">इ. १२ वी</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">शेरा स्थिती</label>
                <select
                  value={diaryFilter.remarkStatus}
                  onChange={e => setDiaryFilter({ ...diaryFilter, remarkStatus: e.target.value })}
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg focus:outline-hidden"
                >
                  <option value="all">सर्व नोंदी</option>
                  <option value="pending">शेरा बाकी</option>
                  <option value="remarked">शेरा दिलेला</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  onClick={handleApplyDiaryFilter}
                  className="w-full py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Filter size={14} />
                  <span>फिल्टर लावा</span>
                </button>
              </div>
            </div>
          </div>

          {/* Diaries List */}
          <div className="space-y-4">
            {diaries.length === 0 ? (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-500 text-sm">
                निवडलेल्या निकषांनुसार कोणतीही तासिका नोंद आढळली नाही.
              </div>
            ) : (
              diaries.map(d => (
                <div key={d.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm sm:text-base">{d.teacherName}</span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                        तासिका क्र. {d.periodNo}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                        {d.className} ({d.section}) • {d.subject}
                      </span>
                      {d.isLocked && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 flex items-center gap-1">
                          <Lock size={10} /> लॉक केलेली
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
                      <span>{formatMarathiDate(d.date)} ({d.dayOfWeek})</span>
                      <button
                        onClick={() => handleToggleLock(d.id)}
                        className="p-1 text-slate-400 hover:text-slate-700 transition"
                        title={d.isLocked ? 'अनलॉक करा' : 'नोंद लॉक करा'}
                      >
                        {d.isLocked ? <Lock size={15} className="text-rose-600" /> : <Unlock size={15} />}
                      </button>
                    </div>
                  </div>

                  {/* 12 Elements Details Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs bg-slate-50/70 p-3.5 rounded-xl border border-slate-100">
                    <div>
                      <span className="font-bold text-slate-700 block">घटकाचे नाव:</span>
                      <p className="text-slate-900 font-medium mt-0.5">{d.unitName}</p>
                    </div>

                    <div>
                      <span className="font-bold text-slate-700 block">पाठ्यांश:</span>
                      <p className="text-slate-900 mt-0.5 leading-relaxed">{d.content}</p>
                    </div>

                    <div>
                      <span className="font-bold text-slate-700 block">अध्ययन निष्पत्ती:</span>
                      <p className="text-slate-900 mt-0.5 leading-relaxed">{d.learningOutcomes || '-'}</p>
                    </div>

                    <div>
                      <span className="font-bold text-slate-700 block">साधनतंत्रे:</span>
                      <p className="text-slate-900 mt-0.5">{d.methods || '-'}</p>
                    </div>

                    <div>
                      <span className="font-bold text-slate-700 block">आवश्यक साहित्य:</span>
                      <p className="text-slate-900 mt-0.5">{d.materials || '-'}</p>
                    </div>

                    <div>
                      <span className="font-bold text-slate-700 block">नोंद केल्याची वेळ:</span>
                      <p className="text-slate-500 mt-0.5">{formatDateTimeMarathi(d.createdAt)}</p>
                    </div>
                  </div>

                  {/* Remark section */}
                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1">
                      {d.hmRemark ? (
                        <div className="bg-amber-50/80 border border-amber-200 p-2.5 rounded-xl text-xs">
                          <p className="font-bold text-amber-900 flex items-center gap-1.5">
                            <MessageSquare size={13} />
                            मुख्याध्यापकांचा शेरा:
                          </p>
                          <p className="text-amber-950 italic mt-0.5">&ldquo;{d.hmRemark}&rdquo;</p>
                          <p className="text-[10px] text-amber-700 font-medium mt-1">
                            शेरा दिनांक: {formatDateTimeMarathi(d.hmRemarkDate || '')}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-rose-600 font-medium flex items-center gap-1">
                          <AlertCircle size={14} />
                          शेरा अद्याप दिलेला नाही
                        </span>
                      )}
                    </div>

                    <div>
                      <button
                        onClick={() => {
                          setSelectedDiaryForRemark(d);
                          setRemarkText(d.hmRemark || '');
                        }}
                        className="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs rounded-xl border border-indigo-200 transition cursor-pointer"
                      >
                        {d.hmRemark ? 'शेरा संपादित करा' : 'शेरा लिहा'}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 4: LEAVES RECORDS */}
      {activeTab === 'leaves' && (
        <div className="space-y-4">
          <h3 className="font-bold text-slate-800 text-base">शिक्षकांच्या रजेच्या नोंदी व मंजुरी</h3>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-900 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">शिक्षक</th>
                    <th className="px-4 py-3">रजेचा कालावधी</th>
                    <th className="px-4 py-3">रजेचा प्रकार</th>
                    <th className="px-4 py-3">कारण</th>
                    <th className="px-4 py-3 text-center">मंजुरी स्थिती</th>
                    <th className="px-4 py-3 text-right">कृती</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaves.map(l => (
                    <tr key={l.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3 font-bold text-slate-900">{l.teacherName}</td>
                      <td className="px-4 py-3">
                        {formatMarathiDate(l.startDate)} {l.endDate && l.endDate !== l.startDate ? `ते ${formatMarathiDate(l.endDate)}` : ''}
                      </td>
                      <td className="px-4 py-3 font-semibold text-indigo-700">{l.leaveType}</td>
                      <td className="px-4 py-3 max-w-xs">{l.reason}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          l.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                          l.status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {l.status === 'approved' ? 'मंजूर' : l.status === 'rejected' ? 'नामंजूर' : 'प्रलंबित'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => {
                            setSelectedLeave(l);
                            setLeaveStatus(l.status === 'rejected' ? 'rejected' : 'approved');
                            setHmLeaveRemark(l.headmasterRemark || '');
                          }}
                          className="px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg font-semibold transition"
                        >
                          निर्णय घ्या
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: HOLIDAYS & CALENDAR */}
      {activeTab === 'holidays' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <h3 className="font-bold text-slate-900 text-sm mb-3">नवीन अधिकृत सुट्टी नोंदवा</h3>
            <form onSubmit={handleAddHoliday} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">सुट्टीचा दिनांक *</label>
                <input
                  type="date"
                  required
                  value={holidayForm.date}
                  onChange={e => setHolidayForm({ ...holidayForm, date: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">सुट्टीचे नाव / प्रसंग *</label>
                <input
                  type="text"
                  required
                  value={holidayForm.title}
                  onChange={e => setHolidayForm({ ...holidayForm, title: e.target.value })}
                  placeholder="उदा. दिवाळी सुट्टी प्रारंभ"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">वर्णन / तपशील</label>
                <textarea
                  rows={2}
                  value={holidayForm.description}
                  onChange={e => setHolidayForm({ ...holidayForm, description: e.target.value })}
                  placeholder="शासकीय / स्थानिक सुट्टी"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-hidden"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition cursor-pointer"
              >
                सुट्टी जतन करा
              </button>
            </form>
          </div>

          <div className="md:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <h3 className="font-bold text-slate-900 text-sm mb-3">नोंदणीकृत अधिकृत सुट्ट्या</h3>
            <div className="divide-y divide-slate-100 max-h-[400px] overflow-y-auto">
              {holidays.map(h => (
                <div key={h.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-900">{h.title}</span>
                    <p className="text-slate-500">{formatMarathiDate(h.date)} {h.description ? `• ${h.description}` : ''}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteHoliday(h.id)}
                    className="p-1 text-slate-400 hover:text-red-600 transition"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: REPORTS & ANALYTICS */}
      {activeTab === 'reports' && reports && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h3 className="font-bold text-slate-900 text-base mb-1">शिक्षकनिहाय टाचण वही पूर्तता अहवाल</h3>
            <p className="text-xs text-slate-500 mb-4">
              कोणत्या दिनांकापर्यंत टाचण वही भरली आहे, अपूर्ण नोंदी आणि रजेचा तपशील.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-900 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">शिक्षकाचे नाव</th>
                    <th className="px-4 py-3">कर्मचारी क्र.</th>
                    <th className="px-4 py-3">शेवटची नोंद दिनांक</th>
                    <th className="px-4 py-3 text-center">एकूण नोंदी</th>
                    <th className="px-4 py-3 text-center">शेरा बाकी</th>
                    <th className="px-4 py-3 text-center">मंजूर रजा</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reports.teacherStats?.map((st: any) => (
                    <tr key={st.teacherId} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3 font-bold text-slate-900">{st.fullName}</td>
                      <td className="px-4 py-3">{st.empNo}</td>
                      <td className="px-4 py-3 font-semibold text-indigo-700">
                        {st.lastEntryDate !== 'नोंद नाही' ? formatMarathiDate(st.lastEntryDate) : 'नोंद नाही'}
                      </td>
                      <td className="px-4 py-3 text-center font-bold">{st.totalEntries}</td>
                      <td className="px-4 py-3 text-center font-bold text-rose-600">{st.pendingRemarks}</td>
                      <td className="px-4 py-3 text-center font-bold text-emerald-600">{st.approvedLeaves}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: PDF DOWNLOAD / PRINT PREVIEW */}
      {activeTab === 'pdf' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div>
            <h3 className="font-bold text-slate-900 text-base">डिजिटल टाचण वही PDF डाऊनलोड व प्रिंट (अधिकृत नमुना)</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              संस्थेचा लोगो, ब्रीदवाक्य, शाळेचे नाव, UDISE आणि १२ घटकांचा संपूर्ण तक्त्यासह PDF जनरेशन.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">शिक्षक निवडा</label>
              <select
                value={printTeacherId}
                onChange={e => setPrintTeacherId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-hidden bg-white"
              >
                <option value="all">सर्व शिक्षक (एकत्रित)</option>
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>{t.fullName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">सुरुवातीचा दिनांक</label>
              <input
                type="date"
                value={printStartDate}
                onChange={e => setPrintStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-hidden bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">शेवटचा दिनांक</label>
              <input
                type="date"
                value={printEndDate}
                onChange={e => setPrintEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-hidden bg-white"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowPrintModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition cursor-pointer"
            >
              <Printer size={16} />
              <span>पूर्वावलोकन व PDF प्रिंट करा</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 8: SCHOOL SETTINGS & LOGO */}
      {activeTab === 'school_settings' && school && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs max-w-2xl">
          <h3 className="font-bold text-slate-900 text-base mb-1">शाळेची माहिती व लोगो व्यवस्थापन</h3>
          <p className="text-xs text-slate-500 mb-4">
            येथे केलेला बदल सर्व डिजिटल टाचण वही प्रिंट व PDF मध्ये आपोआप परावर्तित होईल.
          </p>

          <form onSubmit={handleSaveSchoolInfo} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">शाळेचे नाव *</label>
              <input
                type="text"
                required
                value={school.name}
                onChange={e => setSchool({ ...school, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-hidden text-sm"
              />
            </div>

            <div>
              <LogoUploader
                label="शाळेचा लोगो (School Logo)"
                currentLogoUrl={school.logoUrl}
                onLogoChange={url => setSchool({ ...school, logoUrl: url })}
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">शाळेचा पत्ता *</label>
              <textarea
                rows={2}
                required
                value={school.address}
                onChange={e => setSchool({ ...school, address: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-hidden text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">UDISE क्रमांक</label>
                <input
                  type="text"
                  value={school.udiseNo || ''}
                  onChange={e => setSchool({ ...school, udiseNo: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-hidden text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">शैक्षणिक वर्ष</label>
                <input
                  type="text"
                  value={school.academicYear}
                  onChange={e => setSchool({ ...school, academicYear: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-hidden text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="py-2.5 px-5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow transition cursor-pointer"
            >
              माहिती जतन करा
            </button>
          </form>
        </div>
      )}

      {/* Remark Modal */}
      {selectedDiaryForRemark && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-bold text-slate-900">मुख्याध्यापकांचा शेरा</h3>
              <button onClick={() => setSelectedDiaryForRemark(null)} className="p-1 text-slate-400">
                <X size={18} />
              </button>
            </div>

            <div className="my-3 p-3 bg-slate-50 rounded-xl text-xs space-y-1">
              <p><span className="font-semibold text-slate-700">शिक्षक:</span> {selectedDiaryForRemark.teacherName}</p>
              <p><span className="font-semibold text-slate-700">दिनांक:</span> {formatMarathiDate(selectedDiaryForRemark.date)} (तासिका {selectedDiaryForRemark.periodNo})</p>
              <p><span className="font-semibold text-slate-700">घटक:</span> {selectedDiaryForRemark.unitName}</p>
            </div>

            <form onSubmit={handleSaveRemark} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">शेरा लिहा *</label>
                <textarea
                  rows={4}
                  required
                  value={remarkText}
                  onChange={e => setRemarkText(e.target.value)}
                  placeholder="उदा. उत्कृष्ट तासिका नियोजन. विद्यार्थ्यांचा सहभाग चांगला आहे..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDiaryForRemark(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow"
                >
                  शेरा जतन करा
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Teacher Add/Edit Modal */}
      {showTeacherModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full p-6 border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-bold text-slate-900">
                शिक्षक माहिती संपादित करा
              </h3>
              <button onClick={() => setShowTeacherModal(false)} className="p-1 text-slate-400">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTeacher} className="space-y-3 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">शिक्षकाचे पूर्ण नाव *</label>
                <input
                  type="text"
                  required
                  value={teacherForm.fullName}
                  onChange={e => setTeacherForm({ ...teacherForm, fullName: e.target.value })}
                  placeholder="उदा. सौ. सुजाता अरुण जोशी"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">पद (Designation)</label>
                  <input
                    type="text"
                    value={teacherForm.designation}
                    onChange={e => setTeacherForm({ ...teacherForm, designation: e.target.value })}
                    placeholder="सहायक शिक्षक"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">मोबाईल क्रमांक</label>
                  <input
                    type="text"
                    value={teacherForm.mobile}
                    onChange={e => setTeacherForm({ ...teacherForm, mobile: e.target.value })}
                    placeholder="९८२२xxxxxx"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  शिकवले जाणारे विषय <span className="text-slate-400 font-normal">(ऐच्छिक - शिक्षक टाचण भरताना स्वतः टाइप करू शकतात)</span>
                </label>
                <input
                  type="text"
                  value={teacherForm.subjects}
                  onChange={e => setTeacherForm({ ...teacherForm, subjects: e.target.value })}
                  placeholder="उदा. मराठी, इंग्रजी (ऐच्छिक)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    शिकवले जाणारे वर्ग <span className="text-slate-400 font-normal">(ऐच्छिक)</span>
                  </label>
                  <input
                    type="text"
                    value={teacherForm.classes}
                    onChange={e => setTeacherForm({ ...teacherForm, classes: e.target.value })}
                    placeholder="उदा. इ. ८ वी, इ. ९ वी (ऐच्छिक)"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    तुकड्या <span className="text-slate-400 font-normal">(ऐच्छिक)</span>
                  </label>
                  <input
                    type="text"
                    value={teacherForm.sections}
                    onChange={e => setTeacherForm({ ...teacherForm, sections: e.target.value })}
                    placeholder="उदा. अ, ब (ऐच्छिक)"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowTeacherModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow transition cursor-pointer"
                >
                  माहिती अद्ययावत करा
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* Leave Decision Modal */}
      {selectedLeave && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-100">
            <h3 className="font-bold text-slate-900 pb-2 border-b border-slate-200">
              रजा अर्ज निर्णय
            </h3>

            <div className="my-3 p-3 bg-slate-50 rounded-xl text-xs space-y-1">
              <p><span className="font-semibold text-slate-700">शिक्षक:</span> {selectedLeave.teacherName}</p>
              <p><span className="font-semibold text-slate-700">कालावधी:</span> {formatMarathiDate(selectedLeave.startDate)} {selectedLeave.endDate !== selectedLeave.startDate ? `ते ${formatMarathiDate(selectedLeave.endDate)}` : ''}</p>
              <p><span className="font-semibold text-slate-700">प्रकार:</span> {selectedLeave.leaveType}</p>
              <p><span className="font-semibold text-slate-700">कारण:</span> {selectedLeave.reason}</p>
            </div>

            <form onSubmit={handleReviewLeave} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">निर्णय निवडा</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-emerald-700">
                    <input
                      type="radio"
                      name="decision"
                      checked={leaveStatus === 'approved'}
                      onChange={() => setLeaveStatus('approved')}
                    />
                    <span>रजा मंजूर करा</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-red-700">
                    <input
                      type="radio"
                      name="decision"
                      checked={leaveStatus === 'rejected'}
                      onChange={() => setLeaveStatus('rejected')}
                    />
                    <span>रजा नामंजूर करा</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">मुख्याध्यापकांचा शेरा</label>
                <textarea
                  rows={2}
                  value={hmLeaveRemark}
                  onChange={e => setHmLeaveRemark(e.target.value)}
                  placeholder="उदा. रजा मंजूर, पर्यायी व्यवस्था करावी."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedLeave(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow"
                >
                  निर्णय जतन करा
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>

      {/* PDF View Modal */}
      {showPrintModal && (
        <PrintDiaryView
          entries={getPrintableEntries()}
          school={school}
          institution={institution}
          teacher={teachers.find(t => t.id === printTeacherId)}
          startDate={printStartDate}
          endDate={printEndDate}
          academicYear={school?.academicYear}
          onClose={() => setShowPrintModal(false)}
        />
      )}

      {/* Teacher Daily Remark Modal */}
      {selectedTeacherForDailyRemark && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                मुख्याध्यापकांचा दैनिक टाचण शेरा
              </h3>
              <button
                type="button"
                onClick={() => setSelectedTeacherForDailyRemark(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <div className="my-3 p-3 bg-slate-50 rounded-xl text-xs space-y-1 border border-slate-200">
              <p><span className="font-bold text-slate-700">शिक्षक:</span> {selectedTeacherForDailyRemark.teacher.fullName}</p>
              <p><span className="font-bold text-slate-700">दिनांक:</span> {formatMarathiDate(dailyTachanDate)} ({getMarathiDayOfWeek(dailyTachanDate)})</p>
              <p><span className="font-bold text-slate-700">भरलेल्या तासिका:</span> {selectedTeacherForDailyRemark.entryCount} तासिका</p>
            </div>

            <form onSubmit={handleSaveTeacherDailyRemark} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  मुख्याध्यापक शेरा <span className="text-slate-400 font-normal">(ऐच्छिक - बंधनकारक नाही)</span>
                </label>
                <textarea
                  rows={4}
                  value={dailyRemarkText}
                  onChange={e => setDailyRemarkText(e.target.value)}
                  placeholder="उदा. नियोजन उत्कृष्ट आहे. तासिका वेळेनुसार पूर्ण करण्यात आल्या. (शेरा न देताही मंजूर करू शकता)"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  * शेरा देणे अनिवार्य नाही. आपण शेरा न लिहिताही थेट स्वाक्षरी व मंजुरी देऊ शकता.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedTeacherForDailyRemark(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow cursor-pointer"
                >
                  <CheckCircle2 size={14} />
                  <span>मंजूर करा</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Daily Tachan PDF View Modal (Exact format matching user's Excel screenshot) */}
      {showDailyPrintModal && (
        <DailyTachanView
          date={dailyTachanDate}
          school={school}
          institution={institution}
          sheets={dailyPrintSheets}
          onClose={() => setShowDailyPrintModal(false)}
        />
      )}
    </div>
  );
};
