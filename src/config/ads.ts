/**
 * Google AdMob Advertisement Configuration
 *
 * NOTE: `ca-app-pub-3940256099942544/5224354917` is Google's official AdMob
 * Rewarded Ad TEST unit ID for Android / iOS apps.
 * - Inside a native wrapper (Android WebView / Capacitor with AdMob plugin),
 *   the app invokes the native rewarded ad SDK with this unit ID.
 * - Inside a standard web browser / PWA, a transparent test-ad preview modal
 *   runs so the full reward flow can be tested without console errors.
 */
export const AD_CONFIG = {
  REWARDED_AD_UNIT_ID: 'ca-app-pub-3940256099942544/5224354917',
  IS_TEST_AD_UNIT: true,
  WEB_PREVIEW_DURATION_SECONDS: 5,
} as const;

declare global {
  interface Window {
    AndroidAdBridge?: {
      showRewardedAd?: (adUnitId: string) => void;
    };
    onNativeRewardEarned?: () => void;
    onNativeRewardClosed?: () => void;
    AdMob?: {
      prepareRewardVideoAd?: (opts: { adId: string; autoShow?: boolean }) => Promise<void>;
      showRewardVideoAd?: () => Promise<void>;
    };
  }
}

/**
 * Attempts to launch a real native AdMob rewarded ad if running inside a mobile app wrapper.
 * Returns true if handled natively, false if the web preview modal should be shown.
 */
export function tryShowNativeRewardedAd(
  onRewardEarned: () => void,
  onClosed?: () => void
): boolean {
  if (typeof window === 'undefined') return false;

  // Custom Android WebView JavaScript interface bridge
  if (window.AndroidAdBridge && typeof window.AndroidAdBridge.showRewardedAd === 'function') {
    window.onNativeRewardEarned = () => {
      onRewardEarned();
      window.onNativeRewardEarned = undefined;
    };
    window.onNativeRewardClosed = () => {
      onClosed?.();
      window.onNativeRewardClosed = undefined;
    };
    window.AndroidAdBridge.showRewardedAd(AD_CONFIG.REWARDED_AD_UNIT_ID);
    return true;
  }

  // Capacitor / Cordova AdMob plugin bridge
  if (window.AdMob && typeof window.AdMob.prepareRewardVideoAd === 'function') {
    window.AdMob.prepareRewardVideoAd({
      adId: AD_CONFIG.REWARDED_AD_UNIT_ID,
      autoShow: true,
    })
      .then(() => {
        onRewardEarned();
      })
      .catch(() => {
        onClosed?.();
      });
    return true;
  }

  return false;
}
