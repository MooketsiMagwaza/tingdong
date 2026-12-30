plugins {
    alias(libs.plugins.android)
    alias(libs.plugins.compose)
}
android {
    namespace = "dev.tingdong"
    compileSdk = 37
    compileSdkMinor = 2
    buildToolsVersion = "37.0.0"
    defaultConfig {
        applicationId = "dev.tingdong"
        minSdk = 31
        targetSdk = 36
        // 0.1.0-alpha.1 is 10001 and 0.1.0 is 10099, so a newer version always counts higher. See docs/VERSIONS.md.
        versionCode = 10001
        versionName = "0.1.0-alpha.1"
        // Phones are 64-bit ARM. -Puniversal adds the emulator's chip.
        ndk { abiFilters += if (providers.gradleProperty("universal").isPresent) listOf("arm64-v8a", "x86_64") else listOf("arm64-v8a") }
    }
    // The release key stays outside the repository. Without it a build still works, signed with the debug key.
    val key = providers.environmentVariable("TINGDONG_KEYSTORE").orNull
    if (key != null) signingConfigs.create("release") {
        storeFile = file(key)
        storePassword = providers.environmentVariable("TINGDONG_KEYSTORE_PASSWORD").get()
        keyAlias = "tingdong"
        keyPassword = storePassword
    }
    buildTypes { release {
        signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
        isMinifyEnabled = true; isShrinkResources = true
        proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "keep.pro")
    } }
    testOptions.unitTests.isIncludeAndroidResources = true
    testOptions.unitTests.all {
        it.maxHeapSize = "900m"
        it.setForkEvery(1)
        it.systemProperty("maven.repo.local", gradle.gradleUserHomeDir.resolve("robolectric").absolutePath)
        it.systemProperty("java.io.tmpdir", layout.buildDirectory.dir("tmp/test").get().asFile.apply { mkdirs() }.absolutePath)
    }
    androidResources { noCompress += listOf("tsv") }
    buildFeatures { compose = true; buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
dependencies {
    implementation(files("libs/sherpa-onnx.aar"))
    implementation(platform(libs.bom))
    implementation(libs.ui)
    implementation(libs.foundation)
    implementation(libs.activity)
    implementation(libs.translate)
    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
}
