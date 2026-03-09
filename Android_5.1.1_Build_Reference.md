# Android 5.1.1 (API 21) Capacitor & React Arayüzü Geliştirme Referansı

Bu belge, eski nesil Android 5.1.1 (Samsung Galaxy Tab A SM-T280 vb.) cihazlara yönelik WebView/Capacitor/React tabanlı projeler geliştirmek için kullanılan **kanıtlanmış ve çalışan** sürüm uyumluluklarını, SDK ayarlarını ve Gradle versiyonlarını içerir. Sonraki projelerinizde kaynak referansı olarak kullanılmak üzere hazırlanmıştır.

---

## 🏗️ 1. Ortam ve Çekirdek Araçlar (Core Tools)

Uygulamanın sorunsuz bir şekilde derlenmesi (build) için bilgisayarınızda kurulu olması ve kullanılması gereken temel ortam ayarları:

- **Java Development Kit (JDK):** `Amazon Corretto 11.0.30` (Gradle 8.x desteği ve Cordova/Capacitor eski sürümleri ile stabilite için JDK 11 kullanılması çok önemlidir).
- **Node.js:** `v20.12.2` veya benzeri v20 LTS sürümleri.
- **npm:** `v10.5.x`

## 📦 2. Proje Bağımlılıkları (Dependencies - package.json)

Modern frontend araçlarıyla eski WebView'ı uyumlu çalıştırabilmek için kullanılan araçlar ve net sürümleri:

- **React & React DOM:** `^19.2.0`
- **Vite:** `^7.3.1` (Build aracı)
- **Vite Legacy Plugin:** `@vitejs/plugin-legacy: ^7.2.1`
  - _Önemli Not:_ Android 5.1.1'deki Chromium 39 tabanlı eski WebView sürümünde modern ES6/ESNext JS kodlarının çalışabilmesi için Babel aracılığıyla polyfill ekleyen bu eklentinin muhakkak `vite.config.js` içinde `targets: ['chrome 39']` ayarı ile tanımlanması gereklidir.
- **Capacitor Core & CLI (ve Android platformu):** `^3.9.0` (Capacitor v3, API 21 destekleyen son stabil serilerdendir).
- **Recharts (Grafikler İçin):** `^3.8.0`

## ⚙️ 3. Android SDK ve Gradle Ayarları

Android Studio ortamı ve projenin `android` klasörü içindeki yapılandırmalar:

### `variables.gradle` Dosyası

Bu dosya Capacitor projenizin hedef Android mimarisini belirler:

- **`minSdkVersion`:** `21` (Android 5.1.1 anlamına gelir).
- **`compileSdkVersion`:** `30` (API 30 SDK Yüklü olması gerekmektedir).
- **`targetSdkVersion`:** `30`
- **`cordovaAndroidVersion`:** `10.1.1` (JCenter kapandığı için ^7.0.0 sürümleri inmemektedir. Zorunlu olarak 10.1.1 kullanılmalıdır).

### Ana `build.gradle` (Root)

`repository` bloklarına mutlaka Maven Central deposu eklenmelidir aksi takdirde Cordova modülleri inmez:

```gradle
allprojects {
    repositories {
        google()
        mavenCentral() // <= Cordova 10.1.1'i indirmek için EKLENMELİDİR
    }
}
```

## 🛡️ 4. AndroidManifest.xml Konfigürasyonları

API 21 için gerekli Bypass (Geçici) çözümleri ve İzinler:

- **Manifest Kök Etiketi:** `xmlns:tools="http://schemas.android.com/tools"` eklenmelidir.
- **`<uses-sdk>` Override (Kritik):** Cordova Android 10.1.1 varsayılan olarak API 22 ister ancak bizim cihazımız API 21. Bunu ezmek için:
  ```xml
  <uses-sdk tools:overrideLibrary="org.apache.cordova" />
  ```
- **Local IP / HTTP Bağlantı İzni:** ESP32 gibi yerel HTTP sunucularına istek atabilmek için `<application>` etiketine şu eklenmelidir:
  ```xml
  android:usesCleartextTraffic="true"
  ```
- **Gerekli İzinler (Permissions):**
  ```xml
  <uses-permission android:name="android.permission.INTERNET" />
  <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
  ```

## 🖥 5. Native Java (MainActivity.java) - Tam Ekran Modu

Tabletin alt navigasyon çubuğu ve üst durum çubuğunu tamamen gizleyerek Kiosk (Immersive Fullscreen) modu elde etmek için `android/app/src/main/java/{paket_adiniz}/MainActivity.java` dosyasına eklenmesi gereken kod:

```java
package com.gravity.smartirrigation;

import android.os.Bundle;
import android.view.View;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemUI();
        }
    }

    private void hideSystemUI() {
        View decorView = getWindow().getDecorView();
        decorView.setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN);
    }
}
```

## 🐛 6. Yaygın WebView / CSS Hataları ve Çözümleri

- **`AbortController is not defined` Hatası:**
  Eski Android WebView sürümlerinde donanımsal `AbortController` desteği yoktur. Vite Legacy plugini de fetch iptal mekanizmalarını bazen tam çeviremeyebilir. Çözüm olarak timeout için `AbortController` kullanmak yerine eski tip `Promise.race([fetchPromise, timeoutPromise])` kullanılmalıdır.
- **Recharts (Grafik) Yükseklik Küçülme Hatası:**
  `ResponsiveContainer` eski Flexbox motorlarında parent (kapsayıcı) div'in yüksekliğini okuyamayıp 0 px (veya eksi değer) olarak algılayabilir.
  Çözüm: Kapsayıcı `.chart-wrapper` div'ine kesinlikle `min-height: 200px;` gibi net bir piksel sınırı veya height değeri verilmelidir.
