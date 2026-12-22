// Android-приложение «Super PDF Scanner Panacea»: собственное окно WebView (без Chrome).
// Камеру разрешает сам Android, поэтому живая камера и автоснимок работают без настроек Chrome.
plugins {
    id("com.android.application")
}

fun env(k: String): String = System.getenv(k) ?: ""

android {
    namespace = "com.panaceauniversal.pdfscanner"
    // Google Play: новые приложения и обновления должны быть на Android 16 (API 36)
    compileSdk = 36

    defaultConfig {
        applicationId = "com.panaceauniversal.pdfscanner"
        minSdk = 23
        targetSdk = 36
        // каждая сборка на GitHub получает больший versionCode, чтобы Google Play принял новый .aab
        val run = System.getenv("GITHUB_RUN_NUMBER")?.toIntOrNull()
        versionCode = if (run != null) run + 1 else 1
        versionName = if (run != null) "1.$run" else "1.0"
        // самообновление с GitHub — только в APK с GitHub; в сборке для Google Play его нет
        buildConfigField("boolean", "SELF_UPDATE", "true")
    }
    buildFeatures { buildConfig = true }

    signingConfigs {
        // постоянный тестовый ключ: каждый тестовый APK ставится поверх предыдущего
        getByName("debug") {
            storeFile = file("pdfscanner-test.keystore")
            storePassword = "pdfscannertest"
            keyAlias = "pdfscannertest"
            keyPassword = "pdfscannertest"
        }
        // ключ для Google Play: только из секретов GitHub, в репозитории его нет
        create("release") {
            if (env("KEYSTORE_PATH").isNotEmpty()) {
                storeFile = file(env("KEYSTORE_PATH"))
                storePassword = env("KEYSTORE_PASSWORD")
                keyAlias = env("KEY_ALIAS")
                keyPassword = env("KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("release")
            buildConfigField("boolean", "SELF_UPDATE", "false")
        }
        // "qa" = та же сборка, что для Google Play, но подписана тестовым ключом: APK для телефона
        create("qa") {
            initWith(getByName("release"))
            signingConfig = signingConfigs.getByName("debug")
            buildConfigField("boolean", "SELF_UPDATE", "true")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("androidx.core:core:1.13.1")
    implementation("androidx.webkit:webkit:1.12.1")
    // перевод на устройстве (Google ML Kit): 59 языков, автоопределение языка
    implementation("com.google.mlkit:translate:17.0.3")
    implementation("com.google.mlkit:language-id:17.0.6")
    // ML Kit тянет старые kotlin-stdlib-jdk7/jdk8 — выравниваем версии, иначе «Duplicate class»
    implementation(platform("org.jetbrains.kotlin:kotlin-bom:1.8.22"))
}
