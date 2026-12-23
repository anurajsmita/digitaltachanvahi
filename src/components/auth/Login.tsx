import React, { useState, useEffect } from 'react';
import { 
  BookOpen, Lock, User as UserIcon, Shield, School, 
  GraduationCap, ArrowRight, AlertCircle, CheckCircle2, Code2,
  Phone, Mail, MapPin, Layers, Award,
  Smartphone, Apple, Download, ShieldCheck, Eye, EyeOff,
  Sparkles, ExternalLink, HelpCircle
} from 'lucide-react';
import { api } from '../../services/api.ts';
import { AuthResponse, AppDeveloperInfo } from '../../types/index.ts';
import { DeveloperInfoModal } from '../common/DeveloperInfoModal.tsx';
import { PWAInstallButton } from '../common/PWAInstallButton.tsx';

interface LoginProps {
  onLoginSuccess: (authData: AuthResponse) => void;
}

type LoginRole = 'teacher' | 'headmaster' | 'admin';

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [selectedRole, setSelectedRole] = useState<LoginRole>('teacher');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showDevModal, setShowDevModal] = useState(false);

  // App creator info state (Read-only on Login page, managed solely by Admin)
  const [devInfo, setDevInfo] = useState<AppDeveloperInfo | null>(null);

  useEffect(() => {
    loadAppInfo();
  }, []);

  const loadAppInfo = async () => {
    try {
      const data = await api.getAppInfo();
      setDevInfo(data);
    } catch (_e) {
      setDevInfo({
        developerName: 'श्री. राहुल जाधव (Rahul Jadhav)',
        role: 'सिस्टीम आर्किटेक्ट व मुख्य सॉफ्टवेअर अभियंता (Lead EdTech Architect & Developer)',
        organization: 'डिजिटल शालेय शिक्षण तंत्रज्ञान मंच, महाराष्ट्र',
        bio: 'शालेय शिक्षण, शिक्षक कार्यप्रणाली व तंत्रज्ञान संलग्नीकरणात विशेष कार्य. महाराष्ट्रातील सर्व शाळा व शिक्षकांना १००% मोफत, सुलभ, डिजिटल व पर्यावरणपूरक पेपरलेस टाचण वही मिळावी या हेतूने हे अ‍ॅप विकसित केले आहे.',
        vision: 'शिक्षकांचा दैनंदिन नोंदींचा व प्रशासकीय वेळेचा अपव्यय थांबवणे, तासिका नियोजनात पारदर्शकता आणणे, एका क्लिकवर परिपूर्ण शासकीय A4 प्रिंटिंग उपलब्ध करून देणे.',
        email: 'rj28915@gmail.com',
        phone: '+91 9975720818',
        whatsapp: '+91 9975720818',
        location: 'सोनी ता - मिरज, जि - सांगली, महाराष्ट्र, भारत',
        appVersion: 'v2.5.0 (अधिकृत आवृत्ती)',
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
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password.trim()) {
      setError('कृपया युजरनेम आणि पासवर्ड दोन्ही भरा.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.login(username.trim(), password);
      onLoginSuccess(res);
    } catch (err: any) {
      setError(err.message || 'लॉगिन अयशस्वी. कृपया युजरनेम व पासवर्ड तपासा.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between relative overflow-x-hidden">
      {/* Visual Ambient Aura Gradients */}
      <div className="absolute top-0 left-1/4 -translate-x-1/2 w-[600px] h-[500px] bg-indigo-600/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-20 right-10 w-[550px] h-[450px] bg-amber-500/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-purple-900/15 rounded-full blur-[160px] pointer-events-none" />

      {/* Top Navigation Bar adhering to Top Bar Contract */}
      <header className="relative z-10 w-full border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-6">
          {/* Brand Wordmark & Emblem */}
          <div className="flex items-center gap-3.5 shrink-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-500 via-indigo-500 to-amber-300 p-0.5 shadow-lg shadow-indigo-950/50 flex items-center justify-center overflow-hidden shrink-0">
              <img
                src={devInfo?.appLogoUrl || '/assets/aistudio/Digital_Notebook_Marathi_App_Icon_c69137f9.png'}
                alt="डिजिटल टाचण वही"
                className="w-full h-full object-cover rounded-[14px]"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg sm:text-xl font-black text-white tracking-tight">
                  डिजिटल टाचण वही
                </span>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/15 text-amber-300 border border-amber-400/30">
                  महाराष्ट्र शासनमान्य
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium">
                Digital Teaching Diary System
              </p>
            </div>
          </div>

          {/* Central Editorial Meta (Clean, unboxed) */}
          <div className="hidden lg:flex items-center gap-3 text-xs text-slate-400 font-medium">
            <span>शालेय शिक्षण व क्रीडा विभाग</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>A4 प्रिंट नमुना</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-emerald-400 font-semibold">१००% पेपरलेस</span>
          </div>

          {/* Actions: Mobile PWA Install & Developer Info */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <PWAInstallButton variant="button" />
            <button
              type="button"
              onClick={() => setShowDevModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-indigo-300 hover:text-white border border-slate-700/80 text-xs font-semibold shadow-xs transition cursor-pointer"
            >
              <Code2 size={14} className="text-amber-400" />
              <span className="hidden sm:inline">विकसक माहिती</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Arena */}
      <main className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          
          {/* ================= LEFT COLUMN: LOGIN CARD (lg:col-span-5) ================= */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div className="bg-slate-900/90 backdrop-blur-xl rounded-3xl border border-slate-800 shadow-2xl p-6 sm:p-8 flex flex-col justify-between h-full">
              <div>
                {/* Header Badge & Title */}
                <div className="mb-6 flex items-start justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-400 mb-2">
                      <Shield size={14} className="text-indigo-400" />
                      <span>अधिकृत पोर्टल प्रवेश</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-400">सुरक्षित SSL एनक्रिप्शन</span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                      खात्यामध्ये प्रवेश करा
                    </h2>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      आपल्या शाळेचे तासिका नियोजन, शेरा व दैनंदिन नोंदींसाठी अधिकृत युजरनेम व पासवर्ड प्रविष्ट करा.
                    </p>
                  </div>
                  <div className="shrink-0 p-0.5 rounded-2xl bg-gradient-to-tr from-amber-400 to-indigo-500 shadow-md">
                    <img
                      src={devInfo?.appLogoUrl || '/assets/aistudio/Digital_Notebook_Marathi_App_Icon_c69137f9.png'}
                      alt="डिजिटल टाचण वही"
                      className="w-12 h-12 object-cover rounded-[14px]"
                    />
                  </div>
                </div>

                {/* Role Switcher Tabs */}
                <div className="mb-6 p-1 bg-slate-950/80 rounded-2xl border border-slate-800/80 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => { setSelectedRole('teacher'); setError(''); }}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold rounded-xl transition cursor-pointer ${
                      selectedRole === 'teacher'
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                    }`}
                  >
                    <GraduationCap size={15} />
                    <span>शिक्षक</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setSelectedRole('headmaster'); setError(''); }}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold rounded-xl transition cursor-pointer ${
                      selectedRole === 'headmaster'
                        ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                    }`}
                  >
                    <School size={15} />
                    <span>मुख्याध्यापक</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setSelectedRole('admin'); setError(''); }}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold rounded-xl transition cursor-pointer ${
                      selectedRole === 'admin'
                        ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                    }`}
                  >
                    <Shield size={15} />
                    <span>प्रशासक</span>
                  </button>
                </div>

                {/* Role Context Hint */}
                <div className="mb-5 px-3 py-2 rounded-xl bg-slate-950/60 border border-slate-800/60 text-[11px] text-slate-300 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-400 shrink-0" />
                  <span>
                    {selectedRole === 'teacher' && 'शिक्षक लॉगिन: दैनंदिन तासिका नोंद, रजा अर्ज व अधिकृत A4 प्रिंट'}
                    {selectedRole === 'headmaster' && 'मुख्याध्यापक लॉगिन: तासिका संनियंत्रण, शेरा नोंद, स्वाक्षरी व रजा मंजुरी'}
                    {selectedRole === 'admin' && 'सर्वोच्च प्रशासक: संस्था, शाळा व शिक्षक व्यवस्थापन'}
                  </span>
                </div>

                {/* Error Banner */}
                {error && (
                  <div className="mb-5 p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs font-semibold flex items-start gap-2.5">
                    <AlertCircle size={17} className="shrink-0 mt-0.5 text-rose-400" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Login Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      युजरनेम (Username)
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        {selectedRole === 'teacher' ? <GraduationCap size={18} /> : selectedRole === 'headmaster' ? <School size={18} /> : <UserIcon size={18} />}
                      </div>
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        placeholder={
                          selectedRole === 'teacher'
                            ? 'शिक्षक युजरनेम प्रविष्ट करा'
                            : selectedRole === 'headmaster'
                            ? 'मुख्याध्यापक युजरनेम प्रविष्ट करा'
                            : 'प्रशासक युजरनेम प्रविष्ट करा'
                        }
                        className="block w-full pl-10 pr-3 py-3 text-sm bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 focus:bg-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-hidden transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      पासवर्ड (Password)
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Lock size={18} />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="block w-full pl-10 pr-10 py-3 text-sm bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 focus:bg-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-hidden transition font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-200 transition cursor-pointer"
                        title={showPassword ? 'पासवर्ड लपवा' : 'पासवर्ड दाखवा'}
                      >
                        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full mt-2 flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl shadow-lg shadow-indigo-950/60 text-sm font-extrabold text-white bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 transition cursor-pointer active:scale-98"
                  >
                    <span>{loading ? 'पडताळणी करत आहे...' : 'खात्यात प्रवेश करा'}</span>
                    <ArrowRight size={17} />
                  </button>

                  {/* Security Policy: Only Admin can change or reset Headmaster & Teacher passwords */}
                  <div className="pt-2 text-center">
                    <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
                      <Lock size={12} className="text-amber-400 shrink-0" />
                      <span>मुख्याध्यापक व शिक्षक पासवर्ड केवळ मुख्य प्रशासक (Admin) द्वारेच बदलला जाऊ शकतो.</span>
                    </p>
                  </div>
                </form>
              </div>

              {/* Install PWA Prompt Box on Mobile / Desktop */}
              <div className="mt-5 pt-4 border-t border-slate-800/80">
                <PWAInstallButton variant="card" />
              </div>
            </div>
          </div>

          {/* ================= RIGHT COLUMN: APP CREATION & CREATOR SHOWCASE (lg:col-span-7) ================= */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div className="bg-slate-900/85 backdrop-blur-xl rounded-3xl border border-indigo-500/30 p-6 sm:p-8 shadow-2xl relative overflow-hidden flex flex-col justify-between h-full">
              {/* Internal Accent Glow */}
              <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

              <div>
                {/* Header Banner */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-800">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-300">
                    <Sparkles size={16} className="text-amber-400" />
                    <span>अ‍ॅप निर्मिती व तांत्रिक वास्तुविशारद (System Architecture & Creator)</span>
                  </div>
                  <span className="text-xs text-slate-400 font-medium">
                    {devInfo?.appVersion || 'v2.5.0 अधिकृत आवृत्ती'}
                  </span>
                </div>

                {/* Creator Profile Presentation with Instant Photo Upload */}
                <div className="mt-6 flex flex-col sm:flex-row items-center sm:items-start gap-6">
                  {/* Avatar / Portrait Frame with Upload */}
                  <div className="relative group shrink-0 text-center">
                    <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-3xl bg-gradient-to-tr from-amber-400 via-indigo-500 to-rose-400 p-1 shadow-2xl shadow-indigo-950/60">
                      <div className="w-full h-full bg-gradient-to-b from-slate-100 to-indigo-100 rounded-[22px] flex flex-col items-center justify-center text-amber-300 overflow-hidden relative">
                        <img 
                          src={devInfo?.photoUrl || '/assets/aistudio/new_my_9fb602da.png'} 
                          alt={devInfo?.developerName || 'श्री. राहुल जाधव'} 
                          className="w-full h-full object-cover object-top transition duration-300 group-hover:scale-105" 
                        />
                      </div>
                    </div>

                    {/* Admin Locked & Verified Badge */}
                    <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/90 text-emerald-300 text-[11px] font-semibold border border-emerald-500/30 shadow-xs" title="हा फोटो केवळ प्रशासक (Admin) पॅनेलमधूनच व्यवस्थापित केला जातो">
                      <ShieldCheck size={13} className="text-emerald-400" />
                      <span>प्रशासक प्रमाणित</span>
                    </div>

                    {/* Certified Badge */}
                    <div className="absolute top-1 right-1 bg-emerald-500 text-white p-1 rounded-full shadow-lg" title="प्रमाणित प्रणाली वास्तुविशारद (Admin Verified)">
                      <ShieldCheck size={16} />
                    </div>
                  </div>

                  {/* Profile Details */}
                  <div className="flex-1 min-w-0 text-center sm:text-left">
                    <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                      {devInfo?.developerName || 'श्री. राहुल जाधव (Rahul Jadhav)'}
                    </h3>
                    <p className="text-sm font-semibold text-amber-300 mt-1">
                      {devInfo?.role || 'सिस्टीम आर्किटेक्ट व मुख्य सॉफ्टवेअर अभियंता'}
                    </p>
                    <p className="text-xs text-indigo-200 mt-1 flex items-center justify-center sm:justify-start gap-1.5 font-medium">
                      <Layers size={14} className="text-amber-400 shrink-0" />
                      <span>{devInfo?.organization || 'डिजिटल शालेय शिक्षण तंत्रज्ञान मंच, महाराष्ट्र'}</span>
                    </p>



                    {/* Vision Quote Card */}
                    <div className="mt-4 bg-slate-950/60 p-4 rounded-2xl border border-slate-800 text-left">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-1.5 flex items-center gap-1.5">
                        <Sparkles size={13} />
                        <span>अ‍ॅप निर्मितीची संकल्पना व ध्येय:</span>
                      </h4>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {devInfo?.vision || 'महाराष्ट्रातील सर्व शिक्षक व शाळांसाठी १००% मोफत, सुलभ, डिजिटल व पर्यावरणपूरक पेपरलेस टाचण वही उपलब्ध करून देणे.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* System Features Highlights (६ प्रमुख आधारस्तंभ) */}
                <div className="mt-6 pt-5 border-t border-slate-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300 mb-3 flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-400" />
                    <span>डिजिटल टाचण वही प्रणालीचे प्रमुख वैशिष्ट्ये:</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-950/50 border border-slate-800/80">
                      <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span className="text-slate-300 font-medium">दैनंदिन तासिका नोंदणी वही (Daily Teaching Diary)</span>
                    </div>
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-950/50 border border-slate-800/80">
                      <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span className="text-slate-300 font-medium">शासकीय मानकांनुसार परिपूर्ण A4 मुद्रण (Portrait/Landscape)</span>
                    </div>
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-950/50 border border-slate-800/80">
                      <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span className="text-slate-300 font-medium">शाळा व संस्थेचा लोगो, ब्रीदवाक्य व UDISE शीर्षपट्टी</span>
                    </div>
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-950/50 border border-slate-800/80">
                      <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span className="text-slate-300 font-medium">मुख्याध्यापक ऑनलाइन संनियंत्रण व डिजिटल स्वाक्षरी</span>
                    </div>
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-950/50 border border-slate-800/80">
                      <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span className="text-slate-300 font-medium">शिक्षक रजा अर्ज व शिल्लक व्यवस्थापन (Leave System)</span>
                    </div>
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-950/50 border border-slate-800/80">
                      <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span className="text-slate-300 font-medium">मराठी युनिकोड फॉन्ट सुसंगतता व अखंड डेटा सुरक्षा</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact Strip & Full Details Trigger Button */}
              <div className="mt-6 pt-5 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 sm:gap-4 text-xs text-slate-400 font-medium">
                  {devInfo?.email && (
                    <span className="flex items-center gap-1.5 text-indigo-200">
                      <Mail size={13} className="text-amber-400" />
                      <span>{devInfo.email}</span>
                    </span>
                  )}
                  {devInfo?.phone && (
                    <span className="flex items-center gap-1.5 text-indigo-200">
                      <Phone size={13} className="text-emerald-400" />
                      <span>{devInfo.phone}</span>
                    </span>
                  )}
                  {devInfo?.location && (
                    <span className="flex items-center gap-1.5 text-slate-300">
                      <MapPin size={13} className="text-rose-400" />
                      <span>{devInfo.location}</span>
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowDevModal(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs shadow-lg shadow-amber-950/40 transition cursor-pointer active:scale-95"
                >
                  <Award size={16} />
                  <span>सविस्तर माहिती व प्रमाणपत्र पहा</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Area */}
      <footer className="relative z-10 w-full border-t border-slate-800/80 bg-slate-950/70 backdrop-blur-md py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>
            {devInfo?.copyright || '© २०२६ सर्व हक्क सुरक्षित. महाराष्ट्र शालेय शिक्षण विभाग, शिक्षक व शाळांसाठी समर्पित.'}
          </p>
          <p className="text-[11px] text-amber-400/80 font-medium">
            प्रणाली विकसक: {devInfo?.developerName || 'श्री. राहुल जाधव'} • सिस्टीम आर्किटेक्ट
          </p>
        </div>
      </footer>

      {/* Expanded Full Developer & App Info Modal */}
      <DeveloperInfoModal
        isOpen={showDevModal}
        onClose={() => setShowDevModal(false)}
      />
    </div>
  );
};
