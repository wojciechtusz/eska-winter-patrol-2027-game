package io.github.wojciechtusz.eskawinterpatrol;

import android.app.Activity;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

/**
 * Jedno okno na cały ekran: ekran startowy, gra i quiz z plików wbudowanych
 * w aplikację (assets/www, składane przez tools/build-site.js).
 */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String START_PATH = "/assets/www/index.html";
    static final String START_URL = "https://" + HOST + "/assets/www/index.html";

    private WebView webView;
    private PadBridge pad;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        // Strona poznaje po tym, że działa w aplikacji (i w jakiej wersji).
        settings.setUserAgentString(settings.getUserAgentString() + " EskaWinterPatrolApp/" + BuildConfig.VERSION_NAME);

        pad = new PadBridge(this, webView);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                // Nowa strona nie zna jeszcze stanu pada.
                pad.resend();
            }
        });

        setContentView(webView);
        hideSystemBars();
        webView.loadUrl(START_URL);
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (pad.onKey(event)) return true;
        return super.dispatchKeyEvent(event);
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent event) {
        if (pad.onMotion(event)) return true;
        return super.dispatchGenericMotionEvent(event);
    }

    /** Wstecz: powrót do ekranu startowego; na ekranie startowym nic nie robi. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        String url = webView.getUrl();
        String path = url == null ? null : Uri.parse(url).getPath();
        if (!START_PATH.equals(path)) {
            webView.loadUrl(START_URL);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    @Override
    protected void onResume() {
        super.onResume();
        webView.onResume();
        hideSystemBars();
    }

    @Override
    protected void onPause() {
        webView.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        pad.release();
        webView.destroy();
        super.onDestroy();
    }

    /** Pełny ekran: paski systemu chowają się; przesunięcie palcem od krawędzi pokazuje je na chwilę. */
    @SuppressWarnings("deprecation")
    private void hideSystemBars() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.systemBars());
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }
}
