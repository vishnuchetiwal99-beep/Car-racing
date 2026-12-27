export interface AdMobConfig {
  appId: string;
  bannerId: string;
  interstitialId: string;
  rewardedId: string;
  rewardedInterstitialId: string;
}

/**
 * Public Google AdMob identifiers for Car Racing Test.
 * Can be overridden at build time via VITE_ADMOB_* environment variables.
 * Note: AdMob serves live ads only inside a native Android/iOS wrapper
 * (Capacitor @capacitor-community/admob or an Android WebView bridge).
 */
export const ADMOB_CONFIG: AdMobConfig = {
  appId:
    import.meta.env.VITE_ADMOB_APP_ID ??
    'ca-app-pub-7281786492717514~8435338144',
  bannerId:
    import.meta.env.VITE_ADMOB_BANNER_ID ??
    'ca-app-pub-7281786492717514/1149755392',
  interstitialId:
    import.meta.env.VITE_ADMOB_INTERSTITIAL_ID ??
    'ca-app-pub-7281786492717514/7332020360',
  rewardedId:
    import.meta.env.VITE_ADMOB_REWARDED_ID ??
    'ca-app-pub-7281786492717514/6846924305',
  rewardedInterstitialId:
    import.meta.env.VITE_ADMOB_REWARDED_INTERSTITIAL_ID ??
    'ca-app-pub-7281786492717514/7585290909',
};

interface CapacitorAdMobPlugin {
  initialize(options?: {
    requestTrackingAuthorization?: boolean;
    initializeForTesting?: boolean;
  }): Promise<void>;
  showBanner(options: {
    adId: string;
    adSize?: string;
    position?: string;
    margin?: number;
    isTesting?: boolean;
  }): Promise<void>;
  hideBanner(): Promise<void>;
  removeBanner(): Promise<void>;
  prepareInterstitial(options: { adId: string; isTesting?: boolean }): Promise<void>;
  showInterstitial(): Promise<void>;
  prepareRewardVideoAd(options: { adId: string; isTesting?: boolean }): Promise<void>;
  showRewardVideoAd(): Promise<{ type?: string; amount?: number } | void>;
  prepareRewardInterstitialAd?(options: {
    adId: string;
    isTesting?: boolean;
  }): Promise<void>;
  showRewardInterstitialAd?(): Promise<{ type?: string; amount?: number } | void>;
}

interface AndroidAdMobBridge {
  initialize?(appId: string): void;
  showBanner?(adUnitId: string): void;
  hideBanner?(): void;
  loadInterstitial?(adUnitId: string): void;
  showInterstitial?(adUnitId: string): boolean | void;
  loadRewarded?(adUnitId: string): void;
  showRewarded?(adUnitId: string): boolean | void;
  loadRewardedInterstitial?(adUnitId: string): void;
  showRewardedInterstitial?(adUnitId: string): boolean | void;
}

declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      Plugins?: {
        AdMob?: CapacitorAdMobPlugin;
      };
    };
    AndroidAdMob?: AndroidAdMobBridge;
  }
}

function getCapacitorAdMob(): CapacitorAdMobPlugin | null {
  if (typeof window === 'undefined') return null;
  return window.Capacitor?.Plugins?.AdMob ?? null;
}

function getAndroidBridge(): AndroidAdMobBridge | null {
  if (typeof window === 'undefined') return null;
  return window.AndroidAdMob ?? null;
}

export function isNativeAdMobAvailable(): boolean {
  return getCapacitorAdMob() !== null || getAndroidBridge() !== null;
}

let initialized = false;
let bannerVisible = false;
let lastInterstitialMs = 0;
let interstitialReady = false;
let rewardedReady = false;
let rewardedInterstitialReady = false;

const INTERSTITIAL_COOLDOWN_MS = 45_000;

export async function initAdMob(): Promise<void> {
  if (initialized) return;
  const cap = getCapacitorAdMob();
  const android = getAndroidBridge();
  if (!cap && !android) return;

  initialized = true;
  try {
    if (cap) {
      await cap.initialize({
        requestTrackingAuthorization: false,
        initializeForTesting: false,
      });
      await Promise.allSettled([
        preloadInterstitial(),
        preloadRewarded(),
        preloadRewardedInterstitial(),
      ]);
    } else if (android) {
      android.initialize?.(ADMOB_CONFIG.appId);
      android.loadInterstitial?.(ADMOB_CONFIG.interstitialId);
      android.loadRewarded?.(ADMOB_CONFIG.rewardedId);
      android.loadRewardedInterstitial?.(ADMOB_CONFIG.rewardedInterstitialId);
      interstitialReady = true;
      rewardedReady = true;
      rewardedInterstitialReady = true;
    }
  } catch {
    initialized = false;
  }
}

async function preloadInterstitial(): Promise<void> {
  const cap = getCapacitorAdMob();
  if (!cap) return;
  try {
    await cap.prepareInterstitial({ adId: ADMOB_CONFIG.interstitialId });
    interstitialReady = true;
  } catch {
    interstitialReady = false;
  }
}

async function preloadRewarded(): Promise<void> {
  const cap = getCapacitorAdMob();
  if (!cap) return;
  try {
    await cap.prepareRewardVideoAd({ adId: ADMOB_CONFIG.rewardedId });
    rewardedReady = true;
  } catch {
    rewardedReady = false;
  }
}

async function preloadRewardedInterstitial(): Promise<void> {
  const cap = getCapacitorAdMob();
  if (!cap?.prepareRewardInterstitialAd) return;
  try {
    await cap.prepareRewardInterstitialAd({
      adId: ADMOB_CONFIG.rewardedInterstitialId,
    });
    rewardedInterstitialReady = true;
  } catch {
    rewardedInterstitialReady = false;
  }
}

export async function showBannerAd(): Promise<void> {
  if (bannerVisible) return;
  const cap = getCapacitorAdMob();
  const android = getAndroidBridge();
  if (!cap && !android) return;

  try {
    if (cap) {
      await cap.showBanner({
        adId: ADMOB_CONFIG.bannerId,
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
      });
    } else if (android?.showBanner) {
      android.showBanner(ADMOB_CONFIG.bannerId);
    }
    bannerVisible = true;
  } catch {
    bannerVisible = false;
  }
}

export async function hideBannerAd(): Promise<void> {
  if (!bannerVisible) return;
  const cap = getCapacitorAdMob();
  const android = getAndroidBridge();
  if (!cap && !android) return;

  try {
    if (cap) {
      await cap.hideBanner();
    } else if (android?.hideBanner) {
      android.hideBanner();
    }
  } catch {
    // Ignore native hide errors when banner is already dismissed
  } finally {
    bannerVisible = false;
  }
}

export async function showInterstitialAd(): Promise<boolean> {
  const cap = getCapacitorAdMob();
  const android = getAndroidBridge();
  if (!cap && !android) return false;

  const now = Date.now();
  if (now - lastInterstitialMs < INTERSTITIAL_COOLDOWN_MS) return false;

  try {
    if (cap) {
      if (!interstitialReady) {
        await preloadInterstitial();
      }
      if (!interstitialReady) return false;
      lastInterstitialMs = now;
      interstitialReady = false;
      await cap.showInterstitial();
      void preloadInterstitial();
      return true;
    }
    if (android?.showInterstitial) {
      lastInterstitialMs = now;
      const shown = android.showInterstitial(ADMOB_CONFIG.interstitialId);
      android.loadInterstitial?.(ADMOB_CONFIG.interstitialId);
      return shown !== false;
    }
  } catch {
    interstitialReady = false;
    void preloadInterstitial();
  }
  return false;
}

export async function showRewardedAd(): Promise<boolean> {
  const cap = getCapacitorAdMob();
  const android = getAndroidBridge();
  if (!cap && !android) return false;

  try {
    if (cap) {
      if (!rewardedReady) {
        await preloadRewarded();
      }
      if (!rewardedReady) return false;
      rewardedReady = false;
      await cap.showRewardVideoAd();
      void preloadRewarded();
      return true;
    }
    if (android?.showRewarded) {
      const earned = android.showRewarded(ADMOB_CONFIG.rewardedId);
      android.loadRewarded?.(ADMOB_CONFIG.rewardedId);
      return Boolean(earned);
    }
  } catch {
    rewardedReady = false;
    void preloadRewarded();
  }
  return false;
}

export async function showRewardedInterstitialAd(): Promise<boolean> {
  const cap = getCapacitorAdMob();
  const android = getAndroidBridge();
  if (!cap && !android) return false;

  try {
    if (cap?.showRewardInterstitialAd) {
      if (!rewardedInterstitialReady) {
        await preloadRewardedInterstitial();
      }
      if (!rewardedInterstitialReady) return false;
      rewardedInterstitialReady = false;
      await cap.showRewardInterstitialAd();
      void preloadRewardedInterstitial();
      return true;
    }
    if (android?.showRewardedInterstitial) {
      const earned = android.showRewardedInterstitial(
        ADMOB_CONFIG.rewardedInterstitialId
      );
      android.loadRewardedInterstitial?.(ADMOB_CONFIG.rewardedInterstitialId);
      return Boolean(earned);
    }
  } catch {
    rewardedInterstitialReady = false;
    void preloadRewardedInterstitial();
  }
  return false;
}
