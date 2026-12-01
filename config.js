// 사일랑郞 앱 설정
// Supabase 화면 > Project Settings > API Keys 에서 아래 두 값을 복사해 넣습니다.
// - SUPABASE_URL: "Project URL" (https://xxxx.supabase.co)
// - SUPABASE_KEY: "Publishable key" (sb_publishable_ 로 시작). 공개해도 되는 키입니다.
//   "Secret key"(sb_secret_)는 절대 여기에 넣지 마세요.
// 두 값이 비어 있으면 서버 없이 눌러보는 "시험판"으로 열립니다.
window.SILO_CONFIG = {
  SUPABASE_URL: "https://tfddhwcutvjtkefzfivo.supabase.co",
  SUPABASE_KEY: "sb_publishable_tJ1p_lWAPEGpFjmCRWtDDA_sRGJA19s",
  // 로그인 방식: "simple" = 시작하기 + 이름 고르기 + 관리자 승인, "kakao" = 카카오 로그인
  LOGIN: "simple"
};
