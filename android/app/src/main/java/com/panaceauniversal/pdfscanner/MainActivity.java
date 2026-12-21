package com.panaceauniversal.pdfscanner;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;

/**
 * Super PDF Scanner Panacea: собственное приложение (без Chrome).
 * Сайт открывается во встроенном WebView; камеру разрешает сам Android,
 * поэтому живая камера и автоснимок работают без настроек Chrome.
 * Мост PanaceaApp: сохранение в «Загрузки», «Поделиться», приём файлов из других приложений.
 */
public class MainActivity extends Activity {
    static final String HOST = "panaceaun-cmd.github.io";
    static final String START = "https://panaceaun-cmd.github.io/pdf-scanner/index.html";
    static final int RQ_CAM = 1, RQ_FILE = 2, RQ_CAM_FOR_CAPTURE = 3;

    WebView web;
    PermissionRequest pendingPerm;
    ValueCallback<Uri[]> fileCb;
    WebChromeClient.FileChooserParams fileParams;
    Uri captureUri;
    final ArrayList<String[]> pending = new ArrayList<>();   // входящие файлы: имя, тип, base64
    final ArrayList<File> shareList = new ArrayList<>();
    final ArrayList<String> shareTypes = new ArrayList<>();

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setStatusBarColor(Color.parseColor("#2A0A63"));
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#2A0A63"));
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        // Android 15+: окно на весь экран, контент не должен уходить под системные панели и клавиатуру
        root.setOnApplyWindowInsetsListener((v, ins) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets sb = ins.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime() | WindowInsets.Type.displayCutout());
                v.setPadding(sb.left, sb.top, sb.right, sb.bottom);
            } else {
                v.setPadding(ins.getSystemWindowInsetLeft(), ins.getSystemWindowInsetTop(), ins.getSystemWindowInsetRight(), ins.getSystemWindowInsetBottom());
            }
            return ins;
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setUserAgentString(s.getUserAgentString() + " PanaceaApp/1");
        web.addJavascriptInterface(new Bridge(), "PanaceaApp");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("https".equals(u.getScheme()) && HOST.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith("/pdf-scanner")) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { toast("Не удалось открыть ссылку"); }
                return true;
            }
            @Override
            public void onPageFinished(WebView v, String url) {
                if (!pending.isEmpty()) v.evaluateJavascript("window.nativeCheck&&nativeCheck()", null);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest req) {
                runOnUiThread(() -> {
                    boolean cam = false;
                    for (String r : req.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) cam = true;
                    if (!cam) { req.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        req.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                    } else {
                        pendingPerm = req;
                        markAsked();
                        requestPermissions(new String[]{Manifest.permission.CAMERA}, RQ_CAM);
                    }
                });
            }
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb; fileParams = p;
                if (p.isCaptureEnabled()) {
                    if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                        markAsked();
                        requestPermissions(new String[]{Manifest.permission.CAMERA}, RQ_CAM_FOR_CAPTURE);
                    } else startCapture();
                } else startPicker(p);
                return true;
            }
        });

        if (b != null) web.restoreState(b); else web.loadUrl(START);
        handleIntent(getIntent());

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
    }

    void markAsked() { getSharedPreferences("app", MODE_PRIVATE).edit().putBoolean("camAsked", true).apply(); }

    /** granted — разрешено; ask — Android ещё спросит; denied — запрещено навсегда, нужен экран настроек */
    String cameraState() {
        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) return "granted";
        boolean asked = getSharedPreferences("app", MODE_PRIVATE).getBoolean("camAsked", false);
        if (asked && !shouldShowRequestPermissionRationale(Manifest.permission.CAMERA)) return "denied";
        return "ask";
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.evaluateJavascript("window.nativeResume&&nativeResume()", null);
    }

    void goBack() { if (web.canGoBack()) web.goBack(); else finish(); }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { goBack(); }

    @Override
    protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        handleIntent(i);
        if (!pending.isEmpty()) web.evaluateJavascript("window.nativeCheck&&nativeCheck()", null);
    }

    /* файлы из других приложений: «Поделиться» и «Открыть с помощью» */
    void handleIntent(Intent i) {
        if (i == null) return;
        String a = i.getAction();
        ArrayList<Uri> us = new ArrayList<>();
        try {
            if (Intent.ACTION_SEND.equals(a)) {
                Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
                if (u != null) us.add(u);
                else {
                    CharSequence t = i.getCharSequenceExtra(Intent.EXTRA_TEXT);
                    if (t != null) pending.add(new String[]{"текст.txt", "text/plain", Base64.encodeToString(t.toString().getBytes("UTF-8"), Base64.NO_WRAP)});
                }
            } else if (Intent.ACTION_SEND_MULTIPLE.equals(a)) {
                ArrayList<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                if (l != null) us.addAll(l);
            } else if (Intent.ACTION_VIEW.equals(a) && i.getData() != null && !"https".equals(i.getData().getScheme())) {
                us.add(i.getData());
            }
        } catch (Exception e) { /* пропускаем повреждённое намерение */ }
        for (Uri u : us) {
            try { pending.add(new String[]{nameOf(u), typeOf(u), Base64.encodeToString(readAll(u), Base64.NO_WRAP)}); }
            catch (Exception e) { toast("Не удалось прочитать файл"); }
        }
        if (!us.isEmpty()) { i.setAction(Intent.ACTION_MAIN); }
    }

    String typeOf(Uri u) { String t = getContentResolver().getType(u); return t != null ? t : "application/octet-stream"; }

    String nameOf(Uri u) {
        String n = null;
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) n = c.getString(0);
        } catch (Exception ignored) { }
        if (n == null) n = u.getLastPathSegment();
        return n != null ? n : "файл";
    }

    byte[] readAll(Uri u) throws Exception {
        try (InputStream in = getContentResolver().openInputStream(u); ByteArrayOutputStream o = new ByteArrayOutputStream()) {
            byte[] buf = new byte[65536]; int n;
            while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
            return o.toByteArray();
        }
    }

    /* камера телефона для <input capture> */
    void startCapture() {
        try {
            File dir = new File(getCacheDir(), "capture"); dir.mkdirs();
            File f = new File(dir, "scan_" + System.currentTimeMillis() + ".jpg");
            captureUri = FileProvider.getUriForFile(this, getPackageName() + ".files", f);
            Intent it = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            it.putExtra(MediaStore.EXTRA_OUTPUT, captureUri);
            it.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivityForResult(it, RQ_FILE);
        } catch (Exception e) { captureUri = null; startPicker(fileParams); }
    }

    void startPicker(WebChromeClient.FileChooserParams p) {
        captureUri = null;
        try {
            Intent it = new Intent(Intent.ACTION_GET_CONTENT);
            it.addCategory(Intent.CATEGORY_OPENABLE);
            it.setType("*/*");
            ArrayList<String> mt = new ArrayList<>();
            if (p != null) for (String t : p.getAcceptTypes()) for (String x : t.split(",")) { x = x.trim(); if (x.contains("/")) mt.add(x); }
            if (!mt.isEmpty() && mt.size() == countAccept(p)) it.putExtra(Intent.EXTRA_MIME_TYPES, mt.toArray(new String[0]));
            if (p != null && p.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE) it.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
            startActivityForResult(Intent.createChooser(it, "Выберите файл"), RQ_FILE);
        } catch (Exception e) { if (fileCb != null) { fileCb.onReceiveValue(null); fileCb = null; } }
    }

    int countAccept(WebChromeClient.FileChooserParams p) {
        int n = 0; for (String t : p.getAcceptTypes()) for (String x : t.split(",")) if (!x.trim().isEmpty()) n++; return n;
    }

    @Override
    protected void onActivityResult(int rq, int rc, Intent data) {
        super.onActivityResult(rq, rc, data);
        if (rq != RQ_FILE || fileCb == null) return;
        Uri[] res = null;
        if (rc == RESULT_OK) {
            if (captureUri != null) res = new Uri[]{captureUri};
            else if (data != null) {
                ClipData cd = data.getClipData();
                if (cd != null && cd.getItemCount() > 0) {
                    res = new Uri[cd.getItemCount()];
                    for (int k = 0; k < cd.getItemCount(); k++) res[k] = cd.getItemAt(k).getUri();
                } else if (data.getData() != null) res = new Uri[]{data.getData()};
            }
        }
        fileCb.onReceiveValue(res);
        fileCb = null; captureUri = null;
    }

    @Override
    public void onRequestPermissionsResult(int rq, String[] perms, int[] gr) {
        boolean ok = gr.length > 0 && gr[0] == PackageManager.PERMISSION_GRANTED;
        if (rq == RQ_CAM && pendingPerm != null) {
            if (ok) pendingPerm.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); else pendingPerm.deny();
            pendingPerm = null;
        } else if (rq == RQ_CAM_FOR_CAPTURE) {
            if (ok) startCapture(); else startPicker(fileParams);
        }
    }

    void toast(String m) { runOnUiThread(() -> Toast.makeText(this, m, Toast.LENGTH_LONG).show()); }

    static String safe(String n) { String s = n == null ? "file" : n.replaceAll("[\\\\/:*?\"<>|]", "_"); return s.isEmpty() ? "file" : s; }

    /* мост для страницы */
    class Bridge {
        @JavascriptInterface public int pendingCount() { return pending.size(); }
        @JavascriptInterface public String pendingName(int i) { return pending.get(i)[0]; }
        @JavascriptInterface public String pendingType(int i) { return pending.get(i)[1]; }
        @JavascriptInterface public String pendingData(int i) { return pending.get(i)[2]; }
        @JavascriptInterface public void clearPending() { pending.clear(); }
        @JavascriptInterface public String cameraState() { return MainActivity.this.cameraState(); }
        @JavascriptInterface public void openSettings() {
            runOnUiThread(() -> {
                try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null))); }
                catch (Exception e) { toast("Откройте: Настройки → Приложения → Super PDF Scanner → Разрешения → Камера"); }
            });
        }

        /** сохранение в «Загрузки» (Android 10+ без разрешений); на старых версиях — через меню «Поделиться» */
        @JavascriptInterface public void saveFile(String b64, String name, String mime) {
            byte[] d = Base64.decode(b64, Base64.DEFAULT);
            String n = safe(name);
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.MediaColumns.DISPLAY_NAME, n);
                    cv.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                    if (u == null) throw new Exception("insert");
                    try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(d); }
                    toast("Сохранено в «Загрузки»: " + n);
                } else {
                    clearShare(); addShare(b64, name, mime); share("Сохранить: " + n);
                }
            } catch (Exception e) { toast("Не удалось сохранить: " + e.getMessage()); }
        }

        @JavascriptInterface public void clearShare() { shareList.clear(); shareTypes.clear(); }

        @JavascriptInterface public void addShare(String b64, String name, String mime) {
            try {
                File dir = new File(getCacheDir(), "share"); dir.mkdirs();
                File f = new File(dir, safe(name));
                try (FileOutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(b64, Base64.DEFAULT)); }
                shareList.add(f); shareTypes.add(mime);
            } catch (Exception e) { toast("Не удалось подготовить файл"); }
        }

        @JavascriptInterface public void share(String title) {
            runOnUiThread(() -> {
                if (shareList.isEmpty()) return;
                ArrayList<Uri> us = new ArrayList<>();
                for (File f : shareList) us.add(FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", f));
                String type = shareTypes.size() == 1 ? shareTypes.get(0) : (new java.util.HashSet<>(shareTypes).size() == 1 ? shareTypes.get(0) : "*/*");
                Intent it;
                if (us.size() == 1) { it = new Intent(Intent.ACTION_SEND); it.putExtra(Intent.EXTRA_STREAM, us.get(0)); it.setClipData(ClipData.newRawUri("", us.get(0))); }
                else {
                    it = new Intent(Intent.ACTION_SEND_MULTIPLE); it.putParcelableArrayListExtra(Intent.EXTRA_STREAM, us);
                    ClipData cd = ClipData.newRawUri("", us.get(0)); for (int k = 1; k < us.size(); k++) cd.addItem(new ClipData.Item(us.get(k))); it.setClipData(cd);
                }
                it.setType(type);
                if (title != null && !title.isEmpty()) it.putExtra(Intent.EXTRA_SUBJECT, title);
                it.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try { startActivity(Intent.createChooser(it, "Поделиться")); } catch (Exception e) { toast("Нет приложений для отправки"); }
            });
        }
    }
}
