plugins {
    alias(libs.plugins.android.application)
}

val debugKeystoreFile = rootProject.file("debug.keystore")

android {
    namespace = "com.carracingtest.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.carracingtest.app"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    signingConfigs {
        getByName("debug") {
            if (debugKeystoreFile.exists()) {
                storeFile = debugKeystoreFile
                storePassword = "android"
                keyAlias = "androiddebugkey"
                keyPassword = "android"
            }
        }
    }

    buildTypes {
        debug {
            signingConfig = signingConfigs.getByName("debug")
        }
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    androidResources {
        noCompress += listOf("js", "css", "html", "json", "png", "jpg", "webp", "svg", "woff2")
    }
}

dependencies {
    implementation(libs.androidx.webkit)
    implementation(libs.play.services.ads)
}
