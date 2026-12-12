// Pone la versión (leída de www/index.html), la firma y el icono en el proyecto Android
// generado por Capacitor. Se ejecuta en GitHub Actions después de "npx cap add android".
// Si algo falta, termina con un mensaje claro en vez de fallar más tarde dentro de Gradle.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const fail = msg => { console.error('\nERROR: ' + msg + '\n'); process.exit(1); };

/* ---------- Clave de firma (NUNCA en el código: viene de GitHub Secrets) ---------- */
// Es SIEMPRE la misma clave: por eso Android permite instalar cada versión encima de la anterior.
// KEYSTORE_B64 y KEYSTORE_PASSWORD se definen como "Repository secrets" en GitHub
// (Settings -> Secrets and variables → Actions) y llegan aquí como variables de entorno,
// nunca escritas en este archivo ni en el historial del repositorio.
const KS_ALIAS = 'porleer';
const KS_PASSWORD = process.env.KEYSTORE_PASSWORD;
const KS_B64 = process.env.KEYSTORE_B64;
if (!KS_PASSWORD || !KS_B64) {
  fail('Faltan los secrets KEYSTORE_B64 y/o KEYSTORE_PASSWORD en el repositorio de GitHub ' +
       '(Settings -> Secrets and variables → Actions → New repository secret).');
}

const { execFileSync } = require('child_process');
const storePath = path.join(root, 'keystore-release.jks');
fs.writeFileSync(storePath, Buffer.from(KS_B64, 'base64'));
try {
  const out = execFileSync('keytool', ['-list', '-keystore', storePath, '-storepass', KS_PASSWORD, '-alias', KS_ALIAS], { encoding: 'utf8' });
  const fp = (out.match(/SHA-256\): ([0-9A-F:]+)/) || [])[1];
  console.log('Clave de firma OK' + (fp ? ' (SHA-256 ' + fp.slice(0, 23) + '…)' : ''));
} catch (e) {
  fail('La clave de firma (secrets KEYSTORE_B64 / KEYSTORE_PASSWORD) no se puede abrir. ' +
       '¿Se pegó el valor de KEYSTORE_B64 completo, sin espacios ni saltos de línea?\n' + (e.stderr || e.message));
}
if (process.argv[2] === 'keystore') process.exit(0);

/* ---------- 1. Versión ---------- */
const html = fs.readFileSync(path.join(root, 'www/index.html'), 'utf8');
const m = html.match(/const VERSION='([0-9.]+)',BUILD=(\d+)/);
if (!m) fail('No encuentro VERSION/BUILD en www/index.html');
const [, versionName, versionCode] = m;

const gradlePath = path.join(root, 'android/app/build.gradle');
if (!fs.existsSync(gradlePath)) fail('No existe android/app/build.gradle (¿falló "npx cap add android"?)');
let g = fs.readFileSync(gradlePath, 'utf8');

// versionCode (build) tiene que subir siempre para que Android actualice sin desinstalar
g = g.replace(/versionCode\s+\d+/, 'versionCode ' + versionCode)
     .replace(/versionName\s+"[^"]*"/, 'versionName "' + versionName + '"');
if (!g.includes('versionCode ' + versionCode) || !g.includes('versionName "' + versionName + '"')) {
  fail('No pude poner versionCode/versionName en build.gradle');
}

/* ---------- 2. Firma ---------- */
const q = v => "'" + String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
const signing = [
  'signingConfigs {',
  '        release {',
  '            storeFile file(' + q(storePath.replace(/\\/g, '/')) + ')',
  '            storePassword ' + q(KS_PASSWORD),
  '            keyAlias ' + q(KS_ALIAS),
  '            keyPassword ' + q(KS_PASSWORD),
  '        }',
  '    }',
  '    buildTypes {'
].join('\n');

if (!/signingConfigs\s*\{/.test(g)) {
  if (!/buildTypes\s*\{/.test(g)) fail('No encuentro "buildTypes" en build.gradle');
  g = g.replace(/buildTypes\s*\{/, signing);
}
if (!/signingConfig\s+signingConfigs\.release/.test(g)) {
  g = g.replace(/(buildTypes\s*\{\s*release\s*\{)/, '$1\n            signingConfig signingConfigs.release');
}
if (!/signingConfig\s+signingConfigs\.release/.test(g)) fail('No pude activar la firma en build.gradle');
// Sin revisión "lint" en release: es solo análisis de calidad y a veces falla por avisos que no impiden compilar.
if (!/checkReleaseBuilds/.test(g)) g = g.replace(/^android\s*\{/m, 'android {\n    lint {\n        checkReleaseBuilds false\n        abortOnError false\n    }\n');
fs.writeFileSync(gradlePath, g);

/* ---------- 2b. Endurecer el manifiesto (sin tráfico http sin cifrar) ---------- */
(function hardenManifest() {
  const mp = path.join(root, 'android/app/src/main/AndroidManifest.xml');
  if (!fs.existsSync(mp)) return;
  let m = fs.readFileSync(mp, 'utf8');
  if (!/usesCleartextTraffic/.test(m)) {
    m = m.replace(/<application\b/, '<application android:usesCleartextTraffic="false"');
    fs.writeFileSync(mp, m);
    console.log('Manifiesto: tráfico sin cifrar desactivado');
  }
  // Cámara: solo para escanear el código de barras (ISBN). No es obligatoria para instalar la app.
  m = fs.readFileSync(mp, 'utf8');
  if (!/android\.permission\.CAMERA/.test(m)) {
    m = m.replace(/<application\b/, '<uses-permission android:name="android.permission.CAMERA" />\n    <uses-feature android:name="android.hardware.camera" android:required="false" />\n    <application');
    fs.writeFileSync(mp, m);
    console.log('Manifiesto: permiso de cámara añadido (escáner ISBN)');
  }
  // La pantalla del lector: tarea propia, para que salga como tarjeta aparte en los recientes y se pueda fijar.
  // Copia el tema y los configChanges de MainActivity para no inventar recursos que podrían no existir.
  m = fs.readFileSync(mp, 'utf8');
  if (!/ReaderActivity/.test(m)) {
    const mm = /<activity\b[^>]*MainActivity[^>]*>/.exec(m);
    const at = n => { const r = mm && new RegExp(n + '="([^"]*)"').exec(mm[0]); return r ? r[1] : ''; };
    const lb = at('android:label'), th = at('android:theme'), cc = at('android:configChanges');
    const act = '        <activity\n'
      + '            android:name=".ReaderActivity"\n'
      + '            android:exported="false"\n'
      + (lb ? '            android:label="' + lb + '"\n' : '')
      + (th ? '            android:theme="' + th + '"\n' : '')
      + (cc ? '            android:configChanges="' + cc + '"\n' : '')
      + '            android:taskAffinity=""\n'
      + '            android:documentLaunchMode="intoExisting"\n'
      + '            android:autoRemoveFromRecents="false" />\n';
    if (m.indexOf('</application>') < 0) fail('El manifiesto no tiene </application>');
    m = m.replace('</application>', act + '    </application>');
    fs.writeFileSync(mp, m);
    console.log('Manifiesto: pantalla del lector (ventana aparte) añadida');
  }
  // Android 11+: para poder ver qué diccionarios y traductores hay instalados.
  // Sin declararlo, Android esconde las demás apps y la lista sale vacía. Se declaran los avisos que usan los diccionarios:
  // "procesar texto", ColorDict/GoldenDict, Aard2, búsqueda de Android y "compartir texto".
  m = fs.readFileSync(mp, 'utf8');
  const qItems = {
    'android.intent.action.PROCESS_TEXT': '        <intent>\n            <action android:name="android.intent.action.PROCESS_TEXT" />\n            <data android:mimeType="text/plain" />\n        </intent>\n',
    'colordict.intent.action.SEARCH': '        <intent>\n            <action android:name="colordict.intent.action.SEARCH" />\n        </intent>\n',
    'aard2.lookup': '        <intent>\n            <action android:name="aard2.lookup" />\n        </intent>\n',
    'android.intent.action.SEARCH': '        <intent>\n            <action android:name="android.intent.action.SEARCH" />\n        </intent>\n',
    'android.intent.action.SEND': '        <intent>\n            <action android:name="android.intent.action.SEND" />\n            <data android:mimeType="text/plain" />\n        </intent>\n',
    // enlaces web: los diccionarios que solo se abren por su propia página (Merriam-Webster, WordReference…)
    'q-view-https': '        <!-- q-view-https -->\n        <intent>\n            <action android:name="android.intent.action.VIEW" />\n            <category android:name="android.intent.category.BROWSABLE" />\n            <data android:scheme="https" />\n        </intent>\n',
    // Merriam-Webster y Wordhunt: su enlace es http (no https) y se ven por su nombre de paquete, aunque Android esconda las demás apps
    'q-view-http': '        <!-- q-view-http -->\n        <intent>\n            <action android:name="android.intent.action.VIEW" />\n            <category android:name="android.intent.category.BROWSABLE" />\n            <data android:scheme="http" />\n        </intent>\n',
    'q-pkg-mw': '        <!-- q-pkg-mw -->\n        <package android:name="com.merriamwebster" />\n        <package android:name="com.merriamwebster.premium" />\n        <package android:name="onedict.wordhunt.pwa" />\n',
    // último recurso: abrir el diccionario instalado aunque no acepte ningún aviso
    'q-launcher': '        <!-- q-launcher -->\n        <intent>\n            <action android:name="android.intent.action.MAIN" />\n            <category android:name="android.intent.category.LAUNCHER" />\n        </intent>\n'
  };
  /* las que son una acción se buscan por su nombre entre comillas; las otras, por su marca (<!-- q-… -->) */
  const missing = Object.keys(qItems).filter(k => m.indexOf(k.indexOf('.') >= 0 ? '"' + k + '"' : '<!-- ' + k + ' -->') < 0);
  if (missing.length) {
    const add = missing.map(k => qItems[k]).join('');
    if (/<\/queries>/.test(m)) m = m.replace('</queries>', add + '    </queries>');
    else m = m.replace(/<application\b/, '<queries>\n' + add + '    </queries>\n    <application');
    fs.writeFileSync(mp, m);
    console.log('Manifiesto: consultas de apps de diccionario/traducción (' + missing.length + ') añadidas');
  }
  // Widget de un libro (portada y título) para la pantalla de inicio
  m = fs.readFileSync(mp, 'utf8');
  if (!/\.BookWidget/.test(m)) {
    const rcv = '        <receiver android:name=".BookWidget" android:exported="false">\n'
      + '            <intent-filter>\n'
      + '                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />\n'
      + '            </intent-filter>\n'
      + '            <meta-data android:name="android.appwidget.provider" android:resource="@xml/book_widget_info" />\n'
      + '        </receiver>\n';
    if (m.indexOf('</application>') < 0) fail('El manifiesto no tiene </application>');
    m = m.replace('</application>', rcv + '    </application>');
    fs.writeFileSync(mp, m);
    console.log('Manifiesto: widget del libro añadido');
  }
  // Instalar la actualización descargada desde GitHub (Android pide confirmación al usuario)
  m = fs.readFileSync(mp, 'utf8');
  if (!/REQUEST_INSTALL_PACKAGES/.test(m)) {
    m = m.replace(/<application\b/, '<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n    <application');
    fs.writeFileSync(mp, m);
    console.log('Manifiesto: permiso para instalar actualizaciones añadido');
  }
  // Aviso diario de versión nueva: notificación (Android 13+ pide permiso), arranque tras reiniciar y receptor de la alarma
  m = fs.readFileSync(mp, 'utf8');
  if (!/POST_NOTIFICATIONS/.test(m)) {
    m = m.replace(/<application\b/, '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />\n    <application');
  }
  // Búsquedas largas (páginas, portadas) que siguen aunque la app pase a segundo plano: servicio en primer plano con su notificación
  if (!/KeepAliveService/.test(m)) {
    m = m.replace(/<application\b/, '<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />\n    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />\n    <uses-permission android:name="android.permission.WAKE_LOCK" />\n    <application');
    m = m.replace('</application>', '        <service android:name=".KeepAliveService" android:exported="false" android:foregroundServiceType="dataSync" />\n    </application>');
  }
  if (!/\.UpdateReceiver/.test(m)) {
    const rcv2 = '        <receiver android:name=".UpdateReceiver" android:exported="false">\n'
      + '            <intent-filter>\n'
      + '                <action android:name="android.intent.action.BOOT_COMPLETED" />\n'
      + '                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />\n'
      + '            </intent-filter>\n'
      + '        </receiver>\n';
    m = m.replace('</application>', rcv2 + '    </application>');
  }
  // Si la revisión diaria no tuvo internet: tarea que corre en cuanto vuelve la conexión
  if (!/UpdateJobService/.test(m)) {
    m = m.replace('</application>', '        <service android:name=".UpdateJobService" android:permission="android.permission.BIND_JOB_SERVICE" android:exported="false" />\n    </application>');
  }
  fs.writeFileSync(mp, m);
  console.log('Manifiesto: aviso diario de versión nueva añadido');
})();

/* ---------- 2c. Enlaces a archivos de libros (plugin propio, sin copiar el archivo) ---------- */
(function nativeFiles() {
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'capacitor.config.json'), 'utf8'));
  const appId = cfg.appId;
  const srv = cfg.server || {};
  const readerUrl = (srv.androidScheme || 'https') + '://' + (srv.hostname || 'localhost') + '/reader.html?b=';
  const javaDir = path.join(root, 'android/app/src/main/java', appId.split('.').join('/'));
  if (!fs.existsSync(path.join(root, 'android/app/src/main'))) return;
  fs.mkdirSync(javaDir, { recursive: true });

  fs.writeFileSync(path.join(javaDir, 'FileOpenerPlugin.java'), [
    'package ' + appId + ';',
    '',
    'import android.app.Activity;',
    'import android.content.ActivityNotFoundException;',
    'import android.content.ClipData;',
    'import android.content.ClipboardManager;',
    'import android.content.pm.ActivityInfo;',
    'import android.content.pm.PackageInfo;',
    'import android.view.WindowManager;',
    'import android.content.pm.PackageManager;',
    'import android.content.pm.ResolveInfo;',
    'import android.os.Parcelable;',
    'import android.content.Context;',
    'import android.app.SearchManager;',
    'import java.util.HashSet;',
    'import java.util.ArrayList;',
    'import android.content.Intent;',
    'import android.database.Cursor;',
    'import android.net.Uri;',
    'import android.content.UriPermission;',
    'import java.util.List;',
    'import android.os.Build;',
    'import android.os.ParcelFileDescriptor;',
    'import java.nio.ByteBuffer;',
    'import java.nio.channels.FileChannel;',
    'import android.provider.Settings;',
    'import androidx.core.content.FileProvider;',
    'import java.io.File;',
    'import java.io.FileInputStream;',
    'import java.io.FileOutputStream;',
    'import java.net.HttpURLConnection;',
    'import java.net.URL;',
    'import android.provider.OpenableColumns;',
    'import android.provider.DocumentsContract;',
    'import android.util.Base64;',
    'import androidx.activity.result.ActivityResult;',
    'import com.getcapacitor.JSArray;',
    'import com.getcapacitor.JSObject;',
    'import com.getcapacitor.Plugin;',
    'import com.getcapacitor.PluginCall;',
    'import com.getcapacitor.PluginMethod;',
    'import com.getcapacitor.annotation.ActivityCallback;',
    'import com.getcapacitor.annotation.CapacitorPlugin;',
    'import java.io.ByteArrayOutputStream;',
    'import java.io.InputStream;',
    'import java.util.LinkedHashMap;',
    'import android.graphics.Bitmap;',
    'import android.graphics.Canvas;',
    'import android.graphics.drawable.Drawable;',
    '',
    '@CapacitorPlugin(name = "FileOpener", permissions = { @com.getcapacitor.annotation.Permission(strings = { "android.permission.POST_NOTIFICATIONS" }, alias = "notif") })',
    'public class FileOpenerPlugin extends Plugin {',
    '',
    '    /** Abre el selector de archivos del sistema y guarda el permiso de lectura de forma permanente. */',
    '    @PluginMethod',
    '    public void pick(PluginCall call) {',
    '        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);',
    '        intent.addCategory(Intent.CATEGORY_OPENABLE);',
    '        intent.setType("*/*");',
    '        intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/pdf", "application/epub+zip"});',
    '        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);',
    '        startActivityForResult(call, intent, "pickResult");',
    '    }',
    '',
    '    @ActivityCallback',
    '    private void pickResult(PluginCall call, ActivityResult result) {',
    '        if (call == null) return;',
    '        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {',
    '            call.reject("cancelled");',
    '            return;',
    '        }',
    '        Uri uri = result.getData().getData();',
    '        try {',
    '            getContext().getContentResolver().takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);',
    '        } catch (Exception e) {',
    '            // algunos proveedores no permiten permiso permanente; se sigue igual',
    '        }',
    '        String name = "libro";',
    '        long size = 0;',
    '        Cursor cursor = null;',
    '        try {',
    '            cursor = getContext().getContentResolver().query(uri, null, null, null, null);',
    '            if (cursor != null && cursor.moveToFirst()) {',
    '                int i = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);',
    '                if (i >= 0) name = cursor.getString(i);',
    '                int si = cursor.getColumnIndex(OpenableColumns.SIZE);',
    '                if (si >= 0 && !cursor.isNull(si)) size = cursor.getLong(si);',
    '            }',
    '        } catch (Exception e) {',
    '            // se queda el nombre por defecto',
    '        } finally {',
    '            if (cursor != null) cursor.close();',
    '        }',
    '        String type = getContext().getContentResolver().getType(uri);',
    '        JSObject ret = new JSObject();',
    '        ret.put("uri", uri.toString());',
    '        ret.put("name", name);',
    '        ret.put("size", size);',
    '        ret.put("type", type == null ? "" : type);',
    '        call.resolve(ret);',
    '    }',
    '',
    '    /** Abre el archivo con la app que el usuario tenga por defecto para ese tipo. */',
    '    @PluginMethod',
    '    public void open(PluginCall call) {',
    '        String u = call.getString("uri");',
    '        String type = call.getString("type", "*/*");',
    '        if (u == null || u.isEmpty()) { call.reject("missing_uri"); return; }',
    '        try {',
    '            Intent intent = new Intent(Intent.ACTION_VIEW);',
    '            intent.setDataAndType(Uri.parse(u), type);',
    '            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);',
    '            getContext().startActivity(intent);',
    '            call.resolve();',
    '        } catch (ActivityNotFoundException e) {',
    '            call.reject("no_app");',
    '        } catch (SecurityException e) {',
    '            call.reject("not_found");',
    '        } catch (Exception e) {',
    '            call.reject(String.valueOf(e.getMessage()));',
    '        }',
    '    }',
    '',
    '    /** Lee el archivo (para sacar portada y datos). Devuelve base64. */',
    '    @PluginMethod',
    '    public void read(PluginCall call) {',
    '        String u = call.getString("uri");',
    '        if (u == null || u.isEmpty()) { call.reject("missing_uri"); return; }',
    '        try (InputStream in = getContext().getContentResolver().openInputStream(Uri.parse(u))) {',
    '            if (in == null) { call.reject("not_found"); return; }',
    '            ByteArrayOutputStream out = new ByteArrayOutputStream();',
    '            byte[] buf = new byte[65536];',
    '            int n;',
    '            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);',
    '            JSObject ret = new JSObject();',
    '            ret.put("data", Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP));',
    '            call.resolve(ret);',
    '        } catch (OutOfMemoryError e) {',
    '            call.reject("too_big");',
    '        } catch (SecurityException e) {',
    '            call.reject("permission");',
    '        } catch (java.io.FileNotFoundException e) {',
    '            call.reject("not_found");',
    '        } catch (Exception e) {',
    '            call.reject(String.valueOf(e.getMessage()));',
    '        }',
    '    }',
    '',
        '    /** Lee solo un trozo del archivo (para sacar portada y datos sin cargarlo entero). Devuelve base64. */',
    '    @PluginMethod',
    '    public void readRange(PluginCall call) {',
    '        String u = call.getString("uri");',
    '        Double offD = call.getDouble("offset");',
    '        Double lenD = call.getDouble("length");',
    '        if (u == null || u.isEmpty() || offD == null || lenD == null) { call.reject("bad_args"); return; }',
    '        long off = (long) (double) offD;',
    '        int len = (int) Math.max(0L, Math.min(8L * 1024 * 1024, (long) (double) lenD));',
    '        byte[] buf = new byte[len];',
    '        int got = 0;',
    '        try {',
    '            boolean done = false;',
    '            try (ParcelFileDescriptor pfd = getContext().getContentResolver().openFileDescriptor(Uri.parse(u), "r")) {',
    '                if (pfd != null) {',
    '                    try (FileInputStream fis = new FileInputStream(pfd.getFileDescriptor())) {',
    '                        FileChannel ch = fis.getChannel();',
    '                        ch.position(off);',
    '                        ByteBuffer bb = ByteBuffer.wrap(buf);',
    '                        while (bb.hasRemaining()) {',
    '                            int n = ch.read(bb);',
    '                            if (n < 0) break;',
    '                            got += n;',
    '                        }',
    '                        done = true;',
    '                    } catch (Exception e) {',
    '                        got = 0;',
    '                    }',
    '                }',
    '            }',
    '            if (!done) {',
    '                try (InputStream in = getContext().getContentResolver().openInputStream(Uri.parse(u))) {',
    '                    if (in == null) { call.reject("not_found"); return; }',
    '                    long left = off;',
    '                    while (left > 0) {',
    '                        long k = in.skip(left);',
    '                        if (k <= 0) break;',
    '                        left -= k;',
    '                    }',
    '                    got = 0;',
    '                    while (got < len) {',
    '                        int n = in.read(buf, got, len - got);',
    '                        if (n < 0) break;',
    '                        got += n;',
    '                    }',
    '                }',
    '            }',
    '            JSObject ret = new JSObject();',
    '            ret.put("data", Base64.encodeToString(buf, 0, got, Base64.NO_WRAP));',
    '            call.resolve(ret);',
    '        } catch (SecurityException e) {',
    '            call.reject("permission");',
    '        } catch (java.io.FileNotFoundException e) {',
    '            call.reject("not_found");',
    '        } catch (OutOfMemoryError e) {',
    '            call.reject("too_big");',
    '        } catch (Exception e) {',
    '            call.reject(String.valueOf(e.getMessage()));',
    '        }',
    '    }',
    '',
    '    /** Suelta el permiso permanente cuando se quita el enlace. */',
    '    @PluginMethod',
    '    public void release(PluginCall call) {',
    '        String u = call.getString("uri");',
    '        try {',
    '            if (u != null) getContext().getContentResolver().releasePersistableUriPermission(Uri.parse(u), Intent.FLAG_GRANT_READ_URI_PERMISSION);',
    '        } catch (Exception e) {',
    '            // nada que soltar',
    '        }',
    '        call.resolve();',
    '    }',
    '',
    '    /** Devuelve los URI con permiso de lectura permanente que el sistema todavía conserva (para detectar enlaces rotos). */',
    '    @PluginMethod',
    '    public void grantedUris(PluginCall call) {',
    '        JSArray arr = new JSArray();',
    '        try {',
    '            List<UriPermission> perms = getContext().getContentResolver().getPersistedUriPermissions();',
    '            for (UriPermission p : perms) {',
    '                if (p.isReadPermission()) arr.put(p.getUri().toString());',
    '            }',
    '        } catch (Exception e) {',
    '            // si falla, se devuelve lo que se tenga (puede quedar vacío)',
    '        }',
    '        JSObject ret = new JSObject();',
    '        ret.put("uris", arr);',
    '        call.resolve(ret);',
    '    }',
    '',
    '    /** Abre el selector de CARPETA del sistema y guarda el permiso de lectura de toda la carpeta. */',
    '    @PluginMethod',
    '    public void pickTree(PluginCall call) {',
    '        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);',
    '        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);',
    '        startActivityForResult(call, intent, "pickTreeResult");',
    '    }',
    '',
    '    @ActivityCallback',
    '    private void pickTreeResult(PluginCall call, ActivityResult result) {',
    '        if (call == null) return;',
    '        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {',
    '            call.reject("cancelled");',
    '            return;',
    '        }',
    '        Uri tree = result.getData().getData();',
    '        try {',
    '            getContext().getContentResolver().takePersistableUriPermission(tree, Intent.FLAG_GRANT_READ_URI_PERMISSION);',
    '        } catch (Exception e) {',
    '            // algunos proveedores no permiten permiso permanente; se sigue igual',
    '        }',
    '        String name = "";',
    '        Cursor c = null;',
    '        try {',
    '            Uri doc = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));',
    '            c = getContext().getContentResolver().query(doc, new String[]{ DocumentsContract.Document.COLUMN_DISPLAY_NAME }, null, null, null);',
    '            if (c != null && c.moveToFirst() && !c.isNull(0)) name = c.getString(0);',
    '        } catch (Exception e) {',
    '            // sin nombre: la pantalla de revisión no lo necesita',
    '        } finally {',
    '            if (c != null) c.close();',
    '        }',
    '        JSObject ret = new JSObject();',
    '        ret.put("uri", tree.toString());',
    '        ret.put("name", name);',
    '        call.resolve(ret);',
    '    }',
    '',
    '    /** Carpetas que nunca guardan libros (sistema de Android, datos de apps, descargas de chats, papelera, miniaturas…): no se entra en ellas. */',
    '    private static boolean skipDir(String nm) {',
    '        String n = nm.toLowerCase(java.util.Locale.US);',
    '        if (n.startsWith(".") || n.startsWith("$")) return true;',
    '        /* apps de chat: por su nombre exacto o el de sus carpetas («WhatsApp Documents», «Telegram X»), así una saga «Signalis» no se salta */',
    '        if (n.equals("whatsapp") || n.startsWith("whatsapp ") || n.equals("telegram") || n.startsWith("telegram ") || n.equals("signal") || n.equals("messenger")) return true;',
    '        return n.equals("android") || n.equals("lost.dir") || n.equals("system volume information") || n.equals("cache") || n.equals("caches")',
    '            || n.equals("thumbnails") || n.equals("dcim") || n.equals("obb") || n.equals("miui") || n.equals("tencent") || n.equals("facebook")',
    '            || n.equals("instagram") || n.equals("snapchat") || n.equals("viber") || n.equals("recycle") || n.equals("recycler") || n.equals("trash");',
    '    }',
    '',
    '    /** Recorre una carpeta y sus subcarpetas y devuelve cada .epub y .pdf con su ruta relativa (saltando las carpetas del sistema y de apps). */',
    '    private static volatile boolean scanStop = false;',
    '',
    '    /** Detiene el recorrido en curso (el botón Detener): scanTree devuelve enseguida lo que llevaba. */',
    '    @PluginMethod',
    '    public void scanCancel(PluginCall call) { scanStop = true; call.resolve(); }',
    '',
    '    @PluginMethod',
    '    public void scanTree(final PluginCall call) {',
    '        final String u = call.getString("uri");',
    '        if (u == null || u.isEmpty()) { call.reject("bad_args"); return; }',
    '        scanStop = false;',
    '        /* en su propio hilo: así «scanCancel» llega mientras recorre (los métodos del plugin se atienden de uno en uno) */',
    '        new Thread(new Runnable() { public void run() { scanWalk(call, u); } }).start();',
    '    }',
    '',
    '    private void scanWalk(PluginCall call, String u) {',
    '        try {',
    '            Uri tree = Uri.parse(u);',
    '            JSArray files = new JSArray();',
    '            java.util.ArrayDeque<String[]> pend = new java.util.ArrayDeque<String[]>();',
    '            java.util.HashSet<String> seen = new java.util.HashSet<String>();',
    '            String rootId = DocumentsContract.getTreeDocumentId(tree);',
    '            pend.push(new String[]{ rootId, "" });',
    '            /* si elegiste a propósito una carpeta de las que se saltan (p. ej. la de WhatsApp), dentro de ella no se salta nada */',
    '            boolean noSkip = false;',
    '            String rp = rootId.indexOf(\':\') >= 0 ? rootId.substring(rootId.indexOf(\':\') + 1) : rootId;',
    '            for (String seg : rp.split("/")) if (!seg.isEmpty() && skipDir(seg)) noSkip = true;',
    '            int guard = 0;',
    '            long t0 = System.currentTimeMillis();',
    '            boolean cut = false;',
    '            while (!pend.isEmpty()) {',
    '                if (scanStop) break;',
    '                if (files.length() >= 6000 || guard >= 20000 || System.currentTimeMillis() - t0 > 90000) { cut = true; break; }',
    '                guard++;',
    '                String[] cur = pend.pop();',
    '                if (!seen.add(cur[0])) continue;',
    '                Uri kids = DocumentsContract.buildChildDocumentsUriUsingTree(tree, cur[0]);',
    '                Cursor c = null;',
    '                try {',
    '                    c = getContext().getContentResolver().query(kids, new String[]{',
    '                        DocumentsContract.Document.COLUMN_DOCUMENT_ID,',
    '                        DocumentsContract.Document.COLUMN_DISPLAY_NAME,',
    '                        DocumentsContract.Document.COLUMN_MIME_TYPE,',
    '                        DocumentsContract.Document.COLUMN_SIZE }, null, null, null);',
    '                    while (c != null && c.moveToNext()) {',
    '                        String id = c.getString(0);',
    '                        String nm = c.getString(1);',
    '                        String mime = c.getString(2);',
    '                        if (id == null || nm == null) continue;',
    '                        if (DocumentsContract.Document.MIME_TYPE_DIR.equals(mime)) {',
    '                            if (noSkip || !skipDir(nm)) pend.push(new String[]{ id, cur[1].isEmpty() ? nm : cur[1] + "/" + nm });',
    '                        } else if (nm.toLowerCase(java.util.Locale.US).endsWith(".epub") || nm.toLowerCase(java.util.Locale.US).endsWith(".pdf")) {',
    '                            JSObject o = new JSObject();',
    '                            o.put("uri", DocumentsContract.buildDocumentUriUsingTree(tree, id).toString());',
    '                            o.put("name", nm);',
    '                            o.put("size", c.isNull(3) ? 0L : c.getLong(3));',
    '                            o.put("path", cur[1]);',
    '                            files.put(o);',
    '                        }',
    '                    }',
    '                } finally {',
    '                    if (c != null) c.close();',
    '                }',
    '            }',
    '            JSObject ret = new JSObject();',
    '            ret.put("files", files);',
    '            ret.put("cut", cut);',
    '            call.resolve(ret);',
    '        } catch (SecurityException e) {',
    '            call.reject("permission");',
    '        } catch (Exception e) {',
    '            call.reject(String.valueOf(e.getMessage()));',
    '        }',
    '    }',
    '',
    '    /** Aviso diario de versión nueva (sin abrir la app): enciende o apaga la alarma y guarda los textos de la notificación. */',
    '    @PluginMethod',
    '    public void updateWatch(PluginCall call) {',
    '        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));',
    '        android.content.Context c = getContext().getApplicationContext();',
    '        android.content.SharedPreferences.Editor e = c.getSharedPreferences(UpdateReceiver.PREFS, 0).edit().putBoolean("on", on);',
    '        String repo = call.getString("repo");',
    '        if (repo != null && repo.matches("[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+")) e.putString("repo", repo);',
    '        String ti = call.getString("title");',
    '        if (ti != null) e.putString("title", ti);',
    '        String tx = call.getString("text");',
    '        if (tx != null) e.putString("text", tx);',
    '        e.apply();',
    '        if (on) UpdateReceiver.arm(c); else UpdateReceiver.disarm(c);',
    '        call.resolve();',
    '    }',
    '',
    '    /** Tema de la app para la parte nativa: fondo de la ventana y pantalla de inicio oscuros si la app está en oscuro. */',
    '    @PluginMethod',
    '    public void setNight(PluginCall call) {',
    '        android.content.Context c = getContext().getApplicationContext();',
    '        String mode = call.getString("mode", "system");',
    '        String a = call.getString("a", "20:00");',
    '        String b = call.getString("b", "07:00");',
    '        c.getSharedPreferences("tbr_theme", 0).edit().putString("mode", mode).putString("a", a).putString("b", b).apply();',
    '        final android.app.Activity act = getActivity();',
    '        if (act != null) act.runOnUiThread(new Runnable() { public void run() { try { applyNight(act); paintWindow(act); } catch (Exception e) { } } });',
    '        call.resolve();',
    '    }',
    '',
    '    static int mins(String v) {',
    '        try { String[] p = v.split(":"); return Integer.parseInt(p[0].trim()) * 60 + Integer.parseInt(p[1].trim()); } catch (Exception e) { return -1; }',
    '    }',
    '',
    '    /** 1 = oscuro, 0 = claro, -1 = que decida el sistema. */',
    '    static int wantNight(android.content.Context c) {',
    '        android.content.SharedPreferences sp = c.getSharedPreferences("tbr_theme", 0);',
    '        String m = sp.getString("mode", "system");',
    '        if ("dark".equals(m)) return 1;',
    '        if ("light".equals(m)) return 0;',
    '        if ("time".equals(m)) {',
    '            int a = mins(sp.getString("a", "20:00")), b = mins(sp.getString("b", "07:00"));',
    '            if (a >= 0 && b >= 0 && a != b) {',
    '                java.util.Calendar k = java.util.Calendar.getInstance();',
    '                int n = k.get(java.util.Calendar.HOUR_OF_DAY) * 60 + k.get(java.util.Calendar.MINUTE);',
    '                boolean night = a < b ? (n >= a && n < b) : (n >= a || n < b);',
    '                return night ? 1 : 0;',
    '            }',
    '        }',
    '        return -1;',
    '    }',
    '',
    '    static void applyNight(android.content.Context c) {',
    '        int w = wantNight(c);',
    '        androidx.appcompat.app.AppCompatDelegate.setDefaultNightMode(w == 1 ? androidx.appcompat.app.AppCompatDelegate.MODE_NIGHT_YES : w == 0 ? androidx.appcompat.app.AppCompatDelegate.MODE_NIGHT_NO : androidx.appcompat.app.AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM);',
    '    }',
    '',
    '    /** Fondo de la ventana (lo que se ve antes de que pinte la web) del color del tema. */',
    '    static void paintWindow(android.app.Activity act) {',
    '        int w = wantNight(act);',
    '        boolean dark = w == 1 || (w == -1 && (act.getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK) == android.content.res.Configuration.UI_MODE_NIGHT_YES);',
    '        int col = dark ? 0xFF1B1222 : 0xFFECE3EF;',
    '        act.getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(col));',
    '    }',
    '',
    '    /** Ajustes del lector: copia nativa (SharedPreferences, commit síncrono) para que valgan en todos los libros. */',
    '    @PluginMethod',
    '    public void prefsSet(PluginCall call) {',
    '        JSObject r = new JSObject();',
    '        try {',
    '            String v = call.getString("json", "");',
    '            getContext().getSharedPreferences("tbr_reader", 0).edit().putString("p", v).commit();',
    '            r.put("ok", true);',
    '        } catch (Exception e) { r.put("ok", false); }',
    '        call.resolve(r);',
    '    }',
    '',
    '    @PluginMethod',
    '    public void prefsGet(PluginCall call) {',
    '        JSObject r = new JSObject();',
    '        try { r.put("json", getContext().getSharedPreferences("tbr_reader", 0).getString("p", "")); }',
    '        catch (Exception e) { r.put("json", ""); }',
    '        call.resolve(r);',
    '    }',
    '',
    '    /** Mantiene viva la app mientras hace una búsqueda larga y la deja en segundo plano (servicio en primer plano con notificación). */',
    '    @PluginMethod',
    '    public void keepAlive(PluginCall call) {',
    '        JSObject r = new JSObject();',
    '        try {',
    '            Context c = getContext();',
    '            boolean on = Boolean.TRUE.equals(call.getBoolean("on", true));',
    '            boolean done = Boolean.TRUE.equals(call.getBoolean("done", false));',
    '            if (!on && !KeepAliveService.active) { r.put("ok", true); call.resolve(r); return; }',
    '            Intent i = new Intent(c, KeepAliveService.class);',
    '            i.putExtra("title", call.getString("title", "To be read"));',
    '            i.putExtra("text", call.getString("text", ""));',
    '            i.putExtra("done", !on || done);',
    '            if (on && !KeepAliveService.active && Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);',
    '            r.put("ok", true);',
    '        } catch (Exception e) { r.put("ok", false); }',
    '        call.resolve(r);',
    '    }',
    '    /** Permiso para mostrar notificaciones (Android 13 o superior; antes no hace falta). */',
    '    @PluginMethod',
    '    public void notifPerm(PluginCall call) {',
    '        boolean ask = Boolean.TRUE.equals(call.getBoolean("ask", true));',
    '        if (Build.VERSION.SDK_INT < 33 || getPermissionState("notif") == com.getcapacitor.PermissionState.GRANTED) {',
    '            JSObject r = new JSObject();',
    '            r.put("granted", true);',
    '            call.resolve(r);',
    '        } else if (!ask) {',
    '            JSObject r = new JSObject();',
    '            r.put("granted", false);',
    '            call.resolve(r);',
    '        } else {',
    '            requestPermissionForAlias("notif", call, "notifPermDone");',
    '        }',
    '    }',
    '',
    '    @com.getcapacitor.annotation.PermissionCallback',
    '    private void notifPermDone(PluginCall call) {',
    '        JSObject r = new JSObject();',
    '        r.put("granted", getPermissionState("notif") == com.getcapacitor.PermissionState.GRANTED);',
    '        call.resolve(r);',
    '    }',
    '',
    '    private static String pendingOpen = null;',
    '',
    '    /** Al tocar la notificación la app se abre con una orden ("update"); la web la recoge con esto o con el evento openAction. */',
    '    @Override',
    '    protected void handleOnNewIntent(Intent i) {',
    '        super.handleOnNewIntent(i);',
    '        String a = i == null ? null : i.getStringExtra("tbr_open");',
    '        if (a != null) {',
    '            pendingOpen = a;',
    '            i.removeExtra("tbr_open");',
    '            JSObject o = new JSObject();',
    '            o.put("action", a);',
    '            notifyListeners("openAction", o, true);',
    '        }',
    '    }',
    '',
    '    @PluginMethod',
    '    public void launchAction(PluginCall call) {',
    '        String a = pendingOpen;',
    '        pendingOpen = null;',
    '        if (a == null && getActivity() != null) {',
    '            Intent i = getActivity().getIntent();',
    '            if (i != null) { a = i.getStringExtra("tbr_open"); i.removeExtra("tbr_open"); }',
    '        }',
    '        JSObject r = new JSObject();',
    '        r.put("action", a == null ? "" : a);',
    '        call.resolve(r);',
    '    }',
    '',
    '    /** Abre el instalador del sistema con el APK ya descargado (desde la ventana de la app, no desde el hilo de descarga). */',
    '    private void launchInstaller(final android.content.Context ctx, File f) {',
    '        Uri uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", f);',
    '        final Intent i = new Intent(Intent.ACTION_VIEW);',
    '        i.setDataAndType(uri, "application/vnd.android.package-archive");',
    '        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);',
    '        final Activity a = getActivity();',
    '        if (a != null) {',
    '            a.runOnUiThread(new Runnable() { public void run() {',
    '                try { a.startActivity(i); } catch (Exception e) { try { ctx.startActivity(i); } catch (Exception e2) { } }',
    '            } });',
    '        } else {',
    '            ctx.startActivity(i);',
    '        }',
    '    }',
    '',
    '    /** Descarga la nueva version (APK) desde GitHub y abre el instalador del sistema. */',
    '    @PluginMethod',
    '    public void installUpdate(final PluginCall call) {',
    '        final String u = call.getString("url");',
    '        if (u == null || !u.startsWith("https://")) { call.reject("bad_url"); return; }',
    '        String host = Uri.parse(u).getHost();',
    '        if (host == null || !(host.equals("github.com") || host.endsWith(".github.com") || host.endsWith(".githubusercontent.com"))) { call.reject("bad_host"); return; }',
    '        final android.content.Context ctx = getContext();',
    '        if (Build.VERSION.SDK_INT >= 26 && !ctx.getPackageManager().canRequestPackageInstalls()) {',
    '            try {',
    '                Intent s = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + ctx.getPackageName()));',
    '                s.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);',
    '                ctx.startActivity(s);',
    '            } catch (Exception e) {',
    '                // si no se puede abrir el ajuste, el usuario lo activa a mano',
    '            }',
    '            call.reject("needs_permission");',
    '            return;',
    '        }',
    '        new Thread(new Runnable() {',
    '            public void run() {',
    '                try {',
    '                    File dir = ctx.getCacheDir();',
    '                    File f = new File(dir, "update-" + Integer.toHexString(u.hashCode()) + ".apk");',
    '                    File part = new File(dir, "update-" + Integer.toHexString(u.hashCode()) + ".part");',
    '                    File[] old = dir.listFiles();',
    '                    if (old != null) {',
    '                        for (File o : old) {',
    '                            if (o.getName().startsWith("update") && (o.getName().endsWith(".part") || o.getName().endsWith(".apk")) && !o.equals(part) && !o.equals(f)) o.delete();',
    '                        }',
    '                    }',
    '                    /* si ya se descargó completa esta misma versión, no se baja otra vez: se abre el instalador directamente */',
    '                    if (f.exists()) {',
    '                        boolean okc = false;',
    '                        try (FileInputStream fc = new FileInputStream(f)) { okc = f.length() >= 100000 && fc.read() == \'P\' && fc.read() == \'K\'; } catch (Exception e) { }',
    '                        if (okc) {',
    '                            JSObject p100 = new JSObject();',
    '                            p100.put("pct", 100);',
    '                            notifyListeners("updateProgress", p100);',
    '                            launchInstaller(ctx, f);',
    '                            call.resolve();',
    '                            return;',
    '                        }',
    '                        f.delete();',
    '                    }',
    '                    long total = -1;',
    '                    boolean done = false;',
    '                    String err = "net";',
    '                    int last = -1;',
    '                    for (int attempt = 0; attempt < 6 && !done; attempt++) {',
    '                        HttpURLConnection c = null;',
    '                        try {',
    '                            long have = part.exists() ? part.length() : 0;',
    '                            c = (HttpURLConnection) new URL(u).openConnection();',
    '                            c.setInstanceFollowRedirects(true);',
    '                            c.setConnectTimeout(15000);',
    '                            c.setReadTimeout(20000);',
    '                            c.setRequestProperty("Accept-Encoding", "identity");',
    '                            if (have > 0) c.setRequestProperty("Range", "bytes=" + have + "-");',
    '                            int code = c.getResponseCode();',
    '                            if (code == 416) {',
    '                                String cr = c.getHeaderField("Content-Range");',
    '                                if (have > 0 && cr != null && cr.endsWith("/" + have)) { done = true; break; }',
    '                                part.delete();',
    '                                continue;',
    '                            }',
    '                            if (code != 200 && code != 206) { call.reject("http_" + code); return; }',
    '                            boolean append = code == 206 && have > 0;',
    '                            if (!append) have = 0;',
    '                            long len = c.getContentLengthLong();',
    '                            if (len > 0) total = have + len;',
    '                            long got = have;',
    '                            try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(part, append)) {',
    '                                byte[] buf = new byte[65536];',
    '                                int n;',
    '                                while ((n = in.read(buf)) > 0) {',
    '                                    out.write(buf, 0, n);',
    '                                    got += n;',
    '                                    if (total > 0) {',
    '                                        int pct = (int) (got * 100 / total);',
    '                                        if (pct != last) {',
    '                                            last = pct;',
    '                                            JSObject p = new JSObject();',
    '                                            p.put("pct", pct);',
    '                                            notifyListeners("updateProgress", p);',
    '                                        }',
    '                                    }',
    '                                }',
    '                            }',
    '                            if (total <= 0 || part.length() >= total) done = true;',
    '                        } catch (Exception e) {',
    '                            err = String.valueOf(e.getMessage());',
    '                            try { Thread.sleep(1500L * (attempt + 1)); } catch (InterruptedException ie) { }',
    '                        } finally {',
    '                            if (c != null) c.disconnect();',
    '                        }',
    '                    }',
    '                    if (!done) { call.reject("net_" + err); return; }',
    '                    boolean zip = false;',
    '                    try (FileInputStream fi = new FileInputStream(part)) {',
    '                        zip = fi.read() == \'P\' && fi.read() == \'K\';',
    '                    }',
    '                    if (part.length() < 100000 || !zip) { part.delete(); call.reject("bad_file"); return; }',
    '                    if (!part.renameTo(f)) { call.reject("bad_file"); return; }',
    '                    launchInstaller(ctx, f);',
    '                    call.resolve();',
    '                } catch (Exception e) {',
    '                    call.reject(String.valueOf(e.getMessage()));',
    '                }',
    '            }',
    '        }).start();',
    '    }',
    '',
    '    /** Descarga un archivo pequeño (el lector integrado) desde GitHub y lo devuelve en base64. Se hace aquí y no con fetch porque',
    '     *  la página web de la app no puede pedir las descargas de GitHub (CORS bloquea la redirección). */',
    '    @PluginMethod',
    '    public void download(final PluginCall call) {',
    '        final String u = call.getString("url");',
    '        if (u == null || !u.startsWith("https://")) { call.reject("bad_url"); return; }',
    '        String host = Uri.parse(u).getHost();',
    '        if (host == null || !(host.equals("github.com") || host.endsWith(".github.com") || host.endsWith(".githubusercontent.com"))) { call.reject("bad_host"); return; }',
    '        new Thread(new Runnable() {',
    '            public void run() {',
    '                HttpURLConnection c = null;',
    '                try {',
    '                    c = (HttpURLConnection) new URL(u).openConnection();',
    '                    c.setInstanceFollowRedirects(true);',
    '                    c.setConnectTimeout(15000);',
    '                    c.setReadTimeout(30000);',
    '                    c.setRequestProperty("User-Agent", "ToBeRead");',
    '                    int code = c.getResponseCode();',
    '                    if (code != 200) { call.reject("http_" + code); return; }',
    '                    ByteArrayOutputStream out = new ByteArrayOutputStream();',
    '                    try (InputStream in = c.getInputStream()) {',
    '                        byte[] buf = new byte[16384];',
    '                        int n;',
    '                        while ((n = in.read(buf)) > 0) {',
    '                            out.write(buf, 0, n);',
    '                            if (out.size() > 6 * 1024 * 1024) { call.reject("too_big"); return; }',
    '                        }',
    '                    }',
    '                    JSObject ret = new JSObject();',
    '                    ret.put("data", Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP));',
    '                    call.resolve(ret);',
    '                } catch (Exception e) {',
    '                    call.reject("net_" + String.valueOf(e.getMessage()));',
    '                } finally {',
    '                    if (c != null) c.disconnect();',
    '                }',
    '            }',
    '        }).start();',
    '    }',
    '',
    '    /** Descarga una portada (imagen) de las webs de libros permitidas y la devuelve en base64. Se hace aquí y no con fetch porque',
    '     *  la mayoría de esas webs no dejan que la página de la app lea sus imágenes (CORS). */',
    '    @PluginMethod',
    '    public void fetchImage(final PluginCall call) {',
    '        final String u = call.getString("url");',
    '        if (u == null || !u.startsWith("https://")) { call.reject("bad_url"); return; }',
    '        String host = Uri.parse(u).getHost();',
    '        boolean okh = host != null && (host.equals("covers.openlibrary.org") || host.equals("archive.org") || host.endsWith(".archive.org")',
    '            || host.equals("books.google.com") || host.endsWith(".googleusercontent.com") || host.equals("images-na.ssl-images-amazon.com") || host.equals("m.media-amazon.com"));',
    '        if (!okh) { call.reject("bad_host"); return; }',
    '        new Thread(new Runnable() {',
    '            public void run() {',
    '                HttpURLConnection c = null;',
    '                try {',
    '                    c = (HttpURLConnection) new URL(u).openConnection();',
    '                    c.setInstanceFollowRedirects(true);',
    '                    c.setConnectTimeout(10000);',
    '                    c.setReadTimeout(15000);',
    '                    c.setRequestProperty("User-Agent", "Mozilla/5.0 ToBeRead");',
    '                    int code = c.getResponseCode();',
    '                    if (code != 200) { call.reject("http_" + code); return; }',
    '                    String mime = c.getContentType();',
    '                    if (mime == null || !mime.toLowerCase().startsWith("image/")) { call.reject("not_image"); return; }',
    '                    ByteArrayOutputStream out = new ByteArrayOutputStream();',
    '                    try (InputStream in = c.getInputStream()) {',
    '                        byte[] buf = new byte[16384];',
    '                        int n;',
    '                        while ((n = in.read(buf)) > 0) {',
    '                            out.write(buf, 0, n);',
    '                            if (out.size() > 3 * 1024 * 1024) { call.reject("too_big"); return; }',
    '                        }',
    '                    }',
    '                    JSObject ret = new JSObject();',
    '                    ret.put("data", Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP));',
    '                    ret.put("mime", mime.split(";")[0].trim());',
    '                    call.resolve(ret);',
    '                } catch (Exception e) {',
    '                    call.reject("net_" + String.valueOf(e.getMessage()));',
    '                } finally {',
    '                    if (c != null) c.disconnect();',
    '                }',
    '            }',
    '        }).start();',
    '    }',
    '',
    '    /** Guarda un archivo en la carpeta pública Descargas/Download del teléfono (copia de seguridad). */',
    '    @PluginMethod',
    '    public void saveDownload(PluginCall call) {',
    '        String name = call.getString("name");',
    '        String data = call.getString("data");',
    '        String mime = call.getString("mime", "application/octet-stream");',
    '        if (name == null || data == null) { call.reject("bad_args"); return; }',
    '        byte[] bytes;',
    '        try {',
    '            bytes = Base64.decode(data, Base64.NO_WRAP);',
    '        } catch (Exception e) {',
    '            call.reject("bad_data");',
    '            return;',
    '        }',
    '        android.content.Context ctx = getContext();',
    '        try {',
    '            if (Build.VERSION.SDK_INT >= 29) {',
    '                android.content.ContentValues values = new android.content.ContentValues();',
    '                values.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, name);',
    '                values.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, mime);',
    '                values.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, android.os.Environment.DIRECTORY_DOWNLOADS);',
    '                Uri uri = ctx.getContentResolver().insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);',
    '                if (uri == null) { call.reject("insert_failed"); return; }',
    '                try (java.io.OutputStream out = ctx.getContentResolver().openOutputStream(uri)) {',
    '                    if (out == null) { call.reject("insert_failed"); return; }',
    '                    out.write(bytes);',
    '                }',
    '            } else {',
    '                File dir = android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_DOWNLOADS);',
    '                if (!dir.exists()) dir.mkdirs();',
    '                File f = new File(dir, name);',
    '                try (FileOutputStream out = new FileOutputStream(f)) {',
    '                    out.write(bytes);',
    '                }',
    '                android.media.MediaScannerConnection.scanFile(ctx, new String[]{f.getAbsolutePath()}, null, null);',
    '            }',
    '            call.resolve();',
    '        } catch (Exception e) {',
    '            // en teléfonos viejos (antes de Android 10) sin el permiso de almacenamiento, esto puede fallar:',
    '            // la app lo detecta y usa la hoja de compartir en su lugar.',
    '            call.reject(String.valueOf(e.getMessage()));',
    '        }',
    '    }',
    '',
    '    /** Widget de un libro: guarda título y portada (PNG) y pide a Android que lo ponga en la pantalla de inicio. */',
    '    @PluginMethod',
    '    public void pinWidget(PluginCall call) {',
    '        String id = call.getString("id");',
    '        String title = call.getString("title", "");',
    '        String cover = call.getString("cover");',
    '        if (id == null || id.length() == 0) { call.reject("bad_id"); return; }',
    '        try {',
    '            android.content.Context ctx = getContext();',
    '            if (cover != null && cover.length() > 0) {',
    '                byte[] png = Base64.decode(cover, Base64.NO_WRAP);',
    '                try (FileOutputStream fo = new FileOutputStream(new File(ctx.getFilesDir(), "wcov_" + BookWidget.safe(id) + ".png"))) { fo.write(png); }',
    '            }',
    '            android.content.SharedPreferences sp = ctx.getSharedPreferences(BookWidget.PREFS, 0);',
    '            sp.edit().putString("t_" + id, title).putString("last", id).apply();',
    '            BookWidget.refreshBook(ctx, id);',
    '            android.appwidget.AppWidgetManager mgr = android.appwidget.AppWidgetManager.getInstance(ctx);',
    '            if (Build.VERSION.SDK_INT < 26 || !mgr.isRequestPinAppWidgetSupported()) { call.reject("not_supported"); return; }',
    '            sp.edit().putString("pending", id).putLong("pendingAt", System.currentTimeMillis()).apply();',
    '            boolean ok = mgr.requestPinAppWidget(new android.content.ComponentName(ctx, BookWidget.class), null, null);',
    '            if (!ok) { sp.edit().remove("pending").apply(); call.reject("not_supported"); return; }',
    '            call.resolve();',
    '        } catch (Exception e) {',
    '            call.reject(String.valueOf(e.getMessage()));',
    '        }',
    '    }',
    '',
    '    /** Abre el libro en una pantalla aparte (tarea propia: tarjeta suya en los recientes, una por libro). */',
    '    @PluginMethod',
    '    public void openReader(PluginCall call) {',
    '        String id = call.getString("id");',
    '        String title = call.getString("title");',
    '        if (id == null || id.length() == 0) { call.reject("bad_id"); return; }',
    '        try {',
    '            Intent i = new Intent(getContext(), ReaderActivity.class);',
    '            // el "documento" es el libro: con data distinta, Android da una tarjeta por libro',
    '            i.setData(Uri.parse("tbr://libro/" + Uri.encode(id)));',
    '            i.putExtra("book", id);',
    '            if (title != null) i.putExtra("title", title);',
    '            // abierto desde la lista: al salir hay que volver a ella',
    '            i.putExtra("from", "app");',
    '            i.addFlags(Intent.FLAG_ACTIVITY_NEW_DOCUMENT | Intent.FLAG_ACTIVITY_NEW_TASK);',
    '            getContext().startActivity(i);',
    '            call.resolve();',
    '        } catch (Exception e) {',
    '            call.reject(String.valueOf(e.getMessage()));',
    '        }',
    '    }',
    '',
    '    /** Comparte el archivo (el .epub) con otra app: el sistema muestra su selector de "Compartir". */',
    '    @PluginMethod',
    '    public void shareFile(PluginCall call) {',
    '        String u = call.getString("uri");',
    '        String type = call.getString("type", "application/epub+zip");',
    '        if (u == null || u.isEmpty()) { call.reject("missing_uri"); return; }',
    '        try {',
    '            Uri uri = Uri.parse(u);',
    '            Intent send = new Intent(Intent.ACTION_SEND);',
    '            send.setType(type);',
    '            send.putExtra(Intent.EXTRA_STREAM, uri);',
    '            send.setClipData(ClipData.newRawUri("", uri));',
    '            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);',
    '            Intent chooser = Intent.createChooser(send, null);',
    '            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);',
    '            getContext().startActivity(chooser);',
    '            call.resolve();',
    '        } catch (SecurityException e) {',
    '            call.reject("not_found");',
    '        } catch (Exception e) {',
    '            call.reject(String.valueOf(e.getMessage()));',
    '        }',
    '    }',
    '',
    '    /** Fija la orientación de la pantalla actual: "portrait", "landscape" o "auto" (sigue al sensor). */',
    '    @PluginMethod',
    '    public void setOrientation(final PluginCall call) {',
    '        final String mode = call.getString("mode", "auto");',
    '        final Activity a = getActivity();',
    '        if (a == null) { call.reject("no_activity"); return; }',
    '        a.runOnUiThread(new Runnable() { public void run() {',
    '            int o = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;',
    '            if ("portrait".equals(mode)) o = ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT;',
    '            else if ("landscape".equals(mode)) o = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE;',
    '            a.setRequestedOrientation(o);',
    '            call.resolve();',
    '        } });',
    '    }',
    '',
    '    /** Mientras se lee, "oculta" los iconos de la barra de estado (hora, batería…) SIN quitarle el sitio: la barra queda negra y sus iconos se vuelven oscuros (invisibles). Al mostrarla vuelven a ser claros. */',
    '    @PluginMethod',
    '    public void immersive(final PluginCall call) {',
    '        final boolean hide = Boolean.TRUE.equals(call.getBoolean("hide", false));',
    '        final Activity a = getActivity();',
    '        if (a == null) { call.reject("no_activity"); return; }',
    '        a.runOnUiThread(new Runnable() { public void run() {',
    '            try {',
    '                a.getWindow().setStatusBarColor(0xFF000000);',
    '                if (Build.VERSION.SDK_INT >= 30) {',
    '                    android.view.WindowInsetsController c = a.getWindow().getInsetsController();',
    '                    if (c != null) {',
    '                        c.show(android.view.WindowInsets.Type.statusBars());',
    '                        c.setSystemBarsAppearance(hide ? android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS : 0, android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);',
    '                    }',
    '                } else if (Build.VERSION.SDK_INT >= 23) {',
    '                    android.view.View d = a.getWindow().getDecorView();',
    '                    int f = d.getSystemUiVisibility();',
    '                    if (hide) f |= android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR; else f &= ~android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;',
    '                    d.setSystemUiVisibility(f);',
    '                }',
    '                call.resolve();',
    '            } catch (Exception e) {',
    '                call.reject(String.valueOf(e.getMessage()));',
    '            }',
    '        } });',
    '    }',
    '',
    '    /** Brillo de la ventana actual: value 0..1 lo fija, -1 vuelve al del sistema; sin value solo lo consulta. Devuelve el brillo efectivo. */',
    '    @PluginMethod',
    '    public void brightness(final PluginCall call) {',
    '        final Double v = call.getDouble("value");',
    '        final Activity a = getActivity();',
    '        if (a == null) { call.reject("no_activity"); return; }',
    '        a.runOnUiThread(new Runnable() { public void run() {',
    '            try {',
    '                WindowManager.LayoutParams lp = a.getWindow().getAttributes();',
    '                if (v != null) {',
    '                    lp.screenBrightness = v < 0 ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE : (float) Math.max(0.01, Math.min(1.0, v));',
    '                    a.getWindow().setAttributes(lp);',
    '                }',
    '                float cur = lp.screenBrightness;',
    '                if (cur < 0) {',
    '                    try { cur = Settings.System.getInt(a.getContentResolver(), Settings.System.SCREEN_BRIGHTNESS) / 255f; }',
    '                    catch (Exception e) { cur = 0.5f; }',
    '                }',
    '                JSObject r = new JSObject();',
    '                r.put("value", (double) cur);',
    '                call.resolve(r);',
    '            } catch (Exception e) {',
    '                call.reject(String.valueOf(e.getMessage()));',
    '            }',
    '        } });',
    '    }',
    '',
    '    /** Apps que responden a un aviso: se añaden como destino directo (sin repetir). Con onlyDict, solo las que parecen diccionarios. */',
    '    /** ¿el nombre de la app suena a diccionario? */',
    '    private static boolean dictLike(String low) {',
    '        low = low.toLowerCase();',
    '        return low.contains("dict") || low.contains("diccion") || low.contains("dicion") || low.contains("wiktionary")',
    '            || low.contains("oxford") || low.contains("merriam") || low.contains("webster") || low.contains("collins")',
    '            || low.contains("cambridge") || low.contains("longman") || low.contains("wordweb") || low.contains("lexico")',
    '            || low.contains("larousse") || low.contains("linguee") || low.contains("thesaur") || low.contains("rae")',
    '            || low.contains("vocab") || low.contains("lexic") || low.contains("goldendict") || low.contains("aard");',
    '    }',
    '',
    '    private static void addTargets(PackageManager pm, Intent probe, ArrayList<Intent> out, HashSet<String> seen, String me, boolean onlyDict) {',
    '        addTargets(pm, probe, out, seen, me, onlyDict, null);',
    '    }',
    '',
    '    private static void addTargets(PackageManager pm, Intent probe, ArrayList<Intent> out, HashSet<String> seen, String me, boolean onlyDict, HashSet<String> skip) {',
    '        try {',
    '            List<ResolveInfo> l = pm.queryIntentActivities(probe, 0);',
    '            for (ResolveInfo ri : l) {',
    '                if (ri.activityInfo == null || !ri.activityInfo.exported) continue;',
    '                String pkg = ri.activityInfo.packageName == null ? "" : ri.activityInfo.packageName;',
    '                if (pkg.equals(me)) continue;',
    '                if (skip != null && skip.contains(pkg)) continue;',
    '                String key = pkg + "/" + ri.activityInfo.name;',
    '                if (seen.contains(key)) continue;',
    '                if (onlyDict && !dictLike(pkg + " " + String.valueOf(ri.loadLabel(pm)))) continue;',
    '                seen.add(key);',
    '                Intent t = new Intent(probe);',
    '                t.setClassName(ri.activityInfo.packageName, ri.activityInfo.name);',
    '                out.add(t);',
    '            }',
    '        } catch (Exception e) {',
    '            // si una consulta falla, se sigue con las demás',
    '        }',
    '    }',
    '',
    '    /** Diccionario o traductor: apps que aceptan "procesar texto". Con mode=translate solo los traductores; con define, el resto. */',
    '    @PluginMethod',
    '    public void lookup(PluginCall call) {',
    '        String text = call.getString("text");',
    '        String mode = call.getString("mode", "define");',
    '        if (text == null || text.isEmpty()) { call.reject("missing_text"); return; }',
    '        try {',
    '            Intent base = new Intent(Intent.ACTION_PROCESS_TEXT);',
    '            base.setType("text/plain");',
    '            base.putExtra(Intent.EXTRA_PROCESS_TEXT, text);',
    '            base.putExtra(Intent.EXTRA_PROCESS_TEXT_READONLY, true);',
    '            PackageManager pm = getContext().getPackageManager();',
    '            List<ResolveInfo> all = pm.queryIntentActivities(base, 0);',
    '            boolean wantTr = "translate".equals(mode);',
    '            ArrayList<Intent> picks = new ArrayList<Intent>();',
    '            boolean copied = false;',
    '            ArrayList<Intent> rest = new ArrayList<Intent>();',
    '            HashSet<String> seen = new HashSet<String>();',
    '            String me = getContext().getPackageName();',
    '            for (ResolveInfo ri : all) {',
    '                if (ri.activityInfo == null) continue;',
    '                String pkg = ri.activityInfo.packageName == null ? "" : ri.activityInfo.packageName.toLowerCase();',
    '                if (pkg.equals(me)) continue;',
    '                String lb = String.valueOf(ri.loadLabel(pm)).toLowerCase();',
    '                boolean tr = pkg.contains("translat") || pkg.contains("deepl") || pkg.contains("papago") || pkg.contains("reverso")',
    '                    || lb.contains("translat") || lb.contains("traduc") || lb.contains("tradu");',
    '                Intent t = new Intent(base);',
    '                t.setClassName(ri.activityInfo.packageName, ri.activityInfo.name);',
    '                seen.add(ri.activityInfo.packageName + "/" + ri.activityInfo.name);',
    '                if (tr == wantTr) picks.add(t); else rest.add(t);',
    '            }',
    '            if (!wantTr) {',
    '                // Muchos diccionarios NO aceptan "procesar texto" y usan sus propios avisos: ColorDict/GoldenDict, Aard2,',
    '                // la búsqueda de Android o "compartir texto". Se buscan todos y se ofrecen junto a los demás.',
    '                Intent cd = new Intent("colordict.intent.action.SEARCH");',
    '                cd.putExtra("EXTRA_QUERY", text);',
    '                cd.putExtra("EXTRA_FULLSCREEN", false);',
    '                addTargets(pm, cd, picks, seen, me, false);',
    '                Intent ad = new Intent("aard2.lookup");',
    '                ad.putExtra("query", text);',
    '                ad.putExtra(SearchManager.QUERY, text);',
    '                addTargets(pm, ad, picks, seen, me, false);',
    '                Intent sr = new Intent(Intent.ACTION_SEARCH);',
    '                sr.putExtra(SearchManager.QUERY, text);',
    '                addTargets(pm, sr, picks, seen, me, false);',
    '                Intent sd = new Intent(Intent.ACTION_SEND);',
    '                sd.setType("text/plain");',
    '                sd.putExtra(Intent.EXTRA_TEXT, text);',
    '                addTargets(pm, sd, picks, seen, me, true);',
    '                // Diccionarios que solo se abren por su propia página (Merriam-Webster, WordReference, Cambridge…):',
    '                // se usa el enlace directo a la palabra. Los navegadores se dejan fuera: aquí interesa la app, no la web.',
    '                HashSet<String> browsers = new HashSet<String>();',
    '                try {',
    '                    Intent bp = new Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com"));',
    '                    bp.addCategory(Intent.CATEGORY_BROWSABLE);',
    '                    for (ResolveInfo ri : pm.queryIntentActivities(bp, 0)) if (ri.activityInfo != null) browsers.add(ri.activityInfo.packageName);',
    '                } catch (Exception e) { }',
    '                String w = Uri.encode(text);',
    '                String[] urls = {',
    '                    "https://www.merriam-webster.com/dictionary/" + w,',
    '                    "https://www.dictionary.com/browse/" + w,',
    '                    "https://www.wordreference.com/definicion/" + w,',
    '                    "https://dictionary.cambridge.org/dictionary/english/" + w,',
    '                    "https://www.collinsdictionary.com/dictionary/english/" + w,',
    '                    "https://www.oxfordlearnersdictionaries.com/definition/english/" + w,',
    '                    "https://www.thefreedictionary.com/" + w,',
    '                    "https://www.vocabulary.com/dictionary/" + w,',
    '                    "https://dle.rae.es/" + w,',
    '                    "https://www.wordnik.com/words/" + w,',
    '                    "https://en.wiktionary.org/wiki/" + w,',
    '                    "https://es.wiktionary.org/wiki/" + w',
    '                };',
    '                for (String u : urls) {',
    '                    Intent v = new Intent(Intent.ACTION_VIEW, Uri.parse(u));',
    '                    v.addCategory(Intent.CATEGORY_BROWSABLE);',
    '                    addTargets(pm, v, picks, seen, me, false, browsers);',
    '                }',
    '                // Último recurso: un diccionario instalado que no acepta ninguno de los avisos anteriores.',
    '                // Solo se puede abrir, así que la palabra se copia para poder pegarla en su buscador.',
    '                ArrayList<Intent> opens = new ArrayList<Intent>();',
    '                try {',
    '                    HashSet<String> have = new HashSet<String>();',
    '                    for (Intent p : picks) if (p.getComponent() != null) have.add(p.getComponent().getPackageName());',
    '                    Intent lm = new Intent(Intent.ACTION_MAIN);',
    '                    lm.addCategory(Intent.CATEGORY_LAUNCHER);',
    '                    for (ResolveInfo ri : pm.queryIntentActivities(lm, 0)) {',
    '                        if (ri.activityInfo == null) continue;',
    '                        String pkg = ri.activityInfo.packageName;',
    '                        if (pkg == null || pkg.equals(me) || have.contains(pkg) || browsers.contains(pkg)) continue;',
    '                        if (!dictLike(pkg + " " + String.valueOf(ri.loadLabel(pm)))) continue;',
    '                        Intent op = pm.getLaunchIntentForPackage(pkg);',
    '                        if (op == null) continue;',
    '                        have.add(pkg);',
    '                        opens.add(op);',
    '                    }',
    '                } catch (Exception e) { }',
    '                if (!opens.isEmpty()) {',
    '                    picks.addAll(opens);',
    '                    copied = true;',
    '                    try {',
    '                        ClipboardManager cb = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);',
    '                        if (cb != null) cb.setPrimaryClip(ClipData.newPlainText("", text));',
    '                    } catch (Exception e) { }',
    '                }',
    '            }',
    '            // si no hay de ese tipo, se ofrecen las otras (mejor eso que nada)',
    '            if (picks.isEmpty()) picks = rest;',
    '            Intent go;',
    '            if (picks.isEmpty()) {',
    '                if (wantTr) {',
    '                    // sin apps de "procesar texto": se prueba a mandarlo como texto compartido a un traductor',
    '                    Intent send = new Intent(Intent.ACTION_SEND);',
    '                    send.setType("text/plain");',
    '                    send.putExtra(Intent.EXTRA_TEXT, text);',
    '                    go = Intent.createChooser(send, null);',
    '                } else {',
    '                    // ningún diccionario instalado que se deje llamar: búsqueda en la web (navegador o buscador)',
    '                    Intent web = new Intent(Intent.ACTION_WEB_SEARCH);',
    '                    web.putExtra(SearchManager.QUERY, "define " + text);',
    '                    go = web;',
    '                }',
    '            } else if (picks.size() == 1) {',
    '                go = picks.get(0);',
    '            } else {',
    '                go = Intent.createChooser(picks.remove(0), null);',
    '                go.putExtra(Intent.EXTRA_INITIAL_INTENTS, picks.toArray(new Parcelable[0]));',
    '            }',
    '            go.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);',
    '            getContext().startActivity(go);',
    '            JSObject out = new JSObject();',
    '            out.put("copied", copied);',
    '            call.resolve(out);',
    '        } catch (ActivityNotFoundException e) {',
    '            call.reject("no_app");',
    '        } catch (Exception e) {',
    '            call.reject(String.valueOf(e.getMessage()));',
    '        }',
    '    }',
    '',
    '',
    '    /* ---- Diccionario / traductor elegido una vez (como ReadEra): lista propia y apertura directa ---- */',
    '    private static final String[] DICT_URLS = {',
    '        \"https://www.merriam-webster.com/dictionary/%s\", \"https://www.dictionary.com/browse/%s\",',
    '        \"https://www.wordreference.com/definicion/%s\", \"https://dictionary.cambridge.org/dictionary/english/%s\",',
    '        \"https://www.collinsdictionary.com/dictionary/english/%s\", \"https://www.oxfordlearnersdictionaries.com/definition/english/%s\",',
    '        \"https://www.thefreedictionary.com/%s\", \"https://www.vocabulary.com/dictionary/%s\", \"https://dle.rae.es/%s\",',
    '        \"https://www.wordnik.com/words/%s\", \"https://en.wiktionary.org/wiki/%s\", \"https://es.wiktionary.org/wiki/%s\"',
    '    };',
    '    private static boolean trLike(String low) {',
    '        low = low.toLowerCase();',
    '        return low.contains(\"translat\") || low.contains(\"deepl\") || low.contains(\"papago\") || low.contains(\"reverso\")',
    '            || low.contains(\"traduc\") || low.contains(\"tradu\") || low.contains(\"yandex.translate\");',
    '    }',
    '    private static HashSet<String> browserPkgs(PackageManager pm) {',
    '        HashSet<String> b = new HashSet<String>();',
    '        try {',
    '            Intent bp = new Intent(Intent.ACTION_VIEW, Uri.parse(\"https://example.com\"));',
    '            bp.addCategory(Intent.CATEGORY_BROWSABLE);',
    '            for (ResolveInfo ri : pm.queryIntentActivities(bp, PackageManager.MATCH_ALL)) if (ri.activityInfo != null) b.add(ri.activityInfo.packageName);',
    '        } catch (Exception e) { }',
    '        return b;',
    '    }',
    '    /** Formas de pedirle a una app que busque el texto, de la mejor a la peor. */',
    '    private static ArrayList<Intent> textIntents(String text, boolean tr) {',
    '        ArrayList<Intent> l = new ArrayList<Intent>();',
    '        /* primero el enlace a la página de la palabra: si la app de un diccionario abre su propia web',
    '           (Merriam-Webster, WordReference…), es lo que la lleva directa a la definición */',
    '        if (!tr) {',
    '            String w0 = Uri.encode(text);',
    '            for (String u : DICT_URLS) {',
    '                Intent v = new Intent(Intent.ACTION_VIEW, Uri.parse(String.format(u, w0)));',
    '                v.addCategory(Intent.CATEGORY_BROWSABLE);',
    '                l.add(v);',
    '            }',
    '        }',
    '        Intent pt = new Intent(Intent.ACTION_PROCESS_TEXT);',
    '        pt.setType(\"text/plain\");',
    '        pt.putExtra(Intent.EXTRA_PROCESS_TEXT, text);',
    '        pt.putExtra(Intent.EXTRA_PROCESS_TEXT_READONLY, true);',
    '        l.add(pt);',
    '        if (!tr) {',
    '            Intent cd = new Intent(\"colordict.intent.action.SEARCH\");',
    '            cd.putExtra(\"EXTRA_QUERY\", text);',
    '            cd.putExtra(\"EXTRA_FULLSCREEN\", false);',
    '            l.add(cd);',
    '            Intent ad = new Intent(\"aard2.lookup\");',
    '            ad.putExtra(\"query\", text);',
    '            ad.putExtra(SearchManager.QUERY, text);',
    '            l.add(ad);',
    '            Intent sr = new Intent(Intent.ACTION_SEARCH);',
    '            sr.putExtra(SearchManager.QUERY, text);',
    '            l.add(sr);',
    '        }',
    '        Intent sd = new Intent(Intent.ACTION_SEND);',
    '        sd.setType(\"text/plain\");',
    '        sd.putExtra(Intent.EXTRA_TEXT, text);',
    '        l.add(sd);',
    '        return l;',
    '    }',
    '    private static String iconB64(PackageManager pm, String pkg) {',
    '        try {',
    '            Drawable d = pm.getApplicationIcon(pkg);',
    '            Bitmap bm = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888);',
    '            Canvas c = new Canvas(bm);',
    '            d.setBounds(0, 0, 96, 96);',
    '            d.draw(c);',
    '            ByteArrayOutputStream bo = new ByteArrayOutputStream();',
    '            bm.compress(Bitmap.CompressFormat.PNG, 100, bo);',
    '            return \"data:image/png;base64,\" + Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP);',
    '        } catch (Exception e) { return \"\"; }',
    '    }',
    '    /** Lista de diccionarios (o traductores) instalados: nombre, paquete e icono. */',
    '    @PluginMethod',
    '    public void textApps(PluginCall call) {',
    '        final boolean tr = \"translate\".equals(call.getString(\"mode\", \"define\"));',
    '        try {',
    '            PackageManager pm = getContext().getPackageManager();',
    '            String me = getContext().getPackageName();',
    '            HashSet<String> browsers = browserPkgs(pm);',
    '            LinkedHashMap<String, String> found = new LinkedHashMap<String, String>();',
    '            for (Intent probe : textIntents(\"word\", tr)) {',
    '                String act = String.valueOf(probe.getAction());',
    '                List<ResolveInfo> l;',
    '                try { l = pm.queryIntentActivities(probe, PackageManager.MATCH_ALL); } catch (Exception e) { continue; }',
    '                for (ResolveInfo ri : l) {',
    '                    if (ri.activityInfo == null || !ri.activityInfo.exported) continue;',
    '                    String pkg = ri.activityInfo.packageName;',
    '                    if (pkg == null || pkg.equals(me) || found.containsKey(pkg)) continue;',
    '                    if (Intent.ACTION_VIEW.equals(act) && browsers.contains(pkg)) continue;',
    '                    String label;',
    '                    try { label = String.valueOf(pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0))); } catch (Exception e) { label = String.valueOf(ri.loadLabel(pm)); }',
    '                    String low = pkg + \" \" + label;',
    '                    boolean ok;',
    '                    if (Intent.ACTION_PROCESS_TEXT.equals(act)) ok = tr == trLike(low);',
    '                    else if (Intent.ACTION_SEND.equals(act)) ok = tr ? trLike(low) : dictLike(low);',
    '                    else if (Intent.ACTION_SEARCH.equals(act)) ok = dictLike(low);',
    '                    else ok = true;',
    '                    if (ok) found.put(pkg, label);',
    '                }',
    '            }',
    '            // apps instaladas que parecen diccionarios/traductores aunque no acepten ningún aviso (se abren y la palabra se copia)',
    '            try {',
    '                Intent lm = new Intent(Intent.ACTION_MAIN);',
    '                lm.addCategory(Intent.CATEGORY_LAUNCHER);',
    '                for (ResolveInfo ri : pm.queryIntentActivities(lm, 0)) {',
    '                    if (ri.activityInfo == null) continue;',
    '                    String pkg = ri.activityInfo.packageName;',
    '                    if (pkg == null || pkg.equals(me) || found.containsKey(pkg) || browsers.contains(pkg)) continue;',
    '                    String label = String.valueOf(ri.loadLabel(pm));',
    '                    boolean mw = !tr && (pkg.startsWith(\"com.merriamwebster\") || pkg.startsWith(\"onedict.wordhunt\"));',
    '                    if (mw || (tr ? trLike(pkg + \" \" + label) : dictLike(pkg + \" \" + label))) found.put(pkg, label);',
    '                }',
    '            } catch (Exception e) { }',
    '            JSArray arr = new JSArray();',
    '            for (String pkg : found.keySet()) {',
    '                JSObject o = new JSObject();',
    '                o.put(\"pkg\", pkg);',
    '                o.put(\"label\", found.get(pkg));',
    '                o.put(\"icon\", iconB64(pm, pkg));',
    '                arr.put(o);',
    '            }',
    '            JSObject out = new JSObject();',
    '            out.put(\"apps\", arr);',
    '            call.resolve(out);',
    '        } catch (Exception e) {',
    '            call.reject(String.valueOf(e.getMessage()));',
    '        }',
    '    }',
    '    /** Abre la app elegida buscando el texto. Hay varias formas de pasarle la palabra (cada app entiende unas u otras):',
    '     *  se reúnen todas las que la app acepta y se usa la número "way" (el lector recuerda la que funcionó en cada app). */',
    '    @PluginMethod',
    '    public void textOpen(PluginCall call) {',
    '        String pkg = call.getString("pkg");',
    '        String text = call.getString("text");',
    '        boolean tr = "translate".equals(call.getString("mode", "define"));',
    '        int way = 0;',
    '        try { Integer w = call.getInt("way"); if (w != null) way = Math.max(0, w); } catch (Exception e) { }',
    '        if (pkg == null || pkg.isEmpty() || text == null || text.isEmpty()) { call.reject("missing"); return; }',
    '        try {',
    '            PackageManager pm = getContext().getPackageManager();',
    '            Context sc = getActivity() != null ? (Context) getActivity() : getContext();',
    '            /* Merriam-Webster (y Wordhunt): igual que ReadEra, que lo descubrió con ingeniería inversa de su APK: no usa «procesar texto»,',
    '               abre el ENLACE de la palabra («http://www.merriam-webster.com/dictionary/<palabra>») directo en la actividad de la app que',
    '               lo gestiona, con solo la bandera de tarea nueva. La app carga, pone la palabra en su buscador y muestra la definición sola. */',
    '            if (!tr && (pkg.startsWith("com.merriamwebster") || pkg.startsWith("onedict.wordhunt.pwa"))) {',
    '                String base = pkg.startsWith("com.merriamwebster") ? "http://www.merriam-webster.com/dictionary/" : "https://pwa.wooordhunt.ru/word/";',
    '                Uri u = Uri.parse(base + Uri.encode(text));',
    '                try {',
    '                    Intent probe = new Intent(Intent.ACTION_VIEW, Uri.parse(base + "text"));',
    '                    probe.addCategory(Intent.CATEGORY_BROWSABLE);',
    '                    probe.setPackage(pkg);',
    '                    String cls = null;',
    '                    try { List<ResolveInfo> rl = pm.queryIntentActivities(probe, PackageManager.MATCH_ALL); if (rl != null) for (ResolveInfo ri : rl) if (ri.activityInfo != null) { cls = ri.activityInfo.name; break; } } catch (Exception e) { }',
    '                    Intent v = new Intent(Intent.ACTION_VIEW, u);',
    '                    v.addCategory(Intent.CATEGORY_BROWSABLE);',
    '                    if (cls != null) v.setClassName(pkg, cls); else v.setPackage(pkg);',
    '                    v.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);',
    '                    sc.startActivity(v);',
    '                    JSObject out = new JSObject();',
    '                    out.put("copied", false); out.put("way", 0); out.put("n", 1); out.put("how", "VIEW enlace " + (cls != null ? cls.replaceAll(".*\\\\.", "") : pkg));',
    '                    call.resolve(out);',
    '                    return;',
    '                } catch (Exception e) { /* si falla, se sigue con las demás formas */ }',
    '            }',
    '            ArrayList<Intent> ways = new ArrayList<Intent>();',
    '            ArrayList<String> hows = new ArrayList<String>();',
    '            HashSet<String> seen = new HashSet<String>();',
    '            /* orden: procesar texto (lo que usan los lectores como ReadEra), búsqueda, diccionarios clásicos, enlace web, compartir */',
    '            ArrayList<Intent> probes = textIntents(text, tr);',
    '            ArrayList<Intent> ordered = new ArrayList<Intent>();',
    '            String[] order = { Intent.ACTION_PROCESS_TEXT, Intent.ACTION_SEARCH, "colordict.intent.action.SEARCH", "aard2.lookup", Intent.ACTION_VIEW, Intent.ACTION_SEND };',
    '            for (String a : order) for (Intent p : probes) if (a.equals(p.getAction())) ordered.add(p);',
    '            boolean viewDone = false;',
    '            for (Intent probe : ordered) {',
    '                String act = String.valueOf(probe.getAction());',
    '                if (Intent.ACTION_VIEW.equals(act) && viewDone) continue;',
    '                Intent t = new Intent(probe);',
    '                t.setPackage(pkg);',
    '                List<ResolveInfo> l;',
    '                try { l = pm.queryIntentActivities(t, PackageManager.MATCH_ALL); } catch (Exception e) { continue; }',
    '                for (ResolveInfo ri : l) {',
    '                    if (ri.activityInfo == null || !ri.activityInfo.exported) continue;',
    '                    String k = act + "|" + ri.activityInfo.name;',
    '                    if (seen.contains(k)) continue;',
    '                    seen.add(k);',
    '                    Intent x = new Intent(t);',
    '                    x.setPackage(null);',
    '                    x.setClassName(ri.activityInfo.packageName, ri.activityInfo.name);',
    '                    ways.add(x);',
    '                    hows.add(act.replace("android.intent.action.", "") + (probe.getData() != null ? " " + probe.getData().getHost() : "") + " -> " + ri.activityInfo.name.replaceAll(".*\\\\.", ""));',
    '                    if (Intent.ACTION_VIEW.equals(act)) viewDone = true;',
    '                }',
    '            }',
    '            int filtN = ways.size();',
    '            /* pantallas de búsqueda de la app aunque no lo anuncien, con la palabra en todos los extras habituales */',
    '            if (!tr) {',
    '                try {',
    '                    PackageInfo pi = pm.getPackageInfo(pkg, PackageManager.GET_ACTIVITIES);',
    '                    String[] keys = { "search", "lookup", "define", "definition", "entry", "word" };',
    '                    if (pi.activities != null) for (String k : keys) for (ActivityInfo ai : pi.activities) {',
    '                        if (ai == null || !ai.exported) continue;',
    '                        String n = String.valueOf(ai.name).toLowerCase();',
    '                        if (!n.contains(k) || n.contains("history") || n.contains("settings")) continue;',
    '                        if (seen.contains("explicit|" + ai.name)) continue;',
    '                        seen.add("explicit|" + ai.name);',
    '                        Intent x = new Intent(Intent.ACTION_SEARCH);',
    '                        x.setClassName(pkg, ai.name);',
    '                        x.putExtra(SearchManager.QUERY, text);',
    '                        x.putExtra(SearchManager.USER_QUERY, text);',
    '                        x.putExtra("query", text);',
    '                        x.putExtra("word", text);',
    '                        x.putExtra("search", text);',
    '                        x.putExtra("term", text);',
    '                        x.putExtra(Intent.EXTRA_TEXT, text);',
    '                        x.putExtra(Intent.EXTRA_PROCESS_TEXT, text);',
    '                        ways.add(x);',
    '                        hows.add("SEARCH -> " + ai.name.replaceAll(".*\\\\.", ""));',
    '                    }',
    '                } catch (Exception e) { }',
    '            }',
    '            /* Como ReadEra: la palabra entra por la pantalla de arranque de la app (la del «cargando»), que es la que',
    '               la pone en su buscador y busca sola. Primero las formas que llegan a esa pantalla; si ninguna llega,',
    '               se le manda igualmente la palabra a esa pantalla (compartir y búsqueda). Después, todo lo demás. */',
    '            String lc = null;',
    '            /* el traductor NO pasa por la pantalla de arranque: con «procesar texto» lanzado desde el lector, Google Traductor',
    '               (y similares) muestra su ventanita flotante encima del libro con la palabra y la traducción */',
    '            if (!tr) try {',
    '                Intent li = pm.getLaunchIntentForPackage(pkg);',
    '                lc = li != null && li.getComponent() != null ? li.getComponent().getClassName() : null;',
    '                if (lc != null) {',
    '                    ArrayList<Intent> w0 = new ArrayList<Intent>(), w1 = new ArrayList<Intent>(), w2 = new ArrayList<Intent>();',
    '                    ArrayList<String> h0 = new ArrayList<String>(), h1 = new ArrayList<String>(), h2 = new ArrayList<String>();',
    '                    for (int k = 0; k < ways.size(); k++) {',
    '                        Intent x = ways.get(k);',
    '                        boolean atL = x.getComponent() != null && lc.equals(x.getComponent().getClassName());',
    '                        if (k < filtN && atL) { w0.add(x); h0.add(hows.get(k)); } else { w2.add(x); h2.add(hows.get(k)); }',
    '                    }',
    '                    if (w0.isEmpty()) {',
    '                        Intent ls = new Intent(Intent.ACTION_SEND);',
    '                        ls.setType("text/plain");',
    '                        ls.setClassName(pkg, lc);',
    '                        w1.add(ls); h1.add("SEND -> " + lc.replaceAll(".*\\\\.", "") + " (inicio)");',
    '                        Intent lq = new Intent(Intent.ACTION_SEARCH);',
    '                        lq.setClassName(pkg, lc);',
    '                        w1.add(lq); h1.add("SEARCH -> " + lc.replaceAll(".*\\\\.", "") + " (inicio)");',
    '                    }',
    '                    ways.clear(); hows.clear();',
    '                    ways.addAll(w0); ways.addAll(w1); ways.addAll(w2);',
    '                    hows.addAll(h0); hows.addAll(h1); hows.addAll(h2);',
    '                }',
    '            } catch (Exception e) { }',
    '            int n = ways.size();',
    '            for (int tries = 0; tries < n; tries++) {',
    '                int i = (way + tries) % n;',
    '                Intent x = new Intent(ways.get(i));',
    '                /* la palabra va en todos los extras habituales: así la encuentra la pantalla que se abra, la lea de donde la lea */',
    '                x.putExtra(SearchManager.QUERY, text);',
    '                x.putExtra(SearchManager.USER_QUERY, text);',
    '                x.putExtra("query", text);',
    '                x.putExtra("word", text);',
    '                x.putExtra("search", text);',
    '                x.putExtra("term", text);',
    '                x.putExtra(Intent.EXTRA_TEXT, text);',
    '                x.putExtra(Intent.EXTRA_PROCESS_TEXT, text);',
    '                x.putExtra(Intent.EXTRA_PROCESS_TEXT_READONLY, true);',
    '                /* a la pantalla de arranque siempre desde cero (como ReadEra: se ve el «cargando» y luego la palabra) */',
    '                boolean atStart = lc != null && x.getComponent() != null && lc.equals(x.getComponent().getClassName());',
    '                boolean ptx = Intent.ACTION_PROCESS_TEXT.equals(x.getAction()) && !atStart;',
    '                Activity act0 = getActivity();',
    '                if (!ptx || act0 == null) {',
    '                    /* tarea nueva y limpia: si el diccionario ya estaba abierto en segundo plano, muchas apps solo lo traen',
    '                       al frente e ignoran la palabra (se quedan en su pantalla de inicio). Así la pantalla se crea de nuevo y la lee. */',
    '                    x.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);',
    '                }',
    '                try {',
    '                    /* «procesar texto» se lanza exactamente como lo hace Android desde el menú de selección de texto',
    '                       (y los lectores como ReadEra): esperando respuesta, desde la pantalla del lector y sin banderas */',
    '                    if (ptx && act0 != null) act0.startActivityForResult(x, 4711); else sc.startActivity(x);',
    '                    JSObject out = new JSObject();',
    '                    out.put("copied", false);',
    '                    out.put("way", i);',
    '                    out.put("n", n);',
    '                    out.put("how", hows.get(i));',
    '                    call.resolve(out);',
    '                    return;',
    '                } catch (Exception e) { /* esa forma falló: la siguiente */ }',
    '            }',
    '            Intent op = pm.getLaunchIntentForPackage(pkg);',
    '            if (op == null) { call.reject("gone"); return; }',
    '            try {',
    '                ClipboardManager cb = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);',
    '                if (cb != null) cb.setPrimaryClip(ClipData.newPlainText("", text));',
    '            } catch (Exception e) { }',
    '            if (!(sc instanceof Activity)) op.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);',
    '            sc.startActivity(op);',
    '            JSObject out = new JSObject();',
    '            out.put("copied", true);',
    '            out.put("way", 0);',
    '            out.put("n", 0);',
    '            out.put("how", "launcher");',
    '            call.resolve(out);',
    '        } catch (Exception e) {',
    '            call.reject(String.valueOf(e.getMessage()));',
    '        }',
    '    }',
    '',
    '',
    '    /** Cierra la ventana del lector. Si el libro se abrió desde la lista, vuelve a ella; si se abrió',
    '     *  desde el widget (o desde la propia tarjeta del lector), se cierra del todo y no deja tarjeta. */',
    '    @PluginMethod',
    '    public void closeReader(PluginCall call) {',
    '        try {',
    '            final Activity a = getActivity();',
    '            if (a != null) {',
    '                String src = null;',
    '                try { if (a.getIntent() != null) src = a.getIntent().getStringExtra("from"); } catch (Exception e) { }',
    '                final boolean toList = "app".equals(src);',
    '                final Context ctx = getContext();',
    '                a.runOnUiThread(new Runnable() { public void run() {',
    '                    if (toList) {',
    '                        try {',
    '                            // trae al frente la lista que ya estaba abierta (sin recargar la app)',
    '                            Intent back = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());',
    '                            if (back != null) {',
    '                                back.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);',
    '                                ctx.startActivity(back);',
    '                            }',
    '                        } catch (Exception e) { }',
    '                    }',
    '                    // quita también la tarjeta del lector de las ventanas abiertas',
    '                    try { a.finishAndRemoveTask(); } catch (Exception e) { a.finish(); }',
    '                } });',
    '            }',
    '        } catch (Exception e) {',
    '            // si no se pudo cerrar, el botón de atrás del teléfono sigue funcionando',
    '        }',
    '        call.resolve();',
    '    }',
    '}',
    ''
  ].join('\n'));

  // La pantalla del lector: otra vista web, en su propia tarea de Android. Carga reader.html (no la app entera).
  // El WebView se busca en la propia pantalla en vez de pedírselo a Capacitor, para no depender de su API interna.
  fs.writeFileSync(path.join(javaDir, 'ReaderActivity.java'), [
    'package ' + appId + ';',
    '',
    'import android.app.ActivityManager;',
    'import android.net.Uri;',
    'import android.os.Bundle;',
    'import android.view.View;',
    'import android.view.ViewGroup;',
    'import android.webkit.WebView;',
    'import com.getcapacitor.BridgeActivity;',
    '',
    'public class ReaderActivity extends BridgeActivity {',
    '',
    '    private static WebView findWeb(View v) {',
    '        if (v instanceof WebView) return (WebView) v;',
    '        if (v instanceof ViewGroup) {',
    '            ViewGroup g = (ViewGroup) v;',
    '            for (int i = 0; i < g.getChildCount(); i++) {',
    '                WebView r = findWeb(g.getChildAt(i));',
    '                if (r != null) return r;',
    '            }',
    '        }',
    '        return null;',
    '    }',
    '',
    '    @Override',
    '    public void onCreate(Bundle savedInstanceState) {',
    '        registerPlugin(FileOpenerPlugin.class);',
    '        super.onCreate(savedInstanceState);',
    '        String id = null, title = null;',
    '        try {',
    '            if (getIntent() != null) {',
    '                id = getIntent().getStringExtra("book");',
    '                title = getIntent().getStringExtra("title");',
    '            }',
    '        } catch (Exception e) {',
    '            // sin datos no hay libro que abrir: se cierra más abajo',
    '        }',
    '        if (title != null && title.length() > 0) {',
    '            // el título del libro es el nombre de la tarjeta en los recientes',
    '            try { setTaskDescription(new ActivityManager.TaskDescription(title)); } catch (Exception e) { }',
    '        }',
    '        if (id == null || id.length() == 0) { finish(); return; }',
    '        final String url = ' + JSON.stringify(readerUrl) + ' + Uri.encode(id);',
    '        try {',
    '            final WebView wv = findWeb(getWindow().getDecorView());',
    '            // se carga YA (sin esperar): así sustituye a la carga de la app entera antes de que arranque',
    '            if (wv != null) wv.loadUrl(url);',
    '            else finish();',
    '        } catch (Exception e) {',
    '            finish();',
    '        }',
    '    }',
    '}',
    ''
  ].join('\n'));

  // Widget de un libro: la portada (rectangular, sin borde) y el título debajo, del tamaño de un icono (1x1)
  fs.writeFileSync(path.join(javaDir, 'BookWidget.java'), [
    'package ' + appId + ';',
    '',
    'import android.app.PendingIntent;',
    'import android.appwidget.AppWidgetManager;',
    'import android.appwidget.AppWidgetProvider;',
    'import android.content.ComponentName;',
    'import android.content.Context;',
    'import android.content.Intent;',
    'import android.content.SharedPreferences;',
    'import android.graphics.Bitmap;',
    'import android.graphics.BitmapFactory;',
    'import android.graphics.Paint;',
    'import android.net.Uri;',
    'import android.os.Bundle;',
    'import android.widget.RemoteViews;',
    'import java.io.File;',
    '',
    'public class BookWidget extends AppWidgetProvider {',
    '    static final String PREFS = "tbr_widgets";',
    '',
    '    static String safe(String id) { return id.replaceAll("[^A-Za-z0-9_-]", "_"); }',
    '',
    '    static int rid(Context ctx, String name, String type) {',
    '        return ctx.getResources().getIdentifier(name, type, ctx.getPackageName());',
    '    }',
    '',
    '    @Override',
    '    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {',
    '        SharedPreferences sp = ctx.getSharedPreferences(PREFS, 0);',
    '        for (int id : ids) {',
    '            String book = sp.getString("w" + id, null);',
    '            if (book == null) {',
    '                // widget recién puesto: se queda con el libro que se pidió hace un momento; si no, con el último',
    '                String pend = sp.getString("pending", null);',
    '                long at = sp.getLong("pendingAt", 0);',
    '                if (pend != null && System.currentTimeMillis() - at < 120000) {',
    '                    book = pend;',
    '                    sp.edit().putString("w" + id, book).remove("pending").apply();',
    '                } else {',
    '                    book = sp.getString("last", null);',
    '                }',
    '            }',
    '            draw(ctx, mgr, id, book);',
    '        }',
    '    }',
    '',
    '    /** Cuando el launcher da (o cambia) el tamaño real del widget, se vuelve a ajustar el título. */',
    '    @Override',
    '    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, Bundle opts) {',
    '        SharedPreferences sp = ctx.getSharedPreferences(PREFS, 0);',
    '        String book = sp.getString("w" + id, null);',
    '        if (book == null) book = sp.getString("last", null);',
    '        draw(ctx, mgr, id, book);',
    '    }',
    '',
    '    /** Recorta el título para que quepa entero en el ancho del widget (con "…"). Si lo hace el TextView, centrado y con el',
    '     *  texto más ancho que la vista, algunos launchers cortan la primera letra por la izquierda. */',
    '    static String fit(Context ctx, AppWidgetManager mgr, int id, String t) {',
    '        try {',
    '            if (t == null) return "";',
    '            t = t.trim();',
    '            android.util.DisplayMetrics dm = ctx.getResources().getDisplayMetrics();',
    '            int wDp = 0;',
    '            try { Bundle o = mgr.getAppWidgetOptions(id); if (o != null) wDp = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0); } catch (Exception e) { wDp = 0; }',
    '            if (wDp <= 0) wDp = 64;',
    '            float avail = (wDp - 12) * dm.density;',
    '            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);',
    '            p.setTextSize(10 * dm.scaledDensity);',
    '            if (p.measureText(t) <= avail) return t;',
    '            String c = t;',
    '            while (c.length() > 1 && p.measureText(c + "\\u2026") > avail) c = c.substring(0, c.length() - 1);',
    '            return c.trim() + "\\u2026";',
    '        } catch (Exception e) {',
    '            return t;',
    '        }',
    '    }',
    '',
    '    @Override',
    '    public void onDeleted(Context ctx, int[] ids) {',
    '        SharedPreferences.Editor ed = ctx.getSharedPreferences(PREFS, 0).edit();',
    '        for (int id : ids) ed.remove("w" + id);',
    '        ed.apply();',
    '    }',
    '',
    '    static void draw(Context ctx, AppWidgetManager mgr, int id, String book) {',
    '        try {',
    '            RemoteViews rv = new RemoteViews(ctx.getPackageName(), rid(ctx, "book_widget", "layout"));',
    '            int ivCover = rid(ctx, "bw_cover", "id");',
    '            int tvTitle = rid(ctx, "bw_title", "id");',
    '            int root = rid(ctx, "bw_root", "id");',
    '            Intent go;',
    '            if (book != null) {',
    '                SharedPreferences sp = ctx.getSharedPreferences(PREFS, 0);',
    '                String title = sp.getString("t_" + book, "");',
    '                rv.setTextViewText(tvTitle, fit(ctx, mgr, id, title));',
    '                File f = new File(ctx.getFilesDir(), "wcov_" + safe(book) + ".png");',
    '                if (f.exists()) {',
    '                    Bitmap bm = BitmapFactory.decodeFile(f.getPath());',
    '                    if (bm != null) rv.setImageViewBitmap(ivCover, bm);',
    '                }',
    '                go = new Intent(ctx, ReaderActivity.class);',
    '                go.setData(Uri.parse("tbr://libro/" + Uri.encode(book)));',
    '                go.putExtra("book", book);',
    '                go.putExtra("title", title);',
    '                // desde el widget: al salir se cierra del todo, no se queda en las ventanas abiertas',
    '                go.putExtra("from", "widget");',
    '                go.addFlags(Intent.FLAG_ACTIVITY_NEW_DOCUMENT | Intent.FLAG_ACTIVITY_NEW_TASK);',
    '            } else {',
    '                rv.setTextViewText(tvTitle, "To be read");',
    '                go = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());',
    '                if (go == null) go = new Intent();',
    '            }',
    '            PendingIntent pi = PendingIntent.getActivity(ctx, id, go, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);',
    '            rv.setOnClickPendingIntent(root, pi);',
    '            mgr.updateAppWidget(id, rv);',
    '        } catch (Exception e) {',
    '            // un widget que no se pinta no debe tumbar la app',
    '        }',
    '    }',
    '',
    '    /** Vuelve a pintar todos los widgets de ese libro (por ejemplo, tras cambiar la portada). */',
    '    static void refreshBook(Context ctx, String book) {',
    '        try {',
    '            AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);',
    '            int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, BookWidget.class));',
    '            SharedPreferences sp = ctx.getSharedPreferences(PREFS, 0);',
    '            for (int id : ids) {',
    '                if (book.equals(sp.getString("w" + id, null))) draw(ctx, mgr, id, book);',
    '            }',
    '        } catch (Exception e) {',
    '            // sin widgets que repintar',
    '        }',
    '    }',
    '}',
    ''
  ].join('\n'));
  (function widgetRes() {
    const res = path.join(root, 'android/app/src/main/res');
    if (!fs.existsSync(res)) return;
    fs.mkdirSync(path.join(res, 'layout'), { recursive: true });
    fs.mkdirSync(path.join(res, 'xml'), { recursive: true });
    fs.writeFileSync(path.join(res, 'layout', 'book_widget.xml'), [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"',
      '    android:id="@+id/bw_root"',
      '    android:layout_width="match_parent"',
      '    android:layout_height="match_parent"',
      '    android:orientation="vertical"',
      '    android:gravity="center_horizontal"',
      '    android:padding="2dp">',
      '    <ImageView',
      '        android:id="@+id/bw_cover"',
      '        android:layout_width="match_parent"',
      '        android:layout_height="0dp"',
      '        android:layout_weight="1"',
      '        android:scaleType="fitCenter"',
      '        android:contentDescription="@null" />',
      '    <TextView',
      '        android:id="@+id/bw_title"',
      '        android:layout_width="match_parent"',
      '        android:layout_height="wrap_content"',
      '        android:gravity="center"',
      '        android:maxLines="1"',
      '        android:ellipsize="end"',
      '        android:textColor="#FFFFFF"',
      '        android:textSize="10sp"',
      '        android:shadowColor="#CC000000"',
      '        android:shadowDx="0"',
      '        android:shadowDy="1"',
      '        android:shadowRadius="3" />',
      '</LinearLayout>',
      ''
    ].join('\n'));
    fs.writeFileSync(path.join(res, 'xml', 'book_widget_info.xml'), [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"',
      '    android:minWidth="40dp"',
      '    android:minHeight="40dp"',
      '    android:targetCellWidth="1"',
      '    android:targetCellHeight="1"',
      '    android:updatePeriodMillis="0"',
      '    android:initialLayout="@layout/book_widget"',
      '    android:resizeMode="none"',
      '    android:widgetCategory="home_screen" />',
      ''
    ].join('\n'));
    console.log('Android: widget del libro listo (clase, diseño y datos)');
  })();

  fs.writeFileSync(path.join(javaDir, 'UpdateReceiver.java'), String.raw`package __APPID__;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.os.Build;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/** Una vez al día (sin abrir la app) mira si hay una versión nueva en GitHub y, si la hay, avisa con una notificación. */
public class UpdateReceiver extends BroadcastReceiver {
    static final String PREFS = "tbr_upd";
    static final String ACT = "__APPID__.UPD_CHECK";

    static PendingIntent pi(Context c, int flags) {
        Intent i = new Intent(c, UpdateReceiver.class);
        i.setAction(ACT);
        return PendingIntent.getBroadcast(c, 7410, i, flags | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
    }

    /** Enciende la alarma diaria (si ya estaba encendida no se toca, para no retrasarla cada vez que se abre la app). */
    static void arm(Context c) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            if (pi(c, PendingIntent.FLAG_NO_CREATE) != null) return;
            am.setInexactRepeating(AlarmManager.RTC, System.currentTimeMillis() + 3L * 3600L * 1000L, AlarmManager.INTERVAL_DAY, pi(c, PendingIntent.FLAG_UPDATE_CURRENT));
        } catch (Exception e) { }
    }

    static void disarm(Context c) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            PendingIntent p = pi(c, PendingIntent.FLAG_NO_CREATE);
            if (p != null) { if (am != null) am.cancel(p); p.cancel(); }
        } catch (Exception e) { }
        UpdateJobService.cancel(c);
    }

    @Override
    public void onReceive(final Context ctx, Intent intent) {
        String a = intent == null ? null : intent.getAction();
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, 0);
        if (!sp.getBoolean("on", false)) { disarm(ctx); return; }
        if (!ACT.equals(a)) { arm(ctx); return; }      // al reiniciar o actualizar la app se vuelve a encender la alarma
        final PendingResult pr = goAsync();
        final Context app = ctx.getApplicationContext();
        new Thread(new Runnable() {
            @Override public void run() {
                try { check(app); UpdateJobService.cancel(app); }
                catch (java.io.IOException e) { UpdateJobService.schedule(app); }   // sin internet: se reintenta cuando vuelva la conexión
                catch (Throwable t) { } finally { pr.finish(); }
            }
        }).start();
    }

    static int cmp(String a, String b) {
        String[] x = a.split("\\."), y = b.split("\\.");
        for (int i = 0; i < 3; i++) {
            int p = 0, q = 0;
            try { p = i < x.length ? Integer.parseInt(x[i].replaceAll("[^0-9]", "")) : 0; } catch (Exception e) { }
            try { q = i < y.length ? Integer.parseInt(y[i].replaceAll("[^0-9]", "")) : 0; } catch (Exception e) { }
            if (p != q) return p > q ? 1 : -1;
        }
        return 0;
    }

    static void check(Context c) throws Exception {
        SharedPreferences sp = c.getSharedPreferences(PREFS, 0);
        String repo = sp.getString("repo", "");
        if (repo.length() == 0) return;
        HttpURLConnection h = (HttpURLConnection) new URL("https://api.github.com/repos/" + repo + "/releases/latest").openConnection();
        h.setConnectTimeout(10000);
        h.setReadTimeout(10000);
        h.setRequestProperty("Accept", "application/vnd.github+json");
        try {
            if (h.getResponseCode() != 200) return;
            InputStream in = h.getInputStream();
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            JSONObject j = new JSONObject(bo.toString("UTF-8"));
            String tag = j.optString("tag_name", "");
            Matcher m = Pattern.compile("(\\d+\\.\\d+\\.\\d+)(?:-build(\\d+))?").matcher(tag);
            if (!m.find()) return;
            String ver = m.group(1);
            long bld = m.group(2) == null ? 0 : Long.parseLong(m.group(2));
            boolean apk = false;
            JSONArray as = j.optJSONArray("assets");
            if (as != null) for (int i = 0; i < as.length(); i++) {
                if (as.getJSONObject(i).optString("name", "").toLowerCase().endsWith(".apk")) apk = true;
            }
            if (!apk) return;
            PackageInfo pk = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            long cur = Build.VERSION.SDK_INT >= 28 ? pk.getLongVersionCode() : pk.versionCode;
            boolean newer = bld > 0 ? bld > cur : cmp(ver, pk.versionName == null ? "0.0.0" : pk.versionName) > 0;
            if (!newer) return;
            if (tag.equals(sp.getString("seen", ""))) return;     // de esta versión ya se avisó
            if (notifyNew(c, ver, sp)) sp.edit().putString("seen", tag).apply();
        } finally { h.disconnect(); }
    }

    static boolean notifyNew(Context c, String ver, SharedPreferences sp) {
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) return false;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || !nm.areNotificationsEnabled()) return false;
        String title = sp.getString("title", "To be read");
        String text = sp.getString("text", "%s").replace("%s", ver);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel("updates", title, NotificationManager.IMPORTANCE_DEFAULT));
            b = new Notification.Builder(c, "updates");
        } else {
            b = new Notification.Builder(c);
        }
        Intent open = new Intent(c, MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        open.putExtra("tbr_open", "update");
        PendingIntent tap = PendingIntent.getActivity(c, 7411, open, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
        b.setSmallIcon(android.R.drawable.stat_sys_download_done)
         .setContentTitle(title)
         .setContentText(text)
         .setContentIntent(tap)
         .setAutoCancel(true);
        nm.notify(7412, b.build());
        return true;
    }
}
`.replace(/__APPID__/g, appId));
  fs.writeFileSync(path.join(javaDir, 'UpdateJobService.java'), String.raw`package __APPID__;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;

/** Reintento de la revisión de versión: solo corre cuando hay internet. Hay una única tarea pendiente a la vez (mismo número),
 *  así que si pasa un día entero sin conexión no se acumulan: la revisión del día siguiente se junta con la que ya estaba esperando. */
public class UpdateJobService extends JobService {
    static final int ID = 7415;

    static void schedule(Context c) {
        try {
            JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (js == null) return;
            for (JobInfo j : js.getAllPendingJobs()) if (j.getId() == ID) return;     // ya hay una esperando: se deja como está
            js.schedule(new JobInfo.Builder(ID, new ComponentName(c, UpdateJobService.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .build());
        } catch (Exception e) { }
    }

    static void cancel(Context c) {
        try {
            JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (js != null) js.cancel(ID);
            c.getSharedPreferences(UpdateReceiver.PREFS, 0).edit().putInt("jtries", 0).apply();
        } catch (Exception e) { }
    }

    @Override
    public boolean onStartJob(final JobParameters p) {
        final Context app = getApplicationContext();
        final SharedPreferences sp = app.getSharedPreferences(UpdateReceiver.PREFS, 0);
        if (!sp.getBoolean("on", false)) return false;
        new Thread(new Runnable() {
            @Override public void run() {
                boolean again = false;
                try {
                    UpdateReceiver.check(app);
                    sp.edit().putInt("jtries", 0).apply();
                } catch (java.io.IOException e) {
                    int n = sp.getInt("jtries", 0) + 1;
                    sp.edit().putInt("jtries", n).apply();
                    again = n < 4;            // con conexión pero fallando: unos pocos reintentos y se deja para la alarma de mañana
                } catch (Throwable t) { }
                jobFinished(p, again);
            }
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) { return true; }
}
`.replace(/__APPID__/g, appId));
  console.log('Android: aviso diario de versión nueva listo');

  fs.writeFileSync(path.join(javaDir, 'KeepAliveService.java'), String.raw`package __APPID__;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

/** Servicio en primer plano: mientras la app busca páginas o portadas, Android no la congela al pasar a segundo plano. */
public class KeepAliveService extends Service {
    static volatile boolean active = false;
    private PowerManager.WakeLock lock;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent in, int flags, int startId) {
        String title = in != null && in.getStringExtra("title") != null ? in.getStringExtra("title") : "To be read";
        String text = in != null && in.getStringExtra("text") != null ? in.getStringExtra("text") : "";
        boolean done = in != null && in.getBooleanExtra("done", false);
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            if (nm != null) nm.createNotificationChannel(new NotificationChannel("keepalive", title, NotificationManager.IMPORTANCE_LOW));
            b = new Notification.Builder(this, "keepalive");
        } else {
            b = new Notification.Builder(this);
        }
        Intent open = new Intent(this, MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent tap = PendingIntent.getActivity(this, 7413, open, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
        b.setSmallIcon(done ? android.R.drawable.stat_sys_download_done : android.R.drawable.stat_notify_sync)
         .setContentTitle(title).setContentText(text).setContentIntent(tap).setOnlyAlertOnce(true)
         .setOngoing(!done).setAutoCancel(done);
        if (done) {
            active = false;
            release();
            if (Build.VERSION.SDK_INT >= 24) stopForeground(Service.STOP_FOREGROUND_DETACH); else stopForeground(false);
            if (nm != null) nm.notify(7413, b.build());     // el aviso final se queda, ya sin ser fijo
            stopSelf();
            return START_NOT_STICKY;
        }
        active = true;
        try {
            if (lock == null) {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm != null) { lock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "tbr:search"); lock.acquire(30 * 60 * 1000L); }
            }
        } catch (Exception e) { }
        if (Build.VERSION.SDK_INT >= 29) startForeground(7413, b.build(), ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
        else startForeground(7413, b.build());
        return START_NOT_STICKY;
    }

    private void release() { try { if (lock != null && lock.isHeld()) lock.release(); } catch (Exception e) { } lock = null; }

    @Override public void onDestroy() { active = false; release(); super.onDestroy(); }
}
`.replace(/__APPID__/g, appId));
  console.log('Android: servicio de búsquedas en segundo plano listo');

  fs.writeFileSync(path.join(javaDir, 'MainActivity.java'), [
    'package ' + appId + ';',
    '',
    'import android.os.Bundle;',
    'import android.view.View;',
    'import com.getcapacitor.BridgeActivity;',
    '',
    'public class MainActivity extends BridgeActivity {',
    '    @Override',
    '    public void onCreate(Bundle savedInstanceState) {',
    '        registerPlugin(FileOpenerPlugin.class);',
    '        try { FileOpenerPlugin.applyNight(this); } catch (Exception e) { }',
    '        super.onCreate(savedInstanceState);',
    '        try { FileOpenerPlugin.paintWindow(this); getBridge().getWebView().setBackgroundColor(0x00000000); } catch (Exception e) { }',
    '        // sin el efecto de "estirar" al llegar al borde: estiraba toda la vista y movía la barra de abajo',
    '        try { getBridge().getWebView().setOverScrollMode(View.OVER_SCROLL_NEVER); } catch (Exception e) { }',
    '    }',
    '    // mientras una búsqueda larga sigue en segundo plano, la página no se pausa (si no, sus temporizadores se detienen)',
    '    private void keepRunning() {',
    '        if (!KeepAliveService.active) return;',
    '        try { getBridge().getWebView().onResume(); getBridge().getWebView().resumeTimers(); } catch (Exception e) { }',
    '    }',
    '    @Override public void onPause() { super.onPause(); keepRunning(); }',
    '    @Override public void onStop() { super.onStop(); keepRunning(); }',
    '}',
    ''
  ].join('\n'));
  console.log('Android: enlaces a archivos de libros listos; ventana del lector -> ' + readerUrl);
})();

/* ---------- 3. Icono ---------- */
// Si el generador dejó sin crear algún recurso @mipmap/... del icono adaptable
// (p. ej. el fondo), usamos un color sólido para que la compilación no falle.
(function fixIcons() {
  const res = path.join(root, 'android/app/src/main/res');
  if (!fs.existsSync(res)) return;
  const dirs = fs.readdirSync(res).filter(d => d.startsWith('mipmap-'));
  const exists = name => dirs.some(d => fs.readdirSync(path.join(res, d)).some(f => f.replace(/\.[^.]+$/, '') === name));
  let usedColor = false;
  for (const d of dirs.filter(d => d.startsWith('mipmap-anydpi'))) {
    for (const f of fs.readdirSync(path.join(res, d)).filter(f => f.endsWith('.xml'))) {
      const fp = path.join(res, d, f);
      const x = fs.readFileSync(fp, 'utf8');
      const x2 = x.replace(/@mipmap\/([A-Za-z0-9_]+)/g, (all, name) => {
        if (exists(name)) return all;
        if (name === 'ic_launcher_background') { usedColor = true; return '@color/ic_launcher_background'; }
        console.warn('Aviso: falta el recurso @mipmap/' + name);
        return all;
      });
      if (x2 !== x) fs.writeFileSync(fp, x2);
    }
  }
  if (usedColor) {
    const vdir = path.join(res, 'values');
    fs.mkdirSync(vdir, { recursive: true });
    const vf = path.join(vdir, 'ic_launcher_background.xml');
    const has = fs.existsSync(vf) && /name="ic_launcher_background"/.test(fs.readFileSync(vf, 'utf8'));
    if (!has) fs.writeFileSync(vf, '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#ECE3EF</color>\n</resources>\n');
    console.log('Icono: fondo de color sólido (no se generó ic_launcher_background)');
  }
})();

console.log('Android listo: versión ' + versionName + ' (build ' + versionCode + '), firmado con keystore-release.jks');
