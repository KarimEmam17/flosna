package app.flosna;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import java.io.OutputStream;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.regex.Pattern;

public class MainActivity extends Activity {
    private static final int REQ_SMS = 7;
    private static final int REQ_PICK = 8;
    private static final int REQ_SAVE = 9;
    private String pendingSave;
    private ValueCallback<Uri[]> pickCallback;
    private WebView web;
    private SharedPreferences prefs;

    // Built-in bank senders: HSBC Egypt (4722), Banque Misr, InstaPay. Other banks come in through the MONEY filter.
    private static final Pattern BANK = Pattern.compile(
            "HSBC|BM (credit|debit|prepaid|meeza) card|Banque ?Misr|InstaPay|Insta Pay|\\bIPN\\b|\u0628\u0646\u0643 \u0645\u0635\u0631|\u0627\u0646\u0633\u062a\u0627 ?\u0628\u0627\u064a|\u0625\u0646\u0633\u062a\u0627 ?\u0628\u0627\u064a", Pattern.CASE_INSENSITIVE);

    // Wider net for the export: anything that talks about money, cards, accounts or transfers
    private static final Pattern MONEY = Pattern.compile(
            "EGP|USD|GBP|EUR|L\\.?E\\b|card|account|transfer|debit|credit|payment|InstaPay|IPN|wallet|"
            + "\u062c\u0646\u064a\u0647|\u0628\u0637\u0627\u0642|\u062d\u0633\u0627\u0628|\u062a\u062d\u0648\u064a\u0644|"
            + "\u0627\u0646\u0633\u062a\u0627|\u0625\u0646\u0633\u062a\u0627|\u0645\u062d\u0641\u0638\u0629|\u062e\u0635\u0645|\u0633\u062f\u0627\u062f",
            Pattern.CASE_INSENSITIVE);

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences("flosna", MODE_PRIVATE);
        getWindow().setStatusBarColor(Color.parseColor("#030814"));
        getWindow().setNavigationBarColor(Color.parseColor("#030814"));

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#030814"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pickCallback != null) pickCallback.onReceiveValue(null);
                pickCallback = callback;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                String type = "*/*";
                String[] acc = params.getAcceptTypes();
                if (acc != null) for (String a : acc) if (a != null && a.startsWith("image")) { type = "image/*"; break; }
                i.setType(type);
                try { startActivityForResult(Intent.createChooser(i, type.startsWith("image") ? "Choose a picture" : "Choose a file"), REQ_PICK); }
                catch (Exception e) { pickCallback = null; return false; }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "Android");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");

        if (!hasSms()) requestPermissions(new String[]{Manifest.permission.READ_SMS}, REQ_SMS);
    }

    private boolean hasSms() {
        return checkSelfPermission(Manifest.permission.READ_SMS) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        if (requestCode == REQ_SMS) js("window.onSmsPermission && window.onSmsPermission()");
        // first run: also ask once for notifications (payment reminders) on Android 13+
        if (requestCode == REQ_SMS && android.os.Build.VERSION.SDK_INT >= 33 && !prefs.getBoolean("askedNotify", false)
                && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
            prefs.edit().putBoolean("askedNotify", true).apply();
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 77);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_PICK && pickCallback != null) {
            Uri[] res = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) res = new Uri[]{data.getData()};
            pickCallback.onReceiveValue(res);
            pickCallback = null;
        }
        if (requestCode == REQ_SAVE) {
            String text = pendingSave; pendingSave = null;
            Uri uri = data != null ? data.getData() : null;
            if (resultCode != RESULT_OK || uri == null || text == null) { js("window.onFileSaved && window.onFileSaved(false,'')"); return; }
            try {
                OutputStream o = getContentResolver().openOutputStream(uri, "wt");
                try { o.write(text.getBytes("UTF-8")); } finally { o.close(); }
                js("window.onFileSaved && window.onFileSaved(true,'')");
            } catch (Exception e) {
                js("window.onFileSaved && window.onFileSaved(false," + JSONObject.quote(String.valueOf(e.getMessage())) + ")");
            }
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        js("window.onAppResume && window.onAppResume()");
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.onBack ? window.onBack() : false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String value) {
                if (!"true".equals(value)) MainActivity.super.onBackPressed();
            }
        });
    }

    private void js(final String code) {
        if (web == null) return;
        web.post(new Runnable() {
            @Override
            public void run() { web.evaluateJavascript(code, null); }
        });
    }

    class Bridge {
        /** Asks the user where to save a file (Downloads, Drive…) and writes the text there. Result: window.onFileSaved(ok, info). */
        @JavascriptInterface
        public void saveFile(final String name, final String mime, final String text) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    pendingSave = text;
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType(mime == null || mime.isEmpty() ? "application/json" : mime);
                    i.putExtra(Intent.EXTRA_TITLE, name);
                    try { startActivityForResult(i, REQ_SAVE); }
                    catch (Exception e) { pendingSave = null; js("window.onFileSaved && window.onFileSaved(false," + JSONObject.quote(String.valueOf(e.getMessage())) + ")"); }
                }
            });
        }

        @JavascriptInterface
        public boolean hasPermission() { return hasSms(); }

        @JavascriptInterface
        public void requestPermission() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (hasSms()) { js("window.onSmsPermission && window.onSmsPermission()"); return; }
                    if (!shouldShowRequestPermissionRationale(Manifest.permission.READ_SMS) && prefs.getBoolean("askedOnce", false)) {
                        // permanently denied: open app settings
                        Intent i = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                                Uri.parse("package:" + getPackageName()));
                        startActivity(i);
                    } else {
                        prefs.edit().putBoolean("askedOnce", true).apply();
                        requestPermissions(new String[]{Manifest.permission.READ_SMS}, REQ_SMS);
                    }
                }
            });
        }

        /** Bank SMS only (what the app uses). */
        @JavascriptInterface
        public String getSms() { return readInbox(true); } // wide: lets user-taught formats for other banks work

        /** Every SMS that mentions money/cards/accounts/transfers, for the export. */
        @JavascriptInterface
        public String getSmsAll() { return readInbox(true); }

        private String readInbox(boolean wide) {
            JSONArray out = new JSONArray();
            if (!hasSms()) return out.toString();
            Cursor c = null;
            try {
                c = getContentResolver().query(Uri.parse("content://sms/inbox"),
                        new String[]{"address", "body", "date"}, null, null, "date DESC");
                if (c == null) return out.toString();
                int count = 0;
                while (c.moveToNext() && count < 20000) {
                    String body = c.getString(1);
                    String addr = c.getString(0);
                    if (body == null) continue;
                    boolean bankSender = addr != null && (addr.contains("4722") || addr.contains("2267836477")
                            || addr.toUpperCase().contains("HSBC") || addr.toUpperCase().contains("BANQUE") || addr.toUpperCase().equals("BM") || addr.toUpperCase().contains("INSTA") || addr.toUpperCase().contains("IPN"));
                    boolean bank = bankSender || BANK.matcher(body).find();
                    if (!bank && !(wide && MONEY.matcher(body).find())) continue;
                    JSONObject o = new JSONObject();
                    o.put("address", addr == null ? "" : addr);
                    o.put("body", body);
                    o.put("date", c.getLong(2));
                    o.put("bank", bank);
                    out.put(o);
                    count++;
                }
            } catch (Exception e) {
                return "{\"error\":" + JSONObject.quote(String.valueOf(e.getMessage())) + "}";
            } finally {
                if (c != null) c.close();
            }
            return out.toString();
        }

        /** Saves text to Downloads and opens the share sheet with the file. Returns the file path or an error. */
        @JavascriptInterface
        public String exportText(String name, String text) {
            try {
                ContentValues v = new ContentValues();
                v.put("_display_name", name);
                v.put("mime_type", "text/plain");
                v.put("relative_path", "Download/");
                final Uri uri = getContentResolver().insert(Uri.parse("content://media/external/downloads"), v);
                if (uri == null) throw new Exception("could not create file");
                OutputStream o = getContentResolver().openOutputStream(uri);
                o.write(text.getBytes("UTF-8"));
                o.close();
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        Intent i = new Intent(Intent.ACTION_SEND);
                        i.setType("text/plain");
                        i.putExtra(Intent.EXTRA_STREAM, uri);
                        i.putExtra(Intent.EXTRA_SUBJECT, "Flosna bank messages");
                        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivity(Intent.createChooser(i, "Send bank messages"));
                    }
                });
                return "Download/" + name;
            } catch (Exception e) {
                return "ERROR: " + e.getMessage();
            }
        }

        /** Keeps the API key only in this phone's private app storage (never in backups or exports). */
        @JavascriptInterface
        public void setKey(String k) { prefs.edit().putString("claudeKey", k == null ? "" : k.trim()).apply(); }

        @JavascriptInterface
        public boolean hasKey() { return prefs.getString("claudeKey", "").length() > 10; }

        /** Sends a Messages API request in the background; the answer comes back to window.onClaude(id, json). */
        /** Simple GET for public data (exchange rates). Answer comes back to window.onHttp(id, {status, body}). */
        @JavascriptInterface
        public void httpGet(final String id, final String url) {
            if (!url.startsWith("https://api.frankfurter.dev/")) return;
            new Thread(new Runnable() {
                @Override
                public void run() {
                    String out;
                    HttpURLConnection c = null;
                    try {
                        c = (HttpURLConnection) new URL(url).openConnection();
                        c.setConnectTimeout(15000);
                        c.setReadTimeout(30000);
                        int code = c.getResponseCode();
                        InputStream is = code >= 400 ? c.getErrorStream() : c.getInputStream();
                        ByteArrayOutputStream bo = new ByteArrayOutputStream();
                        byte[] buf = new byte[8192];
                        int n;
                        while (is != null && (n = is.read(buf)) > 0) bo.write(buf, 0, n);
                        out = "{\"status\":" + code + ",\"body\":" + JSONObject.quote(bo.toString("UTF-8")) + "}";
                    } catch (Exception e) {
                        out = "{\"status\":0,\"body\":" + JSONObject.quote(String.valueOf(e.getMessage())) + "}";
                    } finally {
                        if (c != null) c.disconnect();
                    }
                    js("window.onHttp && window.onHttp(" + JSONObject.quote(id) + "," + out + ")");
                }
            }).start();
        }

        /** Payment reminders worked out by the app: [{id, title, text, at}] */
        @JavascriptInterface
        public void setReminders(String json) { Reminders.set(MainActivity.this, json); }

        /** Ask for notification permission (Android 13+). */
        @JavascriptInterface
        public void askNotify() {
            if (android.os.Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread(new Runnable() { public void run() { requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 77); } });
            }
        }

        @JavascriptInterface
        public boolean canNotify() {
            return android.os.Build.VERSION.SDK_INT < 33 || checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED;
        }

        /** Shows a sample notification right away. */
        @JavascriptInterface
        public void testNotify(String title, String text) { Reminders.show(MainActivity.this, "test", title, text); }

        @JavascriptInterface
        public void askClaude(final String id, final String body) {
            final String key = prefs.getString("claudeKey", "");
            new Thread(new Runnable() {
                @Override
                public void run() {
                    String out;
                    HttpURLConnection c = null;
                    try {
                        c = (HttpURLConnection) new URL("https://api.anthropic.com/v1/messages").openConnection();
                        c.setRequestMethod("POST");
                        c.setConnectTimeout(20000);
                        c.setReadTimeout(120000);
                        c.setDoOutput(true);
                        c.setRequestProperty("content-type", "application/json");
                        c.setRequestProperty("x-api-key", key);
                        c.setRequestProperty("anthropic-version", "2023-06-01");
                        OutputStream os = c.getOutputStream();
                        os.write(body.getBytes("UTF-8"));
                        os.close();
                        int code = c.getResponseCode();
                        InputStream is = code >= 400 ? c.getErrorStream() : c.getInputStream();
                        ByteArrayOutputStream bo = new ByteArrayOutputStream();
                        byte[] buf = new byte[8192];
                        int n;
                        while (is != null && (n = is.read(buf)) > 0) bo.write(buf, 0, n);
                        out = "{\"status\":" + code + ",\"body\":" + JSONObject.quote(bo.toString("UTF-8")) + "}";
                    } catch (Exception e) {
                        out = "{\"status\":0,\"body\":" + JSONObject.quote(String.valueOf(e.getMessage())) + "}";
                    } finally {
                        if (c != null) c.disconnect();
                    }
                    js("window.onClaude && window.onClaude(" + JSONObject.quote(id) + "," + out + ")");
                }
            }).start();
        }

        /** Simple GET for public data (exchange rates). Answer comes back to window.onHttp(id, {status, body}). */

        /** Colours the phone's status and navigation bars to match the chosen style. */
        @JavascriptInterface
        public void setBars(final String color, final boolean light) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        int c = Color.parseColor(color);
                        getWindow().setStatusBarColor(c);
                        getWindow().setNavigationBarColor(c);
                        web.setBackgroundColor(c);
                        android.view.View d = getWindow().getDecorView();
                        int f = d.getSystemUiVisibility();
                        if (light) f |= 0x00002000 | 0x00000010; else f &= ~(0x00002000 | 0x00000010);
                        d.setSystemUiVisibility(f);
                    } catch (Exception ignored) { }
                }
            });
        }

        @JavascriptInterface
        public String load() { return prefs.getString("state", ""); }

        @JavascriptInterface
        public void save(String json) { prefs.edit().putString("state", json).apply(); }

        @JavascriptInterface
        public void copy(String text) {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            cm.setPrimaryClip(ClipData.newPlainText("Flosna", text));
        }

        @JavascriptInterface
        public String paste() {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm.getPrimaryClip() == null || cm.getPrimaryClip().getItemCount() == 0) return "";
            CharSequence t = cm.getPrimaryClip().getItemAt(0).coerceToText(MainActivity.this);
            return t == null ? "" : t.toString();
        }

        @JavascriptInterface
        public void share(final String text) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("text/plain");
                    i.putExtra(Intent.EXTRA_TEXT, text);
                    startActivity(Intent.createChooser(i, "Flosna"));
                }
            });
        }
    }
}
