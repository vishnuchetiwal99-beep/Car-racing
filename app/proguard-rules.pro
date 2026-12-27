# Keep WebView JavaScript bridge classes and methods intact under R8 minification
-keep class com.carracingtest.app.MainActivity$* { *; }
-keepclassmembers class com.carracingtest.app.MainActivity$* {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
-keepattributes *Annotation*

# Keep Google Mobile Ads SDK classes
-keep class com.google.android.gms.ads.** { *; }
-dontwarn com.google.android.gms.ads.**
