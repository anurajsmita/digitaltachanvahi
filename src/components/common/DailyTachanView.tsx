import React, { useState, useRef, useEffect } from 'react';
import { toPng, toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { TeachingDiaryEntry, School, Institution, Teacher } from '../../types/index.ts';
import { formatMarathiDate, getMarathiDayOfWeek, toMarathiDigits } from '../../utils/dateUtils.ts';
import { Printer, Download, ArrowLeft, FileText, Loader2, ExternalLink, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { api } from '../../services/api.ts';
import { tryShowNativeRewardedAd } from '../../config/ads.ts';
import { RewardedAdModal } from './RewardedAdModal.tsx';

export interface TeacherDailySheet {
  teacher: Teacher | null;
  teacherName: string;
  entries: TeachingDiaryEntry[];
  hmRemark?: string;
  hmName?: string;
  teacherSigned?: boolean;
  teacherSignedAt?: string;
  teacherSignature?: string;
  hmApproved?: boolean;
  hmApprovedAt?: string;
  hmSignature?: string;
  submissionStatus?: string;
}

interface DailyTachanViewProps {
  date: string;
  school: School | null;
  institution: Institution | null;
  sheets: TeacherDailySheet[];
  autoDownload?: boolean;
  onClose: () => void;
}

export const DailyTachanView: React.FC<DailyTachanViewProps> = ({
  date,
  school,
  institution,
  sheets,
  autoDownload = false,
  onClose
}) => {
  const [downloading, setDownloading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [downloadBlobUrl, setDownloadBlobUrl] = useState<string | null>(null);
  const [downloadFileName, setDownloadFileName] = useState<string>('');
  const [hasError, setHasError] = useState(false);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [showRewardedAd, setShowRewardedAd] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-fit zoom scale based on user screen width
  const calculateAutoFit = () => {
    const screenW = typeof window !== 'undefined' ? window.innerWidth : 1200;
    if (screenW < 640) {
      setZoomScale(0.48);
    } else if (screenW < 900) {
      setZoomScale(0.66);
    } else if (screenW < 1250) {
      setZoomScale(0.82);
    } else {
      setZoomScale(1);
    }
  };

  useEffect(() => {
    calculateAutoFit();
    window.addEventListener('resize', calculateAutoFit);
    return () => window.removeEventListener('resize', calculateAutoFit);
  }, []);

  const [appLogoUrl, setAppLogoUrl] = useState<string>('/assets/aistudio/Digital_Notebook_Marathi_App_Icon_c69137f9.png');

  useEffect(() => {
    api.getAppInfo().then(info => {
      if (info?.appLogoUrl) setAppLogoUrl(info.appLogoUrl);
    }).catch(() => {});
  }, []);

  // Manage print mode isolation on document body
  useEffect(() => {
    document.body.classList.add('daily-tachan-print-active');
    return () => {
      document.body.classList.remove('daily-tachan-print-active');
    };
  }, []);

  // Keyboard shortcut Ctrl+P / Cmd+P to print, Escape to close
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
    if (!containerRef.current) return;
    try {
      setDownloading(true);
      setHasError(false);
      setStatusMessage('A4 लँडस्केप PDF तयार होत आहे, कृपया प्रतीक्षा करा...');

      // Wait for document fonts to settle
      if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
        try {
          await document.fonts.ready;
        } catch {
          // ignore font ready errors
        }
      }

      await new Promise(res => setTimeout(res, 200));

      const sheetElements = containerRef.current.querySelectorAll<HTMLElement>('.daily-tachan-sheet');
      if (!sheetElements || sheetElements.length === 0) {
        throw new Error('टाचण वहीचे पान सापडले नाही.');
      }

      // Initialize jsPDF in A4 Landscape (297mm x 210mm)
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      const pdfWidth = 297; // 297 mm
      const pdfHeight = 210; // 210 mm
      const marginX = 4; // 4 mm left/right margin
      const marginY = 4; // 4 mm top/bottom margin
      const printWidth = pdfWidth - marginX * 2; // 289 mm
      const printHeight = pdfHeight - marginY * 2; // 202 mm

      // Exact pixel dimensions for A4 Landscape (1120 / 782 = 1.432, exactly 289mm / 202mm)
      const captureWidth = 1120;
      const captureHeight = 782;

      for (let i = 0; i < sheetElements.length; i++) {
        const el = sheetElements[i];
        if (i > 0) {
          pdf.addPage('a4', 'landscape');
        }

        setStatusMessage(`पान ${i + 1} / ${sheetElements.length} तयार होत आहे...`);

        let dataUrl: string;
        try {
          dataUrl = await toPng(el, {
            quality: 0.98,
            pixelRatio: 2.2,
            backgroundColor: '#ffffff',
            skipFonts: true,
            cacheBust: false,
            width: captureWidth,
            height: captureHeight,
            style: {
              minWidth: `${captureWidth}px`,
              width: `${captureWidth}px`,
              maxWidth: `${captureWidth}px`,
              minHeight: `${captureHeight}px`,
              height: `${captureHeight}px`,
              maxHeight: `${captureHeight}px`,
              overflow: 'hidden',
              transform: 'none',
              boxShadow: 'none',
              margin: '0',
              padding: '10px 14px',
              borderRadius: '0',
              border: '2px solid #0f172a',
              backgroundColor: '#ffffff'
            }
          });
        } catch (pngErr) {
          console.warn('toPng failed, trying toJpeg fallback:', pngErr);
          dataUrl = await toJpeg(el, {
            quality: 0.95,
            pixelRatio: 2,
            backgroundColor: '#ffffff',
            skipFonts: true,
            cacheBust: false,
            width: captureWidth,
            height: captureHeight,
            style: {
              minWidth: `${captureWidth}px`,
              width: `${captureWidth}px`,
              maxWidth: `${captureWidth}px`,
              minHeight: `${captureHeight}px`,
              height: `${captureHeight}px`,
              maxHeight: `${captureHeight}px`,
              overflow: 'hidden',
              transform: 'none',
              boxShadow: 'none',
              margin: '0',
              padding: '10px 14px',
              borderRadius: '0',
              border: '2px solid #0f172a',
              backgroundColor: '#ffffff'
            }
          });
        }

        // Add image to PDF: fills 289mm x 202mm perfectly with 4mm margin all around
        pdf.addImage(dataUrl, 'JPEG', marginX, marginY, printWidth, printHeight, undefined, 'FAST');
      }

      const safeName = sheets.length === 1
        ? (sheets[0].teacherName || 'शिक्षक').replace(/[\s/\\?%*:|"<>]+/g, '_')
        : 'सर्व_शिक्षक';
      const fileName = `डिजिटल_टाचण_वही_${safeName}_${date}.pdf`;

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

      setStatusMessage('✓ सर्व ९ तासिका असलेली A4 PDF लँडस्केप डाऊनलोड झाली!');
    } catch (err: any) {
      console.error('Daily Tachan PDF export error:', err);
      setHasError(true);
      setStatusMessage('PDF डाऊनलोडमध्ये अडचण: ' + (err.message || 'तांत्रिक त्रुटी'));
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

  useEffect(() => {
    if (autoDownload) {
      const timer = setTimeout(() => {
        requestPDFDownload();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [autoDownload]);

  const dayOfWeek = getMarathiDayOfWeek(date);

  return (
    <div className="daily-tachan-modal-container fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm overflow-y-auto flex flex-col items-center p-2 sm:p-4 print:p-0 print:bg-white print:static print:overflow-visible">
      {/* Top action bar (hidden when printing) */}
      <div className="no-print w-full max-w-6xl bg-white border border-slate-200 rounded-2xl shadow-2xl px-4 py-3 mb-4 flex flex-col md:flex-row items-center justify-between gap-3 sticky top-2 z-20">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            onClick={onClose}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition cursor-pointer border border-slate-200"
            title="मागे जा / बंद करा (Esc)"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-1.5">
                <FileText className="text-indigo-600" size={18} />
                <span>डिजिटल टाचण वही - प्रिंट प्रिव्ह्यू (Print Preview)</span>
              </h3>
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[11px] font-bold rounded-md border border-emerald-300">
                A4 लँडस्केप • सर्व ९ तासिका
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              दिनांक: <span className="font-bold text-slate-900">{formatMarathiDate(date)}</span> ({dayOfWeek}) • {sheets.length === 1 ? <span className="font-bold text-indigo-950">{sheets[0].teacherName}</span> : `शाळेतील सर्व (${sheets.length}) शिक्षकांची टाचण`}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 w-full md:w-auto justify-end flex-wrap">
          {/* Zoom scale selector */}
          <div className="hidden sm:flex items-center bg-slate-100 rounded-xl p-0.5 border border-slate-200 text-xs">
            <button
              type="button"
              onClick={calculateAutoFit}
              className="px-2.5 py-1 rounded-lg font-bold text-slate-600 hover:text-slate-900 transition cursor-pointer"
              title="स्क्रीननुसार स्वयंचलित आकार"
            >
              स्वयं (Auto)
            </button>
            <button
              type="button"
              onClick={() => setZoomScale(1)}
              className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                zoomScale === 1 ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
              title="मूळ A4 आकार १००%"
            >
              १००% (A4)
            </button>
            <button
              type="button"
              onClick={() => setZoomScale(0.85)}
              className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                zoomScale === 0.85 ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
              title="मध्यम आकार ८५%"
            >
              ८५%
            </button>
            <button
              type="button"
              onClick={() => setZoomScale(0.70)}
              className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                zoomScale === 0.70 ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
              title="स्क्रीनवर पूर्ण बसवा ७०%"
            >
              ७०%
            </button>
          </div>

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
              title="थेट लिंकवरून PDF उघडा"
            >
              <ExternalLink size={14} />
              <span>PDF फाईल उघडा</span>
            </a>
          )}

          {/* Primary Action 1: Direct Print Button */}
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs sm:text-sm rounded-xl shadow-md transition cursor-pointer"
            title="थेट प्रिंटरने प्रिंट करा (किंवा Ctrl+P दाबा)"
          >
            <Printer size={16} />
            <span>प्रिंट काढा (Print)</span>
          </button>

          {/* Primary Action 2: PDF File Download Button */}
          <button
            type="button"
            disabled={downloading}
            onClick={requestPDFDownload}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm rounded-xl shadow-md transition cursor-pointer disabled:opacity-50"
            title="सर्व ९ तासिका असलेली A4 PDF फाईल डाऊनलोड करा"
          >
            {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            <span>{downloading ? 'PDF तयार होत आहे...' : 'PDF डाऊनलोड करा'}</span>
          </button>
        </div>
      </div>

      {/* Sheet Container: One page per teacher formatted strictly to A4 Landscape standards */}
      <div className="w-full overflow-x-auto flex flex-col items-center py-2 px-1">
        <div
          ref={containerRef}
          className="space-y-6 print:space-y-0 transition-transform flex flex-col items-center"
          style={{
            transform: zoomScale !== 1 ? `scale(${zoomScale})` : undefined,
            transformOrigin: 'top center',
            marginBottom: zoomScale !== 1 ? `-${Math.round((1 - zoomScale) * 782)}px` : undefined
          }}
        >
          {sheets.map((sheet, sheetIdx) => {
            // Guarantee all 9 periods (१ ते ९) are present in order
            const entriesByPeriod = new Map<number, TeachingDiaryEntry>();
            const allPeriodsSet = new Set<number>([1, 2, 3, 4, 5, 6, 7, 8, 9]);
            sheet.entries.forEach(e => {
              entriesByPeriod.set(e.periodNo, e);
              allPeriodsSet.add(e.periodNo);
            });
            const periods = Array.from(allPeriodsSet).sort((a, b) => a - b).slice(0, 9);

            const hmRemarkText = sheet.hmRemark || sheet.entries.find(e => !!e.hmRemark)?.hmRemark || '';
            const hmNameText = sheet.hmName || school?.headmasterName || 'मुख्याध्यापक';
            const displayLogo = institution?.logoUrl || school?.logoUrl || appLogoUrl;
            const showInstitution = (school?.showInstitutionInHeader !== false) && !!institution?.name;
            const showMotto = (school?.showMottoInHeader !== false) && !!institution?.motto;
            const mottoText = institution?.motto ? institution.motto.trim() : '';
            const institutionName = institution?.name ? institution.name.trim() : '';

            return (
              <div
                key={sheet.teacher?.id || sheetIdx}
                className={`daily-tachan-sheet bg-white text-slate-900 shadow-2xl p-2 print:p-0 print:shadow-none border-2 border-slate-900 flex flex-col justify-between select-text ${
                  sheetIdx < sheets.length - 1 ? 'print-page-break' : ''
                }`}
                style={{
                  width: '1120px',
                  minWidth: '1120px',
                  maxWidth: '1120px',
                  height: '782px',
                  minHeight: '782px',
                  maxHeight: '782px',
                  boxSizing: 'border-box',
                  backgroundColor: '#ffffff',
                  color: '#0f172a',
                  overflow: 'hidden'
                }}
              >
                {/* संस्था व शाळा माहिती शीर्षक (बाहेरच्या बाजूला लोगो, पुढे ब्रीदवाक्य, संस्था, मोठे ठळक शाळेचे नाव व पत्ता/UDISE) */}
                <div className="pb-1 border-b-2 border-slate-900 flex-shrink-0">
                  <div className="flex items-center justify-between gap-3 px-2">
                    {/* १. डाव्या बाजूला बाहेरचा लोगो (Outer Left Logo) */}
                    <div className="w-16 h-16 flex items-center justify-center flex-shrink-0">
                      {displayLogo ? (
                        <img
                          src={displayLogo}
                          alt="लोगो"
                          className="w-14 h-14 object-contain rounded"
                          crossOrigin="anonymous"
                        />
                      ) : (
                        <div className="w-14 h-14" />
                      )}
                    </div>

                    {/* २. लोगोच्या पुढे क्रमाने माहिती:
                        - ब्रीदवाक्य (Admin Setting)
                        - संस्थेचे नाव (Admin Setting)
                        - शाळेचे नाव (bold मोठ्या अक्षरात)
                        - पत्ता आणि UDISE क्र. (bold अक्षरे) */}
                    <div className="flex-1 text-center min-w-0">
                      {/* ब्रीदवाक्य */}
                      {showMotto && mottoText && (
                        <p className="text-[10.5px] font-bold text-slate-800 tracking-wider leading-none mb-0.5">
                          {mottoText.startsWith('।।') ? mottoText : `।। ${mottoText} ।।`}
                        </p>
                      )}

                      {/* संस्थेचे नाव */}
                      {showInstitution && institutionName && (
                        <h3 className="text-xs sm:text-[13px] font-black text-slate-900 tracking-wide leading-tight mb-0.5">
                          {institutionName}
                        </h3>
                      )}

                      {/* शाळेचे नाव - bold मोठ्या अक्षरात */}
                      <h1 className="text-lg sm:text-[21px] font-black text-slate-950 tracking-tight leading-snug">
                        {school?.name?.trim() || 'शाळेचे नाव'}
                      </h1>

                      {/* पत्ता आणि UDISE क्र. - ठळक bold अक्षरे */}
                      <p className="text-xs font-bold text-slate-950 leading-tight mt-0.5 whitespace-nowrap overflow-hidden text-ellipsis">
                        {school?.address ? `${school.address.trim()}` : ''}
                        {school?.address && school?.udiseNo ? ' • ' : ''}
                        {school?.udiseNo ? `UDISE क्र. : ${school.udiseNo.trim()}` : ''}
                      </p>
                    </div>

                    {/* ३. उजव्या बाजूला सममितीसाठी लोगो किंवा स्पेस */}
                    <div className="w-16 h-16 flex items-center justify-center flex-shrink-0">
                      {institution?.logoUrl && school?.logoUrl && institution.logoUrl !== school.logoUrl ? (
                        <img
                          src={school.logoUrl}
                          alt="शाळा लोगो"
                          className="w-14 h-14 object-contain rounded"
                          crossOrigin="anonymous"
                        />
                      ) : displayLogo ? (
                        <img
                          src={displayLogo}
                          alt="लोगो"
                          className="w-14 h-14 object-contain rounded opacity-90"
                          crossOrigin="anonymous"
                        />
                      ) : (
                        <div className="w-14 h-14" />
                      )}
                    </div>
                  </div>
                </div>

                {/* डिजिटल टाचण वही माहिती पट्टी (एका सरळ रेषेत) */}
                <div className="border border-slate-900 bg-slate-50 my-1 overflow-hidden flex-shrink-0">
                  <div className="text-center py-0.5 bg-slate-100 border-b border-slate-900">
                    <h2 className="text-xs sm:text-sm font-black text-slate-950 tracking-wider uppercase">
                      डिजिटल टाचण वही (DAILY LESSON PLAN)
                    </h2>
                  </div>

                  <div className="flex flex-row items-center justify-between text-[11px] font-bold text-slate-900 px-3 py-1 whitespace-nowrap bg-white gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-700 font-semibold text-xs">शिक्षकाचे नाव :</span>
                      <span className="font-black text-indigo-950 text-sm sm:text-base">{sheet.teacherName}</span>
                    </div>

                    <div className="flex items-center gap-3 px-3 py-0.5 rounded bg-slate-50 border border-slate-400">
                      <div className="flex items-center gap-1">
                        <span className="text-slate-700 font-semibold text-xs">वार :</span>
                        <span className="font-black text-slate-950 text-xs sm:text-sm">{dayOfWeek}</span>
                      </div>
                      <span className="text-slate-400 font-bold">|</span>
                      <div className="flex items-center gap-1">
                        <span className="text-slate-700 font-semibold text-xs">दिनांक :</span>
                        <span className="font-black text-slate-950 text-xs sm:text-sm">{formatMarathiDate(date)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-700 font-semibold text-xs">शैक्षणिक वर्ष :</span>
                      <span className="font-black text-slate-950 text-xs sm:text-sm">{school?.academicYear || '2026-2027'}</span>
                    </div>
                  </div>
                </div>

                {/* सर्व ९ तासिका तक्ता (वाढीव उंची, मोठा व स्पष्ट फॉन्ट, अचूक A4 फिटिंग) */}
                <div className="w-full flex-grow flex flex-col justify-start overflow-hidden my-0.5">
                  <table className="w-full border-collapse border border-slate-900 text-xs table-fixed">
                    <thead>
                      <tr className="bg-slate-200 text-slate-950 font-black border-b-2 border-slate-900 text-center text-xs h-[25px]">
                        <th className="border border-slate-900 px-1 py-0.5 w-[5.5%] text-center font-black">तासिका</th>
                        <th className="border border-slate-900 px-1 py-0.5 w-[9.5%] text-center font-black">वर्ग व तुकडी</th>
                        <th className="border border-slate-900 px-1 py-0.5 w-[11%] text-center font-black">विषय</th>
                        <th className="border border-slate-900 px-2 py-0.5 w-[29%] text-left font-black">पाठ्यांश (घटक व उपघटक)</th>
                        <th className="border border-slate-900 px-2 py-0.5 w-[22%] text-left font-black">अध्ययन निष्पत्ती</th>
                        <th className="border border-slate-900 px-1.5 py-0.5 w-[11.5%] text-left font-black">अध्यापनतंत्र व पद्धती</th>
                        <th className="border border-slate-900 px-1.5 py-0.5 w-[11.5%] text-left font-black">उपयोगी साहित्य</th>
                      </tr>
                    </thead>
                    <tbody>
                      {periods.map((periodNo, pIdx) => {
                        const entry = entriesByPeriod.get(periodNo);
                        return (
                          <tr 
                            key={periodNo} 
                            className={`h-[48px] max-h-[48px] min-h-[48px] ${pIdx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}`}
                          >
                            {/* तासिका क्रमांक */}
                            <td className="border border-slate-900 text-center font-black bg-slate-100/70 align-middle py-0.5 px-1 h-[48px]">
                              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-200 border border-slate-500 font-black text-slate-950 text-xs sm:text-[13px] shadow-2xs">
                                {toMarathiDigits(periodNo)}
                              </span>
                            </td>

                            {/* वर्ग व तुकडी */}
                            <td className="border border-slate-900 px-1 py-0.5 text-center font-black text-xs sm:text-[12.5px] text-slate-950 align-middle h-[48px]">
                              {entry ? (
                                entry.className ? (
                                  entry.section && !entry.className.includes(entry.section)
                                    ? `${entry.className} (${entry.section})`
                                    : entry.className
                                ) : (entry.section || '—')
                              ) : '—'}
                            </td>

                            {/* विषय */}
                            <td className="border border-slate-900 px-1 py-0.5 font-black text-indigo-950 text-center text-xs sm:text-[12.5px] align-middle h-[48px]">
                              {entry?.subject ? entry.subject : '—'}
                            </td>

                            {/* पाठ्यांश (घटक व उपघटक) */}
                            <td className="border border-slate-900 px-2 py-0.5 align-middle text-slate-950 h-[48px]">
                              {entry && (entry.unitName || entry.content) ? (
                                <div className="max-h-[42px] overflow-hidden flex flex-col justify-center">
                                  {entry.unitName && (
                                    <p className="font-black text-slate-950 text-xs leading-tight truncate">
                                      {entry.unitName}
                                    </p>
                                  )}
                                  <p className="text-slate-950 font-semibold text-[11px] sm:text-[11.5px] leading-snug line-clamp-2">
                                    {entry.content || '—'}
                                  </p>
                                </div>
                              ) : (
                                <span className="text-slate-400 font-medium text-xs">—</span>
                              )}
                            </td>

                            {/* अध्ययन निष्पत्ती */}
                            <td className="border border-slate-900 px-2 py-0.5 align-middle text-[11px] sm:text-[11.5px] font-semibold leading-snug text-slate-950 h-[48px]">
                              {entry?.learningOutcomes ? (
                                <div className="max-h-[42px] overflow-hidden line-clamp-2">
                                  {entry.learningOutcomes}
                                </div>
                              ) : (
                                <span className="text-slate-400 font-medium text-xs">—</span>
                              )}
                            </td>

                            {/* अध्यापनतंत्र */}
                            <td className="border border-slate-900 px-1.5 py-0.5 align-middle text-[11px] sm:text-[11.5px] font-semibold leading-snug text-slate-950 h-[48px]">
                              {entry?.methods ? (
                                <div className="max-h-[42px] overflow-hidden line-clamp-2">
                                  {entry.methods}
                                </div>
                              ) : (
                                <span className="text-slate-400 font-medium text-xs">—</span>
                              )}
                            </td>

                            {/* उपयोगी साहित्य */}
                            <td className="border border-slate-900 px-1.5 py-0.5 align-middle text-[11px] sm:text-[11.5px] font-semibold leading-snug text-slate-950 h-[48px]">
                              {entry?.materials ? (
                                <div className="max-h-[42px] overflow-hidden line-clamp-2">
                                  {entry.materials}
                                </div>
                              ) : (
                                <span className="text-slate-400 font-medium text-xs">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* मुख्याध्यापक शेरा व स्वाक्षरी विभाग (शिक्षक व मुख्याध्यापक स्वाक्षरी तंतोतंत एकाच ओळीत) */}
                <div className="mt-1 border border-slate-900 p-2 bg-slate-50/80 flex-shrink-0 h-[92px] min-h-[92px] flex flex-col justify-between">
                  {/* १. मुख्याध्यापकांचा शेरा (वरून संपूर्ण पट्टी) */}
                  <div className="flex items-center gap-2 px-2.5 py-0.5 bg-white border border-slate-300 rounded text-[10.5px] text-slate-900 shadow-2xs">
                    <span className="font-black text-slate-950 whitespace-nowrap text-xs flex items-center gap-1">
                      <span>मुख्याध्यापकांचा शेरा :</span>
                    </span>
                    <div className="flex-1 overflow-hidden">
                      {hmRemarkText ? (
                        <span className="text-slate-900 font-bold italic truncate block">
                          &ldquo;{hmRemarkText}&rdquo; <span className="not-italic text-[10px] text-slate-700 font-semibold ml-1">— {hmNameText}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 italic text-[9.5px]">
                          नोंद / मार्गदर्शन / शेरा (हस्ते नोंदविण्यासाठी रिक्त जागा)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* २. शिक्षक स्वाक्षरी, शाळेचा शिक्का व मुख्याध्यापक स्वाक्षरी - तंतोतंत एकाच ओळीत (स्वाक्षरीसाठी जागा मजकूर नको) */}
                  <div className="flex items-end justify-between px-6 pt-1">
                    {/* शिक्षकाची स्वाक्षरी (डावीकडे - फक्त स्वाक्षरी, नाव नको, स्वाक्षरीची जागा असा मजकूर नको) */}
                    <div className="flex flex-col items-center justify-end text-center w-64">
                      {/* स्वाक्षरी किंवा कोरी जागा */}
                      <div className="h-7 flex items-center justify-center">
                        {sheet.teacherSigned && sheet.teacherSignature ? (
                          <span className="text-sm font-serif italic text-indigo-900 border border-indigo-200 bg-indigo-50/60 px-3 py-0.5 rounded font-bold">
                            {sheet.teacherSignature}
                          </span>
                        ) : null}
                      </div>

                      {/* स्वाक्षरी रेघ */}
                      <div className="w-56 border-b-2 border-slate-900 my-1"></div>

                      {/* फक्त शिक्षकाची स्वाक्षरी (एकाच ओळीत) */}
                      <p className="font-black text-slate-950 text-xs sm:text-[13px] tracking-wide leading-none whitespace-nowrap">
                        शिक्षकाची स्वाक्षरी
                      </p>
                    </div>

                    {/* शाळेचा शिक्का (मध्यभागी) */}
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-28 h-[46px] border-2 border-dashed border-slate-400 rounded bg-white flex flex-col items-center justify-center text-center p-0.5 shadow-2xs">
                        <span className="text-[9px] font-black text-slate-800 leading-tight">शाळेचा शिक्का</span>
                        <span className="text-[7.5px] text-slate-500">(येथे मारावा)</span>
                      </div>
                    </div>

                    {/* मुख्याध्यापक स्वाक्षरी (उजवीकडे - फक्त स्वाक्षरी, नाव नको, स्वाक्षरीची जागा असा मजकूर नको) */}
                    <div className="flex flex-col items-center justify-end text-center w-64">
                      {/* स्वाक्षरी किंवा कोरी जागा */}
                      <div className="h-7 flex items-center justify-center">
                        {sheet.hmApproved && sheet.hmSignature ? (
                          <span className="text-sm font-serif italic text-emerald-900 border border-emerald-200 bg-emerald-50/60 px-3 py-0.5 rounded font-bold">
                            {sheet.hmSignature}
                          </span>
                        ) : null}
                      </div>

                      {/* स्वाक्षरी रेघ */}
                      <div className="w-56 border-b-2 border-slate-900 my-1"></div>

                      {/* फक्त मुख्याध्यापक स्वाक्षरी (एकाच ओळीत) */}
                      <p className="font-black text-slate-950 text-xs sm:text-[13px] tracking-wide leading-none whitespace-nowrap">
                        मुख्याध्यापक स्वाक्षरी
                      </p>
                    </div>
                  </div>
                </div>

                {/* शासकीय तळटीप */}
                <div className="mt-0.5 text-center text-[8.5px] text-slate-600 font-medium flex-shrink-0">
                  शासकीय नियमानुसार डिजिटल टाचण वही • सर्व ९ तासिका अधिकृत नमुना प्रत
                </div>
              </div>
            );
          })}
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
