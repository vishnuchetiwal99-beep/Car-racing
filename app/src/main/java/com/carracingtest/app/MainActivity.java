package com.carracingtest.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.TypedValue;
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
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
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
import java.io.PrintWriter;
import java.io.StringWriter;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends Activity {

    private static final String APP_URL = "https://appassets.androidplatform.net/index.html";
    private static final String DEFAULT_BANNER_ID = "ca-app-pub-7281786492717514/1149755392";
    private static final String DEFAULT_INTERSTITIAL_ID = "ca-app-pub-7281786492717514/7332020360";
    private static final String DEFAULT_REWARDED_ID = "ca-app-pub-7281786492717514/6846924305";
    private static final String DEFAULT_REWARDED_INTERSTITIAL_ID = "ca-app-pub-7281786492717514/7585290909";

    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private LinearLayout rootLayout;
    private WebView webView;
    private AdView bannerView;

    private volatile InterstitialAd interstitialAd;
    private volatile RewardedAd rewardedAd;
    private volatile RewardedInterstitialAd rewardedInterstitialAd;
    private volatile boolean adsInitializeStarted = false;
    private volatile boolean adsSdkReady = false;
    private volatile boolean bannerWanted = false;
    private volatile String pendingBannerUnitId = DEFAULT_BANNER_ID;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        try {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                WindowManager.LayoutParams lp = getWindow().getAttributes();
                lp.layoutInDisplayCutoutMode =
                        WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                getWindow().setAttributes(lp);
            }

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
            settings.setTextZoom(100);

            final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                    .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
                    .build();

            webView.setWebChromeClient(new WebChromeClient());
            webView.setWebViewClient(new WebViewClient() {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    try {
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
                    } catch (Throwable ignored) {
                        return null;
                    }
                }

                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    try {
                        String host = request.getUrl().getHost();
                        return host != null && !host.equals("appassets.androidplatform.net");
                    } catch (Throwable ignored) {
                        return true;
                    }
                }

                @Override
                @SuppressLint("NewApi")
                public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                    if (view != null && !isFinishing() && !isDestroyed()) {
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
            mainHandler.postDelayed(this::initMobileAds, 900);
        } catch (Throwable error) {
            showNativeFatalError(error);
        }
    }

    private void showNativeFatalError(Throwable error) {
        try {
            ScrollView scroll = new ScrollView(this);
            scroll.setBackgroundColor(Color.parseColor("#0d121c"));

            LinearLayout box = new LinearLayout(this);
            box.setOrientation(LinearLayout.VERTICAL);
            int pad = (int) TypedValue.applyDimension(
                    TypedValue.COMPLEX_UNIT_DIP, 24, getResources().getDisplayMetrics());
            box.setPadding(pad, pad * 2, pad, pad * 2);

            TextView title = new TextView(this);
            title.setText("Car Racing Test — Startup Notice");
            title.setTextColor(Color.parseColor("#f59e0b"));
            title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);

            TextView hint = new TextView(this);
            hint.setText("A component on this phone failed to start. Please share this message or update Android System WebView from Google Play.");
            hint.setTextColor(Color.parseColor("#cbd5e1"));
            hint.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
            hint.setPadding(0, pad / 2, 0, pad / 2);

            StringWriter sw = new StringWriter();
            error.printStackTrace(new PrintWriter(sw));
            TextView trace = new TextView(this);
            trace.setText(sw.toString());
            trace.setTextColor(Color.parseColor("#94a3b8"));
            trace.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
            trace.setTextIsSelectable(true);

            Button retry = new Button(this);
            retry.setText("Retry Launch");
            retry.setOnClickListener(v -> recreate());

            box.addView(title);
            box.addView(hint);
            box.addView(retry);
            box.addView(trace);
            scroll.addView(box);
            setContentView(scroll);
        } catch (Throwable ignored) {
            // Avoid secondary failure while rendering error screen
        }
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

    private void notifyWebEvent(String jsCall) {
        if (webView == null || isFinishing() || isDestroyed()) return;
        runOnUiThread(() -> {
            try {
                if (webView != null && !isFinishing() && !isDestroyed()) {
                    webView.evaluateJavascript(jsCall, null);
                }
            } catch (Throwable ignored) {
                // Safe ignore during teardown
            }
        });
    }

    @SuppressWarnings("deprecation")
    private void hideSystemBars() {
        try {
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
        } catch (Throwable ignored) {
            // Ignore OEM ROM inset differences
        }
    }

    private void initMobileAds() {
        if (adsInitializeStarted || isFinishing() || isDestroyed()) return;
        adsInitializeStarted = true;
        try {
            MobileAds.initialize(this, initializationStatus -> runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                adsSdkReady = true;
                if (bannerWanted) {
                    showBannerInternal(pendingBannerUnitId);
                }
                loadInterstitialInternal(DEFAULT_INTERSTITIAL_ID);
                loadRewardedInternal(DEFAULT_REWARDED_ID);
                loadRewardedInterstitialInternal(DEFAULT_REWARDED_INTERSTITIAL_ID);
            }));
        } catch (Throwable ignored) {
            // Do not block gameplay if Google Play Services / Ads SDK cannot initialize on device
        }
    }

    private void showBannerInternal(String adUnitId) {
        String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_BANNER_ID : adUnitId;
        bannerWanted = true;
        pendingBannerUnitId = unitId;
        if (!adsSdkReady) {
            return;
        }
        runOnUiThread(() -> {
            if (isFinishing() || isDestroyed() || rootLayout == null || !bannerWanted) return;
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
        bannerWanted = false;
        runOnUiThread(() -> {
            try {
                if (bannerView != null) {
                    bannerView.setVisibility(View.GONE);
                }
            } catch (Throwable ignored) {
                // Safe ignore
            }
        });
    }

    private void loadInterstitialInternal(String adUnitId) {
        if (!adsSdkReady) return;
        String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_INTERSTITIAL_ID : adUnitId;
        runOnUiThread(() -> {
            if (isFinishing() || isDestroyed()) return;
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
        if (!adsSdkReady) return;
        String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_REWARDED_ID : adUnitId;
        runOnUiThread(() -> {
            if (isFinishing() || isDestroyed()) return;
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
        if (!adsSdkReady) return;
        String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_REWARDED_INTERSTITIAL_ID : adUnitId;
        runOnUiThread(() -> {
            if (isFinishing() || isDestroyed()) return;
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
                try {
                    if (isFinishing() || isDestroyed()) return;
                    setRequestedOrientation(
                            landscape
                                    ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                                    : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
                    );
                    hideSystemBars();
                } catch (Throwable ignored) {
                    // CSS rotation handles orientation fallback safely
                }
            });
        }

        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(() -> {
                try {
                    finish();
                } catch (Throwable ignored) {
                    // Safe ignore
                }
            });
        }
    }

    private class AndroidAdMobBridge {

        @JavascriptInterface
        public void initialize(String appId) {
            mainHandler.postDelayed(MainActivity.this::initMobileAds, 900);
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
            if (!adsSdkReady || interstitialAd == null) {
                loadInterstitialInternal(adUnitId);
                return false;
            }
            String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_INTERSTITIAL_ID : adUnitId;
            runOnUiThread(() -> {
                try {
                    if (isFinishing() || isDestroyed()) return;
                    InterstitialAd ad = interstitialAd;
                    interstitialAd = null;
                    if (ad != null) {
                        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                            @Override
                            public void onAdShowedFullScreenContent() {
                                notifyWebEvent("(function(){if(window.__onAppBackground){window.__onAppBackground();}})()");
                            }

                            @Override
                            public void onAdDismissedFullScreenContent() {
                                notifyWebEvent("(function(){if(window.__onAppForeground){window.__onAppForeground();}})()");
                                loadInterstitialInternal(unitId);
                            }

                            @Override
                            public void onAdFailedToShowFullScreenContent(AdError error) {
                                notifyWebEvent("(function(){if(window.__onAppForeground){window.__onAppForeground();}})()");
                                loadInterstitialInternal(unitId);
                            }
                        });
                        ad.show(MainActivity.this);
                    }
                } catch (Throwable ignored) {
                    // Keep gameplay unaffected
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
            if (!adsSdkReady || rewardedAd == null) {
                loadRewardedInternal(adUnitId);
                return false;
            }
            String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_REWARDED_ID : adUnitId;
            runOnUiThread(() -> {
                try {
                    if (isFinishing() || isDestroyed()) return;
                    RewardedAd ad = rewardedAd;
                    rewardedAd = null;
                    if (ad != null) {
                        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                            @Override
                            public void onAdShowedFullScreenContent() {
                                notifyWebEvent("(function(){if(window.__onAppBackground){window.__onAppBackground();}})()");
                            }

                            @Override
                            public void onAdDismissedFullScreenContent() {
                                notifyWebEvent("(function(){if(window.__onAppForeground){window.__onAppForeground();}})()");
                                loadRewardedInternal(unitId);
                            }

                            @Override
                            public void onAdFailedToShowFullScreenContent(AdError error) {
                                notifyWebEvent("(function(){if(window.__onAppForeground){window.__onAppForeground();}})()");
                                loadRewardedInternal(unitId);
                            }
                        });
                        ad.show(MainActivity.this, rewardItem ->
                                notifyWebEvent("(function(){if(window.__onAdMobRewardEarned){window.__onAdMobRewardEarned();}})()")
                        );
                    }
                } catch (Throwable ignored) {
                    // Keep gameplay unaffected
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
            if (!adsSdkReady || rewardedInterstitialAd == null) {
                loadRewardedInterstitialInternal(adUnitId);
                return false;
            }
            String unitId = (adUnitId == null || adUnitId.isEmpty()) ? DEFAULT_REWARDED_INTERSTITIAL_ID : adUnitId;
            runOnUiThread(() -> {
                try {
                    if (isFinishing() || isDestroyed()) return;
                    RewardedInterstitialAd ad = rewardedInterstitialAd;
                    rewardedInterstitialAd = null;
                    if (ad != null) {
                        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                            @Override
                            public void onAdShowedFullScreenContent() {
                                notifyWebEvent("(function(){if(window.__onAppBackground){window.__onAppBackground();}})()");
                            }

                            @Override
                            public void onAdDismissedFullScreenContent() {
                                notifyWebEvent("(function(){if(window.__onAppForeground){window.__onAppForeground();}})()");
                                loadRewardedInterstitialInternal(unitId);
                            }

                            @Override
                            public void onAdFailedToShowFullScreenContent(AdError error) {
                                notifyWebEvent("(function(){if(window.__onAppForeground){window.__onAppForeground();}})()");
                                loadRewardedInterstitialInternal(unitId);
                            }
                        });
                        ad.show(MainActivity.this, rewardItem ->
                                notifyWebEvent("(function(){if(window.__onAdMobRewardEarned){window.__onAdMobRewardEarned();}})()")
                        );
                    }
                } catch (Throwable ignored) {
                    // Keep gameplay unaffected
                }
            });
            return true;
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideSystemBars();
        try {
            if (bannerView != null) bannerView.resume();
            if (webView != null) {
                webView.onResume();
                webView.evaluateJavascript(
                        "(function(){if(window.__onAppForeground){window.__onAppForeground();}})()",
                        null
                );
            }
        } catch (Throwable ignored) {
            // Safe ignore
        }
    }

    @Override
    protected void onPause() {
        try {
            if (bannerView != null) bannerView.pause();
            if (webView != null) {
                webView.evaluateJavascript(
                        "(function(){if(window.__onAppBackground){window.__onAppBackground();}})()",
                        null
                );
                webView.onPause();
            }
        } catch (Throwable ignored) {
            // Safe ignore
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        mainHandler.removeCallbacksAndMessages(null);
        try {
            if (bannerView != null) {
                bannerView.destroy();
                bannerView = null;
            }
            if (webView != null) {
                webView.destroy();
                webView = null;
            }
        } catch (Throwable ignored) {
            // Safe ignore
        }
        super.onDestroy();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        try {
            if (webView != null) {
                webView.evaluateJavascript(
                        "(function(){if(window.__onAndroidBack){return window.__onAndroidBack();}return false;})()",
                        value -> {
                            try {
                                if (!"true".equals(value)) {
                                    if (webView != null && webView.canGoBack()) {
                                        webView.goBack();
                                    } else {
                                        finish();
                                    }
                                }
                            } catch (Throwable ignored) {
                                finish();
                            }
                        }
                );
            } else {
                super.onBackPressed();
            }
        } catch (Throwable ignored) {
            finish();
        }
    }
}
