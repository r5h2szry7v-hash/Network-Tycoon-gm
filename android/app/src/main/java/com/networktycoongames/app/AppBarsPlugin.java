package com.networktycoongames.app;

import android.graphics.Color;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Colours the status and navigation bars to match the page (app/web/app-feel.js calls it with the page's theme colour).
 * The page never draws under the bars: Capacitor's SystemBars pads the window, and the padding shows the window's
 * background, so that background is what gets the colour. light = true gives dark icons for a light colour.
 */
@CapacitorPlugin(name = "AppBars")
public class AppBarsPlugin extends Plugin {

    @PluginMethod
    public void setColor(PluginCall call) {
        String color = call.getString("color", "#071A36");
        boolean light = Boolean.TRUE.equals(call.getBoolean("light", false));
        getActivity().runOnUiThread(() -> {
            try {
                Window window = getActivity().getWindow();
                window.getDecorView().setBackgroundColor(Color.parseColor(color));
                WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, window.getDecorView());
                bars.setAppearanceLightStatusBars(light);
                bars.setAppearanceLightNavigationBars(light);
                call.resolve();
            } catch (IllegalArgumentException e) {
                call.reject("Not a colour: " + color);
            }
        });
    }
}
