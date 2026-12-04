# 할 일 (Todo) 안드로이드 앱

Kotlin + Jetpack Compose(Material 3)로 만든 간단한 할 일 관리 앱입니다.

## 기능
- 할 일 추가 (입력 후 키보드 완료 버튼 또는 + 버튼)
- 체크박스로 완료/미완료 전환
- 항목을 탭해서 내용 수정
- 삭제 + 스낵바에서 "되돌리기"
- 전체 / 진행 중 / 완료 필터, 진행률 표시
- 완료 항목 한 번에 지우기
- 기기에 자동 저장(앱을 껐다 켜도 유지)
- 다크 모드, Android 12+ 다이내믹 컬러 지원

## 빌드 방법

### Android Studio
`android-todo` 폴더를 Android Studio로 열고 ▶ Run 을 누르면 됩니다.

### 명령줄
```bash
cd android-todo
./gradlew assembleDebug
# 결과: app/build/outputs/apk/debug/app-debug.apk
```
Android SDK(`ANDROID_HOME` 또는 `local.properties`의 `sdk.dir`)가 필요합니다.

### GitHub Actions
`android-todo/` 아래가 바뀌어 푸시되면 `.github/workflows/android.yml` 이 APK를 빌드해서
Actions 실행 결과의 **Artifacts → todo-app-debug-apk** 로 올립니다.

## 요구 사항
- minSdk 26 (Android 8.0) / targetSdk 35
- JDK 17 이상
