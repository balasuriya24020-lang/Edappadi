# EDAPPADI EXPRESS — Android APK Build Guide (Capacitor)

This archive contains the complete **EDAPPADI EXPRESS** web + Express/SQLite source code AND the pre-generated native **Capacitor Android project** (`android/`) pre-configured with:
- Package ID: `com.edappadiexpress.app`
- App Name: `EDAPPADI EXPRESS`
- Official EDAPPADI EXPRESS launcher icons (`mipmap-mdpi` through `mipmap-xxxhdpi` + adaptive foreground) and green (`#15803D`) background
- Official splash screen artwork

---

## Option 1: Build APK on Your Computer (Android Studio or Command Line)

### Prerequisites
- **Node.js 20+**
- **Java JDK 21**
- **Android Studio** (or Android SDK Command-Line Tools with `ANDROID_HOME` configured)

### Steps
1. Extract `edappadi-express-android-capacitor.zip` and open a terminal inside the extracted folder.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Build the web bundle (set `VITE_API_BASE_URL` to your deployed EDAPPADI EXPRESS backend URL so the phone APK connects to your live database):
   ```bash
   VITE_API_BASE_URL="https://YOUR-DEPLOYED-EDAPPADI-EXPRESS-URL" npm run build
   npx cap sync android
   ```
4. Build the installable Android APK:
   - **Via Command Line (Debug APK — ready to install on any Android phone):**
     ```bash
     cd android
     ./gradlew assembleDebug
     ```
     On Windows PowerShell:
     ```powershell
     cd android
     .\gradlew.bat assembleDebug
     ```
     Your compiled APK will be created at:
     `android/app/build/outputs/apk/debug/app-debug.apk`

   - **Via Android Studio (Signed Play Store Release APK / AAB):**
     ```bash
     npx cap open android
     ```
     In Android Studio: **Build → Generate Signed Bundle / APK → APK** (or **Build → Build Bundle(s) / APK(s) → Build APK(s)** for quick testing).

---

## Option 2: Free Cloud APK Build (No Android Studio Needed — GitHub Actions)

This ZIP already includes `.github/workflows/build-android-apk.yml`.
1. Create a free GitHub repository and upload/push the extracted project files.
2. In your GitHub repo, go to **Actions → Build EDAPPADI EXPRESS Android APK → Run workflow**.
3. Optionally enter your deployed `api_base_url` (your live EDAPPADI EXPRESS server URL).
4. Wait ~3 minutes, then download the compiled **`EDAPPADI-EXPRESS-debug-apk`** artifact from the workflow run!
