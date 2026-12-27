package com.carracingtest.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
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
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends Activity {

    private static final String APP_URL = "https://appassets.androidplatform.net/index.html";
    private static final String DEFAULT_BANNER_ID = "ca-app-pub-7281786492717514/1149755392";
    private static final String DEFAULT_INTERSTITIAL_ID = "ca-app-pub-7281786492717514/7332020360";
    private static final String DEFAULT_REWARDED_ID = "ca-app-pub-7281786492717514/6846924305";
    private static final String DEFAULT_REWARDED_INTERSTITIAL_ID = "ca-app-pub-7281786492717514/7585290909";

    private LinearLayout rootLayout;
    private WebView webView;
    private AdView bannerView;

    private volatile InterstitialAd interstitialAd;
    private volatile RewardedAd rewardedAd;
    private volatile RewardedInterstitialAd rewardedInterstitialAd;
    private boolean adsInitialized = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        rootLayout = new LinearLayout(this);
        rootLayout.setOrientation(LinearLayout.VERTICAL);
        rootLayout.setBackgroundColor(Color.parseColor("#0d121c"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#0d121c"));
        // Keep LAYER_TYPE_NONE on hardware-accelerated window so WebGL renders directly on GPU surface
        webView.setLayerType(View.LAYER_TYPE_NONE, null);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setHapticFeedbackEnabled(false);
        webView.setLongClickable(false);
        webView.setOnLongClickListener(v -> true);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                WebResourceResponse response = assetLoader.shouldInterceptRequest(url);
                if (response != null && url != null && "appassets.androidplatform.net".equals(url.getHost())) {
                    String mime = resolveMimeType(url.getPath(), response.getMimeType());
                    if (mime != null) {
                        response.setMimeType(mime);
                    }
                    Map<String, String> headers = new HashMap<>();
                    if (response.getResponseHeaders() != null) {
                        headers.putAll(response.getResponseHeaders());
                    }
                    headers.put("Access-Control-Allow-Origin", "*");
                    response.setResponseHeaders(headers);
                }
                return response;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String host = request.getUrl().getHost();
                return host != null && !host.equals("appassets.androidplatform.net");
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (view != null) {
                    view.loadUrl(APP_URL);
                }
                return true;
            }
        });

        webView.addJavascriptInterface(new AndroidAdMobBridge(), "AndroidAdMob");
        webView.addJavascriptInterface(new AndroidPlatformBridge(), "AndroidPlatform");

        LinearLayout.LayoutParams webParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                0,
                1.0f
        );
        rootLayout.addView(webView, webParams);
        setContentView(rootLayout);
        hideSystemBars();

        webView.loadUrl(APP_URL);
        webView.postDelayed(this::initMobileAds, 350);
    }

    private static String resolveMimeType(String path, String fallback) {
        if (path == null) return fallback;
        String lower = path.toLowerCase(Locale.US);
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".woff2")) return "font/woff2";
        return fallback;
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemBars();
        }
    }

    @SuppressWarnings("deprecation")
    private void hideSystemBars() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                controller.setSystemBarsBehavior(
                        WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                );
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
            );
        }
    }

    private void initMobileAds() {
        if (adsInitialized) return;
        adsInitialized = true;
        try {
            MobileAds.initialize(this, initializationStatus -> {
                loadInterstitialInternal(DEFAULT_INTERSTITIAL_ID);
                loadRewardedInternal(DEFAULT_REWARDED_ID);
                loadRewardedInterstitialInternal(DEFAULT_REWARDED_INTERSTITIAL_ID);
            });
        } catch (Throwable ignored) {
            // Do not block gameplay if Google Play Services / Ads SDK cannot initialize on device
        }
    }

    private void showBannerInternal(String adUnitId) {
        String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_BANNER_ID : adUnitId;
        runOnUiThread(() -> {
            try {
                if (bannerView == null) {
                    bannerView = new AdView(this);
                    bannerView.setAdSize(AdSize.BANNER);
                    bannerView.setAdUnitId(unitId);
                    LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                            LinearLayout.LayoutParams.WRAP_CONTENT,
                            LinearLayout.LayoutParams.WRAP_CONTENT
                    );
                    params.gravity = Gravity.CENTER_HORIZONTAL;
                    rootLayout.addView(bannerView, params);
                    bannerView.loadAd(new AdRequest.Builder().build());
                }
                bannerView.setVisibility(View.VISIBLE);
            } catch (Throwable ignored) {
                // Keep UI clear if banner fails to initialize
            }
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
        runOnUiThread(() -> {
            try {
                InterstitialAd.load(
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
                );
            } catch (Throwable ignored) {
                interstitialAd = null;
            }
        });
    }

    private void loadRewardedInternal(String adUnitId) {
        String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_REWARDED_ID : adUnitId;
        runOnUiThread(() -> {
            try {
                RewardedAd.load(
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
                );
            } catch (Throwable ignored) {
                rewardedAd = null;
            }
        });
    }

    private void loadRewardedInterstitialInternal(String adUnitId) {
        String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_REWARDED_INTERSTITIAL_ID : adUnitId;
        runOnUiThread(() -> {
            try {
                RewardedInterstitialAd.load(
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
                );
            } catch (Throwable ignored) {
                rewardedInterstitialAd = null;
            }
        });
    }

    private class AndroidPlatformBridge {

        @JavascriptInterface
        public void setLandscape(boolean landscape) {
            runOnUiThread(() -> {
                setRequestedOrientation(
                        landscape
                                ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                                : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
                );
                hideSystemBars();
            });
        }

        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(MainActivity.this::finish);
        }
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
        hideSystemBars();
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
        if (webView != null) {
            webView.evaluateJavascript(
                    "(function(){if(window.__onAndroidBack){return window.__onAndroidBack();}return false;})()",
                    value -> {
                        if (!"true".equals(value)) {
                            if (webView != null && webView.canGoBack()) {
                                webView.goBack();
                            } else {
                                finish();
                            }
                        }
                    }
            );
        } else {
            super.onBackPressed();
        }
    }
}
