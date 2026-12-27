package vn.quan.licham;

import android.speech.tts.*;
import java.util.*;

/** Đọc tiếng Việt bằng giọng có sẵn của máy. Báo về trang: docXong("xong") hoặc docXong("thieu") khi máy không có giọng tiếng Việt. */
class Voice extends UtteranceProgressListener implements TextToSpeech.OnInitListener {
  final Main app;
  final TextToSpeech tts;
  int state; // 0: đang khởi động, 1: dùng được, -1: không có giọng tiếng Việt
  String wait;
  int last;

  Voice(Main a) { app = a; tts = new TextToSpeech(a, this); }

  @Override public void onInit(int status) {
    int r = status == TextToSpeech.SUCCESS ? tts.setLanguage(new Locale("vi", "VN")) : TextToSpeech.LANG_NOT_SUPPORTED;
    state = r >= TextToSpeech.LANG_AVAILABLE ? 1 : -1;
    if (state == 1) tts.setOnUtteranceProgressListener(this);
    String t = wait; wait = null;
    if (t != null) speak(t);
  }
  void speak(String t) {
    if (state == 0) { wait = t; return; }
    if (state < 0) { app.js("docXong", "'thieu'"); app.voice = null; close(); return; } // lần sau thử lại, phòng khi vừa tải giọng
    if (tts.speak(t, TextToSpeech.QUEUE_FLUSH, null, "" + ++last) != TextToSpeech.SUCCESS) app.js("docXong", "'loi'");
  }
  void hush() { wait = null; last++; if (state == 1) tts.stop(); }
  void close() { tts.shutdown(); }
  /** Câu bị câu mới thay thế thì không báo, để nút loa không tắt nhầm. */
  void end(String id) { if (id.equals("" + last)) app.js("docXong", "'xong'"); }
  @Override public void onStart(String id) {}
  @Override public void onDone(String id) { end(id); }
  @Override public void onError(String id) { end(id); }
}
