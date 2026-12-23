import React, { useState } from 'react';
import { User, School, Institution, Teacher } from '../../types/index.ts';
import { 
  BookOpen, LogOut, KeyRound, User as UserIcon, 
  School as SchoolIcon, Shield, GraduationCap, X, CheckCircle, Code2 
} from 'lucide-react';
import { api } from '../../services/api.ts';
import { DeveloperInfoModal } from '../common/DeveloperInfoModal.tsx';
import { PWAInstallButton } from '../common/PWAInstallButton.tsx';

interface HeaderProps {
  user: User;
  school: School | null;
  institution: Institution | null;
  teacher?: Teacher | null;
  appLogoUrl?: string;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  school,
  institution,
  teacher,
  appLogoUrl: propAppLogoUrl,
  onLogout
}) => {
  const [appLogoUrl, setAppLogoUrl] = useState(propAppLogoUrl || '/assets/aistudio/Digital_Notebook_Marathi_App_Icon_c69137f9.png');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDevModal, setShowDevModal] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState({ text: '', isError: false });
  const [pwdLoading, setPwdLoading] = useState(false);

  React.useEffect(() => {
    if (propAppLogoUrl) {
      setAppLogoUrl(propAppLogoUrl);
    } else {
      api.getAppInfo().then(info => {
        if (info?.appLogoUrl) setAppLogoUrl(info.appLogoUrl);
      }).catch(() => {});
    }
  }, [propAppLogoUrl]);

  const getRoleBadge = () => {
    switch (user.role) {
      case 'admin':
        return {
          label: 'प्रशासक (Admin)',
          color: 'bg-rose-100 text-rose-800 border-rose-200',
          icon: Shield
        };
      case 'headmaster':
        return {
          label: 'मुख्याध्यापक (Headmaster)',
          color: 'bg-amber-100 text-amber-800 border-amber-200',
          icon: SchoolIcon
        };
      case 'teacher':
        return {
          label: 'शिक्षक (Teacher)',
          color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
          icon: GraduationCap
        };
      default:
        return {
          label: user.role,
          color: 'bg-slate-100 text-slate-800 border-slate-200',
          icon: UserIcon
        };
    }
  };

  const badge = getRoleBadge();
  const BadgeIcon = badge.icon;

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg({ text: '', isError: false });

    if (newPassword !== confirmPassword) {
      setPwdMsg({ text: 'नवीन पासवर्ड आणि खात्री पासवर्ड जुळत नाहीत.', isError: true });
      return;
    }
    if (newPassword.length < 6) {
      setPwdMsg({ text: 'नवीन पासवर्ड किमान ६ वर्णांचा असावा.', isError: true });
      return;
    }

    try {
      setPwdLoading(true);
      await api.changePassword(oldPassword, newPassword);
      setPwdMsg({ text: 'पासवर्ड यशस्वीरित्या बदलण्यात आला आहे!', isError: false });
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setShowPasswordModal(false), 1500);
    } catch (err: any) {
      setPwdMsg({ text: err.message || 'पासवर्ड बदलताना त्रुटी आली.', isError: true });
    } finally {
      setPwdLoading(false);
    }
  };

  return (
    <>
      <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Left: Branding & Logos */}
            <div className="flex items-center gap-3">
              {/* School or Institution Logo, or App Logo */}
              {school?.logoUrl ? (
                <img
                  src={school.logoUrl}
                  alt="School Logo"
                  className="w-11 h-11 object-contain rounded-lg border border-slate-200 p-0.5 bg-white shadow-2xs"
                />
              ) : institution?.logoUrl ? (
                <img
                  src={institution.logoUrl}
                  alt="Institution Logo"
                  className="w-11 h-11 object-contain rounded-lg border border-slate-200 p-0.5 bg-white shadow-2xs"
                />
              ) : (
                <img
                  src={appLogoUrl || '/assets/aistudio/Digital_Notebook_Marathi_App_Icon_c69137f9.png'}
                  alt="डिजिटल टाचण वही"
                  className="w-11 h-11 object-cover rounded-xl border border-amber-300/60 shadow-sm"
                />
              )}

              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-tight">
                    डिजिटल टाचण वही
                  </span>
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-full border ${badge.color}`}>
                    <BadgeIcon size={12} />
                    {badge.label}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                  {school?.name ? (
                    <span className="truncate max-w-[280px] sm:max-w-md">{school.name}</span>
                  ) : (
                    <span>महाराष्ट्र शालेय शिक्षण विभाग</span>
                  )}
                  {school?.academicYear && (
                    <span className="text-indigo-600 font-semibold">• {school.academicYear}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: User details & actions */}
            <div className="flex items-center justify-between sm:justify-end gap-3 pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-100">
              <div className="text-left sm:text-right">
                <p className="text-xs font-bold text-slate-800 leading-tight">
                  {user.name}
                </p>
                <p className="text-[11px] text-slate-500">
                  {teacher?.empNo ? `कर्मचारी क्र.: ${teacher.empNo}` : user.username}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <PWAInstallButton variant="button" />

                <button
                  onClick={() => setShowDevModal(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition cursor-pointer"
                  title="अ‍ॅप बनवणाऱ्या व्यक्तीची माहिती (Developer Info)"
                >
                  <Code2 size={15} />
                  <span className="hidden sm:inline">अ‍ॅप निर्मिती</span>
                </button>

                {user.role === 'admin' && (
                  <button
                    onClick={() => {
                      setPwdMsg({ text: '', isError: false });
                      setShowPasswordModal(true);
                    }}
                    className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition border border-slate-200 cursor-pointer"
                    title="प्रशासक पासवर्ड बदला"
                  >
                    <KeyRound size={16} />
                  </button>
                )}

                <button
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition cursor-pointer"
                  title="लॉगआउट"
                >
                  <LogOut size={14} />
                  <span>लॉगआउट</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Change Password Modal (Admin Only) */}
      {showPasswordModal && user.role === 'admin' && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <KeyRound className="text-indigo-600" size={20} />
                <h3 className="font-bold text-slate-900">पासवर्ड बदला</h3>
              </div>
              <button
                onClick={() => setShowPasswordModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X size={18} />
              </button>
            </div>

            {pwdMsg.text && (
              <div className={`mt-3 p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
                pwdMsg.isError ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}>
                {!pwdMsg.isError && <CheckCircle size={16} />}
                <span>{pwdMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  सध्याचा जुना पासवर्ड *
                </label>
                <input
                  type="password"
                  required
                  value={oldPassword}
                  onChange={e => setOldPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  placeholder="आपला जुना पासवर्ड प्रविष्ट करा"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  नवीन पासवर्ड (किमान ६ वर्ण) *
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  placeholder="नवीन पासवर्ड"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  नवीन पासवर्डची खात्री करा *
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  placeholder="पुन्हा तोच पासवर्ड टाका"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  disabled={pwdLoading}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow transition disabled:opacity-50"
                >
                  {pwdLoading ? 'बदलत आहे...' : 'पासवर्ड जतन करा'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Developer / Creator Info Modal */}
      <DeveloperInfoModal
        isOpen={showDevModal}
        onClose={() => setShowDevModal(false)}
      />
    </>
  );
};
