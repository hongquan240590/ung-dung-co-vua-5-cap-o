package vn.quan.licham;

import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.graphics.*;
import android.speech.RecognizerIntent;
import android.webkit.*;
import java.io.*;
import java.util.*;

/** Mở cuốn lịch nằm sẵn trong app. Mạng chỉ dùng để hỏi bản mới, và khi người dùng đã dán liên kết hộp thư để nối với Claude. */
public class Main extends Activity {
  static final String HOST = "appassets.androidplatform.net";
  static final String NOTIFY = "android.permission.POST_NOTIFICATIONS";
  WebView web;
  static volatile boolean dangMo; // app đang hiện: trang tự cập nhật, phần chạy ngầm nghỉ

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    CapNhat.khoiDong(this); CapNhat.giuAnh(this);
    web = new WebView(this);
    web.setBackgroundColor(getResources().getColor(R.color.bg, getTheme()));
    setUp(this, web);
    web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
    web.addJavascriptInterface(new Bridge(), "LichAmApp");
    setContentView(web);
    moTrang();
  }

  final Handler tay = new Handler(Looper.getMainLooper());
  /** Bản vừa tải mà 12 giây chưa báo chạy được thì quay về bản trước. */
  final Runnable canh = new Runnable() { public void run() { if (CapNhat.dangCho(Main.this)) { CapNhat.quayVe(Main.this); moTrang(); } } };
  void moTrang() {
    web.loadUrl("https://" + HOST + "/index.html");
    tay.removeCallbacks(canh); if (CapNhat.dangCho(this)) tay.postDelayed(canh, 12000);
  }
  volatile boolean dangTai;
  /** nhan: tải và chuyển sang bản mới; không thì chỉ hỏi xem có bản mới. */
  void capNhat(final boolean nhan) {
    if (dangTai) return; dangTai = true;
    new Thread(new Runnable() { public void run() {
      String r = "{\"k\":\"loi\"}";
      try {
        if (!nhan) r = CapNhat.kiem(getApplicationContext()).toString();
        else if (CapNhat.nhan(getApplicationContext())) { r = null; runOnUiThread(new Runnable() { public void run() { if (!isDestroyed()) moTrang(); } }); }
        else r = "{\"k\":\"moi\"}";
      } catch (Exception x) { android.util.Log.w("LichAm", "Chưa cập nhật được", x); }
      dangTai = false; if (r != null) js("coBanMoi", r);
    } }).start();
  }

  /** Dùng chung cho màn hình chính và phần chạy ngầm. */
  static void setUp(final Context c, WebView web) {
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
    s.setCacheMode(WebSettings.LOAD_NO_CACHE); // luôn đọc giao diện của bản vừa cài
    s.setAllowFileAccess(false); s.setAllowContentAccess(false);
    s.setTextZoom(Math.min(s.getTextZoom(), 115)); // chữ hệ thống quá lớn sẽ làm vỡ ô lịch
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        if (!HOST.equals(r.getUrl().getHost())) return null;
        String p = r.getUrl().getPath().substring(1);
        if (p.equals("anh-moi")) return anhMoi(c, "jpg".equals(r.getUrl().getQuery() == null ? "" : r.getUrl().getQuery().replaceAll(".*&", "")));
        String t = p.endsWith(".html") ? "text/html" : p.endsWith(".css") ? "text/css" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".jpg") ? "image/jpeg" : p.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
        try { return new WebResourceResponse(t, t.startsWith("text") ? "utf-8" : null, CapNhat.mo(c, p)); }
        catch (IOException e) { return khong(); }
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return true; }
    });
  }

  static final int ANH = 3;
  static volatile Uri anh; // ảnh nền vừa chọn, trang lấy qua địa chỉ anh-moi để căn và lưu
  boolean coAnh;

  static WebResourceResponse khong() { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0])); }
  /** jpg: giải mã rồi nén lại thành JPEG, dùng khi trang không đọc được định dạng gốc (ví dụ HEIC). */
  static WebResourceResponse anhMoi(Context c, boolean jpg) {
    Uri u = anh; if (u == null) return khong();
    try {
      ContentResolver r = c.getContentResolver();
      if (!jpg) { String t = r.getType(u); return new WebResourceResponse(t == null ? "image/*" : t, null, r.openInputStream(u)); }
      BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true;
      InputStream a = r.openInputStream(u); BitmapFactory.decodeStream(a, null, o); a.close();
      o.inSampleSize = 1; while (Math.max(o.outWidth, o.outHeight) / o.inSampleSize > 4096) o.inSampleSize *= 2;
      o.inJustDecodeBounds = false; a = r.openInputStream(u); Bitmap b = BitmapFactory.decodeStream(a, null, o); a.close();
      if (b == null) return khong();
      ByteArrayOutputStream z = new ByteArrayOutputStream(); b.compress(Bitmap.CompressFormat.JPEG, 90, z); b.recycle();
      return new WebResourceResponse("image/jpeg", null, new ByteArrayInputStream(z.toByteArray()));
    } catch (IOException | RuntimeException x) { android.util.Log.e("LichAm", "Không đọc được ảnh", x); return khong(); }
  }
  /** Mở bộ chọn ảnh của máy; không cần quyền đọc thư viện vì chỉ nhận đúng ảnh người dùng chọn. */
  void chonAnh() {
    try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE), ANH); }
    catch (ActivityNotFoundException x) { android.util.Log.e("LichAm", "Máy không có bộ chọn ảnh", x); }
  }

  static final int LISTEN = 2;
  String heard;

  /** Gọi window.<fn>(<arg>) trong trang; arg là JSON. */
  void js(final String fn, final String arg) {
    runOnUiThread(new Runnable() { public void run() { web.evaluateJavascript("window." + fn + "&&" + fn + "(" + arg + ")", null); } });
  }
  /** Mở hộp nghe có sẵn của máy; hộp này tự xin quyền micro nên app không cần quyền ghi âm. */
  void listen() {
    Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
      .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "vi-VN").putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5).putExtra(RecognizerIntent.EXTRA_PROMPT, Remind.w(this, "hoi", "Hỏi ngày, đặt lịch, thêm giỗ, sinh nhật"));
    try { startActivityForResult(i, LISTEN); } catch (ActivityNotFoundException | SecurityException x) { js("nghe", "null"); }
  }
  @Override protected void onActivityResult(int code, int result, Intent data) {
    if (code == ANH && result == RESULT_OK && data != null && data.getData() != null) { anh = data.getData(); coAnh = true; }
    if (code != LISTEN) return;
    ArrayList<String> r = result == RESULT_OK && data != null ? data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS) : null;
    heard = new org.json.JSONArray(r == null ? new ArrayList<String>() : r).toString(); // giao cho trang khi app đã hiện lại
  }

  class Bridge {
    @JavascriptInterface public void listen() { runOnUiThread(new Runnable() { public void run() { Main.this.listen(); } }); }
    /** list: [[số ngày từ 1/1/1970, tên, mô tả], ...] */
    @JavascriptInterface public void remind(String list, int hour) { Remind.save(getApplicationContext(), list, hour); }
    /** Lịch trình, list: [[lúc nhắc, lúc bắt đầu (ms), tên, mô tả], ...] */
    @JavascriptInterface public void hen(String list) { Remind.saveTimed(getApplicationContext(), list); }
    /** Chữ trong thông báo theo ngôn ngữ đang chọn. */
    @JavascriptInterface public void loi(String json) { Remind.words(getApplicationContext(), json); }
    @JavascriptInterface public void anh() { runOnUiThread(new Runnable() { public void run() { chonAnh(); } }); }
    /** Bật tắt việc tự cập nhật ngầm từ hộp thư nối với Claude. */
    @JavascriptInterface public void nen(boolean on) { Nen.set(getApplicationContext(), on); }
    @JavascriptInterface public void xong() { }
    @JavascriptInterface public void capNhat(boolean nhan) { Main.this.capNhat(nhan); }
    /** Trang đã chạy hết, bản đang dùng là bản tốt. */
    @JavascriptInterface public void daChay() { CapNhat.daChay(getApplicationContext()); }
    /** Mở trình duyệt để tải tệp cài, chỉ từ trang cập nhật. */
    @JavascriptInterface public void taiApk(String ten) {
      try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(CapNhat.GOC + CapNhat.ten(ten)))); } catch (IOException | ActivityNotFoundException x) { js("coBanMoi", "{\"k\":\"loi\"}"); }
    }
    @JavascriptInterface public boolean canNotify() { return Remind.enabled(Main.this); }
    @JavascriptInterface public void askNotify() { runOnUiThread(new Runnable() { public void run() { ask(); } }); }
    @JavascriptInterface public void test() { Remind.show(getApplicationContext(), Remind.CH, 1, Remind.w(Main.this, "ten", "Lịch âm"), Remind.w(Main.this, "thu", "Thông báo đang hoạt động.")); }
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

  /** Nút quay lại: trong Cài đặt thì về danh mục, còn lại đóng hộp thoại, rồi về trang Ngày, rồi mới cất app xuống nền. */
  @Override public void onBackPressed() {
    web.evaluateJavascript("(()=>{const d=[...document.querySelectorAll('dialog[open]')].pop();if(d){if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();return true}const n=document.querySelector('nav button');if(n.hasAttribute('aria-current'))return false;n.click();return true})()", new ValueCallback<String>() {
      public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
    });
  }
  @Override protected void onPause() { dangMo = false; web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); dangMo = true; web.onResume(); if (heard != null) { js("nghe", heard); heard = null; } if (coAnh) { coAnh = false; js("coAnh", ""); } }
  @Override protected void onDestroy() { tay.removeCallbacks(canh); web.destroy(); super.onDestroy(); }
}
