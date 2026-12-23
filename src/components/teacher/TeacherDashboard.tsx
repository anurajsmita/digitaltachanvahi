import React, { useState, useEffect } from 'react';
import { 
  BookOpen, Plus, Calendar, MessageSquare, Printer, Download,
  User as UserIcon, CheckCircle2, AlertCircle, Edit, 
  Trash2, Lock, Eye, RefreshCw, X, FileText, ChevronRight,
  ShieldCheck
} from 'lucide-react';
import { api } from '../../services/api.ts';
import { 
  School, Institution, Teacher, TeachingDiaryEntry, 
  LeaveRecord, SchoolHoliday 
} from '../../types/index.ts';
import { getMarathiDayOfWeek, formatMarathiDate, formatDateTimeMarathi, toMarathiDigits } from '../../utils/dateUtils.ts';
import { PrintDiaryView } from '../common/PrintDiaryView.tsx';
import { DailyTachanView } from '../common/DailyTachanView.tsx';

interface TeacherDashboardProps {
  teacher: Teacher | null;
  school: School | null;
  institution: Institution | null;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  teacher,
  school,
  institution
}) => {
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'daily_tachan' | 'new_entry' | 'my_diaries' | 'leaves' | 'remarks' | 'pdf' | 'profile'
  >('daily_tachan');

  const [stats, setStats] = useState<any>(null);
  const [diaries, setDiaries] = useState<TeachingDiaryEntry[]>([]);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [holidays, setHolidays] = useState<SchoolHoliday[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', isError: false });

  // Today string YYYY-MM-DD
  const todayDateStr = new Date().toISOString().split('T')[0];

  // Daily Tachan Mode States (Excel screenshot format)
  const [dailyDate, setDailyDate] = useState(todayDateStr);
  const [dailyEntries, setDailyEntries] = useState<TeachingDiaryEntry[]>([]);
  const [dailyHMRemark, setDailyHMRemark] = useState('');
  const [dailyHMName, setDailyHMName] = useState('');
  const [dailyHMApproved, setDailyHMApproved] = useState(false);
  const [dailyHMApprovedAt, setDailyHMApprovedAt] = useState('');
  const [dailyTeacherSigned, setDailyTeacherSigned] = useState(false);
  const [dailyTeacherSignedAt, setDailyTeacherSignedAt] = useState('');
  const [dailySubmissionStatus, setDailySubmissionStatus] = useState<'draft' | 'submitted' | 'approved'>('draft');
  const [showDailyPrintModal, setShowDailyPrintModal] = useState(false);
  const [dailySaving, setDailySaving] = useState(false);

  // Default empty 9 periods for Daily Tachan (teacher fills class, division & subject freely)
  const createInitialDailyRows = () => {
    return [1, 2, 3, 4, 5, 6, 7, 8, 9].map(p => ({
      periodNo: p,
      className: '',
      section: '',
      subject: '',
      unitName: '',
      content: '',
      learningOutcomes: '',
      methods: '',
      materials: ''
    }));
  };

  const [dailyRows, setDailyRows] = useState(createInitialDailyRows());

  // Diary Entry Form State
  const [entryForm, setEntryForm] = useState({
    date: todayDateStr,
    dayOfWeek: getMarathiDayOfWeek(todayDateStr),
    periodNo: 1,
    className: '',
    section: '',
    subject: '',
    unitName: '',
    content: '',
    learningOutcomes: '',
    methods: '',
    materials: ''
  });

  // Edit Diary Entry Modal
  const [editingDiary, setEditingDiary] = useState<TeachingDiaryEntry | null>(null);

  // Preview state before save
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Leave Form State
  const [leaveForm, setLeaveForm] = useState({
    startDate: todayDateStr,
    endDate: todayDateStr,
    leaveType: 'किरकोळ रजा (CL)',
    reason: ''
  });

  // Filter for diaries
  const [diaryFilter, setDiaryFilter] = useState({
    startDate: '',
    endDate: '',
    className: 'all',
    subject: 'all'
  });

  // Print PDF state
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printStartDate, setPrintStartDate] = useState('');
  const [printEndDate, setPrintEndDate] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [statsRes, diariesRes, leavesRes, holidaysRes] = await Promise.all([
        api.getTeacherDashboardStats(),
        api.getTeacherDiaries(diaryFilter),
        api.getTeacherLeaves(),
        api.getTeacherHolidays()
      ]);
      setStats(statsRes);
      setDiaries(diariesRes);
      setLeaves(leavesRes);
      setHolidays(holidaysRes);
    } catch (err: any) {
      setMsg({ text: err.message || 'माहिती लोड करताना त्रुटी आली.', isError: true });
    } finally {
      setLoading(false);
    }
  };

  const loadDailyTachan = async (targetDate: string) => {
    try {
      const res = await api.getTeacherDailyTachan(targetDate);
      const dayEntries: TeachingDiaryEntry[] = res.entries || [];
      setDailyEntries(dayEntries);
      setDailyHMRemark(res.hmRemark || '');
      setDailyHMName(res.hmName || '');
      setDailyHMApproved(!!res.hmApproved);
      setDailyHMApprovedAt(res.hmApprovedAt || '');
      setDailyTeacherSigned(!!res.teacherSigned);
      setDailyTeacherSignedAt(res.teacherSignedAt || '');
      setDailySubmissionStatus(res.submissionStatus || (dayEntries.length > 0 ? 'submitted' : 'draft'));

      // If entries exist, use their periods; otherwise default 1 to 9
      let periods = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      if (dayEntries.length > 0) {
        const customPeriods = dayEntries.map(e => e.periodNo);
        periods = Array.from(new Set([...periods, ...customPeriods])).sort((a, b) => a - b);
      }

      const newRows = periods.map(p => {
        const found = dayEntries.find(e => e.periodNo === p);
        if (found) {
          return {
            periodNo: p,
            className: found.className || '',
            section: found.section || 'अ',
            subject: found.subject || '',
            unitName: found.unitName || '',
            content: found.content || '',
            learningOutcomes: found.learningOutcomes || '',
            methods: found.methods || '',
            materials: found.materials || ''
          };
        }
        return {
          periodNo: p,
          className: '',
          section: '',
          subject: '',
          unitName: '',
          content: '',
          learningOutcomes: '',
          methods: '',
          materials: ''
        };
      });
      setDailyRows(newRows);
    } catch (err: any) {
      console.warn('Daily tachan not found or failed to load:', err);
    }
  };

  useEffect(() => {
    loadData();
    loadDailyTachan(dailyDate);
  }, []);

  const handleDailyDateChange = (newDate: string) => {
    setDailyDate(newDate);
    loadDailyTachan(newDate);
  };

  const handleDailyRowChange = (index: number, field: string, value: any) => {
    const updated = [...dailyRows];
    updated[index] = { ...updated[index], [field]: value };
    setDailyRows(updated);
  };

  const handleAddDailyRow = () => {
    const nextPeriod = dailyRows.length > 0 ? Math.max(...dailyRows.map(r => r.periodNo)) + 1 : 1;
    setDailyRows([
      ...dailyRows,
      {
        periodNo: nextPeriod,
        className: '',
        section: '',
        subject: '',
        unitName: '',
        content: '',
        learningOutcomes: '',
        methods: '',
        materials: ''
      }
    ]);
  };

  const handleRemoveDailyRow = (index: number) => {
    if (dailyRows.length <= 1) return;
    const updated = dailyRows.filter((_, i) => i !== index);
    setDailyRows(updated);
  };

  const handleSaveDailyTachan = async () => {
    // Check if at least one period has any details entered
    const filledCount = dailyRows.filter(r => 
      (r.subject && r.subject.trim()) || 
      (r.content && r.content.trim()) || 
      (r.unitName && r.unitName.trim()) || 
      (r.className && r.className.trim()) ||
      (r.learningOutcomes && r.learningOutcomes.trim())
    ).length;

    if (filledCount === 0) {
      setMsg({ text: 'कृपया किमान एका तासिकेचा तपशील (वर्ग, विषय किंवा पाठ्यांश) भरा.', isError: true });
      return;
    }

    try {
      setDailySaving(true);
      await api.saveTeacherDailyTachan({
        date: dailyDate,
        dayOfWeek: getMarathiDayOfWeek(dailyDate),
        entries: dailyRows
      });
      setMsg({ text: `दिनांक ${formatMarathiDate(dailyDate)} चे दैनिक टाचण स्वाक्षरीसह यशस्वीरित्या जतन झाले व मुख्याध्यापकांकडे सादर केले! आता आपण PDF डाऊनलोड करू शकता.`, isError: false });
      await loadDailyTachan(dailyDate);
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'टाचण जतन करताना त्रुटी आली.', isError: true });
    } finally {
      setDailySaving(false);
    }
  };

  const handleDateChange = (newDate: string) => {
    setEntryForm({
      ...entryForm,
      date: newDate,
      dayOfWeek: getMarathiDayOfWeek(newDate)
    });
  };

  const handleSaveDiary = async () => {
    if (!entryForm.date || !entryForm.unitName || !entryForm.content) {
      setMsg({ text: 'कृपया दिनांक, घटकाचे नाव आणि पाठ्यांश अवश्य भरा.', isError: true });
      return;
    }

    try {
      setLoading(true);
      await api.createTeacherDiary({
        ...entryForm,
        academicYear: school?.academicYear || '2026-2027'
      });
      setMsg({ text: 'तासिका नोंद यशस्वीरित्या जतन झाली!', isError: false });
      setShowPreviewModal(false);
      // Reset unitName and content for next entry
      setEntryForm({
        ...entryForm,
        periodNo: entryForm.periodNo < 8 ? entryForm.periodNo + 1 : 1,
        unitName: '',
        content: '',
        learningOutcomes: '',
        methods: '',
        materials: ''
      });
      loadData();
      setActiveTab('my_diaries');
    } catch (err: any) {
      setMsg({ text: err.message || 'नोंद जतन करताना त्रुटी आली.', isError: true });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateDiary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDiary) return;

    try {
      await api.updateTeacherDiary(editingDiary.id, editingDiary);
      setMsg({ text: 'तासिका नोंद अद्ययावत केली!', isError: false });
      setEditingDiary(null);
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'त्रुटी निर्माण झाली.', isError: true });
    }
  };

  const handleDeleteDiary = async (id: string) => {
    if (!window.confirm('आपण ही नोंद हटवू इच्छिता का?')) return;

    try {
      await api.deleteTeacherDiary(id);
      setMsg({ text: 'तासिका नोंद हटवली गेली.', isError: false });
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'त्रुटी निर्माण झाली.', isError: true });
    }
  };

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveForm.startDate || !leaveForm.reason.trim()) return;

    try {
      await api.createTeacherLeave(leaveForm);
      setMsg({ text: 'रजेचा अर्ज मुख्याध्यापकांकडे सादर केला!', isError: false });
      setLeaveForm({
        startDate: todayDateStr,
        endDate: todayDateStr,
        leaveType: 'किरकोळ रजा (CL)',
        reason: ''
      });
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'त्रुटी निर्माण झाली.', isError: true });
    }
  };

  const getFilteredDiaries = () => {
    let list = diaries;
    if (diaryFilter.startDate) list = list.filter(d => d.date >= diaryFilter.startDate);
    if (diaryFilter.endDate) list = list.filter(d => d.date <= diaryFilter.endDate);
    if (diaryFilter.className !== 'all') list = list.filter(d => d.className === diaryFilter.className);
    if (diaryFilter.subject !== 'all') list = list.filter(d => d.subject === diaryFilter.subject);
    return list;
  };

  const getPrintableEntries = () => {
    let list = diaries;
    if (printStartDate) list = list.filter(d => d.date >= printStartDate);
    if (printEndDate) list = list.filter(d => d.date <= printEndDate);
    return list;
  };

  // Check if today is an approved leave date
  const isTodayOnLeave = leaves.some(
    l => l.status === 'approved' && l.startDate <= todayDateStr && (l.endDate || l.startDate) >= todayDateStr
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="dashboard-screen-content space-y-6">
      {/* Teacher Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              शिक्षक डिजिटल टाचण वही पोर्टल
            </span>
            <span className="text-xs text-amber-300 font-medium">
              {school?.academicYear || '2026-2027'}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold mt-1 tracking-tight">
            स्वागत, {teacher?.fullName || 'शिक्षक'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
            {school?.name}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('new_entry')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition cursor-pointer"
          >
            <Plus size={16} />
            <span>नवीन तासिका नोंद</span>
          </button>
        </div>
      </div>

      {/* Leave Notification banner if on leave today */}
      {isTodayOnLeave && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold flex items-center gap-2">
          <AlertCircle size={18} className="text-amber-600 flex-shrink-0" />
          <span>
            आजच्या दिनांकास आपली अधिकृत रजा मंजूर आहे. आज टाचण वही भरण्याची आवश्यकता नाही.
          </span>
        </div>
      )}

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

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto gap-1 text-xs sm:text-sm font-semibold text-slate-600">
        <button
          onClick={() => setActiveTab('daily_tachan')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'daily_tachan' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <FileText size={16} className="text-amber-600" />
          <span className="font-extrabold text-indigo-900">दैनिक टाचण वही (Excel नमुना)</span>
        </button>
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'dashboard' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <BookOpen size={16} />
          <span>माझा डॅशबोर्ड</span>
        </button>
        <button
          onClick={() => setActiveTab('new_entry')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'new_entry' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <Plus size={16} />
          <span>नवीन तासिका नोंद</span>
        </button>
        <button
          onClick={() => setActiveTab('my_diaries')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'my_diaries' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <FileText size={16} />
          <span>माझी टाचण वही ({diaries.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('leaves')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'leaves' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <Calendar size={16} />
          <span>रजेची नोंद ({leaves.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('remarks')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'remarks' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <MessageSquare size={16} />
          <span>मुख्याध्यापकांचे शेरे</span>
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
          onClick={() => setActiveTab('profile')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'profile' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <UserIcon size={16} />
          <span>माझी माहिती</span>
        </button>
      </div>

      {/* TAB 0: DAILY TACHAN VAHI (Excel Format as requested) */}
      {activeTab === 'daily_tachan' && (
        <div className="space-y-5">
          {/* Top Control Header */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                  <FileText className="text-indigo-600" size={20} />
                  <span>दैनिक टाचण वही (Daily Lesson Plan Sheet)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  एकाच पानावर त्या दिवशीच्या सर्व तासिकांची टाचण तयार करा. ही टाचण मुख्याध्यापक लॉगिनला स्वयंचलित जोडली जाते.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowDailyPrintModal(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs sm:text-sm rounded-xl transition cursor-pointer shadow-md"
                  title="सर्व ९ तासिका A4 नमुन्यात पूर्वावलोकन पहा व प्रिंट काढा / PDF डाऊनलोड करा"
                >
                  <Eye size={16} />
                  <span>प्रिंट प्रिव्ह्यू व प्रिंट (Print Preview)</span>
                </button>

                <button
                  type="button"
                  disabled={dailySaving}
                  onClick={handleSaveDailyTachan}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 size={16} />
                  <span>{dailySaving ? 'जतन होत आहे...' : 'दैनिक टाचण जतन करा व HM कडे पाठवा'}</span>
                </button>
              </div>
            </div>

            {/* Date selector and Day header */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">दिनांक निवडा (Date) :</label>
                <input
                  type="date"
                  value={dailyDate}
                  onChange={e => handleDailyDateChange(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white font-semibold text-slate-900 focus:outline-hidden"
                />
              </div>

              <div>
                <span className="block font-bold text-slate-700 mb-1">वार (Day) :</span>
                <div className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-black text-indigo-900 text-sm">
                  {getMarathiDayOfWeek(dailyDate)}
                </div>
              </div>
            </div>

            {/* Status alerts */}
            {dailyHMApproved && (
              <div className="p-4 bg-emerald-50 border-2 border-emerald-400 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-emerald-950">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 flex-shrink-0">
                    <CheckCircle2 size={22} />
                  </div>
                  <div>
                    <p className="font-black text-sm text-emerald-900">
                      ✓ मुख्याध्यापकांनी हे दैनिक टाचण मंजूर केले आहे!
                    </p>
                    <p className="text-[11px] text-emerald-700 mt-0.5">
                      मुख्याध्यापक: {dailyHMName || school?.headmasterName || 'मुख्याध्यापक'} • मंजूर दिनांक: {dailyHMApprovedAt ? formatMarathiDate(dailyHMApprovedAt.split('T')[0]) : formatMarathiDate(dailyDate)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDailyPrintModal(true)}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-xs cursor-pointer inline-flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <Printer size={14} />
                  <span>प्रिंट प्रिव्ह्यू व प्रिंट (Print Preview)</span>
                </button>
              </div>
            )}

            {!dailyHMApproved && (dailyTeacherSigned || dailyEntries.length > 0) && (
              <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-indigo-950">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 size={18} className="text-indigo-600 flex-shrink-0" />
                  <div>
                    <span className="font-bold">आपली दैनिक टाचण मुख्याध्यापकांकडे सादर केलेली आहे.</span>
                    <span className="text-[11px] text-indigo-700 block">मुख्याध्यापकांची मंजुरी झाल्यावर ती येथे त्वरित दिसेल.</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDailyPrintModal(true)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs cursor-pointer inline-flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <Printer size={14} />
                  <span>प्रिंट प्रिव्ह्यू व प्रिंट (Print Preview)</span>
                </button>
              </div>
            )}

            {/* HM Remark alert if available for this date */}
            {dailyHMRemark && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs flex items-start gap-2.5">
                <MessageSquare className="text-amber-700 flex-shrink-0 mt-0.5" size={16} />
                <div>
                  <span className="font-bold text-amber-900">मुख्याध्यापकांचा शेरा : </span>
                  <span className="italic text-amber-950 font-medium">&ldquo;{dailyHMRemark}&rdquo;</span>
                  {dailyHMName && <span className="text-[11px] text-amber-700 font-semibold ml-2">- {dailyHMName}</span>}
                </div>
              </div>
            )}
          </div>

          {/* Table: Exact structure matching uploaded Excel format */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-3 bg-slate-100 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="font-bold text-xs text-slate-800">
                दैनिक तासिका तक्ता (वर्ग, तुकडी, विषय व तासिका क्र. स्वतः भरा):
              </span>
              <button
                type="button"
                onClick={handleAddDailyRow}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-slate-50 text-indigo-700 font-bold text-xs rounded-lg border border-slate-300 transition cursor-pointer self-start sm:self-auto shadow-2xs"
              >
                <Plus size={13} />
                <span>+ आणखी तासिका जोडा</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-200 text-slate-900 font-bold border-b border-slate-300 text-center">
                  <tr>
                    <th className="p-2 border border-slate-300 w-16">तासिका</th>
                    <th className="p-2 border border-slate-300 w-36">वर्ग व तुकडी</th>
                    <th className="p-2 border border-slate-300 w-32">विषय</th>
                    <th className="p-2 border border-slate-300 min-w-[200px]">पाठ्यांश (घटक व उपघटक)</th>
                    <th className="p-2 border border-slate-300 min-w-[180px]">अध्ययन निष्पत्ती</th>
                    <th className="p-2 border border-slate-300 min-w-[150px]">अध्यापनतंत्र</th>
                    <th className="p-2 border border-slate-300 min-w-[150px]">उपयोगी साहित्य</th>
                    <th className="p-2 border border-slate-300 w-10 text-center">हटवा</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {dailyRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="p-1.5 border border-slate-200 text-center bg-slate-50">
                        <input
                          type="number"
                          min="1"
                          max="15"
                          value={row.periodNo}
                          onChange={e => handleDailyRowChange(idx, 'periodNo', parseInt(e.target.value) || 1)}
                          className="w-12 text-center py-1 font-black text-indigo-950 border border-slate-300 rounded text-xs bg-white focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                          title="तासिका क्रमांक"
                        />
                      </td>
                      <td className="p-1.5 border border-slate-200">
                        <input
                          type="text"
                          value={row.className}
                          onChange={e => handleDailyRowChange(idx, 'className', e.target.value)}
                          placeholder="उदा. ९ वी अ"
                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-xs font-semibold focus:ring-1 focus:ring-indigo-500 focus:outline-hidden bg-white"
                          title="वर्ग व तुकडी (उदा. ९ वी अ)"
                        />
                      </td>
                      <td className="p-1.5 border border-slate-200">
                        <input
                          type="text"
                          value={row.subject}
                          onChange={e => handleDailyRowChange(idx, 'subject', e.target.value)}
                          placeholder="विषय (उदा. मराठी)"
                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs font-semibold focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                        />
                      </td>
                      <td className="p-1.5 border border-slate-200">
                        <textarea
                          rows={2}
                          value={row.content}
                          onChange={e => handleDailyRowChange(idx, 'content', e.target.value)}
                          placeholder="पाठ्यांश / घटक तपशील..."
                          className="w-full px-2 py-1 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                        />
                      </td>
                      <td className="p-1.5 border border-slate-200">
                        <textarea
                          rows={2}
                          value={row.learningOutcomes}
                          onChange={e => handleDailyRowChange(idx, 'learningOutcomes', e.target.value)}
                          placeholder="अध्ययन निष्पत्ती..."
                          className="w-full px-2 py-1 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                        />
                      </td>
                      <td className="p-1.5 border border-slate-200">
                        <input
                          type="text"
                          value={row.methods}
                          onChange={e => handleDailyRowChange(idx, 'methods', e.target.value)}
                          placeholder="अध्यापनतंत्र (उदा. प्रश्नोत्तरे)"
                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                        />
                      </td>
                      <td className="p-1.5 border border-slate-200">
                        <input
                          type="text"
                          value={row.materials}
                          onChange={e => handleDailyRowChange(idx, 'materials', e.target.value)}
                          placeholder="उपयोगी साहित्य (उदा. तक्ता)"
                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                        />
                      </td>
                      <td className="p-1.5 border border-slate-200 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveDailyRow(idx)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded transition cursor-pointer"
                          title="ही तासिका ओळ हटवा"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddDailyRow}
                  className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold rounded-xl text-xs transition cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                >
                  <Plus size={14} />
                  <span>+ आणखी तासिका जोडा</span>
                </button>
                <p className="text-xs text-slate-500">
                  * रिकाम्या राहिलेल्या तासिका आपोआप डॅश (-) दर्शविल्या जातील.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowDailyPrintModal(true)}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs sm:text-sm transition cursor-pointer inline-flex items-center gap-2 shadow-md"
                  title="A4 नमुन्यात सर्व ९ तासिका पहा व प्रिंट काढा / PDF डाऊनलोड करा"
                >
                  <Eye size={15} />
                  <span>प्रिंट प्रिव्ह्यू व प्रिंट (९ तासिका A4)</span>
                </button>
                <button
                  type="button"
                  disabled={dailySaving}
                  onClick={handleSaveDailyTachan}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 size={15} />
                  <span>{dailySaving ? 'जतन होत आहे...' : 'दैनिक टाचण जतन करा व HM कडे पाठवा'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: TEACHER DASHBOARD */}
      {activeTab === 'dashboard' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">आज भरलेल्या तासिका</p>
              <h3 className="text-2xl font-black text-indigo-600 mt-1">{stats.todayDiariesCount}</h3>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">दिनांक: {formatMarathiDate(todayDateStr)}</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">एकूण तासिका नोंदी</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1">{stats.totalDiaries}</h3>
              <p className="text-[11px] text-emerald-600 font-medium mt-0.5">चालू शैक्षणिक वर्ष</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">मुख्याध्यापक शेरे प्राप्त</p>
              <h3 className="text-2xl font-black text-amber-600 mt-1">{stats.remarksReceived}</h3>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">तपासणी पूर्ण नोंदी</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">रजेचे दिवस</p>
              <h3 className="text-2xl font-black text-rose-600 mt-1">{stats.totalLeaves}</h3>
              <p className="text-[11px] text-amber-600 font-medium mt-0.5">प्रलंबित: {stats.pendingLeaves}</p>
            </div>
          </div>

          {/* Today's Entries Section */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">आजच्या तासिका (Today&apos;s Periods)</h3>
              <button
                onClick={() => setActiveTab('new_entry')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                + नवीन तासिका जोडा
              </button>
            </div>

            {stats.todayDiaries && stats.todayDiaries.length > 0 ? (
              <div className="divide-y divide-slate-100 mt-2">
                {stats.todayDiaries.map((d: TeachingDiaryEntry) => (
                  <div key={d.id} className="py-3 flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs sm:text-sm">
                          तासिका क्रमांक {toMarathiDigits(d.periodNo)}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700">
                          {d.className} ({d.section}) • {d.subject}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 font-medium mt-1">
                        घटक: {d.unitName}
                      </p>
                      <p className="text-xs text-slate-500 line-clamp-1">
                        पाठ्यांश: {d.content}
                      </p>
                    </div>

                    <div className="text-right">
                      {d.hmRemark ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full">
                          शेरा मिळाला
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">शेरा प्रलंबित</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500 text-xs">
                आजच्या दिनांकासाठी अद्याप कोणतीही तासिका नोंद भरलेली नाही.
                <div className="mt-2">
                  <button
                    onClick={() => setActiveTab('new_entry')}
                    className="px-3 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    आत्ताच तासिका नोंद करा
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: NEW DIARY ENTRY FORM (Strictly per Section 4) */}
      {activeTab === 'new_entry' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs max-w-3xl mx-auto space-y-5">
          <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-base">नवीन तासिका नोंद (Daily Teaching Diary Entry)</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                सर्व आवश्यक फील्ड भरून नोंद जतन करा. (एकाच दिवशी एकाच तासिकेची दुबार नोंद होणार नाही याची दक्षता घ्या)
              </p>
            </div>
            <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
              {entryForm.dayOfWeek}
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setShowPreviewModal(true);
            }}
            className="space-y-4 text-xs"
          >
            {/* Row 1: Date & Period No */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">१. दिनांक (Date) *</label>
                <input
                  type="date"
                  required
                  value={entryForm.date}
                  onChange={e => handleDateChange(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden text-sm bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">२. वार (Day)</label>
                <input
                  type="text"
                  readOnly
                  value={entryForm.dayOfWeek}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">३. तासिका क्रमांक (Period) *</label>
                <select
                  value={entryForm.periodNo}
                  onChange={e => setEntryForm({ ...entryForm, periodNo: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden text-sm bg-white font-bold text-indigo-700"
                >
                  <option value={1}>तासिका क्रमांक १</option>
                  <option value={2}>तासिका क्रमांक २</option>
                  <option value={3}>तासिका क्रमांक ३</option>
                  <option value={4}>तासिका क्रमांक ४</option>
                  <option value={5}>तासिका क्रमांक ५</option>
                  <option value={6}>तासिका क्रमांक ६</option>
                  <option value={7}>तासिका क्रमांक ७</option>
                  <option value={8}>तासिका क्रमांक ८</option>
                </select>
              </div>
            </div>

            {/* Row 2: Class & Section, Subject */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">४. वर्ग व तुकडी (Class & Section) *</label>
                <input
                  type="text"
                  required
                  value={entryForm.className}
                  onChange={e => setEntryForm({ ...entryForm, className: e.target.value })}
                  placeholder="उदा. इ. ९ वी अ"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">५. विषय (Subject) *</label>
                <input
                  type="text"
                  required
                  value={entryForm.subject}
                  onChange={e => setEntryForm({ ...entryForm, subject: e.target.value })}
                  placeholder="उदा. मराठी / गणित"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden text-sm"
                />
              </div>
            </div>

            {/* Row 3: Unit Name */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">६. घटकाचे नाव (Unit / Chapter Name) *</label>
              <input
                type="text"
                required
                value={entryForm.unitName}
                onChange={e => setEntryForm({ ...entryForm, unitName: e.target.value })}
                placeholder="उदा. पाठ क्र. ४ - उपास (पु. ल. देशपांडे) किंवा प्रकरण २ - वर्गसमीकरणे"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden text-sm"
              />
            </div>

            {/* Row 4: Content */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">७. पाठ्यांश (Sub-topic / Content covered) *</label>
              <textarea
                rows={3}
                required
                value={entryForm.content}
                onChange={e => setEntryForm({ ...entryForm, content: e.target.value })}
                placeholder="उदा. लेखकाचा वजन कमी करण्याचा संकल्प, कुटुंबियांची प्रतिक्रिया व आहार नियंत्रण प्रसंग वाचन व चर्चा..."
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden text-sm"
              />
            </div>

            {/* Row 5: Learning Outcomes */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">८. अध्ययन निष्पत्ती (Learning Outcomes)</label>
              <textarea
                rows={2}
                value={entryForm.learningOutcomes}
                onChange={e => setEntryForm({ ...entryForm, learningOutcomes: e.target.value })}
                placeholder="उदा. विद्यार्थी विनोदी साहित्यातील भाषिक सौंदर्य समजून घेतात व स्वतःच्या शब्दांत विचार मांडतात."
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden text-sm"
              />
            </div>

            {/* Row 6: Methods & Materials */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">९. साधनतंत्रे (Methods & Techniques)</label>
                <input
                  type="text"
                  value={entryForm.methods}
                  onChange={e => setEntryForm({ ...entryForm, methods: e.target.value })}
                  placeholder="उदा. प्रकट वाचन, व्याख्यान व प्रश्नोत्तरे पद्धती"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">१०. आवश्यक साहित्य (Teaching Aids)</label>
                <input
                  type="text"
                  value={entryForm.materials}
                  onChange={e => setEntryForm({ ...entryForm, materials: e.target.value })}
                  placeholder="उदा. पाठ्यपुस्तक, शब्दार्थ तक्ता, चित्र फलक"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden text-sm"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="submit"
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer text-sm"
              >
                <Eye size={16} />
                <span>पूर्वावलोकन करा व जतन करा</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: MY DIARIES LIST */}
      {activeTab === 'my_diaries' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap gap-2 text-xs">
            <input
              type="date"
              value={diaryFilter.startDate}
              onChange={e => setDiaryFilter({ ...diaryFilter, startDate: e.target.value })}
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg focus:outline-hidden"
              placeholder="सुरुवातीची तारीख"
            />
            <input
              type="date"
              value={diaryFilter.endDate}
              onChange={e => setDiaryFilter({ ...diaryFilter, endDate: e.target.value })}
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg focus:outline-hidden"
              placeholder="शेवटची तारीख"
            />
            <button
              onClick={() => {
                setDiaryFilter({ startDate: '', endDate: '', className: 'all', subject: 'all' });
              }}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition cursor-pointer"
            >
              फिल्टर काढा
            </button>
          </div>

          <div className="space-y-4">
            {getFilteredDiaries().length === 0 ? (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-500 text-xs">
                कोणतीही नोंद आढळली नाही.
              </div>
            ) : (
              getFilteredDiaries().map(d => (
                <div key={d.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">
                        तासिका क्रमांक {toMarathiDigits(d.periodNo)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                        {d.className} ({d.section}) • {d.subject}
                      </span>
                      {d.isLocked && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 flex items-center gap-1">
                          <Lock size={10} /> मुख्याध्यापकांनी लॉक केली
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 font-medium">
                        {formatMarathiDate(d.date)} ({d.dayOfWeek})
                      </span>

                      {!d.isLocked && (
                        <>
                          <button
                            onClick={() => setEditingDiary(d)}
                            className="p-1 text-slate-500 hover:text-indigo-600 rounded transition"
                            title="नोंद संपादित करा"
                          >
                            <Edit size={15} />
                          </button>
                          <button
                            onClick={() => handleDeleteDiary(d.id)}
                            className="p-1 text-slate-500 hover:text-red-600 rounded transition"
                            title="नोंद हटवा"
                          >
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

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
                      <span className="font-bold text-slate-700 block">नोंद वेळ:</span>
                      <p className="text-slate-500 mt-0.5">{formatDateTimeMarathi(d.createdAt)}</p>
                    </div>
                  </div>

                  {/* HM Remark Box */}
                  {d.hmRemark && (
                    <div className="bg-amber-50/80 border border-amber-200 p-3 rounded-xl text-xs">
                      <p className="font-bold text-amber-900 flex items-center gap-1.5">
                        <MessageSquare size={14} />
                        मुख्याध्यापकांचा शेरा:
                      </p>
                      <p className="text-amber-950 italic mt-0.5">&ldquo;{d.hmRemark}&rdquo;</p>
                      <p className="text-[10px] text-amber-700 font-medium mt-1">
                        - {d.hmName} • {formatDateTimeMarathi(d.hmRemarkDate || '')}
                      </p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 4: LEAVE APPLICATION & RECORDS */}
      {activeTab === 'leaves' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <h3 className="font-bold text-slate-900 text-sm mb-3">नवीन रजेचा अर्ज करा</h3>
            <form onSubmit={handleApplyLeave} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">रजेचा सुरुवातीचा दिनांक *</label>
                <input
                  type="date"
                  required
                  value={leaveForm.startDate}
                  onChange={e => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">रजेचा अखेरचा दिनांक *</label>
                <input
                  type="date"
                  required
                  value={leaveForm.endDate}
                  onChange={e => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">रजेचा प्रकार *</label>
                <select
                  value={leaveForm.leaveType}
                  onChange={e => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  <option value="किरकोळ रजा (CL)">किरकोळ रजा (CL)</option>
                  <option value="वैद्यकीय रजा (Medical)">वैद्यकीय रजा (Medical)</option>
                  <option value="अर्जित रजा (EL)">अर्जित रजा (EL)</option>
                  <option value="विशेष रजा (Special)">विशेष रजा (Special)</option>
                  <option value="इतर (Other)">इतर</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">रजेचे कारण *</label>
                <textarea
                  rows={3}
                  required
                  value={leaveForm.reason}
                  onChange={e => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                  placeholder="रजेचे सविस्तर कारण लिहा"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition cursor-pointer"
              >
                अर्ज सादर करा
              </button>
            </form>
          </div>

          <div className="md:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <h3 className="font-bold text-slate-900 text-sm mb-3">माझ्या रजेच्या नोंदी</h3>
            <div className="divide-y divide-slate-100 max-h-[450px] overflow-y-auto">
              {leaves.length === 0 ? (
                <p className="text-slate-500 text-xs py-4 text-center">कोणतीही रजेची नोंद नाही.</p>
              ) : (
                leaves.map(l => (
                  <div key={l.id} className="py-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{l.leaveType}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        l.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                        l.status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {l.status === 'approved' ? 'मंजूर' : l.status === 'rejected' ? 'नामंजूर' : 'प्रलंबित'}
                      </span>
                    </div>
                    <p className="text-slate-600">
                      कालावधी: {formatMarathiDate(l.startDate)} {l.endDate !== l.startDate ? `ते ${formatMarathiDate(l.endDate)}` : ''}
                    </p>
                    <p className="text-slate-500">कारण: {l.reason}</p>
                    {l.headmasterRemark && (
                      <p className="text-amber-800 font-semibold bg-amber-50 p-1.5 rounded-md mt-1">
                        मुख्याध्यापक शेरा: {l.headmasterRemark}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: HM REMARKS FEED */}
      {activeTab === 'remarks' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h3 className="font-bold text-slate-900 text-base">मुख्याध्यापकांचे शेरे (Headmaster Remarks Feed)</h3>
          <p className="text-xs text-slate-500">
            आपल्या तासिका नोंदींवर मुख्याध्यापकांनी नोंदवलेले शेरे व सूचना.
          </p>

          <div className="space-y-3">
            {diaries.filter(d => !!d.hmRemark).length === 0 ? (
              <div className="text-center py-10 text-slate-500 text-xs">
                अद्याप कोणत्याही नोंदीवर शेरा आलेला नाही.
              </div>
            ) : (
              diaries.filter(d => !!d.hmRemark).map(d => (
                <div key={d.id} className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      {formatMarathiDate(d.date)} • तासिका क्र. {d.periodNo} ({d.className} - {d.subject})
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {formatDateTimeMarathi(d.hmRemarkDate || '')}
                    </span>
                  </div>
                  <p className="text-slate-700">घटक: {d.unitName} - {d.content}</p>
                  <div className="bg-white p-2.5 rounded-xl border border-amber-200">
                    <p className="font-bold text-amber-900">शेरा:</p>
                    <p className="text-slate-900 italic mt-0.5">&ldquo;{d.hmRemark}&rdquo;</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 6: PDF EXPORT & PRINT */}
      {activeTab === 'pdf' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div>
            <h3 className="font-bold text-slate-900 text-base">माझी डिजिटल टाचण वही PDF डाऊनलोड व प्रिंट</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              निवडलेल्या कालावधीची संपूर्ण टाचण वही अधिकृत शासकीय नमुन्यामध्ये A4 स्वरूपात प्रिंट किंवा PDF सेव्ह करा.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">सुरुवातीचा दिनांक</label>
              <input
                type="date"
                value={printStartDate}
                onChange={e => setPrintStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">शेवटचा दिनांक</label>
              <input
                type="date"
                value={printEndDate}
                onChange={e => setPrintEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
              />
            </div>
          </div>

          <button
            onClick={() => setShowPrintModal(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow transition cursor-pointer"
          >
            <Printer size={16} />
            <span>पूर्वावलोकन व PDF प्रिंट करा</span>
          </button>
        </div>
      )}

      {/* TAB 7: PROFILE */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs max-w-xl space-y-4 text-xs">
          <h3 className="font-bold text-slate-900 text-base">माझी वैयक्तिक माहिती</h3>

          <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="flex justify-between py-1 border-b border-slate-200">
              <span className="text-slate-500">पूर्ण नाव:</span>
              <span className="font-bold text-slate-900">{teacher?.fullName}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-200">
              <span className="text-slate-500">पद (Designation):</span>
              <span className="font-semibold text-slate-900">{teacher?.designation}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-200">
              <span className="text-slate-500">शिकवले जाणारे विषय:</span>
              <span className="font-semibold text-slate-900">{teacher?.subjects.join(', ')}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-200">
              <span className="text-slate-500">शिकवले जाणारे वर्ग:</span>
              <span className="font-semibold text-slate-900">{teacher?.classes.join(', ')}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-200">
              <span className="text-slate-500">शाळेचे नाव:</span>
              <span className="font-semibold text-slate-900">{school?.name}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">मोबाईल क्रमांक:</span>
              <span className="font-semibold text-slate-900">{teacher?.mobile || '-'}</span>
            </div>
          </div>
        </div>
      )}

      {/* Preview Before Save Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 border border-slate-100">
            <h3 className="font-bold text-slate-900 pb-2 border-b border-slate-200 text-base">
              तासिका नोंद पूर्वावलोकन (Preview)
            </h3>

            <div className="my-4 space-y-2 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex justify-between font-bold text-slate-900 pb-1 border-b">
                <span>{formatMarathiDate(entryForm.date)} ({entryForm.dayOfWeek})</span>
                <span>तासिका क्रमांक {toMarathiDigits(entryForm.periodNo)}</span>
              </div>
              <p><span className="font-semibold text-slate-700">वर्ग व विषय:</span> {entryForm.className} ({entryForm.section}) - {entryForm.subject}</p>
              <p><span className="font-semibold text-slate-700">घटकाचे नाव:</span> {entryForm.unitName}</p>
              <p><span className="font-semibold text-slate-700">पाठ्यांश:</span> {entryForm.content}</p>
              {entryForm.learningOutcomes && (
                <p><span className="font-semibold text-slate-700">अध्ययन निष्पत्ती:</span> {entryForm.learningOutcomes}</p>
              )}
              {entryForm.methods && (
                <p><span className="font-semibold text-slate-700">साधनतंत्रे:</span> {entryForm.methods}</p>
              )}
              {entryForm.materials && (
                <p><span className="font-semibold text-slate-700">आवश्यक साहित्य:</span> {entryForm.materials}</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                दुरुस्त करा
              </button>
              <button
                type="button"
                onClick={handleSaveDiary}
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow"
              >
                नोंद नक्की जतन करा
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Diary Modal */}
      {editingDiary && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-bold text-slate-900">तासिका नोंद संपादित करा</h3>
              <button onClick={() => setEditingDiary(null)} className="p-1 text-slate-400">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateDiary} className="space-y-3 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">घटकाचे नाव *</label>
                <input
                  type="text"
                  required
                  value={editingDiary.unitName}
                  onChange={e => setEditingDiary({ ...editingDiary, unitName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">पाठ्यांश *</label>
                <textarea
                  rows={3}
                  required
                  value={editingDiary.content}
                  onChange={e => setEditingDiary({ ...editingDiary, content: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">अध्ययन निष्पत्ती</label>
                <textarea
                  rows={2}
                  value={editingDiary.learningOutcomes}
                  onChange={e => setEditingDiary({ ...editingDiary, learningOutcomes: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">साधनतंत्रे</label>
                  <input
                    type="text"
                    value={editingDiary.methods}
                    onChange={e => setEditingDiary({ ...editingDiary, methods: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">आवश्यक साहित्य</label>
                  <input
                    type="text"
                    value={editingDiary.materials}
                    onChange={e => setEditingDiary({ ...editingDiary, materials: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingDiary(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow"
                >
                  अद्ययावत करा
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
          teacher={teacher}
          startDate={printStartDate}
          endDate={printEndDate}
          academicYear={school?.academicYear}
          onClose={() => setShowPrintModal(false)}
        />
      )}

      {/* Daily Tachan PDF View Modal (Exact format matching user's screenshot) */}
      {showDailyPrintModal && (
        <DailyTachanView
          date={dailyDate}
          school={school}
          institution={institution}
          autoDownload={false}
          sheets={[{
            teacher,
            teacherName: teacher?.fullName || 'शिक्षक',
            entries: dailyRows.map(r => {
              const existing = dailyEntries.find(e => e.periodNo === r.periodNo);
              return {
                id: existing?.id || `row-${r.periodNo}`,
                schoolId: school?.id || '',
                teacherId: teacher?.id || '',
                teacherName: teacher?.fullName || '',
                academicYear: school?.academicYear || '2026-2027',
                date: dailyDate,
                dayOfWeek: getMarathiDayOfWeek(dailyDate),
                periodNo: r.periodNo,
                className: r.className || existing?.className || '',
                section: r.section || existing?.section || '',
                subject: r.subject || existing?.subject || '',
                unitName: r.unitName || existing?.unitName || '',
                content: r.content || existing?.content || '',
                learningOutcomes: r.learningOutcomes || existing?.learningOutcomes || '',
                methods: r.methods || existing?.methods || '',
                materials: r.materials || existing?.materials || '',
                createdAt: existing?.createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString()
              };
            }),
            hmRemark: dailyHMRemark,
            hmName: dailyHMName,
            teacherSigned: dailyTeacherSigned || dailyEntries.length > 0,
            teacherSignedAt: dailyTeacherSignedAt,
            hmApproved: dailyHMApproved,
            hmApprovedAt: dailyHMApprovedAt,
            submissionStatus: dailySubmissionStatus
          }]}
          onClose={() => setShowDailyPrintModal(false)}
        />
      )}
    </div>
  );
};
