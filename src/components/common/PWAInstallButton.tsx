import React, { useState } from 'react';
import { Download, Smartphone, Apple, X, CheckCircle2, Share2, PlusSquare, ArrowRight } from 'lucide-react';
import { usePWAInstall } from '../../utils/usePWAInstall.ts';

interface PWAInstallProps {
  className?: string;
  variant?: 'button' | 'banner' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallProps> = ({ 
  className = '', 
  variant = 'button' 
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [guidePlatform, setGuidePlatform] = useState<'ios' | 'android'>('android');

  // If already installed and running standalone, do not show
  if (isInstalled) {
    return null;
  }

  const handleAndroidClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setGuidePlatform('android');
      setShowGuideModal(true);
    }
  };

  const handleIOSClick = () => {
    setGuidePlatform('ios');
    setShowGuideModal(true);
  };

  return (
    <>
      {variant === 'card' ? (
        <div className={`p-4 rounded-2xl bg-gradient-to-r from-indigo-900/60 to-purple-900/60 border border-indigo-500/30 text-white shadow-lg ${className}`}>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
              <Smartphone size={22} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white leading-tight">
                मोबाईल ॲप म्हणून इन्स्टॉल करा
              </h4>
              <p className="text-xs text-indigo-200 mt-0.5">
                Android फोन किंवा iPhone वर डायरेक्ट अ‍ॅप सुरू करा
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleAndroidClick}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md transition cursor-pointer active:scale-95"
            >
              <Smartphone size={16} />
              <span>Android वर इन्स्टॉल</span>
            </button>

            <button
              type="button"
              onClick={handleIOSClick}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-600 shadow-md transition cursor-pointer active:scale-95"
            >
              <Apple size={16} className="text-slate-200" />
              <span>iPhone वर इन्स्टॉल</span>
            </button>
          </div>
        </div>
      ) : variant === 'banner' ? (
        <div className={`flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-indigo-950/80 border border-indigo-700/50 text-white ${className}`}>
          <div className="flex items-center gap-2.5">
            <Smartphone size={18} className="text-amber-400 shrink-0" />
            <span className="text-xs font-medium text-slate-200">
              हे अ‍ॅप Android व iPhone वर थेट इन्स्टॉल करता येते
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAndroidClick}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer"
            >
              <Smartphone size={14} />
              <span>Android</span>
            </button>
            <button
              type="button"
              onClick={handleIOSClick}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-600 transition cursor-pointer"
            >
              <Apple size={14} />
              <span>iPhone</span>
            </button>
          </div>
        </div>
      ) : (
        <div className={`inline-flex items-center gap-1.5 ${className}`}>
          <button
            type="button"
            onClick={isIOS ? handleIOSClick : handleAndroidClick}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md transition cursor-pointer"
            title="मोबाईलमध्ये ॲप इन्स्टॉल करा"
          >
            <Download size={14} />
            <span>{isIOS ? 'iPhone वर इन्स्टॉल' : 'अ‍ॅप इन्स्टॉल करा'}</span>
          </button>
        </div>
      )}

      {/* Installation Instruction Modal for Android & iPhone */}
      {showGuideModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden transform transition-all my-6 text-slate-800">
            {/* Header */}
            <div className="relative bg-gradient-to-r from-indigo-900 to-slate-900 text-white p-5">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="absolute top-4 right-4 p-1.5 text-slate-300 hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition cursor-pointer"
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
                  {guidePlatform === 'ios' ? <Apple size={22} /> : <Smartphone size={22} />}
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {guidePlatform === 'ios' ? 'iPhone / iPad वर इन्स्टॉल करा' : 'Android वर इन्स्टॉल करा'}
                  </h3>
                  <p className="text-xs text-indigo-200">
                    Play Store / App Store शिवाय थेट होम स्क्रीनवर अ‍ॅप सुरू करा
                  </p>
                </div>
              </div>

              {/* Platform Switcher */}
              <div className="mt-4 flex rounded-xl bg-slate-950/60 p-1 border border-white/10">
                <button
                  type="button"
                  onClick={() => setGuidePlatform('android')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                    guidePlatform === 'android' ? 'bg-emerald-600 text-white shadow' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Smartphone size={14} />
                  <span>Android मार्गदर्शक</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGuidePlatform('ios')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                    guidePlatform === 'ios' ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Apple size={14} />
                  <span>iPhone (iOS) मार्गदर्शक</span>
                </button>
              </div>
            </div>

            {/* Guide Steps */}
            <div className="p-5 space-y-4">
              {guidePlatform === 'ios' ? (
                <div className="space-y-3.5">
                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-indigo-50 border border-indigo-100">
                    <div className="w-7 h-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      १
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <span>Safari ब्राउझरमध्ये उघडा आणि 'Share' वर टॅप करा</span>
                        <Share2 size={14} className="text-indigo-600" />
                      </h5>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                        iPhone च्या Safari खालील पट्टीमध्ये असलेला चौकोनी बाण (Share आयकॉन) दाबा.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-indigo-50 border border-indigo-100">
                    <div className="w-7 h-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      २
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <span>'Add to Home Screen' पर्याय निवडा</span>
                        <PlusSquare size={14} className="text-indigo-600" />
                      </h5>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                        खाली स्क्रोल करून <strong>"Add to Home Screen"</strong> (होम स्क्रीनवर जोडा) या पर्यायावर क्लिक करा.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-emerald-50 border border-emerald-100">
                    <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      ३
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                        <span>'Add' वर क्लिक करा</span>
                        <CheckCircle2 size={14} className="text-emerald-600" />
                      </h5>
                      <p className="text-[11px] text-emerald-700 mt-0.5 leading-relaxed">
                        उजव्या कोपऱ्यात <strong>"Add"</strong> दाबा. आपल्या iPhone च्या होम स्क्रीनवर <strong>'डिजिटल टाचण वही'</strong> चे ॲप आयकॉन दिसेल!
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {isInstallable && (
                    <button
                      type="button"
                      onClick={async () => {
                        const success = await install();
                        if (success) setShowGuideModal(false);
                      }}
                      className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition cursor-pointer mb-2"
                    >
                      <Download size={16} />
                      <span>आता थेट इन्स्टॉल करा (Click to Install)</span>
                    </button>
                  )}

                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="w-7 h-7 rounded-xl bg-slate-700 text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      १
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-slate-900">
                        Chrome किंवा ब्राउझर मेनू (तीन ठिपके) उघडा
                      </h5>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                        ब्राउझरच्या उजव्या वरच्या कोपऱ्यातील तीन ठिपक्यांच्या मेनूवर ( ⋮ ) टॅप करा.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="w-7 h-7 rounded-xl bg-slate-700 text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      २
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <span>'Install App' किंवा 'Add to Home screen' निवडा</span>
                        <Smartphone size={14} className="text-emerald-600" />
                      </h5>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                        मेनूमधील <strong>"Install app"</strong> किंवा <strong>"होम स्क्रीनवर जोडा"</strong> वर क्लिक करा.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-emerald-50 border border-emerald-100">
                    <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      ३
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                        <span>'Install' पुष्टी करा</span>
                        <CheckCircle2 size={14} className="text-emerald-600" />
                      </h5>
                      <p className="text-[11px] text-emerald-700 mt-0.5 leading-relaxed">
                        पॉपअपमध्ये 'Install' दाबा. ॲप तुमच्या मोबाईलच्या ॲप ड्रॉवरमध्ये व मुख्य स्क्रीनवर इन्स्टॉल होईल.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Benefits */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                  <CheckCircle2 size={13} />
                  फुल स्क्रीन मोड
                </span>
                <span className="flex items-center gap-1 text-indigo-600 font-semibold">
                  <CheckCircle2 size={13} />
                  वेगवान उघडणे
                </span>
                <span className="flex items-center gap-1 text-amber-600 font-semibold">
                  <CheckCircle2 size={13} />
                  कमी डेटा वापर
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
              >
                समजले (बंद करा)
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
