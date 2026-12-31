package com.hpatter9.lastkeep;

import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    // BEGIN-CRASH (docs/notes/begin-crash.md): the page runs in a process of its own, which the phone may stop for its memory, or which may
    // break. Unanswered, Android then closes the whole app. Instead the activity is made again with a new web view, and the page opens at its
    // last save. Three times in two minutes at the most: past that the app closes as before, rather than open and die for ever.
    private static final int RETURNS = 3;
    private static final long RETURNS_WITHIN_MS = 120000;
    private static final long[] returned = new long[RETURNS];
    private static int returns = 0;
    /** The web view has lost its page for good: nothing more is asked of it. */
    private boolean pageGone = false;
    private boolean inSight = false;

    private boolean onPageGone(RenderProcessGoneDetail detail) {
        boolean broke = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && detail != null && detail.didCrash();
        Log.w("LastKeep", broke ? "The page's process crashed" : "The page's process was stopped by the system (most often for its memory)");
        if (pageGone) return true;
        long now = SystemClock.elapsedRealtime();
        long oldest = returned[returns % RETURNS];
        if (returns >= RETURNS && now - oldest < RETURNS_WITHIN_MS) return false;
        returned[returns % RETURNS] = now;
        returns++;
        pageGone = true;
        // (out of sight, the page waits until the player is back: opening it at once would only ask for the memory again)
        if (inSight) getWindow().getDecorView().post(this::recreate);
        return true;
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (getBridge() != null) {
            getBridge().addWebViewListener(new WebViewListener() {
                @Override
                public boolean onRenderProcessGone(WebView webView, RenderProcessGoneDetail detail) {
                    return onPageGone(detail);
                }
            });
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideBars();
        // WAVE-DELAY (docs/notes/wave-delay.md): the page's own process is kept at the app's priority while the app is in front, and is
        // not let drop when the view is covered for a moment: a renderer the system has set back runs the game in fits and starts.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        }
        // TEXT-SCALE (docs/notes/text-scale.md): a web view multiplies every size of text by the phone's own font size (Settings, Display). At
        // "Large" that is a third more in cards laid out to the pixel: words run out of their plates and under one another. The game keeps the
        // size it was drawn for, as the web version does.
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().getSettings().setTextZoom(100);
        }
        // PHONE-BACK (docs/notes/phone-back.md): the system Back (the button and the back gesture) never closes the game. Capacitor's bridge
        // leaves Back to the activity, which would finish; instead it goes to the page, which closes the topmost thing open, goes to the
        // Battle tab, or opens the place's own leave or pause control (`phoneBack.ts`). The app is left with the home button or the task list.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() == null || pageGone) return;
                WebView web = getBridge().getWebView();
                if (web != null) web.evaluateJavascript("window.__phoneBack && window.__phoneBack()", null);
            }
        });
    }

    // COOL-RUN (docs/notes/cool-run.md): the app out of sight (the home button, another app, the phone locked) runs nothing. The page
    // is told it is hidden and stops its loops and its sound itself; its timers are stopped here too, every one, until the app is
    // seen again. On stop, not pause: a purchase's sheet over the game pauses it without hiding it, and the game waits for its answer.
    @Override
    public void onStop() {
        super.onStop();
        inSight = false;
        WebView web = getBridge() != null ? getBridge().getWebView() : null;
        if (web != null) web.pauseTimers();
    }

    @Override
    public void onStart() {
        super.onStart();
        inSight = true;
        WebView web = getBridge() != null ? getBridge().getWebView() : null;
        if (web != null) web.resumeTimers();
        if (pageGone) recreate();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    // Full-screen: the status and navigation bars stay hidden (a swipe from the edge shows them for a moment).
    private void hideBars() {
        View decor = getWindow().getDecorView();
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), decor);
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }
}
