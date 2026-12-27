package vn.quan.licham;

import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.webkit.*;
import java.io.*;
import java.util.*;

/** Mở cuốn lịch nằm sẵn trong app. App không xin quyền mạng nên không gửi gì ra ngoài. */
public class Main extends Activity {
  static final String HOST = "appassets.androidplatform.net";
  static final String NOTIFY = "android.permission.POST_NOTIFICATIONS";
  WebView web;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    web.setBackgroundColor(getResources().getColor(R.color.bg, getTheme()));
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
    s.setCacheMode(WebSettings.LOAD_NO_CACHE); // luôn đọc giao diện của bản vừa cài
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
    /** list: [[số ngày từ 1/1/1970, tên, mô tả], ...] */
    @JavascriptInterface public void remind(String list, int hour) { Remind.save(getApplicationContext(), list, hour); }
    @JavascriptInterface public boolean canNotify() { return Remind.enabled(Main.this); }
    @JavascriptInterface public void askNotify() { runOnUiThread(new Runnable() { public void run() { ask(); } }); }
    @JavascriptInterface public void test() { Remind.show(getApplicationContext(), 1, "Lịch âm", "Thông báo đang hoạt động."); }
    /** Rung nhẹ mỗi nấc của vòng số; tự tắt nếu máy tắt phản hồi rung. */
    @JavascriptInterface public void tick() { web.post(new Runnable() { public void run() { web.performHapticFeedback(android.view.HapticFeedbackConstants.CLOCK_TICK); } }); }
    @JavascriptInterface public void openSettings() {
      Intent i = Build.VERSION.SDK_INT >= 26
        ? new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", getPackageName())
        : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
      startActivity(i);
    }
    @JavascriptInterface public void copy(final String text) {
      runOnUiThread(new Runnable() { public void run() {
        ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Lịch âm", text));
      } });
    }
  }

  /** Xin quyền thông báo (Android 13 trở lên mới cần hỏi). */
  void ask() {
    if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(NOTIFY) != PackageManager.PERMISSION_GRANTED) requestPermissions(new String[]{NOTIFY}, 1);
  }
  @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
    Remind.run(this, false);
    web.evaluateJavascript("window.nhacDoi&&nhacDoi()", null);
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
