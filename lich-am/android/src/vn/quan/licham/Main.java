package vn.quan.licham;

import android.app.Activity;
import android.content.*;
import android.os.Bundle;
import android.webkit.*;
import java.io.*;
import java.util.*;

/** Mở cuốn lịch nằm sẵn trong app. App không xin quyền mạng nên không gửi gì ra ngoài. */
public class Main extends Activity {
  static final String HOST = "appassets.androidplatform.net";
  WebView web;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    web.setBackgroundColor(getResources().getColor(R.color.bg, getTheme()));
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false); s.setAllowContentAccess(false);
    s.setTextZoom(Math.min(s.getTextZoom(), 115)); // chữ hệ thống quá lớn sẽ làm vỡ ô lịch
    web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
    web.addJavascriptInterface(new Bridge(), "LichAmApp");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        if (!HOST.equals(r.getUrl().getHost())) return null;
        String p = r.getUrl().getPath().substring(1);
        String t = p.endsWith(".html") ? "text/html" : p.endsWith(".css") ? "text/css" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".jpg") ? "image/jpeg" : p.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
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
        ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Lịch âm", text));
      } });
    }
  }

  /** Nút quay lại: đóng hộp thoại, rồi về trang Ngày, rồi mới cất app xuống nền. */
  @Override public void onBackPressed() {
    web.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]');if(d){d.close();return true}const n=document.querySelector('nav button');if(n.hasAttribute('aria-current'))return false;n.click();return true})()", new ValueCallback<String>() {
      public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
    });
  }
  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
