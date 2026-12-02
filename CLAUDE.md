# CLAUDE.md

## 스택
- Next.js App Router, Neon PostgreSQL(@neondatabase/serverless), Gemini Vision API

## 대상 환경
- 최신 안드로이드 Chrome 전용 (구형 iPad/iOS 호환 불필요)
- browserslist: "last 2 Chrome versions", "Android >= 12"

## 코드 규칙
- 최신 JS(ES6+) 사용: const/let, 화살표 함수, async/await, 옵셔널 체이닝(?.), 널 병합(??), Array.at() 허용
- var / function 선언 강제하지 않음

## CSS/UI
- Flexbox/Grid gap 사용 가능
- input/select 폰트 16px 이상 (모바일 확대 방지)
- 터치/마우스 동시 지원
- PWA 메타태그 적용

## 통신/알림
- 2.5초 fetch 폴링
- 주방 화면 [소리 알림 켜기] 첫 터치로 AudioContext 및 speechSynthesis 잠금 해제

## 인증
- middleware.js에서 pos_auth 쿠키 검사 (/hall, /kitchen, /ledger, /cost, /api/* — /api/login 제외)
- 환경변수: APP_PIN, AUTH_SECRET
