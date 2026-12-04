# 📈 주식 배틀 (모의투자 대결)

실제 주식 시세로 가상 투자하고, 같은 방 친구들과 **수익률로 순위**를 겨루는 게임입니다.

- 주소: `https://<github-id>.github.io/vibePortal/stock/`
- 국내(코스피/코스닥) + 해외(미국 등) 종목 모두 거래 가능, 해외 종목은 실시간 환율로 원화 환산
- 방 만들기 → 초대 코드/링크 공유 → 닉네임 + PIN 4자리로 참가
- 시작 자금(1천만/1억/10억), 게임 기간(1주~3개월/무제한) 설정, 종료 후 우승자 표시
- 주문은 **서버(Edge Function)가 조회한 실제 현재가**로만 체결되므로 가격 조작 불가

## 구조

| 위치 | 역할 |
| --- | --- |
| `stock/index.html`, `src/stock/*` | 프론트엔드 (React, Vite 멀티 페이지) |
| `supabase/functions/stock-game` | Edge Function: Yahoo Finance 시세 프록시 + 방 생성/참가/매매 |
| `supabase/migrations/*_stock_game.sql` | 테이블 + RLS + 매매 체결 함수 `sg_execute_trade` |

브라우저는 테이블을 **읽기만** 하고, 쓰기는 모두 Edge Function(service role)에서만 일어납니다.

## 최초 1회 설정 (Supabase)

1. **DB 스키마**: Supabase 대시보드 → SQL Editor 에
   `supabase/migrations/20261204000000_stock_game.sql` 내용을 붙여넣고 실행
   (또는 `supabase link --project-ref <ref>` 후 `supabase db push`)

2. **Edge Function 배포** (Supabase CLI 필요)
   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase functions deploy stock-game --no-verify-jwt
   ```
   `--no-verify-jwt` 는 필수입니다. (`sb_publishable_...` 키는 JWT 가 아니라서 검증을 켜면 401)

3. `main` 에 머지하면 기존 GitHub Actions 가 `/vibePortal/stock/` 까지 함께 배포합니다.

## 로컬 실행

```bash
npm install
npm run dev   # http://localhost:5173/vibePortal/stock/
```

## 참고

- 시세 출처: Yahoo Finance 비공식 API. 거래소에 따라 지연 시세일 수 있고, 장 마감 중에는 마지막 종가로 체결됩니다.
- 수수료/세금은 반영하지 않습니다. 정수 주 단위로만 거래합니다.

## 📱 안드로이드 앱 (APK)

Capacitor 로 같은 화면을 앱으로 감쌌습니다. (웹과 같은 Supabase 백엔드를 사용하므로 위 설정이 먼저 되어 있어야 동작)

```bash
# 필요: Node 22+, JDK 21, Android SDK (ANDROID_HOME 설정 또는 android/local.properties 에 sdk.dir)
npm install
npm run android:apk
# 결과: android/app/build/outputs/apk/debug/app-debug.apk
```

- 앱 빌드는 `.env` 의 `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` 를 사용합니다.
- 디버그 서명 APK 이므로 다른 PC에서 빌드한 APK로 업데이트하면 "패키지 충돌"이 날 수 있습니다 → 기존 앱 삭제 후 설치.
- 아이콘/스플래시 원본: `resources/` (`npx @capacitor/assets generate --android` 로 재생성)
