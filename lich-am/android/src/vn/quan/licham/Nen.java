package vn.quan.licham;

import android.app.job.*;
import android.content.*;
import android.os.*;
import android.webkit.*;

/**
 * Chạy ngầm khoảng 30 phút một lần khi có mạng và đã nối với Claude: mở trang lịch không hiện lên màn hình,
 * để trang tự lấy lịch mới từ hộp thư và đặt lại lời nhắc, rồi đóng.
 */
public class Nen extends JobService {
  static final int ID = 7;
  static final long MOI = 30 * 60000L, HAN = 45000L;
  final Handler h = new Handler(Looper.getMainLooper());
  WebView web; JobParameters viec;

  static void set(Context c, boolean on) {
    JobScheduler s = (JobScheduler) c.getSystemService(JOB_SCHEDULER_SERVICE);
    boolean co = false; for (JobInfo i : s.getAllPendingJobs()) co |= i.getId() == ID;
    if (on && !co) s.schedule(new JobInfo.Builder(ID, new ComponentName(c, Nen.class)).setPeriodic(MOI).setPersisted(true).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build());
    if (!on && co) s.cancel(ID);
  }

  @Override public boolean onStartJob(JobParameters p) {
    if (Main.dangMo) return false;
    viec = p;
    try {
      web = new WebView(getApplicationContext());
      Main.setUp(getApplicationContext(), web);
      web.addJavascriptInterface(new Cau(), "LichAmApp");
      web.loadUrl("https://" + Main.HOST + "/index.html?nen");
    } catch (RuntimeException x) { android.util.Log.e("LichAm", "Không cập nhật ngầm được", x); dong(); return false; } // ví dụ WebView đang được nâng cấp
    h.postDelayed(het, HAN);
    return true;
  }
  @Override public boolean onStopJob(JobParameters p) { viec = null; dong(); return false; }

  final Runnable het = new Runnable() { public void run() { JobParameters p = viec; viec = null; dong(); if (p != null) jobFinished(p, false); } };
  void dong() { h.removeCallbacks(het); if (web != null) { web.destroy(); web = null; } }

  /** Những gì trang cần khi chạy ngầm; không hỏi quyền, không nghe, không rung. */
  class Cau {
    @JavascriptInterface public void remind(String list, int hour) { Remind.save(getApplicationContext(), list, hour); }
    @JavascriptInterface public void hen(String list) { Remind.saveTimed(getApplicationContext(), list); }
    @JavascriptInterface public boolean canNotify() { return Remind.enabled(getApplicationContext()); }
    @JavascriptInterface public void askNotify() { }
    @JavascriptInterface public void nen(boolean on) { }
    /** Đợi một nhịp cho dữ liệu kịp ghi xuống máy rồi mới đóng. */
    @JavascriptInterface public void xong() { h.postDelayed(het, 1000); }
  }
}
