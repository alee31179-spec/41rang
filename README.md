# 사일랑郞 (세광고 41회 모임 앱)

휴대폰 홈 화면에 추가해서 쓰는 웹앱입니다. 시작하기(또는 카카오 로그인, config.js의 LOGIN) → 본인 이름 선택 → 관리자·총무 승인 순서로 들어옵니다.

- `index.html`, `app.js` : 화면
- `store.js` : 데이터 저장 (Supabase 서버, 설정 전에는 기기 저장 시험판)
- `config.js` : 서버 주소와 공개 키 (Publishable key만, Secret key는 절대 넣지 않음)
- `supabase/schema.sql` : 서버 표와 권한 규칙, 회원 17명 처음 데이터
- `.github/workflows/keepalive.yml` : 무료 서버가 잠들지 않게 매일 깨우기

권한: 관리자(고우석)와 총무(오호영)는 같은 관리 권한. 단 관리자 계정은 관리자만 수정 가능. 외부인과 탈퇴 회원은 아무 정보도 볼 수 없음(서버 규칙으로 막음).
