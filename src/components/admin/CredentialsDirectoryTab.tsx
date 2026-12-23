import React, { useState, useEffect, useRef } from 'react';
import { 
  KeyRound, Download, Printer, Search, Filter, Eye, EyeOff, 
  Copy, Check, RefreshCw, Shield, School, GraduationCap, 
  Building2, AlertCircle, FileText, CheckCircle2
} from 'lucide-react';
import { api } from '../../services/api.ts';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { formatDateTimeMarathi, toMarathiDigits } from '../../utils/dateUtils.ts';

interface CredentialItem {
  id: string;
  role: 'admin' | 'headmaster' | 'teacher';
  roleLabel: string;
  username: string;
  password: string;
  name: string;
  schoolId: string;
  schoolName: string;
  udiseNo: string;
  institutionId: string;
  institutionName: string;
  active: boolean;
  mobile: string;
  designation: string;
  empNo: string;
  subjects: string;
  classes: string;
  createdAt: string;
}

interface CredentialsDirectoryTabProps {
  onResetPassword?: (user: { id: string; name: string; role: 'admin' | 'headmaster' | 'teacher' }) => void;
}

export const CredentialsDirectoryTab: React.FC<CredentialsDirectoryTabProps> = ({ onResetPassword }) => {
  const [credentials, setCredentials] = useState<CredentialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'headmaster' | 'teacher'>('all');
  const [schoolFilter, setSchoolFilter] = useState<string>('all');
  const [showAllPasswords, setShowAllPasswords] = useState(true);
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [pdfSuccessMsg, setPdfSuccessMsg] = useState('');

  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadCredentials();
  }, []);

  const loadCredentials = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.getCredentialsDirectory();
      setCredentials(res.credentials || []);
    } catch (err: any) {
      setError(err.message || 'क्रेडेंशियल्स माहिती लोड करताना त्रुटी निर्माण झाली.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const togglePasswordVisibility = (id: string) => {
    setVisiblePasswords(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Unique schools for filter dropdown
  const uniqueSchools = Array.from(
    new Set(credentials.filter(c => c.schoolName && c.schoolName !== 'सर्व शाळा व संस्था' && c.schoolName !== 'शाळा जोडलेली नाही').map(c => c.schoolName))
  ).sort();

  // Filtered credentials list
  const filteredCredentials = credentials.filter(c => {
    const matchesRole = roleFilter === 'all' || c.role === roleFilter;
    const matchesSchool = schoolFilter === 'all' || c.schoolName === schoolFilter;
    
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch = !query || 
      c.name.toLowerCase().includes(query) ||
      c.username.toLowerCase().includes(query) ||
      c.password.toLowerCase().includes(query) ||
      c.schoolName.toLowerCase().includes(query) ||
      c.institutionName.toLowerCase().includes(query) ||
      (c.mobile && c.mobile.includes(query)) ||
      (c.udiseNo && c.udiseNo.includes(query)) ||
      (c.empNo && c.empNo.toLowerCase().includes(query));

    return matchesRole && matchesSchool && matchesSearch;
  });

  // Export to PDF
  const handleDownloadPdf = async () => {
    if (!reportRef.current) return;

    try {
      setGeneratingPdf(true);
      setPdfSuccessMsg('');

      // Temporarily reveal report element for clean render
      const element = reportRef.current;
      element.style.display = 'block';

      // Capture element with html-to-image
      const dataUrl = await toPng(element, {
        quality: 0.95,
        pixelRatio: 2,
        backgroundColor: '#ffffff'
      });

      // Restore hidden state
      element.style.display = 'none';

      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('अहवाल इमेज तयार करता आली नाही.'));
        img.src = dataUrl;
      });

      // Create PDF in Landscape A4 for optimal tabular display
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const margin = 8;
      const availWidth = pdfWidth - margin * 2;
      const availHeight = pdfHeight - margin * 2;

      let renderWidth = availWidth;
      let renderHeight = (img.naturalHeight * availWidth) / img.naturalWidth;

      // Multi-page handling if table is long
      if (renderHeight > availHeight) {
        let currentY = 0;
        const pageHeightInImgPixels = (img.naturalWidth * availHeight) / availWidth;

        while (currentY < img.naturalHeight) {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = Math.min(pageHeightInImgPixels, img.naturalHeight - currentY);

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(
              img,
              0, currentY, img.naturalWidth, canvas.height,
              0, 0, canvas.width, canvas.height
            );
            const pageDataUrl = canvas.toDataURL('image/jpeg', 0.95);
            const pageRenderHeight = (canvas.height * availWidth) / canvas.width;

            if (currentY > 0) {
              pdf.addPage('a4', 'landscape');
            }
            pdf.addImage(pageDataUrl, 'JPEG', margin, margin, availWidth, pageRenderHeight, undefined, 'FAST');
          }
          currentY += pageHeightInImgPixels;
        }
      } else {
        const xPos = margin;
        const yPos = margin + (availHeight - renderHeight) / 2;
        pdf.addImage(dataUrl, 'JPEG', xPos, yPos, renderWidth, renderHeight, undefined, 'FAST');
      }

      const todayStr = new Date().toISOString().split('T')[0];
      const fileName = `संस्था_शाळा_शिक्षक_लॉगिन_पासवर्ड_यादी_${todayStr}.pdf`;

      // Output and download
      const pdfBlob = pdf.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);

      try {
        pdf.save(fileName);
      } catch (_saveErr) {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }

      setPdfSuccessMsg('पीडीएफ (PDF) यशस्वीरित्या तयार करून डाउनलोड करण्यात आली आहे!');
      setTimeout(() => setPdfSuccessMsg(''), 5000);
    } catch (err: any) {
      alert(err.message || 'PDF तयार करताना त्रुटी निर्माण झाली.');
    } finally {
      if (reportRef.current) {
        reportRef.current.style.display = 'none';
      }
      setGeneratingPdf(false);
    }
  };

  // Browser Print trigger
  const handlePrint = () => {
    if (!reportRef.current) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }

    const reportHtml = reportRef.current.innerHTML;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>संस्था, शाळा, मुख्याध्यापक व शिक्षक लॉगिन व पासवर्ड नोंदवही</title>
          <style>
            @page { size: A4 landscape; margin: 10mm; }
            body { font-family: 'Mukta', 'Noto Sans Devanagari', Arial, sans-serif; margin: 0; padding: 15px; color: #0f172a; background: #fff; }
            table { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 10px; }
            th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
            th { background-color: #f1f5f9; font-weight: bold; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 15px; }
            .header h1 { margin: 0; font-size: 18px; color: #0f172a; }
            .header h2 { margin: 4px 0 0; font-size: 14px; color: #334155; }
            .meta { display: flex; justify-content: space-between; font-size: 10px; color: #64748b; margin-top: 5px; }
            .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 10px; }
            .badge-admin { background: #f3e8ff; color: #6b21a8; }
            .badge-hm { background: #fef3c7; color: #92400e; }
            .badge-teacher { background: #ecfdf5; color: #065f46; }
            .footer { margin-top: 20px; font-size: 10px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 8px; }
          </style>
        </head>
        <body>
          ${reportHtml}
          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const counts = {
    total: credentials.length,
    admin: credentials.filter(c => c.role === 'admin').length,
    headmaster: credentials.filter(c => c.role === 'headmaster').length,
    teacher: credentials.filter(c => c.role === 'teacher').length
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Header Card */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-7 border border-indigo-500/30 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/30">
              <KeyRound size={14} className="text-amber-400" />
              <span>प्रशासकीय नियंत्रण • युजरनेम व पासवर्ड डिरेक्टरी</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              संस्था, शाळा, मुख्याध्यापक व शिक्षक लॉगिन नोंदवही
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              प्रणालीमधील सर्व संस्था, शाळा, मुख्याध्यापक आणि शिक्षकांचे अधिकृत युजरनेम व पासवर्ड एकाच ठिकाणी उपलब्ध आहेत. ही गोपनीय माहिती आपण थेट स्क्रीनवर पाहू शकता आणि एका क्लिकवर <span className="text-amber-300 font-bold">अधिकृत A4 PDF</span> स्वरूपात डाउनलोड किंवा प्रिंट करू शकता.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleDownloadPdf}
              disabled={generatingPdf || credentials.length === 0}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg shadow-amber-500/20 transition cursor-pointer active:scale-98 disabled:opacity-50"
              title="सर्व युजरनेम व पासवर्डची अधिकृत PDF डाउनलोड करा"
            >
              {generatingPdf ? (
                <>
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  <span>PDF तयार होत आहे...</span>
                </>
              ) : (
                <>
                  <Download size={17} />
                  <span>PDF डाऊनलोड करा</span>
                </>
              )}
            </button>

            <button
              onClick={handlePrint}
              disabled={credentials.length === 0}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm border border-white/20 transition cursor-pointer active:scale-98"
              title="A4 कागदावर प्रिंट करा"
            >
              <Printer size={16} />
              <span>प्रिंट करा</span>
            </button>

            <button
              onClick={loadCredentials}
              disabled={loading}
              className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition border border-white/20 cursor-pointer"
              title="माहिती रिफ्रेश करा"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* Stats Pill Badges */}
        <div className="mt-6 pt-5 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white/5 border border-white/10 p-3 rounded-2xl">
            <span className="text-[11px] text-slate-300 block font-medium">एकूण लॉगिन खाती</span>
            <span className="text-2xl font-black text-white">{counts.total}</span>
          </div>
          <div className="bg-white/5 border border-white/10 p-3 rounded-2xl">
            <span className="text-[11px] text-amber-300 block font-medium">मुख्याध्यापक / शाळा</span>
            <span className="text-2xl font-black text-amber-400">{counts.headmaster}</span>
          </div>
          <div className="bg-white/5 border border-white/10 p-3 rounded-2xl">
            <span className="text-[11px] text-emerald-300 block font-medium">शिक्षक खाती</span>
            <span className="text-2xl font-black text-emerald-400">{counts.teacher}</span>
          </div>
          <div className="bg-white/5 border border-white/10 p-3 rounded-2xl">
            <span className="text-[11px] text-purple-300 block font-medium">मुख्य प्रशासक खाती</span>
            <span className="text-2xl font-black text-purple-300">{counts.admin}</span>
          </div>
        </div>
      </div>

      {/* Success Notification */}
      {pdfSuccessMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-semibold flex items-center gap-2.5 animate-fadeIn">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <span>{pdfSuccessMsg}</span>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold flex items-center gap-2.5">
          <AlertCircle size={18} className="text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Control Bar: Search & Role Filters */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="नाव, युजरनेम, पासवर्ड, शाळा, संस्था किंवा मोबाईलने शोधा..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            )}
          </div>

          {/* School Filter Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <Filter size={15} className="text-slate-500" />
            <select
              value={schoolFilter}
              onChange={e => setSchoolFilter(e.target.value)}
              className="px-3 py-2.5 text-xs border border-slate-300 rounded-xl bg-white text-slate-700 font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-hidden max-w-[200px] truncate"
            >
              <option value="all">सर्व शाळा ({uniqueSchools.length})</option>
              {uniqueSchools.map((s, idx) => (
                <option key={idx} value={s}>{s}</option>
              ))}
            </select>

            {/* Toggle All Passwords visibility */}
            <button
              onClick={() => setShowAllPasswords(!showAllPasswords)}
              className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-bold rounded-xl border transition cursor-pointer ${
                showAllPasswords
                  ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                  : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
              }`}
              title={showAllPasswords ? 'सर्व पासवर्ड लपवा' : 'सर्व पासवर्ड उघडे दाखवा'}
            >
              {showAllPasswords ? <EyeOff size={14} /> : <Eye size={14} />}
              <span>{showAllPasswords ? 'पासवर्ड लपवा' : 'पासवर्ड दाखवा'}</span>
            </button>
          </div>
        </div>

        {/* Role Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-500 mr-1">भूमिका / संवर्ग:</span>
          
          <button
            onClick={() => setRoleFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              roleFilter === 'all'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            सर्व खाती ({counts.total})
          </button>

          <button
            onClick={() => setRoleFilter('headmaster')}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              roleFilter === 'headmaster'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
            }`}
          >
            <School size={13} />
            <span>मुख्याध्यापक / शाळा ({counts.headmaster})</span>
          </button>

          <button
            onClick={() => setRoleFilter('teacher')}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              roleFilter === 'teacher'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
            }`}
          >
            <GraduationCap size={13} />
            <span>शिक्षक खाती ({counts.teacher})</span>
          </button>

          <button
            onClick={() => setRoleFilter('admin')}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              roleFilter === 'admin'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-purple-50 text-purple-800 hover:bg-purple-100 border border-purple-200'
            }`}
          >
            <Shield size={13} />
            <span>मुख्य प्रशासक ({counts.admin})</span>
          </button>

          <div className="ml-auto text-xs text-slate-400 font-medium">
            दाखवत आहे: <strong className="text-slate-700">{filteredCredentials.length}</strong> / {counts.total} नोंदी
          </div>
        </div>
      </div>

      {/* Credentials Table (Screen Interactive View) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-500">
            <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs font-semibold">सर्व युजरनेम व पासवर्ड लोड होत आहेत...</p>
          </div>
        ) : filteredCredentials.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <KeyRound size={40} className="mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-slate-600">कोणतीही नोंद सापडली नाही.</p>
            <p className="text-xs text-slate-400 mt-1">कृपया शोध निकष किंवा फिल्टर बदलून पुन्हा प्रयत्न करा.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-900 font-extrabold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5 text-center w-12">अ.क्र.</th>
                  <th className="px-4 py-3.5">संवर्ग / भूमिका</th>
                  <th className="px-4 py-3.5">नाव व पद</th>
                  <th className="px-4 py-3.5">संस्था व शाळा</th>
                  <th className="px-4 py-3.5">युजरनेम (Username)</th>
                  <th className="px-4 py-3.5">पासवर्ड (Password)</th>
                  <th className="px-4 py-3.5">मोबाईल / UDISE</th>
                  <th className="px-4 py-3.5 text-center">स्थिती</th>
                  <th className="px-4 py-3.5 text-right">कृती</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCredentials.map((c, idx) => {
                  const isPwVisible = showAllPasswords || !!visiblePasswords[c.id];

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition">
                      {/* Index */}
                      <td className="px-4 py-3 text-center font-bold text-slate-400">
                        {idx + 1}
                      </td>

                      {/* Role Badge */}
                      <td className="px-4 py-3">
                        {c.role === 'admin' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 text-purple-800 border border-purple-200 text-[11px] font-bold">
                            <Shield size={12} className="text-purple-600" />
                            <span>प्रशासक</span>
                          </span>
                        )}
                        {c.role === 'headmaster' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                            <School size={12} className="text-amber-600" />
                            <span>मुख्याध्यापक</span>
                          </span>
                        )}
                        {c.role === 'teacher' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                            <GraduationCap size={12} className="text-emerald-600" />
                            <span>शिक्षक</span>
                          </span>
                        )}
                      </td>

                      {/* Name & Designation */}
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900 text-sm">{c.name}</div>
                        <div className="text-[11px] text-slate-500 font-medium">
                          {c.designation} {c.empNo && c.empNo !== '-' ? `• क्र: ${c.empNo}` : ''}
                        </div>
                      </td>

                      {/* School & Institution */}
                      <td className="px-4 py-3 max-w-xs">
                        <div className="font-semibold text-slate-800 line-clamp-1" title={c.schoolName}>
                          {c.schoolName}
                        </div>
                        <div className="text-[11px] text-indigo-700 line-clamp-1" title={c.institutionName}>
                          {c.institutionName}
                        </div>
                      </td>

                      {/* Username with Copy Button */}
                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg font-mono font-bold text-slate-900 border border-slate-300">
                          <span>{c.username}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(c.username, `u-${c.id}`)}
                            className="text-slate-400 hover:text-indigo-600 transition p-0.5 cursor-pointer"
                            title="युजरनेम कॉपी करा"
                          >
                            {copiedId === `u-${c.id}` ? (
                              <Check size={13} className="text-emerald-600" />
                            ) : (
                              <Copy size={13} />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Password with Copy Button & Individual Eye Toggle */}
                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-1.5 bg-amber-50 px-2.5 py-1 rounded-lg font-mono font-bold text-amber-950 border border-amber-200">
                          <span>
                            {isPwVisible ? (c.password || '(काही नाही)') : '••••••••'}
                          </span>
                          
                          <button
                            type="button"
                            onClick={() => togglePasswordVisibility(c.id)}
                            className="text-amber-700/60 hover:text-amber-900 transition p-0.5 cursor-pointer"
                            title={isPwVisible ? 'पासवर्ड लपवा' : 'पासवर्ड दाखवा'}
                          >
                            {isPwVisible ? <EyeOff size={13} /> : <Eye size={13} />}
                          </button>

                          <button
                            type="button"
                            onClick={() => copyToClipboard(c.password, `p-${c.id}`)}
                            className="text-amber-700/60 hover:text-amber-900 transition p-0.5 cursor-pointer"
                            title="पासवर्ड कॉपी करा"
                          >
                            {copiedId === `p-${c.id}` ? (
                              <Check size={13} className="text-emerald-600" />
                            ) : (
                              <Copy size={13} />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Mobile / UDISE */}
                      <td className="px-4 py-3 text-[11px] text-slate-600">
                        {c.mobile && c.mobile !== '-' && (
                          <div className="font-mono font-medium text-slate-800">{c.mobile}</div>
                        )}
                        {c.udiseNo && c.udiseNo !== '-' && (
                          <div className="text-[10px] text-slate-400 font-mono">UDISE: {c.udiseNo}</div>
                        )}
                        {(!c.mobile || c.mobile === '-') && (!c.udiseNo || c.udiseNo === '-') && '-'}
                      </td>

                      {/* Active Status */}
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          c.active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${c.active ? 'bg-emerald-600' : 'bg-rose-600'}`} />
                          <span>{c.active ? 'सक्रिय' : 'बंद'}</span>
                        </span>
                      </td>

                      {/* Quick Action: Reset Password */}
                      <td className="px-4 py-3 text-right">
                        {onResetPassword && (
                          <button
                            type="button"
                            onClick={() => onResetPassword({ id: c.id, name: c.name, role: c.role })}
                            className="px-2.5 py-1 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition cursor-pointer"
                            title="पासवर्ड बदला"
                          >
                            <KeyRound size={12} className="inline mr-1" />
                            <span>बदला</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* =========================================================================
          OFFICIAL PRINTABLE / PDF REPORT TEMPLATE (Hidden container rendered offscreen)
          ========================================================================= */}
      <div
        ref={reportRef}
        style={{ display: 'none', width: '1100px', backgroundColor: '#ffffff', color: '#0f172a', padding: '30px' }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', borderBottom: '2.5px solid #1e293b', paddingBottom: '14px', marginBottom: '16px' }}>
          <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#475569', letterSpacing: '1px', textTransform: 'uppercase' }}>
            महाराष्ट्र शासन शालेय शिक्षण विभाग • डिजिटल टाचण वही प्रणाली
          </div>
          <h1 style={{ fontSize: '20px', fontWeight: '900', color: '#0f172a', margin: '6px 0 2px' }}>
            अधिकृत संस्था, शाळा, मुख्याध्यापक व शिक्षक लॉगिन युजरनेम व पासवर्ड नोंदवही
          </h1>
          <div style={{ fontSize: '11px', color: '#64748b' }}>
            (Strictly Confidential - केवळ मुख्य प्रशासकीय वापरासाठी व सुरक्षिततेसाठी)
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px', fontSize: '11px', color: '#334155', borderTop: '1px dashed #cbd5e1', paddingTop: '8px' }}>
            <div>
              <strong>अहवाल दिनांक:</strong> {formatDateTimeMarathi(new Date().toISOString())}
            </div>
            <div>
              <strong>फिल्टर:</strong> {roleFilter === 'all' ? 'सर्व संवर्ग' : roleFilter === 'headmaster' ? 'मुख्याध्यापक / शाळा' : roleFilter === 'teacher' ? 'शिक्षक' : 'प्रशासक'} {schoolFilter !== 'all' ? `• शाळा: ${schoolFilter}` : ''}
            </div>
            <div>
              <strong>एकूण नोंदी संख्या:</strong> {filteredCredentials.length} खाती
            </div>
          </div>
        </div>

        {/* Official Table */}
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'left' }}>
          <thead>
            <tr style={{ backgroundColor: '#f1f5f9', borderTop: '1px solid #0f172a', borderBottom: '1.5px solid #0f172a' }}>
              <th style={{ border: '1px solid #cbd5e1', padding: '6px 6px', textAlign: 'center', width: '35px' }}>अ.क्र.</th>
              <th style={{ border: '1px solid #cbd5e1', padding: '6px 8px', width: '90px' }}>संवर्ग / भूमिका</th>
              <th style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>नाव व पद</th>
              <th style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>संस्था व शाळा</th>
              <th style={{ border: '1px solid #cbd5e1', padding: '6px 8px', width: '90px' }}>UDISE / क्र.</th>
              <th style={{ border: '1px solid #cbd5e1', padding: '6px 8px', width: '130px', backgroundColor: '#e2e8f0' }}>युजरनेम (Username)</th>
              <th style={{ border: '1px solid #cbd5e1', padding: '6px 8px', width: '130px', backgroundColor: '#fef3c7' }}>पासवर्ड (Password)</th>
              <th style={{ border: '1px solid #cbd5e1', padding: '6px 8px', width: '95px' }}>मोबाईल</th>
              <th style={{ border: '1px solid #cbd5e1', padding: '6px 6px', textAlign: 'center', width: '50px' }}>स्थिती</th>
            </tr>
          </thead>
          <tbody>
            {filteredCredentials.map((c, idx) => (
              <tr key={c.id} style={{ borderBottom: '1px solid #e2e8f0', backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc' }}>
                <td style={{ border: '1px solid #cbd5e1', padding: '5px 6px', textAlign: 'center', fontWeight: 'bold' }}>
                  {idx + 1}
                </td>
                <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', fontWeight: 'bold' }}>
                  {c.role === 'admin' ? 'प्रशासक' : c.role === 'headmaster' ? 'मुख्याध्यापक' : 'शिक्षक'}
                </td>
                <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>
                  <div style={{ fontWeight: 'bold' }}>{c.name}</div>
                  <div style={{ fontSize: '10px', color: '#64748b' }}>{c.designation}</div>
                </td>
                <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>
                  <div style={{ fontWeight: '600' }}>{c.schoolName}</div>
                  <div style={{ fontSize: '10px', color: '#4338ca' }}>{c.institutionName}</div>
                </td>
                <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', fontFamily: 'monospace', fontSize: '10px' }}>
                  {c.udiseNo && c.udiseNo !== '-' ? c.udiseNo : c.empNo || '-'}
                </td>
                <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', fontFamily: 'monospace', fontWeight: 'bold', color: '#1e1b4b', backgroundColor: '#f1f5f9' }}>
                  {c.username}
                </td>
                <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', fontFamily: 'monospace', fontWeight: 'bold', color: '#78350f', backgroundColor: '#fffbeb' }}>
                  {c.password || '-'}
                </td>
                <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', fontFamily: 'monospace', fontSize: '10px' }}>
                  {c.mobile || '-'}
                </td>
                <td style={{ border: '1px solid #cbd5e1', padding: '5px 6px', textAlign: 'center', fontSize: '10px', fontWeight: 'bold', color: c.active ? '#15803d' : '#b91c1c' }}>
                  {c.active ? 'सक्रिय' : 'बंद'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Footer */}
        <div style={{ marginTop: '24px', paddingTop: '12px', borderTop: '1.5px solid #cbd5e1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', color: '#64748b' }}>
          <div>
            <strong>टीप:</strong> सदर माहिती अत्यंत गोपनीय असून केवळ अधिकृत शालेय प्रशासकीय कामकाजासाठी आहे.
          </div>
          <div style={{ textAlign: 'right' }}>
            डिजिटल टाचण वही प्रणाली • तंत्रज्ञान वास्तुविशारद: <strong>श्री. राहुल जाधव</strong>
          </div>
        </div>
      </div>
    </div>
  );
};
