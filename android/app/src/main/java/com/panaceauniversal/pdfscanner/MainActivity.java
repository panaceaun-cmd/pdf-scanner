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

import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.common.model.DownloadConditions;
import com.google.mlkit.common.model.RemoteModelManager;
import com.google.mlkit.nl.languageid.LanguageIdentification;
import com.google.mlkit.nl.translate.TranslateLanguage;
import com.google.mlkit.nl.translate.TranslateRemoteModel;
import com.google.mlkit.nl.translate.Translation;
import com.google.mlkit.nl.translate.Translator;
import com.google.mlkit.nl.translate.TranslatorOptions;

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
        assets = new WebViewAssetLoader.Builder().setDomain(HOST)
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
        c.setConnectTimeout(15000); c.setReadTimeout(30000); c.setInstanceFollowRedirects(true);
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
                HttpURLConnection c = open(RELEASE_API);
                if (c.getResponseCode() != 200) { ulog("GitHub ответил кодом " + c.getResponseCode() + ". Попробуйте позже."); return; }
                String body;
                try (InputStream in = c.getInputStream(); ByteArrayOutputStream o = new ByteArrayOutputStream()) {
                    byte[] b = new byte[16384]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); body = o.toString("UTF-8");
                }
                JSONObject j = new JSONObject(body);
                Matcher m = Pattern.compile("(\\d+)").matcher(j.optString("name"));
                int latest = m.find() ? Integer.parseInt(m.group(1)) : 0, mine = installedRun();
                ulog("На GitHub сборка " + latest + ", у вас сборка " + mine + ".");
                if (latest <= mine) { ulog("Установлена последняя версия. Обновление не требуется."); return; }
                String url = null; JSONArray as = j.optJSONArray("assets");
                if (as != null) for (int i = 0; i < as.length(); i++) { JSONObject a = as.getJSONObject(i); if (a.optString("name").endsWith(".apk")) url = a.optString("browser_download_url"); }
                if (url == null) { ulog("Файл новой сборки не найден. Попробуйте позже."); return; }
                ulog("Скачиваю новую сборку…");
                HttpURLConnection d = open(url); d.setRequestProperty("Accept", "application/octet-stream");
                int total = d.getContentLength(); File dir = new File(getCacheDir(), "update"); dir.mkdirs();
                File f = new File(dir, "SuperPdfScanner.apk");
                try (InputStream in = d.getInputStream(); FileOutputStream o = new FileOutputStream(f)) {
                    byte[] b = new byte[65536]; int n; long got = 0; int lastPct = -1;
                    while ((n = in.read(b)) > 0) { o.write(b, 0, n); got += n;
                        if (total > 0) { int pct = (int) (got * 100 / total); if (pct / 20 != lastPct / 20) { lastPct = pct; ulog("Скачано " + pct + "%"); } } }
                }
                ulog("Скачано. Открываю установку: нажмите «Обновить» / «Установить». Документы сохранятся.");
                runOnUiThread(() -> {
                    if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
                        pendingApk = f;
                        ulog("Разрешите установку обновлений: включите «Разрешить из этого источника» и вернитесь назад.");
                        try { startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); }
                        catch (Exception e) { installApk(f); }
                    } else installApk(f);
                });
            } catch (Exception e) { ulog("Не удалось обновить: " + e.getMessage() + ". Проверьте интернет и нажмите ещё раз."); }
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

    void translateLines(String id, String json, String src, String tgt) {
        new Thread(() -> {
            try {
                JSONArray in = new JSONArray(json);
                StringBuilder all = new StringBuilder();
                for (int i = 0; i < in.length(); i++) all.append(in.getString(i)).append('\n');
                String s = src;
                if ("auto".equals(s)) {
                    String code = Tasks.await(LanguageIdentification.getClient().identifyLanguage(all.toString()));
                    s = "und".equals(code) ? null : TranslateLanguage.fromLanguageTag(code);
                    if (s == null) throw new Exception("не удалось определить язык текста — выберите язык оригинала в настройках");
                }
                String t = TranslateLanguage.fromLanguageTag(tgt);
                if (t == null) throw new Exception("язык перевода не поддерживается: " + tgt);
                JSONArray out = new JSONArray();
                if (s.equals(t)) out = in;
                else {
                    Translator tr = Translation.getClient(new TranslatorOptions.Builder().setSourceLanguage(s).setTargetLanguage(t).build());
                    try {
                        trMsg(id, "Готовлю перевод… При первом переводе на эту пару языков скачивается модель (~30 МБ), дальше — без интернета.");
                        Tasks.await(tr.downloadModelIfNeeded(new DownloadConditions.Builder().build()));
                        for (int i = 0; i < in.length(); i++) { String x = in.getString(i); out.put(x.trim().isEmpty() ? x : Tasks.await(tr.translate(x))); }
                    } finally { tr.close(); }
                }
                trReply(id, true, out.toString(), s);
            } catch (Exception e) { trReply(id, false, why(e), ""); }
        }).start();
    }

    void trDownload(String id, String src, String tgt) {
        new Thread(() -> {
            try {
                RemoteModelManager mm = RemoteModelManager.getInstance();
                DownloadConditions dc = new DownloadConditions.Builder().build();
                ArrayList<String> names = new ArrayList<>();
                for (String c : new String[]{src, tgt, "en"}) {
                    if (c == null || "auto".equals(c)) continue;
                    String l = TranslateLanguage.fromLanguageTag(c);
                    if (l == null || names.contains(l)) continue;
                    Tasks.await(mm.download(new TranslateRemoteModel.Builder(l).build(), dc));
                    names.add(l);
                }
                trMsg(id, "Готово: языки скачаны (" + String.join(", ", names) + "). Перевод работает без интернета.");
            } catch (Exception e) { trMsg(id, "Не удалось скачать языки: " + why(e) + ". Проверьте интернет."); }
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
        @JavascriptInterface public void translate(String id, String linesJson, String src, String tgt) { translateLines(id, linesJson, src, tgt); }
        @JavascriptInterface public void trDownload(String id, String src, String tgt) { MainActivity.this.trDownload(id, src, tgt); }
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
