// Android-оболочка «Super PDF Scanner Panacea»: Trusted Web Activity (сайт открывается через Chrome
// без адресной строки). Камера, сохранение PDF, «Поделиться» и «Обновить программу» работают как на сайте.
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
    }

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
        }
        // "qa" = та же сборка, что для Google Play, но подписана тестовым ключом: APK для телефона
        create("qa") {
            initWith(getByName("release"))
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.5.0")
}
