import React, { useState, useEffect } from 'react';
import { 
  Building2, School as SchoolIcon, Users, FileText, 
  Plus, Edit, KeyRound, ShieldAlert, CheckCircle2, 
  AlertCircle, History, RefreshCw, X, Shield, Lock, Power,
  Trash2, GraduationCap, Search, Code2, Heart, Award, 
  Mail, Phone, MapPin, Sparkles, Laptop, MessageSquare,
  Camera, Upload
} from 'lucide-react';
import { api } from '../../services/api.ts';
import { Institution, School, AuditLog, AppDeveloperInfo } from '../../types/index.ts';
import { LogoUploader } from '../common/LogoUploader.tsx';
import { formatDateTimeMarathi } from '../../utils/dateUtils.ts';
import { CredentialsDirectoryTab } from './CredentialsDirectoryTab.tsx';

export const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'summary' | 'institutions' | 'schools' | 'headmasters' | 'teachers' | 'credentials' | 'developer' | 'audit'>('summary');
  const [summary, setSummary] = useState<any>(null);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [headmasters, setHeadmasters] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [appInfo, setAppInfo] = useState<AppDeveloperInfo | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', isError: false });

  // Delete modal state
  const [deleteModal, setDeleteModal] = useState<{
    type: 'institution' | 'school' | 'teacher';
    id: string;
    name: string;
  } | null>(null);

  // Institution Modal state
  const [showInstModal, setShowInstModal] = useState(false);
  const [editInst, setEditInst] = useState<Institution | null>(null);
  const [instForm, setInstForm] = useState({ name: '', motto: '', logoUrl: '', address: '', contact: '' });

  // School Modal state
  const [showSchoolModal, setShowSchoolModal] = useState(false);
  const [editSchool, setEditSchool] = useState<School | null>(null);
  const [schoolForm, setSchoolForm] = useState({
    name: '', address: '', udiseNo: '', logoUrl: '',
    headmasterName: '', contact: '', academicYear: '2026-2027',
    institutionId: '', hmUsername: '', hmPassword: '',
    showInstitutionInHeader: true,
    showMottoInHeader: true
  });

  // Headmaster Modal state
  const [showHMModal, setShowHMModal] = useState(false);
  const [hmForm, setHMForm] = useState({ username: '', password: '', name: '', schoolId: '' });

  const [resetHMId, setResetHMId] = useState<string | null>(null);
  const [newHMPassword, setNewHMPassword] = useState('');

  // Admin Teacher Password Reset state
  const [resetTeacherModal, setResetTeacherModal] = useState<{ id: string; name: string } | null>(null);
  const [newTeacherPassword, setNewTeacherPassword] = useState('');

  // Teacher Modal state (Admin teacher management)
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [editTeacher, setEditTeacher] = useState<any | null>(null);
  const [teacherForm, setTeacherForm] = useState({
    schoolId: '',
    fullName: '',
    empNo: '',
    designation: 'सहायक शिक्षक',
    mobile: '',
    subjects: 'मराठी',
    classes: 'इ. ५ वी',
    sections: 'अ',
    joiningDate: new Date().toISOString().split('T')[0],
    username: '',
    password: ''
  });
  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherSchoolFilter, setTeacherSchoolFilter] = useState('');

  // Developer Info Edit Modal state
  const [showDevEditModal, setShowDevEditModal] = useState(false);
  const [devForm, setDevForm] = useState<Partial<AppDeveloperInfo>>({});

  const loadData = async () => {
    try {
      setLoading(true);
      const [sumData, instData, schData, hmData, tchData, appData, logData] = await Promise.all([
        api.getAdminSummary(),
        api.getAdminInstitutions(),
        api.getAdminSchools(),
        api.getAdminHeadmasters(),
        api.getAdminTeachers(),
        api.getAppInfo(),
        api.getAdminAuditLogs()
      ]);
      setSummary(sumData);
      setInstitutions(instData);
      setSchools(schData);
      setHeadmasters(hmData);
      setTeachers(tchData);
      setAppInfo(appData);
      setAuditLogs(logData);
    } catch (err: any) {
      setMsg({ text: err.message || 'माहिती लोड करताना त्रुटी आली.', isError: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveInstitution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instForm.name.trim()) return;

    try {
      if (editInst) {
        await api.updateInstitution(editInst.id, instForm);
        setMsg({ text: 'संस्थेची माहिती अद्ययावत केली!', isError: false });
      } else {
        await api.createInstitution(instForm);
        setMsg({ text: 'नवीन संस्था यशस्वीरित्या नोंदवली!', isError: false });
      }
      setShowInstModal(false);
      setEditInst(null);
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'त्रुटी निर्माण झाली.', isError: true });
    }
  };

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolForm.name.trim() || !schoolForm.address.trim()) return;

    try {
      if (editSchool) {
        await api.updateSchool(editSchool.id, schoolForm);
        setMsg({ text: 'शाळेची माहिती अद्ययावत केली!', isError: false });
      } else {
        await api.createSchool(schoolForm);
        setMsg({ text: 'नवीन शाळा यशस्वीरित्या नोंदवली!', isError: false });
      }
      setShowSchoolModal(false);
      setEditSchool(null);
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'त्रुटी निर्माण झाली.', isError: true });
    }
  };

  const handleCreateHM = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hmForm.username || !hmForm.password || !hmForm.name || !hmForm.schoolId) return;

    try {
      await api.createHeadmaster(hmForm);
      setMsg({ text: 'मुख्याध्यापक खाते तयार केले!', isError: false });
      setShowHMModal(false);
      setHMForm({ username: '', password: '', name: '', schoolId: '' });
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'त्रुटी निर्माण झाली.', isError: true });
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetHMId || !newHMPassword) return;

    try {
      await api.resetHeadmasterPassword(resetHMId, newHMPassword);
      setMsg({ text: 'पासवर्ड यशस्वीरित्या रीसेट करण्यात आला आहे!', isError: false });
      setResetHMId(null);
      setNewHMPassword('');
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'त्रुटी निर्माण झाली.', isError: true });
    }
  };

  const handleResetTeacherPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTeacherModal || !newTeacherPassword) return;

    try {
      await api.resetTeacherPasswordByAdmin(resetTeacherModal.id, newTeacherPassword);
      setMsg({ text: `${resetTeacherModal.name} यांचा पासवर्ड मुख्य प्रशासकाने यशस्वीरित्या रीसेट केला!`, isError: false });
      setResetTeacherModal(null);
      setNewTeacherPassword('');
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'त्रुटी निर्माण झाली.', isError: true });
    }
  };

  const handleToggleHMStatus = async (hmId: string) => {
    try {
      await api.toggleHeadmasterStatus(hmId);
      loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'त्रुटी निर्माण झाली.', isError: true });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal) return;
    try {
      setLoading(true);
      if (deleteModal.type === 'institution') {
        const res = await api.deleteInstitution(deleteModal.id);
        setMsg({ text: res.message || 'संस्था यशस्वीरित्या हटवली.', isError: false });
      } else if (deleteModal.type === 'school') {
        const res = await api.deleteSchool(deleteModal.id);
        setMsg({ text: res.message || 'शाळा यशस्वीरित्या हटवली.', isError: false });
      } else if (deleteModal.type === 'teacher') {
        const res = await api.deleteAdminTeacher(deleteModal.id);
        setMsg({ text: res.message || 'शिक्षक खाते यशस्वीरित्या हटवले.', isError: false });
      }
      setDeleteModal(null);
      await loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'हटवताना त्रुटी निर्माण झाली.', isError: true });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherForm.schoolId || !teacherForm.fullName.trim()) {
      setMsg({ text: 'कृपया शाळा आणि शिक्षकाचे संपूर्ण नाव भरा.', isError: true });
      return;
    }

    try {
      if (editTeacher) {
        await api.updateAdminTeacher(editTeacher.id, teacherForm);
        setMsg({ text: 'शिक्षकाची माहिती यशस्वीरित्या अद्ययावत केली!', isError: false });
      } else {
        if (!teacherForm.username.trim() || !teacherForm.password.trim()) {
          setMsg({ text: 'नवीन शिक्षकासाठी युजरनेम आणि पासवर्ड आवश्यक आहे.', isError: true });
          return;
        }
        await api.createAdminTeacher(teacherForm);
        setMsg({ text: 'नवीन शिक्षक यशस्वीरित्या समाविष्ट केला!', isError: false });
      }
      setShowTeacherModal(false);
      setEditTeacher(null);
      await loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'शिक्षक सेव्ह करताना त्रुटी आली.', isError: true });
    }
  };

  const handleSaveDevInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateAppInfo(devForm);
      setMsg({ text: 'अ‍ॅप विकसक व निर्मिती माहिती यशस्वीरित्या अद्ययावत केली!', isError: false });
      setShowDevEditModal(false);
      await loadData();
    } catch (err: any) {
      setMsg({ text: err.message || 'माहिती अद्ययावत करताना त्रुटी आली.', isError: true });
    }
  };

  const handleSaveAppLogo = async (logoUrl: string) => {
    try {
      setLoading(true);
      const res = await api.uploadAppLogo(logoUrl);
      setAppInfo(res.appInfo);
      setMsg({ text: logoUrl ? 'अ‍ॅपचा मुख्य लोगो यशस्वीरित्या सेव्ह करण्यात आला!' : 'अ‍ॅपचा लोगो हटवण्यात आला.', isError: false });
    } catch (err: any) {
      setMsg({ text: err.message || 'लोगो सेव्ह करताना त्रुटी निर्माण झाली.', isError: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Admin Title & Overview Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-rose-500/20 text-rose-300 rounded-full text-xs font-semibold border border-rose-500/30 mb-2">
            <Shield size={14} />
            <span>Admin Control Center • मुख्य प्रशासक पॅनेल</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">संस्था व शाळा व्यवस्थापन प्रणाली</h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            महाराष्ट्रातील सर्व शैक्षणिक संस्था, शाळा, मुख्याध्यापक आणि तासिका वह्यांचे केंद्रीय व्यवस्थापन.
          </p>
        </div>

        <button
          onClick={loadData}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-medium transition cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>रिफ्रेश करा</span>
        </button>
      </div>

      {/* Feedback banner */}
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

      {/* Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto gap-2 text-sm font-semibold text-slate-600">
        <button
          onClick={() => setActiveTab('summary')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer ${
            activeTab === 'summary' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          सारांश व आकडेवारी
        </button>
        <button
          onClick={() => setActiveTab('institutions')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer ${
            activeTab === 'institutions' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          संस्था व्यवस्थापन ({institutions.length})
        </button>
        <button
          onClick={() => setActiveTab('schools')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer ${
            activeTab === 'schools' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          शाळा व्यवस्थापन ({schools.length})
        </button>
        <button
          onClick={() => setActiveTab('headmasters')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer ${
            activeTab === 'headmasters' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          मुख्याध्यापक खाती ({headmasters.length})
        </button>
        <button
          onClick={() => setActiveTab('teachers')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'teachers' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <GraduationCap size={15} />
          <span>शिक्षक व्यवस्थापन ({teachers.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('credentials')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'credentials'
              ? 'border-amber-600 text-amber-700 font-bold bg-amber-50/60 rounded-t-xl'
              : 'border-transparent hover:text-slate-900'
          }`}
          title="सर्व संस्था, शाळा, मुख्याध्यापक व शिक्षक युजरनेम व पासवर्ड यादी"
        >
          <KeyRound size={15} className="text-amber-600" />
          <span>लॉगिन व पासवर्ड यादी (PDF)</span>
        </button>
        <button
          onClick={() => setActiveTab('developer')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'developer' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          <Code2 size={15} className="text-amber-500" />
          <span>अ‍ॅप निर्मिती व विकसक</span>
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`pb-3 px-3 transition border-b-2 cursor-pointer ${
            activeTab === 'audit' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent hover:text-slate-900'
          }`}
        >
          ऑडिट लॉग्स (Audit Logs)
        </button>
      </div>

      {/* TAB 1: SUMMARY */}
      {activeTab === 'summary' && summary && (
        <div className="space-y-6">
          {/* App Logo & Branding Quick Control Banner */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="flex-1 space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-800 rounded-full text-xs font-bold border border-amber-200">
                  <Sparkles size={14} className="text-amber-600" />
                  <span>अ‍ॅप ब्रँडिंग व लोगो (App Brand Logo)</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  अ‍ॅपचा मुख्य लोगो (App Logo) येथे जोडा / बदला
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
                  येथून तुम्ही तुमच्या अ‍ॅपचा मुख्य लोगो (Logo) जोडू किंवा बदलू शकता. हा लोगो <strong>लॉगिन स्क्रीन</strong>, <strong>अ‍ॅप हेडर</strong> आणि सर्व पानांवर दिसेल. फाइल निवडताच लोगो थेट सेव्ह होतो.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('schools')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 rounded-xl text-xs font-semibold transition cursor-pointer"
                  >
                    <SchoolIcon size={14} />
                    <span>शाळेचा लोगो बदलायचा आहे? (School Logo)</span>
                  </button>
                  <span className="text-[11px] text-slate-400">
                    (शाळेचा लोगो डिजिटल टाचण वही व A4 प्रिंटिंगवर येतो)
                  </span>
                </div>
              </div>

              <div className="w-full lg:w-auto shrink-0 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <LogoUploader
                  label="अ‍ॅपचा लोगो (App Logo)"
                  currentLogoUrl={appInfo?.appLogoUrl}
                  onLogoChange={handleSaveAppLogo}
                  helperText="प्रतिमा निवडताच लगेच अद्ययावत होईल"
                />
              </div>
            </div>
          </div>

          {/* Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <Building2 size={24} />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">नोंदणीकृत संस्था</p>
                <h3 className="text-2xl font-black text-slate-900 mt-0.5">{summary.totalInstitutions}</h3>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                <SchoolIcon size={24} />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">एकूण शाळा</p>
                <h3 className="text-2xl font-black text-slate-900 mt-0.5">{summary.totalSchools}</h3>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <Users size={24} />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">सक्रिय शिक्षक</p>
                <h3 className="text-2xl font-black text-slate-900 mt-0.5">{summary.totalTeachers}</h3>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                <FileText size={24} />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">एकूण तासिका नोंदी</p>
                <h3 className="text-2xl font-black text-slate-900 mt-0.5">{summary.totalDiaries}</h3>
              </div>
            </div>
          </div>

          {/* Quick Access to Credentials Directory */}
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-500 text-white rounded-xl shadow-xs shrink-0">
                <KeyRound size={20} />
              </div>
              <div>
                <h4 className="font-bold text-sm text-slate-900">संस्था, शाळा, मुख्याध्यापक व शिक्षक युजरनेम व पासवर्ड डिरेक्टरी</h4>
                <p className="text-xs text-slate-600 mt-0.5">सर्व लॉगिन क्रेडेंशियल्स एकाच ठिकाणी पहा आणि एका क्लिकवर अधिकृत A4 PDF अहवाल डाऊनलोड करा.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('credentials')}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer whitespace-nowrap self-stretch sm:self-auto text-center"
            >
              यादी पहा व PDF डाऊनलोड करा →
            </button>
          </div>

          {/* School Directory Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-sm sm:text-base">शाळानिहाय सारांश अहवाल</h3>
              <button
                onClick={() => {
                  setEditSchool(null);
                  setSchoolForm({
                    name: '', address: '', udiseNo: '', logoUrl: '',
                    headmasterName: '', contact: '', academicYear: '2026-2027',
                    institutionId: '', hmUsername: '', hmPassword: '',
                    showInstitutionInHeader: true,
                    showMottoInHeader: true
                  });
                  setShowSchoolModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                <Plus size={14} />
                <span>नवीन शाळा जोडा</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-900 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">शाळेचे नाव व UDISE</th>
                    <th className="px-4 py-3">संस्था</th>
                    <th className="px-4 py-3">मुख्याध्यापक</th>
                    <th className="px-4 py-3 text-center">शिक्षक संख्या</th>
                    <th className="px-4 py-3 text-center">तासिका नोंदी</th>
                    <th className="px-4 py-3 text-right">कृती</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.schools?.map((s: any) => (
                    <tr key={s.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        <div className="flex items-center gap-2">
                          {s.logoUrl && (
                            <img src={s.logoUrl} alt="Logo" className="w-7 h-7 object-contain rounded" />
                          )}
                          <div>
                            <p className="font-bold text-slate-900">{s.name}</p>
                            <p className="text-[11px] text-slate-500 font-normal">
                              {s.address} {s.udiseNo ? `• UDISE: ${s.udiseNo}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-slate-700">{s.institutionName}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-900">{s.headmasterName || 'नियुक्त नाही'}</span>
                        {s.headmasterUsername && (
                          <span className="block text-[11px] text-indigo-600">(@{s.headmasterUsername})</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center font-bold">{s.teacherCount}</td>
                      <td className="px-4 py-3 text-center font-bold text-indigo-600">{s.diaryCount}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => {
                            setEditSchool(s);
                            setSchoolForm({
                              name: s.name,
                              address: s.address,
                              udiseNo: s.udiseNo || '',
                              logoUrl: s.logoUrl || '',
                              headmasterName: s.headmasterName || '',
                              contact: s.contact || '',
                              academicYear: s.academicYear || '2026-2027',
                              institutionId: s.institutionId || '',
                              hmUsername: '',
                              hmPassword: '',
                              showInstitutionInHeader: s.showInstitutionInHeader !== undefined ? s.showInstitutionInHeader : true,
                              showMottoInHeader: s.showMottoInHeader !== undefined ? s.showMottoInHeader : true
                            });
                            setShowSchoolModal(true);
                          }}
                          className="px-2.5 py-1 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                        >
                          <Edit size={14} />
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

      {/* TAB 2: INSTITUTIONS */}
      {activeTab === 'institutions' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-base">नोंदणीकृत शैक्षणिक संस्था</h3>
            <button
              onClick={() => {
                setEditInst(null);
                setInstForm({ name: '', motto: '', logoUrl: '', address: '', contact: '' });
                setShowInstModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              <Plus size={14} />
              <span>नवीन संस्था नोंदवा</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {institutions.map(inst => (
              <div key={inst.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-start gap-3">
                    {inst.logoUrl ? (
                      <img src={inst.logoUrl} alt={inst.name} className="w-14 h-14 object-contain rounded-xl border border-slate-200 p-1" />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                        <Building2 size={24} />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-slate-900 text-base">{inst.name}</h4>
                      {inst.motto && (
                        <p className="text-xs italic text-amber-700 font-medium mt-0.5">&ldquo;{inst.motto}&rdquo;</p>
                      )}
                      <p className="text-xs text-slate-500 mt-1">{inst.address}</p>
                      {inst.contact && (
                        <p className="text-xs text-slate-500">संपर्क: {inst.contact}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => setDeleteModal({ type: 'institution', id: inst.id, name: inst.name })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition cursor-pointer"
                    title="संस्था हटवा"
                  >
                    <Trash2 size={13} />
                    <span>संस्था हटवा</span>
                  </button>
                  <button
                    onClick={() => {
                      setEditInst(inst);
                      setInstForm({
                        name: inst.name,
                        motto: inst.motto || '',
                        logoUrl: inst.logoUrl || '',
                        address: inst.address || '',
                        contact: inst.contact || ''
                      });
                      setShowInstModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 rounded-lg transition cursor-pointer"
                  >
                    <Edit size={13} />
                    <span>माहिती संपादित करा</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SCHOOLS */}
      {activeTab === 'schools' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-base">नोंदणीकृत शाळा</h3>
            <button
              onClick={() => {
                setEditSchool(null);
                setSchoolForm({
                  name: '', address: '', udiseNo: '', logoUrl: '',
                  headmasterName: '', contact: '', academicYear: '2026-2027',
                  institutionId: '', hmUsername: '', hmPassword: '',
                  showInstitutionInHeader: true,
                  showMottoInHeader: true
                });
                setShowSchoolModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              <Plus size={14} />
              <span>नवीन शाळा जोडा</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {schools.map(sch => {
              const inst = institutions.find(i => i.id === sch.institutionId);
              return (
                <div key={sch.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-start gap-3">
                      {sch.logoUrl ? (
                        <img src={sch.logoUrl} alt={sch.name} className="w-14 h-14 object-contain rounded-xl border border-slate-200 p-1" />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                          <SchoolIcon size={24} />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 mb-1">
                          {inst ? inst.name : 'स्वतंत्र शाळा'}
                        </span>
                        <h4 className="font-bold text-slate-900 text-base leading-snug">{sch.name}</h4>
                        <p className="text-xs text-slate-500 mt-1">{sch.address}</p>
                        {sch.udiseNo && (
                          <p className="text-xs text-indigo-700 font-semibold mt-0.5">UDISE क्र.: {sch.udiseNo}</p>
                        )}
                        <p className="text-xs text-slate-600 mt-1">
                          मुख्याध्यापक: <span className="font-semibold">{sch.headmasterName || 'अद्याप जोडलेले नाही'}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <button
                      onClick={() => setDeleteModal({ type: 'school', id: sch.id, name: sch.name })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition cursor-pointer"
                      title="शाळा हटवा"
                    >
                      <Trash2 size={13} />
                      <span>शाळा हटवा</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
                        शैक्षणिक वर्ष: {sch.academicYear}
                      </span>
                      <button
                        onClick={() => {
                          setEditSchool(sch);
                          setSchoolForm({
                            name: sch.name,
                            address: sch.address,
                            udiseNo: sch.udiseNo || '',
                            logoUrl: sch.logoUrl || '',
                            headmasterName: sch.headmasterName || '',
                            contact: sch.contact || '',
                            academicYear: sch.academicYear || '2026-2027',
                            institutionId: sch.institutionId || '',
                            hmUsername: '',
                            hmPassword: '',
                            showInstitutionInHeader: sch.showInstitutionInHeader !== undefined ? sch.showInstitutionInHeader : true,
                            showMottoInHeader: sch.showMottoInHeader !== undefined ? sch.showMottoInHeader : true
                          });
                          setShowSchoolModal(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 rounded-lg transition cursor-pointer"
                      >
                        <Edit size={13} />
                        <span>संपादित करा</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: HEADMASTERS */}
      {activeTab === 'headmasters' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-base">मुख्याध्यापक खाती व लॉगिन तपशील</h3>
            <button
              onClick={() => {
                setHMForm({ username: '', password: '', name: '', schoolId: schools[0]?.id || '' });
                setShowHMModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              <Plus size={14} />
              <span>नवीन मुख्याध्यापक खाते तयार करा</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-900 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">मुख्याध्यापकांचे नाव</th>
                    <th className="px-4 py-3">शाळा</th>
                    <th className="px-4 py-3">युजरनेम</th>
                    <th className="px-4 py-3 text-center">स्थिती</th>
                    <th className="px-4 py-3 text-right">कृती</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {headmasters.map(hm => (
                    <tr key={hm.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3 font-bold text-slate-900">{hm.name}</td>
                      <td className="px-4 py-3">{hm.schoolName}</td>
                      <td className="px-4 py-3 font-mono font-medium text-indigo-700">{hm.username}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          hm.active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {hm.active ? 'सक्रिय' : 'निष्क्रिय'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          onClick={() => {
                            setResetHMId(hm.id);
                            setNewHMPassword('');
                          }}
                          className="px-2.5 py-1 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                          title="पासवर्ड रीसेट करा"
                        >
                          <KeyRound size={14} className="inline mr-1" />
                          <span>पासवर्ड रीसेट</span>
                        </button>
                        <button
                          onClick={() => handleToggleHMStatus(hm.id)}
                          className={`px-2.5 py-1 rounded-lg transition font-medium ${
                            hm.active ? 'text-red-600 hover:bg-red-50' : 'text-emerald-600 hover:bg-emerald-50'
                          }`}
                        >
                          <Power size={14} className="inline mr-1" />
                          <span>{hm.active ? 'निष्क्रिय करा' : 'सक्रिय करा'}</span>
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

      {/* TAB: TEACHERS */}
      {activeTab === 'teachers' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-800 text-base">शिक्षक व्यवस्थापन (Teachers Management)</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                सर्व शाळांमधील शिक्षकांची खाती तयार करणे, माहिती बदलणे व खाती हटवण्याचे अधिकार.
              </p>
            </div>
            <button
              onClick={() => {
                setEditTeacher(null);
                setTeacherForm({
                  schoolId: schools[0]?.id || '',
                  fullName: '',
                  empNo: '',
                  designation: 'सहायक शिक्षक',
                  mobile: '',
                  subjects: 'मराठी',
                  classes: 'इ. ५ वी',
                  sections: 'अ',
                  joiningDate: new Date().toISOString().split('T')[0],
                  username: '',
                  password: ''
                });
                setShowTeacherModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer shadow-xs"
            >
              <Plus size={15} />
              <span>+ नवीन शिक्षक जोडा</span>
            </button>
          </div>

          {/* Search & School Filter */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={teacherSearch}
                onChange={e => setTeacherSearch(e.target.value)}
                placeholder="शिक्षकाचे नाव, कर्मचारी क्र. किंवा विषयाने शोधा..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            <div className="w-full sm:w-64">
              <select
                value={teacherSchoolFilter}
                onChange={e => setTeacherSchoolFilter(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden bg-white text-slate-700 font-medium"
              >
                <option value="">सर्व शाळा ({schools.length})</option>
                {schools.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Teachers Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-900 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">शिक्षकाचे नाव व पद</th>
                    <th className="px-4 py-3">शाळा</th>
                    <th className="px-4 py-3">कर्मचारी क्र. / युजरनेम</th>
                    <th className="px-4 py-3">विषय व वर्ग</th>
                    <th className="px-4 py-3">मोबाईल</th>
                    <th className="px-4 py-3 text-center">स्थिती</th>
                    <th className="px-4 py-3 text-right">कृती</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {teachers
                    .filter(t => {
                      const matchesSearch = !teacherSearch.trim() || 
                        t.fullName?.toLowerCase().includes(teacherSearch.toLowerCase()) ||
                        t.empNo?.toLowerCase().includes(teacherSearch.toLowerCase()) ||
                        t.username?.toLowerCase().includes(teacherSearch.toLowerCase()) ||
                        (Array.isArray(t.subjects) ? t.subjects.join(' ') : t.subjects || '').toLowerCase().includes(teacherSearch.toLowerCase());
                      const matchesSchool = !teacherSchoolFilter || t.schoolId === teacherSchoolFilter;
                      return matchesSearch && matchesSchool;
                    })
                    .map(tch => (
                      <tr key={tch.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold shrink-0">
                              <GraduationCap size={16} />
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">{tch.fullName}</p>
                              <p className="text-[11px] text-slate-500 font-normal">{tch.designation || 'सहायक शिक्षक'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-800 line-clamp-1">{tch.schoolName}</p>
                          <p className="text-[10px] text-slate-500">{tch.institutionName}</p>
                        </td>
                        <td className="px-4 py-3 font-mono">
                          <span className="font-semibold text-slate-900">{tch.empNo || '-'}</span>
                          <span className="block text-[11px] text-indigo-600">@{tch.username}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-slate-800">
                            {Array.isArray(tch.subjects) ? tch.subjects.join(', ') : tch.subjects}
                          </span>
                          <span className="block text-[10px] text-slate-500">
                            {Array.isArray(tch.classes) ? tch.classes.join(', ') : tch.classes}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {tch.mobile || '-'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            tch.active !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {tch.active !== false ? 'सक्रिय' : 'निष्क्रिय'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => {
                              setEditTeacher(tch);
                              setTeacherForm({
                                schoolId: tch.schoolId,
                                fullName: tch.fullName,
                                empNo: tch.empNo || '',
                                designation: tch.designation || 'सहायक शिक्षक',
                                mobile: tch.mobile || '',
                                subjects: Array.isArray(tch.subjects) ? tch.subjects.join(', ') : tch.subjects || '',
                                classes: Array.isArray(tch.classes) ? tch.classes.join(', ') : tch.classes || '',
                                sections: Array.isArray(tch.sections) ? tch.sections.join(', ') : tch.sections || '',
                                joiningDate: tch.joiningDate || new Date().toISOString().split('T')[0],
                                username: tch.username || '',
                                password: ''
                              });
                              setShowTeacherModal(true);
                            }}
                            className="px-2.5 py-1 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 rounded-lg transition cursor-pointer"
                            title="शिक्षकाची माहिती संपादित करा"
                          >
                            <Edit size={13} className="inline mr-1" />
                            <span>संपादित करा</span>
                          </button>
                          <button
                            onClick={() => {
                              setResetTeacherModal({ id: tch.id, name: tch.fullName });
                              setNewTeacherPassword('');
                            }}
                            className="px-2.5 py-1 text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition font-medium cursor-pointer"
                            title="शिक्षकाचा पासवर्ड रीसेट करा"
                          >
                            <KeyRound size={13} className="inline mr-1" />
                            <span>पासवर्ड रीसेट</span>
                          </button>
                          <button
                            onClick={() => setDeleteModal({ type: 'teacher', id: tch.id, name: tch.fullName })}
                            className="px-2.5 py-1 text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition font-medium cursor-pointer"
                            title="शिक्षक खाते कायमस्वरूपी हटवा"
                          >
                            <Trash2 size={13} className="inline mr-1" />
                            <span>हटवा</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  {teachers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                        कोणताही शिक्षक आढळला नाही.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: CREDENTIALS DIRECTORY (USERNAMES & PASSWORDS REPORT & PDF) */}
      {activeTab === 'credentials' && (
        <CredentialsDirectoryTab
          onResetPassword={(targetUser) => {
            if (targetUser.role === 'headmaster') {
              setResetHMId(targetUser.id);
              setNewHMPassword('');
            } else if (targetUser.role === 'teacher') {
              setResetTeacherModal({ id: targetUser.id, name: targetUser.name });
              setNewTeacherPassword('');
            }
          }}
        />
      )}

      {/* TAB: DEVELOPER / APP CREATOR INFO */}
      {activeTab === 'developer' && appInfo && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-800 text-base">अ‍ॅप बनवणाऱ्या व्यक्तीची माहिती व निर्मिती तपशील</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                प्रणाली विकसक, संपर्क, शैक्षणिक उद्दिष्ट आणि सिस्टीम आर्किटेक्चर तपशील.
              </p>
            </div>
            <button
              onClick={() => {
                setDevForm({ ...appInfo });
                setShowDevEditModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer shadow-xs"
            >
              <Camera size={14} />
              <span>फोटो व माहिती अद्ययावत करा</span>
            </button>
          </div>

          {/* Hero Profile Card */}
          <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10 text-center sm:text-left">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-tr from-amber-400 via-indigo-400 to-rose-400 p-1 shadow-2xl shrink-0">
                <div className="w-full h-full bg-gradient-to-b from-slate-100 to-indigo-100 rounded-[14px] flex flex-col items-center justify-center text-amber-300 overflow-hidden relative group">
                  <img
                    src={appInfo.photoUrl || '/assets/aistudio/new_my_9fb602da.png'}
                    alt={appInfo.developerName}
                    className="w-full h-full object-cover object-top"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setDevForm({ ...appInfo });
                      setShowDevEditModal(true);
                    }}
                    className="absolute inset-0 bg-slate-950/80 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white text-[10px] font-bold transition cursor-pointer p-1 text-center"
                    title="विकसकाचा फोटो अपलोड करा किंवा बदला"
                  >
                    <Camera size={20} className="mb-1 text-amber-400" />
                    <span>फोटो बदला</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold border border-amber-400/30 mb-2">
                  <Sparkles size={14} />
                  <span>प्रणाली विकसक व संकल्पना (Lead Developer)</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {appInfo.developerName}
                </h2>
                <p className="text-sm font-medium text-indigo-200 mt-1">
                  {appInfo.role}
                </p>
                <p className="text-xs text-slate-300 mt-1 flex items-center justify-center sm:justify-start gap-1.5">
                  <Award size={14} className="text-amber-400" />
                  <span>{appInfo.organization}</span>
                </p>
              </div>
            </div>

            {/* Vision Quote inside Banner */}
            <div className="mt-6 pt-5 border-t border-white/10 text-xs sm:text-sm text-slate-200 leading-relaxed bg-white/5 p-4 rounded-2xl">
              <span className="text-amber-300 font-bold block mb-1">।। ध्येय व शैक्षणिक दृष्टीकोन ।।</span>
              &ldquo;{appInfo.vision}&rdquo;
            </div>
          </div>

          {/* App Logo & Brand Identity Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl border border-amber-300/60 bg-indigo-50/50 flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                <img
                  src={appInfo.appLogoUrl || '/assets/aistudio/Digital_Notebook_Marathi_App_Icon_c69137f9.png'}
                  alt="डिजिटल टाचण वही"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">अ‍ॅपचा मुख्य लोगो (Official App Logo)</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  हा लोगो मुख्य लॉगिन स्क्रीन, ॲप हेडर आणि PWA ॲप चिन्हावर दिसेल.
                </p>
              </div>
            </div>
            <div className="w-full sm:w-auto">
              <LogoUploader
                label=""
                currentLogoUrl={appInfo.appLogoUrl}
                onLogoChange={handleSaveAppLogo}
                helperText="लोगो लगेच सेव्ह होईल"
              />
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Bio Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Heart size={15} className="text-rose-600" />
                <span>विकसकाबद्दल माहिती (About Developer)</span>
              </h4>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                {appInfo.bio}
              </p>
            </div>

            {/* Contact Details */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Phone size={15} className="text-indigo-600" />
                <span>थेट संपर्क व तांत्रिक सहाय्य</span>
              </h4>
              <div className="space-y-2">
                <div className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                  <Phone size={16} className="text-indigo-600 shrink-0" />
                  <span className="text-slate-500 font-medium">मोबाईल:</span>
                  <span className="font-bold text-slate-800">{appInfo.phone}</span>
                </div>
                <div className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                  <MessageSquare size={16} className="text-emerald-600 shrink-0" />
                  <span className="text-slate-500 font-medium">व्हॉट्सअ‍ॅप:</span>
                  <span className="font-bold text-emerald-800">{appInfo.whatsapp || appInfo.phone}</span>
                </div>
                <div className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                  <Mail size={16} className="text-amber-600 shrink-0" />
                  <span className="text-slate-500 font-medium">ईमेल:</span>
                  <span className="font-bold text-slate-800">{appInfo.email}</span>
                </div>
                <div className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                  <MapPin size={16} className="text-rose-600 shrink-0" />
                  <span className="text-slate-500 font-medium">स्थान:</span>
                  <span className="font-bold text-slate-800">{appInfo.location}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Features Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Laptop size={15} className="text-indigo-600" />
              <span>प्रणालीची विकसित वैशिष्ट्ये</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {appInfo.features.map((feat, idx) => (
                <div key={idx} className="flex items-start gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs">
                  <CheckCircle2 size={16} className="text-emerald-600 mt-0.5 shrink-0" />
                  <span className="font-medium text-slate-800">{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h3 className="font-bold text-slate-800 text-sm sm:text-base">प्रणाली ऑडिट लॉग्स (सुरक्षा व बदल इतिहास)</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              खाती तयार करणे, पासवर्ड बदलणे, शाळा नोंदणी आणि महत्त्वाच्या बदलांची नोंद.
            </p>
          </div>

          <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
            {auditLogs.map(log => (
              <div key={log.id} className="p-4 hover:bg-slate-50/50 flex items-start justify-between gap-4 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{log.action}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium text-[11px]">
                      {log.userName}
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1 leading-relaxed">{log.details}</p>
                </div>
                <span className="text-[11px] text-slate-400 flex-shrink-0">
                  {formatDateTimeMarathi(log.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Institution Modal */}
      {showInstModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-bold text-slate-900">
                {editInst ? 'संस्थेची माहिती संपादित करा' : 'नवीन संस्था नोंदणी'}
              </h3>
              <button onClick={() => setShowInstModal(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveInstitution} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">संस्थेचे संपूर्ण नाव *</label>
                <input
                  type="text"
                  required
                  value={instForm.name}
                  onChange={e => setInstForm({ ...instForm, name: e.target.value })}
                  placeholder="उदा. श्री छत्रपती शिवाजी शिक्षण प्रसारक मंडळ"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">संस्थेचे ब्रीदवाक्य (Motto)</label>
                <input
                  type="text"
                  value={instForm.motto}
                  onChange={e => setInstForm({ ...instForm, motto: e.target.value })}
                  placeholder="उदा. ज्ञान, विज्ञान आणि सुसंस्कार यांतून प्रगती"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <LogoUploader
                  label="संस्थेचा लोगो (Logo)"
                  currentLogoUrl={instForm.logoUrl}
                  onLogoChange={url => setInstForm({ ...instForm, logoUrl: url })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">पत्ता</label>
                <textarea
                  rows={2}
                  value={instForm.address}
                  onChange={e => setInstForm({ ...instForm, address: e.target.value })}
                  placeholder="संस्थेचा पत्ता"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">संपर्क क्रमांक</label>
                <input
                  type="text"
                  value={instForm.contact}
                  onChange={e => setInstForm({ ...instForm, contact: e.target.value })}
                  placeholder="दूरध्वनी किंवा मोबाईल क्र."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowInstModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow"
                >
                  {editInst ? 'अद्ययावत करा' : 'संस्था जतन करा'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* School Modal */}
      {showSchoolModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full p-6 border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-bold text-slate-900">
                {editSchool ? 'शाळेची माहिती संपादित करा' : 'नवीन शाळा नोंदणी'}
              </h3>
              <button onClick={() => setShowSchoolModal(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveSchool} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">संस्था (लागू असल्यास)</label>
                <select
                  value={schoolForm.institutionId}
                  onChange={e => setSchoolForm({ ...schoolForm, institutionId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  <option value="">-- स्वतंत्र शाळा (कोणतीही संस्था नाही) --</option>
                  {institutions.map(i => (
                    <option key={i.id} value={i.id}>{i.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">शाळेचे संपूर्ण नाव *</label>
                <input
                  type="text"
                  required
                  value={schoolForm.name}
                  onChange={e => setSchoolForm({ ...schoolForm, name: e.target.value })}
                  placeholder="उदा. छत्रपती शिवाजी विद्यालय व कनिष्ठ महाविद्यालय"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">UDISE क्रमांक (ऐच्छिक)</label>
                  <input
                    type="text"
                    value={schoolForm.udiseNo}
                    onChange={e => setSchoolForm({ ...schoolForm, udiseNo: e.target.value })}
                    placeholder="उदा. 27251800101"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">शैक्षणिक वर्ष</label>
                  <input
                    type="text"
                    value={schoolForm.academicYear}
                    onChange={e => setSchoolForm({ ...schoolForm, academicYear: e.target.value })}
                    placeholder="2026-2027"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <LogoUploader
                  label="शाळेचा लोगो (Logo)"
                  currentLogoUrl={schoolForm.logoUrl}
                  onLogoChange={url => setSchoolForm({ ...schoolForm, logoUrl: url })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">शाळेचा पत्ता *</label>
                <textarea
                  rows={2}
                  required
                  value={schoolForm.address}
                  onChange={e => setSchoolForm({ ...schoolForm, address: e.target.value })}
                  placeholder="गावाचे नाव, तालुका, जिल्हा व पिनकोड"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">मुख्याध्यापकांचे नाव</label>
                  <input
                    type="text"
                    value={schoolForm.headmasterName}
                    onChange={e => setSchoolForm({ ...schoolForm, headmasterName: e.target.value })}
                    placeholder="उदा. श्री. रमेश वि. पाटील"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">संपर्क क्रमांक</label>
                  <input
                    type="text"
                    value={schoolForm.contact}
                    onChange={e => setSchoolForm({ ...schoolForm, contact: e.target.value })}
                    placeholder="मोबाईल क्र."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* दैनिक टाचण वही शीर्षक सेटिंग्ज (Header Display Settings) */}
              <div className="bg-indigo-50/50 p-3.5 rounded-xl border border-indigo-100 space-y-2.5">
                <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <FileText size={14} className="text-indigo-600" />
                  <span>दैनिक टाचण वही - शीर्षक सेटिंग्ज (Tachan Header Options)</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  टाचण डाऊनलोड/प्रिंट करताना शीर्षकावर कोणती माहिती दर्शवायची ते निवडा:
                </p>
                <div className="space-y-2 pt-1 text-xs text-slate-700">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={schoolForm.showInstitutionInHeader}
                      onChange={e => setSchoolForm({ ...schoolForm, showInstitutionInHeader: e.target.checked })}
                      className="w-4 h-4 mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span>
                      <strong className="text-slate-900 block">संस्थेचे नाव शीर्षकात दर्शवा</strong>
                      <span className="text-[11px] text-slate-500">टाचण वहीच्या शीर्षकावर संस्थेचे नाव दाखवावे किंवा लपवावे (नसल्यास फक्त शाळेचे नाव दिसेल).</span>
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={schoolForm.showMottoInHeader}
                      onChange={e => setSchoolForm({ ...schoolForm, showMottoInHeader: e.target.checked })}
                      className="w-4 h-4 mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span>
                      <strong className="text-slate-900 block">संस्थेचे ब्रीदवाक्य शीर्षकात दर्शवा</strong>
                      <span className="text-[11px] text-slate-500">टाचण वहीच्या शीर्षकात ब्रीदवाक्य (उदा. ।। ज्ञान, विज्ञान... ।।) दाखवावे किंवा लपवावे.</span>
                    </span>
                  </label>
                </div>
              </div>

              {!editSchool && (
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3">
                  <p className="text-xs font-bold text-slate-800">
                    मुख्याध्यापक लॉगिन खाते (ऐच्छिक - त्वरित तयार करण्यासाठी):
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <input
                        type="text"
                        value={schoolForm.hmUsername}
                        onChange={e => setSchoolForm({ ...schoolForm, hmUsername: e.target.value })}
                        placeholder="युजरनेम (उदा. hm_pune)"
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden bg-white"
                      />
                    </div>
                    <div>
                      <input
                        type="password"
                        value={schoolForm.hmPassword}
                        onChange={e => setSchoolForm({ ...schoolForm, hmPassword: e.target.value })}
                        placeholder="पासवर्ड"
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowSchoolModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow"
                >
                  {editSchool ? 'अद्ययावत करा' : 'शाळा जतन करा'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* HM Account Modal */}
      {showHMModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-bold text-slate-900">नवीन मुख्याध्यापक खाते</h3>
              <button onClick={() => setShowHMModal(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateHM} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">संबंधित शाळा *</label>
                <select
                  required
                  value={hmForm.schoolId}
                  onChange={e => setHMForm({ ...hmForm, schoolId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  <option value="">-- शाळा निवडा --</option>
                  {schools.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">मुख्याध्यापकांचे पूर्ण नाव *</label>
                <input
                  type="text"
                  required
                  value={hmForm.name}
                  onChange={e => setHMForm({ ...hmForm, name: e.target.value })}
                  placeholder="उदा. श्री. रमेश वि. पाटील"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">युजरनेम *</label>
                <input
                  type="text"
                  required
                  value={hmForm.username}
                  onChange={e => setHMForm({ ...hmForm, username: e.target.value })}
                  placeholder="उदा. hm_pune"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">पासवर्ड *</label>
                <input
                  type="password"
                  required
                  value={hmForm.password}
                  onChange={e => setHMForm({ ...hmForm, password: e.target.value })}
                  placeholder="किमान ६ वर्ण"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowHMModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow"
                >
                  खाते तयार करा
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset HM Password Modal */}
      {resetHMId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 border border-slate-100">
            <h3 className="font-bold text-slate-900 pb-2 border-b border-slate-200">
              मुख्याध्यापक पासवर्ड रीसेट करा
            </h3>

            <form onSubmit={handleResetPassword} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">नवीन पासवर्ड प्रविष्ट करा *</label>
                <input
                  type="password"
                  required
                  value={newHMPassword}
                  onChange={e => setNewHMPassword(e.target.value)}
                  placeholder="किमान ६ वर्ण"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetHMId(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow"
                >
                  पासवर्ड रीसेट करा
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Teacher Password Modal (Admin Only) */}
      {resetTeacherModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 border border-slate-100 animate-fadeIn">
            <h3 className="font-bold text-slate-900 pb-2 border-b border-slate-200 flex items-center gap-2">
              <KeyRound size={18} className="text-amber-600" />
              <span>शिक्षक पासवर्ड रीसेट करा</span>
            </h3>

            <div className="mt-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-900">{resetTeacherModal.name}</span>
              <p className="text-[11px] text-amber-800 mt-0.5">केवळ मुख्य प्रशासकच शिक्षकांचा पासवर्ड बदलू शकतात.</p>
            </div>

            <form onSubmit={handleResetTeacherPassword} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">नवीन पासवर्ड प्रविष्ट करा *</label>
                <input
                  type="password"
                  required
                  value={newTeacherPassword}
                  onChange={e => setNewTeacherPassword(e.target.value)}
                  placeholder="किमान ४ वर्ण"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetTeacherModal(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow cursor-pointer"
                >
                  पासवर्ड रीसेट करा
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-slate-100 animate-fadeIn">
            <div className="flex items-center gap-3 text-rose-600 pb-3 border-b border-slate-100">
              <div className="p-2.5 rounded-2xl bg-rose-50 text-rose-600">
                <AlertCircle size={24} />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">
                  {deleteModal.type === 'institution' && 'संस्था कायमस्वरूपी हटवा'}
                  {deleteModal.type === 'school' && 'शाळा कायमस्वरूपी हटवा'}
                  {deleteModal.type === 'teacher' && 'शिक्षक खाते हटवा'}
                </h3>
                <p className="text-xs text-rose-600 font-semibold">ही कृती परत करता येणार नाही (Irreversible)</p>
              </div>
            </div>

            <div className="my-4 text-xs text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <p>
                आपण{' '}
                <span className="font-bold text-slate-950">
                  {deleteModal.type === 'institution' && 'संस्था'}
                  {deleteModal.type === 'school' && 'शाळा'}
                  {deleteModal.type === 'teacher' && 'शिक्षक'}
                </span>
                :{' '}
                <strong className="text-rose-700 text-sm block mt-1 font-black">
                  &ldquo;{deleteModal.name}&rdquo;
                </strong>{' '}
                कायमस्वरूपी हटवू इच्छिता का?
              </p>
              {deleteModal.type === 'school' && (
                <p className="mt-2 text-slate-600 text-[11px]">
                  टीप: या शाळेमधील सर्व शिक्षक, मुख्याध्यापक, तासिका वह्या व संबंधित सर्व नोंदी कायमस्वरूपी नष्ट केल्या जातील.
                </p>
              )}
              {deleteModal.type === 'institution' && (
                <p className="mt-2 text-slate-600 text-[11px]">
                  टीप: ही संस्था हटवल्यास संबंधित शाळा स्वतंत्र शाळा म्हणून कार्यरत राहतील.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModal(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                रद्द करा (Cancel)
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs transition cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 size={14} />
                <span>होय, हटवा (Confirm Delete)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Teacher Add/Edit Modal (Admin) */}
      {showTeacherModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full p-6 border border-slate-100 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl">
                  <GraduationCap size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    {editTeacher ? 'शिक्षकाची माहिती संपादित करा' : 'नवीन शिक्षक समाविष्ट करा (Add Teacher)'}
                  </h3>
                  <p className="text-[11px] text-slate-500">प्रशासक नियंत्रण: थेट शिक्षक नोंदणी</p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setShowTeacherModal(false);
                  setEditTeacher(null);
                }} 
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveTeacher} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">शाळा निवडा *</label>
                <select
                  required
                  value={teacherForm.schoolId}
                  onChange={e => setTeacherForm({ ...teacherForm, schoolId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden bg-white"
                >
                  <option value="">-- शाळा निवडा --</option>
                  {schools.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">शिक्षकाचे संपूर्ण नाव *</label>
                  <input
                    type="text"
                    required
                    value={teacherForm.fullName}
                    onChange={e => setTeacherForm({ ...teacherForm, fullName: e.target.value })}
                    placeholder="उदा. श्री. संतोष वि. कदम"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">कर्मचारी क्रमांक (Emp No)</label>
                  <input
                    type="text"
                    value={teacherForm.empNo}
                    onChange={e => setTeacherForm({ ...teacherForm, empNo: e.target.value })}
                    placeholder="उदा. T-2045"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">पद / हुद्दा (Designation)</label>
                  <input
                    type="text"
                    value={teacherForm.designation}
                    onChange={e => setTeacherForm({ ...teacherForm, designation: e.target.value })}
                    placeholder="उदा. सहायक शिक्षक (विज्ञान/गणित)"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">मोबाईल क्रमांक</label>
                  <input
                    type="text"
                    value={teacherForm.mobile}
                    onChange={e => setTeacherForm({ ...teacherForm, mobile: e.target.value })}
                    placeholder="उदा. ९८२२१२३४५६"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">अध्यापन विषय (स्वल्पविरामाने)</label>
                  <input
                    type="text"
                    value={teacherForm.subjects}
                    onChange={e => setTeacherForm({ ...teacherForm, subjects: e.target.value })}
                    placeholder="उदा. मराठी, इतिहास"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">वर्ग (Classes)</label>
                  <input
                    type="text"
                    value={teacherForm.classes}
                    onChange={e => setTeacherForm({ ...teacherForm, classes: e.target.value })}
                    placeholder="उदा. इ. ८ वी, इ. ९ वी"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">तुकडी (Sections)</label>
                  <input
                    type="text"
                    value={teacherForm.sections}
                    onChange={e => setTeacherForm({ ...teacherForm, sections: e.target.value })}
                    placeholder="उदा. अ, ब"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {!editTeacher && (
                <div className="p-4 bg-indigo-50/60 rounded-2xl border border-indigo-100 space-y-3">
                  <p className="text-xs font-bold text-indigo-900">लॉगिन खात्याचे तपशील (शिक्षक)</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">युजरनेम *</label>
                      <input
                        type="text"
                        required
                        value={teacherForm.username}
                        onChange={e => setTeacherForm({ ...teacherForm, username: e.target.value })}
                        placeholder="उदा. teacher_kadam"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">पासवर्ड *</label>
                      <input
                        type="password"
                        required
                        value={teacherForm.password}
                        onChange={e => setTeacherForm({ ...teacherForm, password: e.target.value })}
                        placeholder="किमान ६ वर्ण"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowTeacherModal(false);
                    setEditTeacher(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs cursor-pointer"
                >
                  {editTeacher ? 'बदल जतन करा' : 'शिक्षक नोंदवा'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Developer Info Edit Modal (Admin) */}
      {showDevEditModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full p-6 border border-slate-100 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-50 text-amber-700 rounded-xl">
                  <Code2 size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">अ‍ॅप विकसक व संपर्क माहिती संपादन</h3>
                  <p className="text-[11px] text-slate-500">प्रणाली निर्मिती, संपर्क व उद्दिष्ट माहिती अद्ययावत करा</p>
                </div>
              </div>
              <button 
                onClick={() => setShowDevEditModal(false)} 
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveDevInfo} className="space-y-4 mt-4">
              {/* App Main Logo & Developer Photo Upload */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <LogoUploader
                    label="अ‍ॅपचा मुख्य लोगो (App Logo)"
                    currentLogoUrl={devForm.appLogoUrl}
                    onLogoChange={url => setDevForm({ ...devForm, appLogoUrl: url })}
                    helperText="लॉगिन स्क्रीन, अ‍ॅप हेडर व ब्रँडिंगसाठी मुख्य लोगो."
                  />
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <LogoUploader
                    label="विकसकाचा फोटो (Developer Photo)"
                    currentLogoUrl={devForm.photoUrl}
                    onLogoChange={url => setDevForm({ ...devForm, photoUrl: url })}
                    helperText="अ‍ॅप निर्मिती माहिती पेजवर दिसेल."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">विकसकाचे नाव *</label>
                  <input
                    type="text"
                    required
                    value={devForm.developerName || ''}
                    onChange={e => setDevForm({ ...devForm, developerName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">भूमिका / पद *</label>
                  <input
                    type="text"
                    required
                    value={devForm.role || ''}
                    onChange={e => setDevForm({ ...devForm, role: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">संस्था / व्यासपीठ नाव</label>
                <input
                  type="text"
                  value={devForm.organization || ''}
                  onChange={e => setDevForm({ ...devForm, organization: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ध्येय व उद्दिष्ट (Vision)</label>
                <textarea
                  rows={2}
                  value={devForm.vision || ''}
                  onChange={e => setDevForm({ ...devForm, vision: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">विकसकाबद्दल थोडक्यात (Bio)</label>
                <textarea
                  rows={2}
                  value={devForm.bio || ''}
                  onChange={e => setDevForm({ ...devForm, bio: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">मोबाईल / थेट संपर्क</label>
                  <input
                    type="text"
                    value={devForm.phone || ''}
                    onChange={e => setDevForm({ ...devForm, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">व्हॉट्सअ‍ॅप क्रमांक</label>
                  <input
                    type="text"
                    value={devForm.whatsapp || ''}
                    onChange={e => setDevForm({ ...devForm, whatsapp: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ईमेल पत्ता</label>
                  <input
                    type="email"
                    value={devForm.email || ''}
                    onChange={e => setDevForm({ ...devForm, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">स्थान / कार्यक्षेत्र</label>
                  <input
                    type="text"
                    value={devForm.location || ''}
                    onChange={e => setDevForm({ ...devForm, location: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowDevEditModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs cursor-pointer"
                >
                  माहिती जतन करा
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
