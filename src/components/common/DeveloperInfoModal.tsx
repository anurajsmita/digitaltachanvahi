import React, { useState, useEffect } from 'react';
import { 
  X, Code2, Award, Heart, Mail, Phone, MessageSquare, 
  MapPin, Sparkles, CheckCircle2, ShieldCheck, Terminal, 
  ExternalLink, Laptop, BookOpen, Layers, Camera, Upload, AlertCircle
} from 'lucide-react';
import { AppDeveloperInfo } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { LogoUploader } from './LogoUploader.tsx';

interface DeveloperInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DeveloperInfoModal: React.FC<DeveloperInfoModalProps> = ({
  isOpen,
  onClose
}) => {
  const [info, setInfo] = useState<AppDeveloperInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [showUploader, setShowUploader] = useState(false);
  const [uploadMsg, setUploadMsg] = useState({ text: '', isError: false });
  const [savingUpload, setSavingUpload] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadInfo();
    }
  }, [isOpen]);

  const loadInfo = async () => {
    try {
      setLoading(true);
      const data = await api.getAppInfo();
      setInfo(data);
    } catch (_err) {
      // Fallback default
      setInfo({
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
    } finally {
      setLoading(false);
    }
  };

  const handleAppLogoUpload = async (url: string) => {
    try {
      setSavingUpload(true);
      setUploadMsg({ text: '', isError: false });
      const res = await api.uploadAppLogo(url);
      setInfo(res.appInfo);
      setUploadMsg({ text: url ? 'अ‍ॅपचा मुख्य लोगो यशस्वीरित्या कायमस्वरूपी सेव्ह झाला!' : 'अ‍ॅपचा लोगो हटवला.', isError: false });
    } catch (err: any) {
      setUploadMsg({ text: err.message || 'लोगो सेव्ह करताना त्रुटी निर्माण झाली.', isError: true });
    } finally {
      setSavingUpload(false);
    }
  };

  const handlePhotoUpload = async (url: string) => {
    try {
      setSavingUpload(true);
      setUploadMsg({ text: '', isError: false });
      const res = await api.uploadDeveloperPhoto(url);
      setInfo(res.appInfo);
      setUploadMsg({ text: url ? 'श्री. राहुल जाधव यांचा फोटो यशस्वीरित्या कायमस्वरूपी सेव्ह झाला!' : 'फोटो हटवला.', isError: false });
    } catch (err: any) {
      setUploadMsg({ text: err.message || 'फोटो सेव्ह करताना त्रुटी निर्माण झाली.', isError: true });
    } finally {
      setSavingUpload(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden transform transition-all my-8">
        {/* Header Hero Section */}
        <div className="relative bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-900 text-white p-6 sm:p-8">
          {/* Subtle background decoration */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition cursor-pointer"
            title="बंद करा"
          >
            <X size={20} />
          </button>

          <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-5 relative z-10 text-center sm:text-left">
            {/* Left: Developer Photo & Details */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 flex-1 min-w-0">
              {/* Developer Avatar / Badge */}
              <div className="relative shrink-0">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-tr from-amber-400 via-indigo-400 to-rose-400 p-1 shadow-xl">
                  <div className="w-full h-full bg-gradient-to-b from-slate-100 to-indigo-100 rounded-[14px] flex flex-col items-center justify-center text-amber-300 overflow-hidden relative group">
                    <img 
                      src={info?.photoUrl || '/assets/aistudio/new_my_9fb602da.png'} 
                      alt={info?.developerName || 'श्री. राहुल जाधव'} 
                      className="w-full h-full object-cover object-top" 
                    />
                  </div>
                </div>

                <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-white p-1.5 rounded-full shadow-md" title="प्रमाणित विकसक (Verified Developer)">
                  <ShieldCheck size={16} />
                </div>
              </div>

              {/* Title & Organization */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-xs font-semibold border border-amber-400/30">
                    <Sparkles size={13} />
                    <span>अ‍ॅप निर्मिती व तांत्रिक संकल्पना</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30">
                    <ShieldCheck size={13} />
                    <span>प्रशासक प्रमाणित</span>
                  </div>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
                  {info?.developerName || 'श्री. राहुल जाधव (Rahul Jadhav)'}
                </h2>
                <p className="text-sm font-medium text-indigo-200 mt-1">
                  {info?.role || 'सिस्टीम आर्किटेक्ट व मुख्य सॉफ्टवेअर अभियंता'}
                </p>
                <p className="text-xs text-slate-300 mt-0.5 flex items-center justify-center sm:justify-start gap-1.5">
                  <Layers size={13} className="text-amber-400" />
                  <span>{info?.organization || 'डिजिटल शालेय शिक्षण तंत्रज्ञान मंच, महाराष्ट्र'}</span>
                </p>
              </div>
            </div>

            {/* Right: Official App Logo Display */}
            <div className="flex flex-col items-center justify-center shrink-0 self-center sm:self-start bg-slate-900/80 p-3 rounded-2xl border border-white/15 backdrop-blur-md shadow-lg text-center">
              <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-xl bg-slate-950/90 border border-amber-400/30 flex items-center justify-center overflow-hidden shadow-inner">
                <img
                  src={info?.appLogoUrl || '/assets/aistudio/Digital_Notebook_Marathi_App_Icon_c69137f9.png'}
                  alt="डिजिटल टाचण वही"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-[11px] font-bold text-amber-300 mt-1.5 uppercase tracking-wider">
                अ‍ॅपचा लोगो
              </span>
              <span className="text-[9px] text-slate-300">
                डिजिटल टाचण वही
              </span>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 sm:p-8 space-y-6 max-h-[65vh] overflow-y-auto">
          {/* Feedback banner for upload */}
          {uploadMsg.text && (
            <div className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between ${
              uploadMsg.isError ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            }`}>
              <div className="flex items-center gap-2">
                {uploadMsg.isError ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
                <span>{uploadMsg.text}</span>
              </div>
              <button onClick={() => setUploadMsg({ text: '', isError: false })} className="cursor-pointer">
                <X size={14} />
              </button>
            </div>
          )}

          {/* Quick Uploader (Always keeps uploaded photo & app logo permanent in database) */}
          {showUploader && (
            <div className="bg-slate-900 text-white p-5 rounded-2xl border border-indigo-500/40 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Upload size={18} className="text-amber-400" />
                  <h4 className="font-bold text-sm text-white">अ‍ॅपचा लोगो व श्री. राहुल जाधव यांचा फोटो अपलोड करा</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowUploader(false)}
                  className="text-slate-400 hover:text-white p-1 text-xs cursor-pointer"
                >
                  बंद करा (✕)
                </button>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                येथे अपलोड केलेला <strong>अ‍ॅपचा लोगो</strong> आणि <strong>श्री. राहुल जाधव यांचा फोटो</strong> सिस्टीममध्ये <strong>कायमस्वरूपी (Permanent)</strong> जतन केला जाईल.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                  <LogoUploader
                    label="१. या अ‍ॅपचा मुख्य लोगो (Official App Logo)"
                    currentLogoUrl={info?.appLogoUrl}
                    onLogoChange={handleAppLogoUpload}
                    helperText="हा लोगो लॉगिन स्क्रीन, हेडर व अ‍ॅप निर्मितीवर कायम दिसेल."
                  />
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                  <LogoUploader
                    label="२. श्री. राहुल जाधव यांचा फोटो (Developer Photo)"
                    currentLogoUrl={info?.photoUrl}
                    onLogoChange={handlePhotoUpload}
                    helperText="हा फोटो अ‍ॅप निर्मिती व विकसक प्रोफाइलवर कायमस्वरूपी दिसेल."
                  />
                </div>
              </div>

              {savingUpload && (
                <p className="text-xs text-amber-300 font-semibold flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
                  <span>माहिती कायमस्वरूपी सेव्ह होत आहे...</span>
                </p>
              )}
            </div>
          )}

          {/* Distinction Banner: App Logo vs School Logo */}
          <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-2xl p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-indigo-100 text-indigo-700 rounded-xl mt-0.5 shrink-0">
                <Sparkles size={20} />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-indigo-950">अ‍ॅपचा लोगो व शाळेचा लोगो यातील फरक:</h3>
                <p className="text-xs text-indigo-900/80 mt-1">
                  या प्रणालीमध्ये अ‍ॅपचा लोगो आणि शाळेचा लोगो हे दोन्ही स्वतंत्र व वेगळे ठेवले आहेत:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 text-xs">
                  <div className="p-3 bg-white rounded-xl border border-indigo-200 text-slate-800 shadow-2xs">
                    <div className="flex items-center gap-2 font-bold text-indigo-900 mb-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 shrink-0" />
                      <span>अ‍ॅपचा मुख्य लोगो (App Logo)</span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      हा संपूर्ण डिजिटल टाचण वही प्रणालीचा ब्रँड लोगो आहे. हा लोगो लॉगिन स्क्रीन, मुख्य नेव्हिगेशन हेडर व अ‍ॅप निर्मितीवर कायम दिसतो.
                    </p>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-amber-200 text-slate-800 shadow-2xs">
                    <div className="flex items-center gap-2 font-bold text-amber-900 mb-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-600 shrink-0" />
                      <span>शाळेचा लोगो (School Logo - वेगळा)</span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      हा प्रत्येक शाळेचा स्वतःचा स्वतंत्र लोगो आहे. हा लोगो डिजिटल टाचण वहीच्या शीर्षकावर आणि अधिकृत A4 मुद्रणावर येतो.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-slate-500">
              <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs font-semibold">विकसक माहिती लोड होत आहे...</p>
            </div>
          ) : (
            <>
              {/* Vision & Mission Statement */}
              <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-amber-100 text-amber-800 rounded-xl mt-0.5">
                    <Heart size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-amber-950">ध्येय व शैक्षणिक उद्दिष्ट (Vision)</h3>
                    <p className="text-xs sm:text-sm text-amber-900/90 leading-relaxed mt-1">
                      {info?.vision || 'शिक्षकांचा दैनंदिन नोंदींचा वेळ वाचवणे, तासिका नियोजनात पारदर्शकता आणणे, डिजिटल स्वाक्षरी व एका क्लिकवर परिपूर्ण शासकीय A4 प्रिंटिंग उपलब्ध करून देणे.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* About the Maker */}
              {info?.bio && (
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Award size={15} className="text-indigo-600" />
                    <span>विकसकाबद्दल थोडक्यात (About Developer)</span>
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                    {info.bio}
                  </p>
                </div>
              )}

              {/* Key Features Built */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Laptop size={15} className="text-indigo-600" />
                  <span>प्रणालीची प्रमुख वैशिष्ट्ये (App Features)</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(info?.features || []).map((feat, idx) => (
                    <div 
                      key={idx}
                      className="flex items-start gap-2 bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs hover:border-indigo-300 transition"
                    >
                      <CheckCircle2 size={16} className="text-emerald-600 mt-0.5 shrink-0" />
                      <span className="text-xs font-medium text-slate-800 leading-snug">{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Contact Information Cards */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Phone size={15} className="text-indigo-600" />
                  <span>संपर्क व तांत्रिक सहाय्य (Support & Contact)</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Phone */}
                  {info?.phone && (
                    <a
                      href={`tel:${info.phone.replace(/[^0-9+]/g, '')}`}
                      className="flex items-center gap-3 p-3 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl transition group"
                    >
                      <div className="w-10 h-10 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center group-hover:scale-105 transition">
                        <Phone size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-slate-500">थेट संपर्क / मोबाईल</p>
                        <p className="text-xs font-bold text-slate-800 truncate">{info.phone}</p>
                      </div>
                    </a>
                  )}

                  {/* WhatsApp */}
                  {info?.whatsapp && (
                    <a
                      href={`https://wa.me/${info.whatsapp.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 rounded-xl transition group"
                    >
                      <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition">
                        <MessageSquare size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-slate-500">व्हॉट्सअ‍ॅप सहाय्य</p>
                        <p className="text-xs font-bold text-emerald-800 truncate">{info.whatsapp}</p>
                      </div>
                    </a>
                  )}

                  {/* Email */}
                  {info?.email && (
                    <a
                      href={`mailto:${info.email}`}
                      className="flex items-center gap-3 p-3 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl transition group"
                    >
                      <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center group-hover:scale-105 transition">
                        <Mail size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-slate-500">ईमेल पत्ता</p>
                        <p className="text-xs font-bold text-slate-800 truncate">{info.email}</p>
                      </div>
                    </a>
                  )}

                  {/* Location */}
                  {info?.location && (
                    <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <div className="w-10 h-10 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center">
                        <MapPin size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-slate-500">स्थान / कार्यक्षेत्र</p>
                        <p className="text-xs font-bold text-slate-800 truncate">{info.location}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Version & Technical Architecture Specs */}
              <div className="bg-slate-900 text-slate-300 rounded-2xl p-4 sm:p-5 text-xs font-mono">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-amber-400 font-bold">
                  <div className="flex items-center gap-2">
                    <Terminal size={16} />
                    <span>सिस्टीम व सॉफ्टवेअर माहिती (App Architecture)</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[11px] border border-amber-400/30">
                    {info?.appVersion || 'v2.5.0'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-3 text-[11px]">
                  <div><span className="text-slate-500">आवृत्ती:</span> {info?.appVersion || 'v2.5.0 Professional'}</div>
                  <div><span className="text-slate-500">प्रकाशन:</span> {info?.releaseDate || 'मार्च २०२६'}</div>
                  <div><span className="text-slate-500">तंत्रज्ञान:</span> React 19 + TypeScript + Express</div>
                  <div><span className="text-slate-500">मुद्रण:</span> A4 Engine (Portrait & Landscape)</div>
                </div>
                <p className="text-[11px] text-slate-400 pt-3 border-t border-slate-800/80 mt-3 text-center">
                  {info?.copyright || '© २०२६ सर्व हक्क सुरक्षित. महाराष्ट्र शालेय शिक्षण विभाग, शिक्षक व शाळांसाठी समर्पित.'}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
            <img
              src={info?.appLogoUrl || '/assets/aistudio/Digital_Notebook_Marathi_App_Icon_c69137f9.png'}
              alt="डिजिटल टाचण वही"
              className="w-5 h-5 object-cover rounded"
            />
            <span>डिजिटल टाचण वही • श्री. राहुल जाधव</span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={() => setShowUploader(!showUploader)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-xs font-bold transition cursor-pointer shadow-2xs"
            >
              <Camera size={14} className="text-amber-700" />
              <span>{showUploader ? 'अपलोड पॅनेल बंद करा' : 'अ‍ॅप लोगो / फोटो अपलोड करा'}</span>
            </button>

            <button
              onClick={onClose}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              बंद करा (Close)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
