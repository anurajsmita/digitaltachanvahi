import React, { useState, useRef, useEffect } from 'react';
import { toPng, toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { 
  TeachingDiaryEntry, School, Institution, Teacher 
} from '../../types/index.ts';
import { formatMarathiDate, toMarathiDigits } from '../../utils/dateUtils.ts';
import { Printer, Download, ArrowLeft, Loader2, ExternalLink } from 'lucide-react';
import { api } from '../../services/api.ts';
import { tryShowNativeRewardedAd } from '../../config/ads.ts';
import { RewardedAdModal } from './RewardedAdModal.tsx';

interface PrintDiaryViewProps {
  entries: TeachingDiaryEntry[];
  school: School | null;
  institution: Institution | null;
  teacher?: Teacher | null;
  teacherName?: string;
  startDate?: string;
  endDate?: string;
  academicYear?: string;
  includeRemarks?: boolean;
  onClose: () => void;
}

export const PrintDiaryView: React.FC<PrintDiaryViewProps> = ({
  entries,
  school,
  institution,
  teacher,
  teacherName,
  startDate,
  endDate,
  academicYear,
  includeRemarks = true,
  onClose
}) => {
  const [downloading, setDownloading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [downloadBlobUrl, setDownloadBlobUrl] = useState<string | null>(null);
  const [downloadFileName, setDownloadFileName] = useState<string>('');
  const [hasError, setHasError] = useState(false);
  const [showRewardedAd, setShowRewardedAd] = useState(false);
  const printableRef = useRef<HTMLDivElement>(null);

  const [appLogoUrl, setAppLogoUrl] = useState<string>('/assets/aistudio/Digital_Notebook_Marathi_App_Icon_c69137f9.png');

  useEffect(() => {
    api.getAppInfo().then(info => {
      if (info?.appLogoUrl) setAppLogoUrl(info.appLogoUrl);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    document.body.classList.add('daily-tachan-print-active');
    return () => {
      document.body.classList.remove('daily-tachan-print-active');
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        handlePrint();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!printableRef.current) return;
    try {
      setDownloading(true);
      setHasError(false);
      setStatusMessage('PDF तयार होत आहे, कृपया प्रतीक्षा करा...');

      if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
        try {
          await document.fonts.ready;
        } catch {
          // ignore font ready errors
        }
      }

      await new Promise(res => setTimeout(res, 200));

      const el = printableRef.current;
      let dataUrl: string;
      try {
        dataUrl = await toPng(el, {
          quality: 0.98,
          pixelRatio: 2,
          backgroundColor: '#ffffff',
          skipFonts: true,
          cacheBust: false,
          style: {
            minWidth: '1100px',
            width: '1100px',
            transform: 'none',
            boxShadow: 'none',
            margin: '0',
            padding: '24px'
          }
        });
      } catch (pngErr) {
        console.warn('toPng failed, trying toJpeg fallback:', pngErr);
        dataUrl = await toJpeg(el, {
          quality: 0.95,
          pixelRatio: 1.8,
          backgroundColor: '#ffffff',
          skipFonts: true,
          cacheBust: false,
          style: {
            minWidth: '1100px',
            width: '1100px',
            transform: 'none',
            boxShadow: 'none',
            margin: '0',
            padding: '24px'
          }
        });
      }

      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('इमेज लोड करता आली नाही.'));
        img.src = dataUrl;
      });

      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const margin = 6;
      const availWidth = pdfWidth - margin * 2;
      const availHeight = pdfHeight - margin * 2;

      let renderWidth = availWidth;
      let renderHeight = (img.naturalHeight * availWidth) / img.naturalWidth;

      if (renderHeight > availHeight) {
        renderHeight = availHeight;
        renderWidth = (img.naturalWidth * availHeight) / img.naturalHeight;
      }

      const xPos = margin + (availWidth - renderWidth) / 2;
      const yPos = margin + (availHeight - renderHeight) / 2;

      pdf.addImage(dataUrl, 'JPEG', xPos, yPos, renderWidth, renderHeight, undefined, 'FAST');

      const safeName = (teacher?.fullName || teacherName || 'शिक्षक').replace(/[\s/\\?%*:|"<>]+/g, '_');
      const fileName = `डिजिटल_टाचण_वही_${safeName}_${startDate || 'नोंदी'}.pdf`;

      const pdfBlob = pdf.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);
      setDownloadBlobUrl(blobUrl);
      setDownloadFileName(fileName);

      try {
        pdf.save(fileName);
      } catch (saveErr) {
        console.warn('pdf.save failed, using direct anchor trigger:', saveErr);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          document.body.removeChild(a);
        }, 2000);
      }

      setStatusMessage('✓ PDF डाऊनलोड यशस्वी!');
    } catch (err: any) {
      console.error('PDF export error:', err);
      setHasError(true);
      setStatusMessage('PDF डाऊनलोडमध्ये अडचण आली: ' + (err.message || 'तांत्रिक अडचण'));
    } finally {
      setDownloading(false);
    }
  };

  const requestPDFDownload = () => {
    const handledNatively = tryShowNativeRewardedAd(
      () => {
        void handleDownloadPDF();
      },
      () => {}
    );
    if (!handledNatively) {
      setShowRewardedAd(true);
    }
  };

  const currentTeacherName = teacher?.fullName || teacherName || entries[0]?.teacherName || 'शिक्षक';
  const currentAcademicYear = academicYear || school?.academicYear || '2026-2027';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm overflow-y-auto flex flex-col items-center p-2 sm:p-6 print:p-0 print:bg-white print:static print:overflow-visible">
      {/* Top Action Bar (hidden when printing) */}
      <div className="no-print w-full max-w-6xl bg-white border border-slate-200 rounded-2xl shadow-xl px-5 py-3 mb-4 flex flex-col sm:flex-row items-center justify-between gap-3 sticky top-2 z-10">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={onClose}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            title="मागे जा"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h3 className="font-bold text-slate-800 text-base sm:text-lg">डिजिटल टाचण वही प्रिंट / PDF पूर्वावलोकन</h3>
            <p className="text-xs text-slate-500">
              एकूण {entries.length} तासिका नोंदी • A4 लँडस्केप मांडणी
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
          {statusMessage && (
            <span className={`text-xs font-bold px-3 py-1.5 rounded-lg border ${
              hasError
                ? 'text-red-700 bg-red-50 border-red-200'
                : 'text-indigo-700 bg-indigo-50 border-indigo-200 animate-pulse'
            }`}>
              {statusMessage}
            </span>
          )}

          {downloadBlobUrl && (
            <a
              href={downloadBlobUrl}
              download={downloadFileName}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 rounded-xl font-bold text-xs transition"
              title="थेट लिंकवरून डाऊनलोड करा"
            >
              <ExternalLink size={14} />
              <span>PDF फाईल उघडा</span>
            </a>
          )}

          <button
            type="button"
            disabled={downloading}
            onClick={requestPDFDownload}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition cursor-pointer disabled:opacity-50"
          >
            {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            <span>{downloading ? 'PDF तयार होत आहे...' : 'PDF फाईल डाऊनलोड करा'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm rounded-xl border border-slate-300 transition cursor-pointer"
          >
            <Printer size={16} />
            <span>प्रिंट करा</span>
          </button>
        </div>
      </div>

      {/* Printable Sheet (Standard A4 Landscape) */}
      <div ref={printableRef} className="w-full max-w-6xl bg-white text-slate-900 rounded-xl shadow-2xl p-6 sm:p-8 print:p-0 print:shadow-none print:w-full print:max-w-none print:rounded-none">
        {/* Official Letterhead Header per Section 10 */}
        <div className="border-b-2 border-slate-800 pb-4 mb-5 text-center">
          <div className="flex items-center justify-between gap-4">
            {/* Institution Logo if exists, or App Logo */}
            {institution?.logoUrl ? (
              <div className="w-20 h-20 flex-shrink-0 flex items-center justify-center">
                <img
                  src={institution.logoUrl}
                  alt="Institution Logo"
                  className="max-h-18 max-w-18 object-contain"
                />
              </div>
            ) : appLogoUrl && !school?.logoUrl ? (
              <div className="w-20 h-20 flex-shrink-0 flex items-center justify-center">
                <img
                  src={appLogoUrl}
                  alt="App Logo"
                  className="max-h-18 max-w-18 object-contain"
                />
              </div>
            ) : <div className="w-12 h-12 flex-shrink-0" />}

            {/* Institution & School details */}
            <div className="flex-1 px-2">
              {school?.showMottoInHeader !== false && institution?.motto && (
                <p className="text-xs sm:text-sm font-semibold text-slate-700 tracking-wider mb-0.5">
                  {institution.motto.startsWith('।।') ? institution.motto : `।। ${institution.motto} ।।`}
                </p>
              )}
              {school?.showInstitutionInHeader !== false && institution?.name && (
                <h2 className="text-sm sm:text-base font-bold text-slate-800 tracking-wide mb-1">
                  {institution.name}
                </h2>
              )}
              <h1 className="text-lg sm:text-2xl font-black text-slate-950 uppercase tracking-tight mb-1">
                {school?.name || 'शाळेचे नाव'}
              </h1>
              <p className="text-xs font-bold text-slate-800">
                {school?.address} {school?.udiseNo ? `• UDISE क्र.: ${school.udiseNo}` : ''}
              </p>
            </div>

            {/* School Logo or placeholder */}
            {school?.logoUrl ? (
              <div className="w-20 h-20 flex-shrink-0 flex items-center justify-center">
                <img
                  src={school.logoUrl}
                  alt="School Logo"
                  className="max-h-18 max-w-18 object-contain"
                />
              </div>
            ) : appLogoUrl && institution?.logoUrl ? (
              <div className="w-20 h-20 flex-shrink-0 flex items-center justify-center">
                <img
                  src={appLogoUrl}
                  alt="App Logo"
                  className="max-h-18 max-w-18 object-contain"
                />
              </div>
            ) : <div className="w-12 h-12 flex-shrink-0" />}
          </div>
        </div>

        {/* Sheet Sub-Header */}
        <div className="text-center mb-2">
          <h2 className="inline-block px-4 py-1 bg-slate-900 text-white text-xs sm:text-sm font-black tracking-wider rounded-md">
            डिजिटल टाचण वही (DAILY LESSON PLAN)
          </h2>
        </div>
        <div className="bg-slate-100 p-3 rounded-lg border border-slate-300 mb-5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div>
            <span className="text-slate-600">शिक्षकाचे नाव:</span>{' '}
            <span className="font-bold text-slate-900">{currentTeacherName}</span>
          </div>
          <div>
            <span className="text-slate-600">शैक्षणिक वर्ष:</span>{' '}
            <span className="font-bold text-slate-900">{currentAcademicYear}</span>
          </div>
          {(startDate || endDate) && (
            <div>
              <span className="text-slate-600">कालावधी:</span>{' '}
              <span className="font-bold text-slate-900">
                {startDate ? formatMarathiDate(startDate) : ''} ते {endDate ? formatMarathiDate(endDate) : 'आजपर्यंत'}
              </span>
            </div>
          )}
        </div>

        {/* Entries Table */}
        {entries.length === 0 ? (
          <div className="py-12 text-center text-slate-500 italic text-sm">
            या कालावधीसाठी कोणतीही तासिका नोंद उपलब्ध नाही.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs border border-slate-800">
              <thead className="bg-slate-200 text-slate-900 font-bold border-b-2 border-slate-800">
                <tr>
                  <th className="p-2 border border-slate-400 w-12 text-center">अ.क्र.</th>
                  <th className="p-2 border border-slate-400 w-24">दिनांक व वार</th>
                  <th className="p-2 border border-slate-400 w-16 text-center">तासिका</th>
                  <th className="p-2 border border-slate-400 w-24">वर्ग व तुकडी</th>
                  <th className="p-2 border border-slate-400 w-24">विषय</th>
                  <th className="p-2 border border-slate-400 min-w-[140px]">घटकाचे नाव</th>
                  <th className="p-2 border border-slate-400 min-w-[200px]">पाठ्यांश तपशील</th>
                  <th className="p-2 border border-slate-400 min-w-[140px]">अध्ययन निष्पत्ती</th>
                  <th className="p-2 border border-slate-400 min-w-[120px]">अध्यापनतंत्र</th>
                  <th className="p-2 border border-slate-400 min-w-[120px]">उपयोगी साहित्य</th>
                  {includeRemarks && (
                    <th className="p-2 border border-slate-400 min-w-[130px]">मुख्याध्यापक शेरा</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {entries.map((entry, idx) => (
                  <tr key={entry.id || idx} className="hover:bg-slate-50/50">
                    <td className="p-2 border border-slate-300 text-center font-medium">
                      {toMarathiDigits(idx + 1)}
                    </td>
                    <td className="p-2 border border-slate-300 whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{formatMarathiDate(entry.date)}</div>
                      <div className="text-[10px] text-slate-500 font-medium">{entry.dayOfWeek}</div>
                    </td>
                    <td className="p-2 border border-slate-300 text-center font-bold">
                      {toMarathiDigits(entry.periodNo)}
                    </td>
                    <td className="p-2 border border-slate-300 font-semibold text-slate-800 text-center">
                      {entry.className ? (
                        entry.section && !entry.className.includes(entry.section)
                          ? `${entry.className} (${entry.section})`
                          : entry.className
                      ) : (entry.section || '-')}
                    </td>
                    <td className="p-2 border border-slate-300 font-semibold text-slate-900">
                      {entry.subject}
                    </td>
                    <td className="p-2 border border-slate-300 font-medium text-slate-800">
                      {entry.unitName}
                    </td>
                    <td className="p-2 border border-slate-300 leading-relaxed text-slate-800">
                      {entry.content}
                    </td>
                    <td className="p-2 border border-slate-300 leading-relaxed text-slate-800">
                      {entry.learningOutcomes || '-'}
                    </td>
                    <td className="p-2 border border-slate-300 leading-relaxed text-slate-800">
                      {entry.methods || '-'}
                    </td>
                    <td className="p-2 border border-slate-300 leading-relaxed text-slate-800">
                      {entry.materials || '-'}
                    </td>
                    {includeRemarks && (
                      <td className="p-2 border border-slate-300 bg-slate-50/50 text-[11px]">
                        {entry.hmRemark ? (
                          <div className="space-y-1">
                            <p className="font-medium text-slate-900 italic">&ldquo;{entry.hmRemark}&rdquo;</p>
                            {entry.hmName && (
                              <p className="text-[10px] text-slate-500 font-semibold">
                                - {entry.hmName}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">-</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Official Signatures Section at bottom */}
        <div className="mt-12 pt-6 border-t border-slate-400 flex items-end justify-between px-8 text-center text-xs sm:text-sm font-semibold">
          <div className="flex flex-col items-center w-56">
            <div className="h-12 border-b-2 border-slate-900 w-48 mb-2"></div>
            <p className="text-slate-950 font-black text-sm whitespace-nowrap">शिक्षकाची स्वाक्षरी</p>
          </div>

          <div className="flex flex-col items-center w-56">
            <div className="h-12 border-b-2 border-slate-900 w-48 mb-2"></div>
            <p className="text-slate-950 font-black text-sm whitespace-nowrap">मुख्याध्यापक स्वाक्षरी</p>
          </div>
        </div>

        {/* Footer Note */}
        <div className="mt-8 pt-3 border-t border-slate-200 text-center text-[10px] text-slate-500">
          डिजिटल टाचण वही संगणकीय प्रणालीद्वारे तयार केलेली प्रत • महाराष्ट्र शासन शालेय शिक्षण नियमावलीनुसार
        </div>
      </div>

      <RewardedAdModal
        isOpen={showRewardedAd}
        actionLabel="PDF डाऊनलोड सुरू करा"
        onRewardEarned={() => {
          setShowRewardedAd(false);
          void handleDownloadPDF();
        }}
        onClose={() => setShowRewardedAd(false)}
      />
    </div>
  );
};
