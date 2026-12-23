import React, { useEffect, useState } from 'react';
import { X, Gift, PlayCircle, CheckCircle2, ShieldAlert, Loader2 } from 'lucide-react';
import { AD_CONFIG } from '../../config/ads.ts';

interface RewardedAdModalProps {
  isOpen: boolean;
  actionLabel?: string;
  onRewardEarned: () => void;
  onClose: () => void;
}

export const RewardedAdModal: React.FC<RewardedAdModalProps> = ({
  isOpen,
  actionLabel = 'PDF डाऊनलोड करा',
  onRewardEarned,
  onClose,
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(AD_CONFIG.WEB_PREVIEW_DURATION_SECONDS);
  const [rewardUnlocked, setRewardUnlocked] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSecondsLeft(AD_CONFIG.WEB_PREVIEW_DURATION_SECONDS);
      setRewardUnlocked(false);
      return;
    }

    setSecondsLeft(AD_CONFIG.WEB_PREVIEW_DURATION_SECONDS);
    setRewardUnlocked(false);

    const timer = window.setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setRewardUnlocked(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isOpen]);

  // Trigger reward automatically shortly after countdown finishes
  useEffect(() => {
    if (!isOpen || !rewardUnlocked) return;
    const doneTimer = window.setTimeout(() => {
      onRewardEarned();
    }, 600);
    return () => window.clearTimeout(doneTimer);
  }, [isOpen, rewardUnlocked, onRewardEarned]);

  if (!isOpen) return null;

  const total = AD_CONFIG.WEB_PREVIEW_DURATION_SECONDS;
  const progressPct = Math.min(100, Math.round(((total - secondsLeft) / total) * 100));

  return (
    <div
      className="no-print fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Rewarded Advertisement"
      data-ad-unit-id={AD_CONFIG.REWARDED_AD_UNIT_ID}
    >
      <div className="w-full max-w-md bg-slate-900 text-white rounded-3xl border border-amber-400/30 shadow-2xl overflow-hidden">
        {/* Top Ad Status Bar */}
        <div className="flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] font-bold uppercase tracking-wider">
              {AD_CONFIG.IS_TEST_AD_UNIT ? 'Test Ad' : 'Ad'}
            </span>
            <span className="text-xs font-semibold text-slate-300">
              {rewardUnlocked ? 'बक्षीस मिळाले!' : `${secondsLeft} सेकंदात पूर्ण होईल`}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            title="बंद करा"
          >
            <X size={18} />
          </button>
        </div>

        {/* Ad Content Preview */}
        <div className="p-6 text-center space-y-4">
          <div className="flex items-center justify-center">
            <div className="relative">
              <img
                src="/assets/aistudio/Digital_Notebook_Marathi_App_Icon_c69137f9.png"
                alt="डिजिटल टाचण वही"
                className="w-24 h-24 rounded-2xl object-cover shadow-xl border-2 border-amber-400/50"
              />
              <div className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-indigo-600 border-2 border-slate-900 flex items-center justify-center shadow-lg">
                {rewardUnlocked ? (
                  <CheckCircle2 size={20} className="text-emerald-300" />
                ) : (
                  <PlayCircle size={20} className="text-amber-300 animate-pulse" />
                )}
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-lg font-black text-white tracking-tight">
              डिजिटल टाचण वही
            </h4>
            <p className="text-xs text-slate-300 mt-1">
              {rewardUnlocked
                ? 'जाहिरात पूर्ण झाली! आपली फाईल तयार होत आहे...'
                : 'लहान जाहिरात पूर्ण झाल्यावर आपले डाऊनलोड लगेच सुरू होईल.'}
            </p>
          </div>

          {/* Configured AdMob Unit ID Info */}
          <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 text-left space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
              <Gift size={14} />
              <span>Google AdMob Rewarded Ad Unit</span>
            </div>
            <p className="text-[11px] font-mono text-emerald-300 break-all select-all">
              {AD_CONFIG.REWARDED_AD_UNIT_ID}
            </p>
            <p className="text-[10px] text-slate-400 leading-relaxed flex items-start gap-1">
              <ShieldAlert size={12} className="shrink-0 mt-0.5 text-slate-500" />
              <span>
                वेब ब्राउझरवर हा चाचणी प्रीव्ह्यू दाखवला जातो. Android/iOS अ‍ॅप (AdMob SDK / WebView bridge) मध्ये हीच ID खरी AdMob Rewarded जाहिरात चालवते.
              </span>
            </p>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  rewardUnlocked
                    ? 'bg-emerald-500'
                    : 'bg-gradient-to-r from-amber-400 to-indigo-500'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
              <span>{rewardUnlocked ? 'पूर्ण झाले ✓' : 'Rewarded Ad सुरू आहे...'}</span>
              <span>{progressPct}%</span>
            </div>
          </div>

          {/* Footer Action */}
          <div className="pt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
            >
              रद्द करा
            </button>
            <button
              type="button"
              disabled={!rewardUnlocked}
              onClick={onRewardEarned}
              className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 text-white text-xs font-bold transition cursor-pointer disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5"
            >
              {rewardUnlocked ? (
                <>
                  <CheckCircle2 size={15} />
                  <span>{actionLabel}</span>
                </>
              ) : (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>प्रतीक्षा करा ({secondsLeft}s)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
