package io.github.sonmat;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** 손맛 온라인 공개 주소를 전체화면으로 여는 앱. 게임은 항상 최신 배포본을 불러온다. */
public class MainActivity extends Activity {
    private static final String HOME = "https://ab34924879-afk.github.io/sonmat-online/";
    private static final String OFFLINE = "<html><body style='background:#0e141e;color:#e8dcc0;font-family:sans-serif;"
        + "display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center'>"
        + "<div><h2>인터넷 연결이 필요해요</h2><p>연결을 확인한 뒤 아래 버튼을 눌러 주세요.</p>"
        + "<button style='font-size:18px;padding:10px 24px' onclick=\"location.href='" + HOME + "'\">다시 시도</button></div></body></html>";
    private WebView web;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            getWindow().getAttributes().layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(14, 20, 30));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        // 최신본 확인은 웹의 서비스 워커(sw.js)가 빌드마다 해 준다. 앱은 기본 캐시를 써서 두 번째 실행부터 빠르게.
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString() + " SonmatApp/1");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (u.toString().startsWith(HOME)) return false; // 같은 사이트는 앱 안에서
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadDataWithBaseURL(HOME, OFFLINE, "text/html", "utf-8", null);
            }
        });
        web.addJavascriptInterface(new Bridge(this), "AndroidApp");
        // window.close()도 앱 종료로 처리
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onCloseWindow(WebView w) { closeApp(); }
        });
        setContentView(web);
        hideBars();
        // 화면 주소에 실행 시각을 붙여 CDN 캐시를 피한다. 그림·모델 등은 폰에 저장된 것을 쓰고, 새 빌드가 나오면 sw.js가 한 번만 확인한다.
        web.loadUrl(HOME + "?app=" + System.currentTimeMillis());
    }

    private void hideBars() {
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f && web != null) hideBars(); }
    @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); if (web != null) web.saveState(o); }
    private boolean closing = false;

    // 백그라운드로 가면 저장 신호를 보낸 뒤 웹뷰(음악·타이머)를 멈추고, 돌아오면 다시 켠다.
    @Override protected void onPause() {
        super.onPause();
        if (web == null) return;
        web.evaluateJavascript("try{dispatchEvent(new Event('pagehide'))}catch(e){}", null);
        web.onPause();
        web.pauseTimers();
    }
    @Override protected void onResume() {
        super.onResume();
        if (web == null) return;
        web.resumeTimers();
        web.onResume();
    }

    /** 뒤로 가기 = 게임의 ESC(메뉴 열기/창 닫기). 앱 종료는 홈 버튼으로. */
    @Override
    public void onBackPressed() {
        if (web == null) return;
        web.evaluateJavascript("(function(){var o={key:'Escape',code:'Escape',keyCode:27,which:27,bubbles:true};"
            + "document.dispatchEvent(new KeyboardEvent('keydown',o));document.dispatchEvent(new KeyboardEvent('keyup',o));})()", null);
    }

    /** 앱을 완전히 끈다: 웹뷰(음악 포함)를 멈추고 없앤 뒤, 작업을 지우고 프로세스까지 끝낸다. */
    void closeApp() {
        runOnUiThread(() -> {
            if (closing) return;
            closing = true;
            if (web != null) {
                try { web.stopLoading(); } catch (Exception ignored) { }
                try { web.onPause(); web.pauseTimers(); } catch (Exception ignored) { }
                try { web.loadUrl("about:blank"); } catch (Exception ignored) { }
                try {
                    if (web.getParent() instanceof android.view.ViewGroup) ((android.view.ViewGroup) web.getParent()).removeView(web);
                    web.removeAllViews();
                    web.destroy();
                } catch (Exception ignored) { }
                web = null;
            }
            if (Build.VERSION.SDK_INT >= 21) finishAndRemoveTask(); else finishAffinity();
            new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(
                () -> android.os.Process.killProcess(android.os.Process.myPid()), 300);
        });
    }

    /** 게임에서 window.AndroidApp.exit()로 앱을 완전히 닫는다. */
    public static final class Bridge {
        private final MainActivity a;
        Bridge(MainActivity a) { this.a = a; }
        @JavascriptInterface public void exit() { a.closeApp(); }
        @JavascriptInterface public boolean isApp() { return true; }
    }
}
