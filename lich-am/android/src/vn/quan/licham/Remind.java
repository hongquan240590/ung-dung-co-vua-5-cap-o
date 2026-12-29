package vn.quan.licham;

import android.app.*;
import android.content.*;
import java.util.*;
import org.json.*;

/**
 * Nhắc trước 1, 2, 3 hoặc 7 ngày. Trang web tính sẵn danh sách [ngày, tên, mô tả, số ngày báo trước (không có: 1)] cho hơn 2 năm tới; lớp này lưu lại,
 * luôn đặt đúng một báo thức cho lần nhắc kế tiếp, và đặt lại sau khi khởi động máy, đổi giờ, cập nhật app.
 * API mới hơn 23 được gọi qua reflection vì bộ đóng gói dùng android-23.
 */
public class Remind extends BroadcastReceiver {
  static final String CH = "nhac", CH2 = "lich";
  static final long LATE = 15 * 60000L; // máy tắt rồi bật lại muộn quá 15 phút thì thôi

  @Override public void onReceive(Context c, Intent i) { run(c, true); }

  static SharedPreferences prefs(Context c) { return c.getSharedPreferences("nhac", 0); }

  static void save(Context c, String json, int hour) {
    prefs(c).edit().putString("list", json).putInt("hour", hour).commit();
    run(c, false);
  }

  /** Lịch trình: [[lúc nhắc, lúc bắt đầu (ms), tên, mô tả], ...] */
  static void saveTimed(Context c, String json) {
    prefs(c).edit().putString("timed", json).commit();
    run(c, false);
  }

  /** Chữ dùng trong thông báo, theo ngôn ngữ chọn ở trang Cài đặt; chưa có thì dùng tiếng Việt. */
  static void words(Context c, String json) { prefs(c).edit().putString("chu", json).commit(); }
  static String w(Context c, String key, String vi) {
    try { return new JSONObject(prefs(c).getString("chu", "{}")).optString(key, vi); } catch (JSONException x) { return vi; }
  }

  /** 0 giờ địa phương của ngày (tính theo số ngày từ 1/1/1970), cộng thêm số ngày và giờ. */
  static long at(long epochDay, int plusDays, int hour) {
    Calendar u = Calendar.getInstance(TimeZone.getTimeZone("UTC")); u.setTimeInMillis(epochDay * 86400000L);
    Calendar l = Calendar.getInstance(); l.clear();
    l.set(u.get(Calendar.YEAR), u.get(Calendar.MONTH), u.get(Calendar.DATE) + plusDays, hour, 0);
    return l.getTimeInMillis();
  }

  /** Hiện các lời nhắc đã đến giờ rồi đặt báo thức kế tiếp. */
  static synchronized void run(Context c, boolean fromAlarm) {
    SharedPreferences p = prefs(c);
    long now = System.currentTimeMillis(), next = Long.MAX_VALUE;
    int hour = p.getInt("hour", 8);
    Set<String> old = p.getStringSet("done", new HashSet<String>()), done = new HashSet<String>();
    boolean can = enabled(c);
    try {
      JSONArray a = new JSONArray(p.getString("list", "[]"));
      for (int k = 0; k < a.length(); k++) {
        JSONArray e = a.getJSONArray(k);
        int n = Math.max(1, e.optInt(3, 1));
        long day = e.getLong(0), fire = at(day, -n, hour), start = at(day, 0, 0);
        if (now >= at(day, n == 1 ? 1 : 1 - n, 0)) continue; // mốc 2, 3, 7 ngày chỉ có giá trị trong đúng ngày nhắc
        if (now < fire) { next = Math.min(next, fire); continue; }
        String key = day + "|" + e.getString(1) + (n == 1 ? "" : "|" + n);
        if (old.contains(key)) { done.add(key); continue; }
        if (!can) continue;
        // Đến đúng ngày mà mới mở app thì trang Ngày đã hiện sẵn, không cần bật thông báo nữa
        if (now < start || fromAlarm) show(c, CH, key.hashCode(), e.getString(1), (n > 1 ? w(c, "con", "Còn %d ngày, ").replace("%d", "" + n) : now < start ? w(c, "mai", "Ngày mai, ") : w(c, "nay", "Hôm nay, ")) + e.getString(2));
        done.add(key);
      }
    } catch (JSONException x) { /* danh sách hỏng: lần mở app sau sẽ ghi lại */ }
    boolean exact = false;
    try {
      JSONArray a = new JSONArray(p.getString("timed", "[]"));
      for (int k = 0; k < a.length(); k++) {
        JSONArray e = a.getJSONArray(k);
        long fire = e.getLong(0), start = e.getLong(1);
        if (now >= start + LATE) continue;
        String key = start + "|" + e.getString(2);
        if (old.contains(key)) { done.add(key); continue; }
        if (now < fire) { if (fire < next) { next = fire; exact = true; } continue; }
        // app đang mở vừa giao danh sách mới thì phần đã đến giờ được trang dời sang lúc bắt đầu
        if (!can || !fromAlarm) continue;
        show(c, CH2, key.hashCode(), e.getString(2), e.getString(3));
        done.add(key);
      }
    } catch (JSONException x) { /* như trên */ }
    p.edit().putStringSet("done", done).commit();
    AlarmManager m = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    PendingIntent pi = PendingIntent.getBroadcast(c, 0, new Intent(c, Remind.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    m.cancel(pi);
    if (next == Long.MAX_VALUE) return;
    if (exact) try { m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi); return; } catch (SecurityException x) { /* máy không cho báo đúng phút: dùng cách dưới */ }
    m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi);
  }

  static NotificationManager nm(Context c) { return (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE); }

  static boolean enabled(Context c) {
    if (android.os.Build.VERSION.SDK_INT < 24) return true;
    try { return (Boolean) NotificationManager.class.getMethod("areNotificationsEnabled").invoke(nm(c)); }
    catch (Exception x) { return true; }
  }

  static void show(Context c, String kind, int id, String title, String text) {
    Notification.Builder b = new Notification.Builder(c).setSmallIcon(R.drawable.nhac).setColor(0xffd97757)
      .setContentTitle(title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true)
      .setCategory(Notification.CATEGORY_REMINDER).setDefaults(Notification.DEFAULT_ALL)
      .setContentIntent(PendingIntent.getActivity(c, 0, new Intent(c, Main.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    if (android.os.Build.VERSION.SDK_INT >= 26) try {
      Class<?> ch = Class.forName("android.app.NotificationChannel");
      Object o = ch.getConstructor(String.class, CharSequence.class, int.class).newInstance(kind, CH2.equals(kind) ? w(c, "lich", "Nhắc lịch trình") : w(c, "nhac", "Nhắc ngày âm lịch"), CH2.equals(kind) ? 4 : 3);
      NotificationManager.class.getMethod("createNotificationChannel", ch).invoke(nm(c), o);
      Notification.Builder.class.getMethod("setChannelId", String.class).invoke(b, kind);
    } catch (Exception x) { android.util.Log.e("LichAm", "Không tạo được kênh thông báo", x); }
    nm(c).notify(id, b.build());
  }
}
