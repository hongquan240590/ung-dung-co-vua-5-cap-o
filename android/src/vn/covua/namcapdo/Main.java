package vn.covua.namcapdo;

import android.app.Activity;
import android.content.*;
import android.os.Bundle;
import android.webkit.*;
import java.io.*;
import java.util.*;

/** Mở trò chơi nằm sẵn trong app. App không xin quyền mạng nên không gửi gì ra ngoài. */
public class Main extends Activity {
  static final String HOST = "appassets.androidplatform.net";
  WebView web;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    web.setBackgroundColor(getResources().getColor(R.color.bg, getTheme()));
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false); s.setAllowContentAccess(false);
    s.setTextZoom(Math.min(s.getTextZoom(), 115)); // chữ hệ thống quá lớn sẽ làm vỡ hàng nút
    web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
    web.addJavascriptInterface(new Bridge(), "CoVuaApp");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        if (!HOST.equals(r.getUrl().getHost())) return null;
        String p = r.getUrl().getPath().substring(1);
        String t = p.endsWith(".html") ? "text/html" : p.endsWith(".css") ? "text/css" : p.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
        try { return new WebResourceResponse(t, t.startsWith("text") ? "utf-8" : null, getAssets().open("www/" + p)); }
        catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0])); }
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return true; }
    });
    setContentView(web);
    web.loadUrl("https://" + HOST + "/index.html");
  }

  class Bridge {
    @JavascriptInterface public void copy(final String text) {
      runOnUiThread(new Runnable() { public void run() {
        ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("PGN", text));
      } });
    }
  }

  /** Nút quay lại: đóng hộp thoại hoặc rời phần học, nếu không thì cất app xuống nền. */
  @Override public void onBackPressed() {
    web.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]');if(d){d.close();return true}return !!(window.coVuaBack&&window.coVuaBack())})()", new ValueCallback<String>() {
      public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
    });
  }
  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
