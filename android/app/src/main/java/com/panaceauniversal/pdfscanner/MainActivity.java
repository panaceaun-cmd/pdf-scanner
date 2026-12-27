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
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;


import org.json.JSONArray;
import org.json.JSONObject;

import java.net.HttpURLConnection;
import java.net.URL;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;

/**
 * Super PDF Scanner Panacea: собственное приложение (без Chrome).
 * Вся программа лежит внутри APK (assets) и работает без интернета и без сайта.
 * Файлы отдаются по адресу https://panaceaun-cmd.github.io/pdf-scanner-app/ (WebViewAssetLoader),
 * поэтому хранилище документов то же, что у сборок 4–5. Камеру разрешает сам Android.
 * Мост PanaceaApp: сохранение в «Загрузки», «Поделиться», приём файлов из других приложений.
 */
public class MainActivity extends Activity {
    static final String HOST = "panaceaun-cmd.github.io";
    static final String PREFIX = "/pdf-scanner-app/";
    static final String START = "https://" + "panaceaun-cmd.github.io" + PREFIX + "index.html";
    static final String RELEASE_API = "https://api.github.com/repos/panaceaun-cmd/pdf-scanner/releases/tags/android-latest";
    static final String REL_DL = "https://github.com/panaceaun-cmd/pdf-scanner/releases/download/android-latest/";
    static final int RQ_CAM = 1, RQ_FILE = 2, RQ_CAM_FOR_CAPTURE = 3;

    WebView web;
    PermissionRequest pendingPerm;
    ValueCallback<Uri[]> fileCb;
    WebChromeClient.FileChooserParams fileParams;
    Uri captureUri;
    final ArrayList<String[]> pending = new ArrayList<>();   // входящие файлы: имя, тип, base64
    final ArrayList<File> shareList = new ArrayList<>();
    final ArrayList<String> shareTypes = new ArrayList<>();
    WebViewAssetLoader assets;
    File pendingApk;
    boolean pendingUpdate;
    static final String ACTION_INSTALLED = "com.panaceauniversal.pdfscanner.INSTALL_STATUS";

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
        // распознанный текст на листе при 100 % мельче 8 px — без этого WebView увеличивал его и текст наезжал на линии таблицы
        s.setMinimumFontSize(1);
        s.setMinimumLogicalFontSize(1);
        s.setUserAgentString(s.getUserAgentString() + " PanaceaApp/1");
        web.addJavascriptInterface(new Bridge(), "PanaceaApp");
        assets = new WebViewAssetLoader.Builder().setDomain(HOST)
            // скачанные модели перевода (из памяти приложения) — по тому же адресу, что и программа
            .addPathHandler(PREFIX + "tm/", new WebViewAssetLoader.InternalStoragePathHandler(this, tmDir()))
            .addPathHandler(PREFIX, new WebViewAssetLoader.AssetsPathHandler(this)).build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return assets.shouldInterceptRequest(r.getUrl());
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("https".equals(u.getScheme()) && HOST.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith(PREFIX)) return false;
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
        autoUpdateCheck();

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
        if (pendingApk != null && (Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls())) { File f = pendingApk; pendingApk = null; installApk(f); }
        if (pendingUpdate && (Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls())) { pendingUpdate = false; ulog("Разрешение получено. Продолжаю обновление…"); checkUpdate(); }
    }

    /* «Назад» решает сама программа: закрыть окно, вернуться на главный экран, выйти — только двойным нажатием на главном.
       (История браузера здесь ненадёжна: Android пропускает записи, созданные без нажатия, и закрывал приложение) */
    void goBack() {
        web.evaluateJavascript("window.appBack?appBack():'none'", r -> {
            if (r != null && r.contains("exit")) finish();
            else if (r == null || r.contains("none") || r.equals("null")) { if (web.canGoBack()) web.goBack(); else finish(); }
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { goBack(); }

    @Override
    protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (i != null && ACTION_INSTALLED.equals(i.getAction())) { installStatus(i); return; }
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
        /* только картинки: галерея Android (системный выбор фото) — последние снимки и скриншоты сверху, альбомы «Скриншоты», мессенджеры; разрешений не нужно */
        try {
            boolean img = p != null && p.getAcceptTypes() != null && p.getAcceptTypes().length > 0;
            if (p != null) for (String t : p.getAcceptTypes()) for (String x : t.split(",")) { x = x.trim(); if (!x.startsWith("image/")) img = false; }
            if (img) {
                boolean multi = p.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE;
                Intent it;
                boolean photoPicker = Build.VERSION.SDK_INT >= 33 || (Build.VERSION.SDK_INT >= 30 && android.os.ext.SdkExtensions.getExtensionVersion(Build.VERSION_CODES.R) >= 2);
                if (photoPicker) {
                    it = new Intent(MediaStore.ACTION_PICK_IMAGES);
                    if (multi) it.putExtra(MediaStore.EXTRA_PICK_IMAGES_MAX, 50);
                } else {
                    it = new Intent(Intent.ACTION_PICK, MediaStore.Images.Media.EXTERNAL_CONTENT_URI);
                    it.setType("image/*");
                    if (multi) it.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                }
                startActivityForResult(it, RQ_FILE);
                return;
            }
        } catch (Exception ignored) { }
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

    /* ---------- обновление приложения из GitHub (сборки «android-latest») ---------- */
    void ulog(String m) { runOnUiThread(() -> web.evaluateJavascript("window.nativeLog&&nativeLog(" + JSONObject.quote(m) + ")", null)); }

    int installedRun() {
        try {
            long vc = Build.VERSION.SDK_INT >= 28 ? getPackageManager().getPackageInfo(getPackageName(), 0).getLongVersionCode()
                                                  : getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
            return (int) vc - 1;
        } catch (Exception e) { return 0; }
    }

    String versionName() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return "?"; }
    }

    HttpURLConnection open(String u) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(20000); c.setReadTimeout(60000); c.setInstanceFollowRedirects(true);
        c.setRequestProperty("User-Agent", "SuperPdfScanner");
        c.setRequestProperty("Accept", "application/vnd.github+json");
        return c;
    }

    void checkUpdate() {
        /* версия для Google Play обновляется только через Play: правила Play запрещают ставить APK в обход магазина */
        if (!BuildConfig.SELF_UPDATE) {
            ulog("Это версия из Google Play — обновления приходят через Play Маркет. Открываю страницу приложения…");
            runOnUiThread(() -> {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
                catch (Exception e) { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + getPackageName()))); }
            });
            return;
        }
        new Thread(() -> {
            try {
                int mine = installedRun(), latest = 0; long size = 0; String sha = "", url = REL_DL + "PDF-Scanner-offline.apk";
                /* 1) маленький файл version.json в Release — без лимитов API GitHub; 2) запасной путь — API */
                try {
                    JSONObject v = new JSONObject(readText(REL_DL + "version.json"));
                    latest = v.optInt("run"); size = v.optLong("size"); sha = v.optString("sha256");
                } catch (Exception e1) {
                    ulog("version.json недоступен (" + why(e1) + "), спрашиваю GitHub API…");
                    JSONObject j = new JSONObject(readText(RELEASE_API));
                    Matcher m = Pattern.compile("сборка (\\d+)").matcher(j.optString("name"));
                    latest = m.find() ? Integer.parseInt(m.group(1)) : 0;
                    JSONArray as = j.optJSONArray("assets");
                    if (as != null) for (int i = 0; i < as.length(); i++) { JSONObject a = as.getJSONObject(i); if (a.optString("name").endsWith(".apk")) { url = a.optString("browser_download_url"); size = a.optLong("size"); } }
                }
                ulog("На GitHub сборка " + latest + ", у вас сборка " + mine + ".");
                if (latest <= 0) { ulog("Не удалось узнать номер новой сборки. Попробуйте позже."); return; }
                if (latest <= mine) { ulog("Установлена последняя версия. Обновление не требуется."); return; }
                if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
                    pendingUpdate = true;
                    ulog("Нужно один раз разрешить установку обновлений: включите «Разрешить из этого источника» и вернитесь назад — обновление продолжится само.");
                    runOnUiThread(() -> { try { startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); } catch (Exception e) { ulog("Откройте: Настройки телефона → Приложения → Super PDF Scanner → Установка неизвестных приложений → Разрешить."); } });
                    return;
                }
                long free = getCacheDir().getUsableSpace();
                if (size > 0 && free < size + 40_000_000L) { ulog("Мало свободного места: нужно около " + ((size + 40_000_000L) / 1_000_000) + " МБ, свободно " + (free / 1_000_000) + " МБ. Освободите место и нажмите ещё раз."); return; }
                /* файл пишется сразу в системный установщик Android (без копии в памяти), с докачкой при обрыве и проверкой SHA-256 */
                android.content.pm.PackageInstaller pi = getPackageManager().getPackageInstaller();
                android.content.pm.PackageInstaller.SessionParams sp = new android.content.pm.PackageInstaller.SessionParams(android.content.pm.PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                if (size > 0) sp.setSize(size);
                sp.setAppPackageName(getPackageName());
                int sid = pi.createSession(sp);
                android.content.pm.PackageInstaller.Session ses = pi.openSession(sid);
                java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-256");
                long got = 0;
                try {
                    ulog("Скачиваю новую сборку" + (size > 0 ? " (" + (size / 1_000_000) + " МБ)" : "") + "…");
                    for (int attempt = 1; ; attempt++) {
                        try {
                            HttpURLConnection d = open(url); d.setRequestProperty("Accept", "application/octet-stream");
                            if (got > 0) d.setRequestProperty("Range", "bytes=" + got + "-");
                            int code = d.getResponseCode();
                            if (got > 0 && code != 206) throw new Exception("сервер не продолжил загрузку (код " + code + ")");
                            if (got == 0 && code != 200) throw new Exception("сервер ответил " + code);
                            long total = size > 0 ? size : got + d.getContentLengthLong();
                            try (InputStream in = d.getInputStream(); OutputStream o = ses.openWrite("base.apk", got, total > 0 ? total - got : -1)) {
                                byte[] b = new byte[65536]; int n; int last = (int) (total > 0 ? got * 10 / total : 0);
                                while ((n = in.read(b)) > 0) { o.write(b, 0, n); md.update(b, 0, n); got += n;
                                    if (total > 0) { int t = (int) (got * 10 / total); if (t != last) { last = t; ulog("Скачано " + (t * 10) + "% (" + (got / 1_000_000) + " из " + (total / 1_000_000) + " МБ)"); } } }
                                ses.fsync(o);
                            }
                            if (size > 0 && got != size) throw new Exception("файл скачан не полностью: " + got + " из " + size + " байт");
                            break;
                        } catch (Exception e2) {
                            if (attempt >= 6) throw e2;
                            ulog("Связь прервалась (" + why(e2) + "). Продолжаю с " + (got / 1_000_000) + " МБ, попытка " + (attempt + 1) + " из 6…");
                            Thread.sleep(2500L * attempt);
                        }
                    }
                    if (!sha.isEmpty() && !hex(md.digest()).equals(sha)) throw new Exception("файл повреждён при загрузке (не совпала контрольная сумма)");
                    ulog("Скачано и проверено. Запускаю установку…");
                    Intent cb = new Intent(this, MainActivity.class).setAction(ACTION_INSTALLED).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
                    int fl = android.app.PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? android.app.PendingIntent.FLAG_MUTABLE : 0);
                    ses.commit(android.app.PendingIntent.getActivity(this, 7, cb, fl).getIntentSender());
                    ses.close();
                } catch (Exception e3) { try { ses.abandon(); } catch (Exception ignore) {} throw e3; }
            } catch (Exception e) { ulog("Не удалось обновить: " + why(e) + ". Проверьте интернет и нажмите ещё раз."); }
        }).start();
    }

    String readText(String u) throws Exception {
        HttpURLConnection c = open(u);
        int code = c.getResponseCode(); if (code != 200) throw new Exception("код " + code);
        try (InputStream in = c.getInputStream(); ByteArrayOutputStream o = new ByteArrayOutputStream()) {
            byte[] b = new byte[16384]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); return o.toString("UTF-8");
        }
    }

    /* ответ системного установщика: подтверждение пользователя или понятная причина ошибки */
    @SuppressWarnings("deprecation")
    void installStatus(Intent i) {
        int st = i.getIntExtra(android.content.pm.PackageInstaller.EXTRA_STATUS, -999);
        String msg = i.getStringExtra(android.content.pm.PackageInstaller.EXTRA_STATUS_MESSAGE);
        if (st == android.content.pm.PackageInstaller.STATUS_PENDING_USER_ACTION) {
            ulog("Нажмите «Обновить» / «Установить» в окне Android. Документы сохранятся.");
            Intent c = (Intent) i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (c != null) try { startActivity(c.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e) { ulog("Не удалось открыть окно установки: " + why(e)); }
            return;
        }
        if (st == android.content.pm.PackageInstaller.STATUS_SUCCESS) { ulog("Обновление установлено."); return; }
        String why = st == android.content.pm.PackageInstaller.STATUS_FAILURE_STORAGE ? "мало места в памяти телефона"
            : st == android.content.pm.PackageInstaller.STATUS_FAILURE_CONFLICT ? "конфликт с установленной версией (другая подпись: удалите старое приложение и поставьте новое вручную)"
            : st == android.content.pm.PackageInstaller.STATUS_FAILURE_INCOMPATIBLE ? "сборка несовместима с этим телефоном"
            : st == android.content.pm.PackageInstaller.STATUS_FAILURE_ABORTED ? "установка отменена"
            : st == android.content.pm.PackageInstaller.STATUS_FAILURE_BLOCKED ? "установку заблокировал телефон"
            : st == android.content.pm.PackageInstaller.STATUS_FAILURE_INVALID ? "файл установки повреждён" : "код " + st;
        ulog("Обновление не установлено: " + why + (msg != null ? " (" + msg + ")" : "") + ". Нажмите «Обновить программу» ещё раз.");
    }

    /* ---------- PDF по умолчанию ---------- */
    File samplePdf() throws Exception {
        File d = new File(getCacheDir(), "share"); d.mkdirs(); File f = new File(d, "Super-PDF-Scanner.pdf");
        if (!f.exists()) {
            android.graphics.pdf.PdfDocument doc = new android.graphics.pdf.PdfDocument();
            android.graphics.pdf.PdfDocument.Page pg = doc.startPage(new android.graphics.pdf.PdfDocument.PageInfo.Builder(595, 842, 1).create());
            android.graphics.Paint p = new android.graphics.Paint(); p.setTextSize(22); p.setAntiAlias(true);
            pg.getCanvas().drawText("Super PDF Scanner Panacea", 60, 120, p);
            p.setTextSize(15); pg.getCanvas().drawText("PDF files now open in this app. / Los PDF se abren en esta app.", 60, 160, p);
            doc.finishPage(pg); try (FileOutputStream o = new FileOutputStream(f)) { doc.writeTo(o); } doc.close();
        }
        return f;
    }
    Intent pdfView() throws Exception {
        Uri u = FileProvider.getUriForFile(this, getPackageName() + ".files", samplePdf());
        return new Intent(Intent.ACTION_VIEW).setDataAndType(u, "application/pdf").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    }
    String pdfDefault() {
        try {
            android.content.pm.ResolveInfo r = getPackageManager().resolveActivity(pdfView(), PackageManager.MATCH_DEFAULT_ONLY);
            if (r == null || r.activityInfo == null) return "none";
            String pkg = r.activityInfo.packageName;
            if (getPackageName().equals(pkg)) return "ours";
            if ("android".equals(pkg) || pkg.contains("resolver") || pkg.contains("intentresolver")) return "none";
            return "other:" + r.loadLabel(getPackageManager()).toString().replace(":", " ") + ":" + pkg;
        } catch (Exception e) { return "none"; }
    }
    void askPdfDefault() {
        try {
            String st = pdfDefault();
            if (st.startsWith("other:")) {
                String pkg = st.substring(st.lastIndexOf(':') + 1);
                toast("Откройте «Открывать по умолчанию» и нажмите «Сбросить», затем вернитесь");
                startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg)));
                return;
            }
            /* окно Android «Открыть с помощью»: выберите Super PDF Scanner и «Всегда» */
            startActivity(pdfView());
        } catch (Exception e) { toast("Не удалось открыть выбор программы: " + why(e)); }
    }

    /* при запуске приложение само (без окна программы) проверяет новую сборку и предлагает обновиться —
       так обновление работает, даже если что-то в окне программы не отвечает */
    void autoUpdateCheck() {
        if (!BuildConfig.SELF_UPDATE) return;
        android.content.SharedPreferences sp = getSharedPreferences("app", MODE_PRIVATE);
        if (System.currentTimeMillis() - sp.getLong("updLater", 0) < 6 * 3600_000L) return;
        new Thread(() -> {
            try {
                JSONObject v = new JSONObject(readText(REL_DL + "version.json"));
                int latest = v.optInt("run"), mine = installedRun();
                if (latest <= mine) return;
                runOnUiThread(() -> {
                    if (isFinishing()) return;
                    new android.app.AlertDialog.Builder(this)
                        .setTitle("Доступна новая версия")
                        .setMessage("Сборка " + latest + " (у вас " + mine + "). Обновить сейчас? Документы сохранятся.")
                        .setPositiveButton("Обновить", (d, w) -> { toast("Скачиваю обновление… Ход загрузки — в Настройках под кнопкой «Обновить программу»"); checkUpdate(); })
                        .setNegativeButton("Позже", (d, w) -> sp.edit().putLong("updLater", System.currentTimeMillis()).apply())
                        .show();
                });
            } catch (Exception ignore) { }
        }).start();
    }

    void installApk(File f) {
        try {
            Uri u = FileProvider.getUriForFile(this, getPackageName() + ".files", f);
            Intent it = new Intent(Intent.ACTION_VIEW);
            it.setDataAndType(u, "application/vnd.android.package-archive");
            it.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(it);
        } catch (Exception e) { ulog("Не удалось открыть установку: " + e.getMessage()); }
    }

    /* ---------- перевод: Google ML Kit (на устройстве; модель языка скачивается один раз) ---------- */
    void trReply(String id, boolean ok, String payload, String det) {
        runOnUiThread(() -> web.evaluateJavascript("window.nativeTr&&nativeTr(" + JSONObject.quote(id) + "," + ok + "," + JSONObject.quote(payload) + "," + JSONObject.quote(det) + ")", null));
    }
    void trMsg(String id, String m) { runOnUiThread(() -> web.evaluateJavascript("window.nativeTrMsg&&nativeTrMsg(" + JSONObject.quote(id) + "," + JSONObject.quote(m) + ")", null)); }
    static String why(Exception e) { Throwable t = e.getCause() != null ? e.getCause() : e; return t.getMessage() != null ? t.getMessage() : t.toString(); }

    /* ---------- модели перевода других языков: один раз из нашего хранилища (GitHub Release), проверка SHA-256, хранятся в приложении ---------- */
    File tmDir() { File d = new File(getFilesDir(), "tm"); d.mkdirs(); return d; }
    String tmHaveJson() {
        JSONArray a = new JSONArray(); File[] ds = tmDir().listFiles();
        if (ds != null) for (File d : ds) if (new File(d, ".ok").exists()) a.put(d.getName());
        return a.toString();
    }
    static String hex(byte[] b) { StringBuilder sb = new StringBuilder(); for (byte x : b) sb.append(String.format("%02x", x)); return sb.toString(); }
    void tmDone(String id, boolean ok, String err) { runOnUiThread(() -> web.evaluateJavascript("window.nativeTmDone&&nativeTmDone(" + JSONObject.quote(id) + "," + ok + "," + JSONObject.quote(err) + ")", null)); }
    void tmGet(String id, String msgId, String json, int mb) {
        new Thread(() -> {
            try {
                JSONArray fs = new JSONArray(json); java.util.Set<String> pairs = new java.util.LinkedHashSet<>();
                long total = 0, done = 0; for (int i = 0; i < fs.length(); i++) total += fs.getJSONObject(i).optLong("size", 0);
                for (int i = 0; i < fs.length(); i++) {
                    JSONObject f = fs.getJSONObject(i); String rel = f.getString("rel"); pairs.add(f.getString("pair"));
                    File out = new File(tmDir(), rel); out.getParentFile().mkdirs();
                    if (!rel.matches("[a-z]{4}/[A-Za-z0-9._-]+")) throw new Exception("неверное имя файла");
                    HttpURLConnection c = (HttpURLConnection) new URL(f.getString("url")).openConnection();
                    c.setInstanceFollowRedirects(true); c.setConnectTimeout(20000); c.setReadTimeout(60000);
                    if (c.getResponseCode() != 200) throw new Exception("хранилище ответило " + c.getResponseCode());
                    java.security.MessageDigest gzH = java.security.MessageDigest.getInstance("SHA-256"), rawH = java.security.MessageDigest.getInstance("SHA-256");
                    File part = new File(out.getPath() + ".part");
                    try (InputStream in = new java.security.DigestInputStream(c.getInputStream(), gzH);
                         java.util.zip.GZIPInputStream gz = new java.util.zip.GZIPInputStream(in, 65536);
                         OutputStream os = new FileOutputStream(part)) {
                        byte[] buf = new byte[65536]; int n; long last = 0, got = 0;
                        while ((n = gz.read(buf)) > 0) {
                            rawH.update(buf, 0, n); os.write(buf, 0, n); got += n;
                            long now = System.currentTimeMillis();
                            if (now - last > 1200 && total > 0) { last = now;
                                trMsg(msgId, "⏳ Скачиваю язык… " + Math.min(99, (int) (100 * (done + got * f.optLong("size", 1) / Math.max(1, f.optLong("rawSize", got)) ) / total)) + "% (" + mb + " МБ, один раз)"); }
                        }
                        while (in.read(buf) > 0) { } // дочитываем хвост архива для контрольной суммы
                    }
                    if (!hex(gzH.digest()).equals(f.optString("gzSha256")) || !hex(rawH.digest()).equals(f.optString("sha256"))) { part.delete(); throw new Exception("файл повреждён (не совпала контрольная сумма)"); }
                    if (!part.renameTo(out)) throw new Exception("не удалось сохранить файл");
                    done += f.optLong("size", 0);
                    trMsg(msgId, "⏳ Скачиваю язык… " + (total > 0 ? (int) (100 * done / total) : 0) + "% (" + mb + " МБ, один раз)");
                }
                for (String p : pairs) new FileOutputStream(new File(new File(tmDir(), p), ".ok")).close();
                tmDone(id, true, "");
            } catch (Exception e) { tmDone(id, false, why(e) + ". Проверьте интернет и попробуйте ещё раз."); }
        }).start();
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
        @JavascriptInterface public String version() { return versionName(); }
        @JavascriptInterface public void checkUpdate() { MainActivity.this.checkUpdate(); }
        @JavascriptInterface public boolean selfUpdate() { return BuildConfig.SELF_UPDATE; }
        @JavascriptInterface public String pdfDefault() { return MainActivity.this.pdfDefault(); }
        @JavascriptInterface public void askPdfDefault() { runOnUiThread(MainActivity.this::askPdfDefault); }
        @JavascriptInterface public String tmHave() { return tmHaveJson(); }
        @JavascriptInterface public void tmGet(String id, String msgId, String filesJson, int mb) { MainActivity.this.tmGet(id, msgId, filesJson, mb); }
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

        /* рукописный текст: снимок открывается в Google Lens (приложение Google на телефоне) — там рукопись распознаётся и переводится */
        /* текст, скопированный в Google Lens: читаем буфер обмена, когда пользователь вернулся в приложение */
        @JavascriptInterface public String clip() {
            try {
                android.content.ClipboardManager cm = (android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                ClipData c = cm == null ? null : cm.getPrimaryClip();
                if (c == null || c.getItemCount() == 0) return "";
                CharSequence t = c.getItemAt(0).coerceToText(MainActivity.this);
                return t == null ? "" : t.toString();
            } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void lens(String b64) {
            runOnUiThread(() -> {
                try {
                    File dir = new File(getCacheDir(), "share"); dir.mkdirs();
                    File f = new File(dir, "rukopis.jpg");
                    try (FileOutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(b64, Base64.DEFAULT)); }
                    Uri u = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", f);
                    Intent it = new Intent(Intent.ACTION_SEND).setType("image/jpeg").putExtra(Intent.EXTRA_STREAM, u);
                    it.setClipData(ClipData.newRawUri("", u)); it.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    for (String pk : new String[]{"com.google.android.googlequicksearchbox", "com.google.ar.lens"}) {
                        try { startActivity(new Intent(it).setPackage(pk)); return; } catch (Exception ignored) { }
                    }
                    startActivity(Intent.createChooser(it, "Распознать рукопись"));
                } catch (Exception e) { toast("Не удалось открыть Google Lens"); }
            });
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
