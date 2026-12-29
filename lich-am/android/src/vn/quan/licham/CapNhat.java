package vn.quan.licham;

import android.content.*;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.util.Base64;
import java.io.*;
import java.net.*;
import java.security.*;
import java.security.cert.CertificateFactory;
import java.util.*;
import org.json.*;

/**
 * Cập nhật phần giao diện mà không phải cài lại. Trên mạng có hai tệp cho mỗi ứng dụng:
 *   [mã gói].tin: dòng đầu là chữ ký, phần sau là JSON {app, so, loi, ver, ghi, tep, bam, apk}
 *   tệp ghi trong "tep": JSON {tên tệp: nội dung}, phải khớp mã băm "bam"
 * Chữ ký được đối chiếu với chính chứng thư của app đang cài, nên chỉ người giữ khoá ký mới ra được bản mới.
 * Bản vừa tải phải tự báo đã chạy được (daChay); không báo thì quay về bản trước.
 */
final class CapNhat {
  static final int LOI = 1; // tăng khi giao diện mới cần phần Android mới; máy có số thấp hơn được mời tải tệp cài
  static String GOC = "https://hop-thu-lich-7k2q9x.netlify.app/cap-nhat/";
  static final List<String> TEP = Arrays.asList("index.html", "lunar.js", "voice.js");
  static final int TOI_DA = 3 << 20;

  static SharedPreferences p(Context c) { return c.getSharedPreferences("capnhat", 0); }
  static File thuMuc(Context c, int so) { return new File(c.getFilesDir(), "web/" + so); }
  static PackageInfo goi(Context c, int co) {
    try { return c.getPackageManager().getPackageInfo(c.getPackageName(), co); } catch (PackageManager.NameNotFoundException x) { throw new IllegalStateException(x); }
  }
  static int dangDung(Context c) { return Math.max(goi(c, 0).versionCode, p(c).getInt("dung", 0)); }

  /** Gọi mỗi lần mở app: bỏ bản tải đã cũ hơn bản cài, bỏ bản đã thử hai lần mà không chạy được. */
  static void khoiDong(Context c) {
    SharedPreferences s = p(c); int d = s.getInt("dung", 0);
    if (d == 0) return;
    if (d <= goi(c, 0).versionCode) { s.edit().remove("dung").remove("truoc").remove("cho").commit(); xoa(new File(c.getFilesDir(), "web")); return; }
    if (!s.contains("cho")) return;
    int lan = s.getInt("cho", 0) + 1;
    if (lan > 2) quayVe(c); else s.edit().putInt("cho", lan).commit();
  }
  static boolean dangCho(Context c) { return p(c).contains("cho"); }
  static void daChay(Context c) {
    if (!dangCho(c)) return;
    p(c).edit().remove("cho").remove("truoc").commit();
    File[] f = new File(c.getFilesDir(), "web").listFiles(); int d = p(c).getInt("dung", 0);
    if (f != null) for (File x : f) if (!x.getName().equals("" + d)) xoa(x);
  }
  static void quayVe(Context c) {
    SharedPreferences s = p(c); int t = s.getInt("truoc", 0);
    s.edit().putInt("xau", s.getInt("dung", 0)).putInt("dung", t).remove("truoc").remove("cho").commit();
  }
  static void xoa(File f) { File[] l = f.listFiles(); if (l != null) for (File x : l) xoa(x); f.delete(); }

  /** Tệp của trang: bản đã tải nếu có, không thì bản nằm sẵn trong app. */
  static InputStream mo(Context c, String ten) throws IOException {
    int d = p(c).getInt("dung", 0);
    if (d > 0 && TEP.contains(ten)) { File f = new File(thuMuc(c, d), ten); if (f.isFile()) return new FileInputStream(f); }
    if (ten.equals("photo.jpg")) { File f = new File(c.getFilesDir(), "nen.jpg"); if (chung(c) && f.isFile()) return new FileInputStream(f); }
    return c.getAssets().open("www/" + ten);
  }
  /** Bản cài để trên mạng không mang ảnh riêng (có tệp www/chung); ảnh riêng của bản trước thì giữ lại ở đây. */
  static boolean chung(Context c) { try { c.getAssets().open("www/chung").close(); return true; } catch (IOException x) { return false; } }
  static void giuAnh(Context c) {
    int v = goi(c, 0).versionCode;
    if (p(c).getInt("anh", 0) == v || chung(c)) return;
    try {
      File t = new File(c.getFilesDir(), "nen.tam"); byte[] b = doc(c.getAssets().open("www/photo.jpg"));
      ghi(t, b); if (t.renameTo(new File(c.getFilesDir(), "nen.jpg"))) p(c).edit().putInt("anh", v).apply();
    } catch (IOException x) { android.util.Log.e("LichAm", "Không giữ được ảnh nền", x); }
  }

  /** Hỏi trên mạng; trả về tin đã kiểm chữ ký. */
  static JSONObject hoi(Context c) throws IOException, GeneralSecurityException, JSONException {
    String app = c.getPackageName(); byte[] b = tai(GOC + app + ".tin?" + System.currentTimeMillis() / 60000);
    int n = 0; while (n < b.length && b[n] != '\n') n++;
    if (n >= b.length) throw new SignatureException("thiếu chữ ký");
    Signature s = Signature.getInstance("SHA256withRSA");
    s.initVerify(CertificateFactory.getInstance("X.509").generateCertificate(new ByteArrayInputStream(goi(c, PackageManager.GET_SIGNATURES).signatures[0].toByteArray())));
    s.update(b, n + 1, b.length - n - 1);
    byte[] k; try { k = Base64.decode(new String(b, 0, n, "UTF-8"), Base64.DEFAULT); } catch (IllegalArgumentException x) { throw new SignatureException(x); }
    if (!s.verify(k)) throw new SignatureException("sai chữ ký");
    JSONObject o = new JSONObject(new String(b, n + 1, b.length - n - 1, "UTF-8"));
    if (!app.equals(o.getString("app"))) throw new SignatureException("tin của app khác");
    return o;
  }
  /** Trả lời cho trang: k = moi (đang là bản mới nhất), co (có bản mới), cai (phải cài tệp mới). */
  static JSONObject kiem(Context c) throws IOException, GeneralSecurityException, JSONException {
    JSONObject o = hoi(c), r = new JSONObject(); int so = o.getInt("so");
    if (so <= dangDung(c) || so == p(c).getInt("xau", 0)) return r.put("k", "moi");
    return r.put("k", o.getInt("loi") > LOI ? "cai" : "co").put("so", so).put("ver", o.getString("ver")).put("ghi", o.optJSONObject("ghi")).put("apk", o.optString("apk"));
  }
  /** Tải và chuyển sang bản mới; true nếu cần mở lại trang. */
  static boolean nhan(Context c) throws IOException, GeneralSecurityException, JSONException {
    if (!"co".equals(kiem(c).getString("k"))) return false;
    JSONObject o = hoi(c); int so = o.getInt("so");
    if (so <= dangDung(c) || o.getInt("loi") > LOI) return false;
    byte[] b = tai(GOC + ten(o.getString("tep")));
    StringBuilder h = new StringBuilder(); for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) h.append(String.format("%02x", x));
    if (!h.toString().equals(o.getString("bam"))) throw new SignatureException("tệp không khớp");
    JSONObject g = new JSONObject(new String(b, "UTF-8")); File d = thuMuc(c, so); xoa(d);
    if (!d.mkdirs()) throw new IOException("không tạo được thư mục");
    for (String t : TEP) ghi(new File(d, t), g.getString(t).getBytes("UTF-8"));
    SharedPreferences s = p(c);
    if (!s.edit().putInt("truoc", dangCho(c) ? 0 : s.getInt("dung", 0)).putInt("dung", so).putInt("cho", 0).commit()) throw new IOException("không lưu được");
    return true;
  }
  /** Chỉ nhận tên tệp trơn, không cho đường dẫn. */
  static String ten(String t) throws IOException { if (!t.matches("[A-Za-z0-9._-]+")) throw new IOException("tên tệp lạ"); return t; }

  static void ghi(File f, byte[] b) throws IOException { FileOutputStream o = new FileOutputStream(f); try { o.write(b); o.getFD().sync(); } finally { o.close(); } }
  static byte[] doc(InputStream i) throws IOException {
    try { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n;
      while ((n = i.read(b)) > 0) { o.write(b, 0, n); if (o.size() > TOI_DA) throw new IOException("quá lớn"); }
      return o.toByteArray(); } finally { i.close(); }
  }
  static byte[] tai(String u) throws IOException {
    HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection();
    try { h.setConnectTimeout(10000); h.setReadTimeout(15000); h.setUseCaches(false); h.setInstanceFollowRedirects(false);
      if (h.getResponseCode() != 200) throw new IOException("mã " + h.getResponseCode());
      return doc(h.getInputStream()); } finally { h.disconnect(); }
  }
}
