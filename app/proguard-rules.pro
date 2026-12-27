# Keep WebView JavaScript bridge methods intact under R8 minification
-keepclassmembers class com.carracingtest.app.MainActivity$AndroidAdMobBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
-keepattributes *Annotation*

# Keep Google Mobile Ads SDK classes
-keep class com.google.android.gms.ads.** { *; }
-dontwarn com.google.android.gms.ads.**
