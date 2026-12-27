package com.carracingtest.app;

import android.app.Application;
import android.content.Context;
import android.os.Looper;

public class CarRacingApplication extends Application {

    @Override
    protected void attachBaseContext(Context base) {
        super.attachBaseContext(base);
        installSafeThreadHandler();
    }

    private static void installSafeThreadHandler() {
        final Thread.UncaughtExceptionHandler previous = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((thread, throwable) -> {
            // Prevent background SDK/AdMob thread failures from crashing the game process
            if (thread != null
                    && Looper.getMainLooper() != null
                    && thread != Looper.getMainLooper().getThread()
                    && !(throwable instanceof OutOfMemoryError)) {
                return;
            }
            if (previous != null) {
                previous.uncaughtException(thread, throwable);
            }
        });
    }
}
