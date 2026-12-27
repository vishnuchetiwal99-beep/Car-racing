package com.carracingtest.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import androidx.webkit.WebViewAssetLoader;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAd;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAdLoadCallback;

public class MainActivity extends Activity {

    private static final String APP_URL = "https://appassets.androidplatform.net/index.html";
    private static final String DEFAULT_BANNER_ID = "ca-app-pub-7281786492717514/1149755392";
    private static final String DEFAULT_INTERSTITIAL_ID = "ca-app-pub-7281786492717514/7332020360";
    private static final String DEFAULT_REWARDED_ID = "ca-app-pub-7281786492717514/6846924305";
    private static final String DEFAULT_REWARDED_INTERSTITIAL_ID = "ca-app-pub-7281786492717514/7585290909";

    private FrameLayout rootLayout;
    private WebView webView;
    private AdView bannerView;

    private InterstitialAd interstitialAd;
    private RewardedAd rewardedAd;
    private RewardedInterstitialAd rewardedInterstitialAd;
    private boolean adsInitialized = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        rootLayout = new FrameLayout(this);
        rootLayout.setBackgroundColor(Color.parseColor("#0d121c"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#0d121c"));

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String host = request.getUrl().getHost();
                return host != null && !host.equals("appassets.androidplatform.net");
            }
        });

        webView.addJavascriptInterface(new AndroidAdMobBridge(), "AndroidAdMob");

        rootLayout.addView(
                webView,
                new FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.MATCH_PARENT,
                        FrameLayout.LayoutParams.MATCH_PARENT
                )
        );
        setContentView(rootLayout);

        initMobileAds();
        webView.loadUrl(APP_URL);
    }

    private void initMobileAds() {
        if (adsInitialized) return;
        adsInitialized = true;
        MobileAds.initialize(this, initializationStatus -> {
            loadInterstitialInternal(DEFAULT_INTERSTITIAL_ID);
            loadRewardedInternal(DEFAULT_REWARDED_ID);
            loadRewardedInterstitialInternal(DEFAULT_REWARDED_INTERSTITIAL_ID);
        });
    }

    private void showBannerInternal(String adUnitId) {
        String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_BANNER_ID : adUnitId;
        runOnUiThread(() -> {
            if (bannerView == null) {
                bannerView = new AdView(this);
                bannerView.setAdSize(AdSize.BANNER);
                bannerView.setAdUnitId(unitId);
                FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.WRAP_CONTENT,
                        FrameLayout.LayoutParams.WRAP_CONTENT,
                        Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL
                );
                rootLayout.addView(bannerView, params);
                bannerView.loadAd(new AdRequest.Builder().build());
            }
            bannerView.setVisibility(View.VISIBLE);
        });
    }

    private void hideBannerInternal() {
        runOnUiThread(() -> {
            if (bannerView != null) {
                bannerView.setVisibility(View.GONE);
            }
        });
    }

    private void loadInterstitialInternal(String adUnitId) {
        String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_INTERSTITIAL_ID : adUnitId;
        runOnUiThread(() -> InterstitialAd.load(
                this,
                unitId,
                new AdRequest.Builder().build(),
                new InterstitialAdLoadCallback() {
                    @Override
                    public void onAdLoaded(InterstitialAd ad) {
                        interstitialAd = ad;
                    }

                    @Override
                    public void onAdFailedToLoad(LoadAdError error) {
                        interstitialAd = null;
                    }
                }
        ));
    }

    private void loadRewardedInternal(String adUnitId) {
        String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_REWARDED_ID : adUnitId;
        runOnUiThread(() -> RewardedAd.load(
                this,
                unitId,
                new AdRequest.Builder().build(),
                new RewardedAdLoadCallback() {
                    @Override
                    public void onAdLoaded(RewardedAd ad) {
                        rewardedAd = ad;
                    }

                    @Override
                    public void onAdFailedToLoad(LoadAdError error) {
                        rewardedAd = null;
                    }
                }
        ));
    }

    private void loadRewardedInterstitialInternal(String adUnitId) {
        String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_REWARDED_INTERSTITIAL_ID : adUnitId;
        runOnUiThread(() -> RewardedInterstitialAd.load(
                this,
                unitId,
                new AdRequest.Builder().build(),
                new RewardedInterstitialAdLoadCallback() {
                    @Override
                    public void onAdLoaded(RewardedInterstitialAd ad) {
                        rewardedInterstitialAd = ad;
                    }

                    @Override
                    public void onAdFailedToLoad(LoadAdError error) {
                        rewardedInterstitialAd = null;
                    }
                }
        ));
    }

    private class AndroidAdMobBridge {

        @JavascriptInterface
        public void initialize(String appId) {
            runOnUiThread(MainActivity.this::initMobileAds);
        }

        @JavascriptInterface
        public void showBanner(String adUnitId) {
            showBannerInternal(adUnitId);
        }

        @JavascriptInterface
        public void hideBanner() {
            hideBannerInternal();
        }

        @JavascriptInterface
        public void loadInterstitial(String adUnitId) {
            loadInterstitialInternal(adUnitId);
        }

        @JavascriptInterface
        public boolean showInterstitial(String adUnitId) {
            if (interstitialAd == null) {
                loadInterstitialInternal(adUnitId);
                return false;
            }
            String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_INTERSTITIAL_ID : adUnitId;
            runOnUiThread(() -> {
                InterstitialAd ad = interstitialAd;
                interstitialAd = null;
                if (ad != null) {
                    ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                        @Override
                        public void onAdDismissedFullScreenContent() {
                            loadInterstitialInternal(unitId);
                        }

                        @Override
                        public void onAdFailedToShowFullScreenContent(AdError error) {
                            loadInterstitialInternal(unitId);
                        }
                    });
                    ad.show(MainActivity.this);
                }
            });
            return true;
        }

        @JavascriptInterface
        public void loadRewarded(String adUnitId) {
            loadRewardedInternal(adUnitId);
        }

        @JavascriptInterface
        public boolean showRewarded(String adUnitId) {
            if (rewardedAd == null) {
                loadRewardedInternal(adUnitId);
                return false;
            }
            String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_REWARDED_ID : adUnitId;
            runOnUiThread(() -> {
                RewardedAd ad = rewardedAd;
                rewardedAd = null;
                if (ad != null) {
                    ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                        @Override
                        public void onAdDismissedFullScreenContent() {
                            loadRewardedInternal(unitId);
                        }

                        @Override
                        public void onAdFailedToShowFullScreenContent(AdError error) {
                            loadRewardedInternal(unitId);
                        }
                    });
                    ad.show(MainActivity.this, rewardItem -> {
                        // Reward granted via native AdMob callback
                    });
                }
            });
            return true;
        }

        @JavascriptInterface
        public void loadRewardedInterstitial(String adUnitId) {
            loadRewardedInterstitialInternal(adUnitId);
        }

        @JavascriptInterface
        public boolean showRewardedInterstitial(String adUnitId) {
            if (rewardedInterstitialAd == null) {
                loadRewardedInterstitialInternal(adUnitId);
                return false;
            }
            String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_REWARDED_INTERSTITIAL_ID : adUnitId;
            runOnUiThread(() -> {
                RewardedInterstitialAd ad = rewardedInterstitialAd;
                rewardedInterstitialAd = null;
                if (ad != null) {
                    ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                        @Override
                        public void onAdDismissedFullScreenContent() {
                            loadRewardedInterstitialInternal(unitId);
                        }

                        @Override
                        public void onAdFailedToShowFullScreenContent(AdError error) {
                            loadRewardedInterstitialInternal(unitId);
                        }
                    });
                    ad.show(MainActivity.this, rewardItem -> {
                        // Reward granted via native AdMob callback
                    });
                }
            });
            return true;
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (bannerView != null) bannerView.resume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onPause() {
        if (bannerView != null) bannerView.pause();
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (bannerView != null) {
            bannerView.destroy();
            bannerView = null;
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
