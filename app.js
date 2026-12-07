// 사일랑郞 앱 화면
import { createStore } from "./store.js";

// ───────── 공통 도구 ─────────
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const won = n => Number(n || 0).toLocaleString("ko-KR") + "원";
const DOW = ["일", "월", "화", "수", "목", "금", "토"];
const parseDay = d => { const [y, m, dd] = String(d).split("-").map(Number); return new Date(y, m - 1, dd); };
const ymd = dt => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
const fmtDay = d => { if (!d) return ""; const t = parseDay(d); return `${t.getMonth() + 1}월 ${t.getDate()}일(${DOW[t.getDay()]})`; };
const fmtDayY = d => { if (!d) return ""; const t = parseDay(d); return `${t.getFullYear()}년 ${fmtDay(d)}`; };
const ago = iso => {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return "방금"; if (s < 3600) return `${Math.floor(s / 60)}분 전`; if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  const t = new Date(iso); return `${t.getMonth() + 1}월 ${t.getDate()}일`;
};
const today = () => ymd(new Date());
const ymOf = dt => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
const ymAdd = (ym, k) => { const [y, m] = ym.split("-").map(Number); return ymOf(new Date(y, m - 1 + k, 1)); };
const ymLabel = ym => { const [y, m] = ym.split("-").map(Number); return `${y}년 ${m}월`; };
const fmtPhone = v => { v = String(v || "").replace(/[^0-9]/g, ""); return v.length === 11 ? `${v.slice(0, 3)}-${v.slice(3, 7)}-${v.slice(7)}` : v.length === 10 ? `${v.slice(0, 3)}-${v.slice(3, 6)}-${v.slice(6)}` : v; };
const fridaysOf = (y, m) => { const out = []; const d = new Date(y, m - 1, 1); while (d.getMonth() === m - 1) { if (d.getDay() === 5) out.push(ymd(d)); d.setDate(d.getDate() + 1); } return out; };
const isKakaoInApp = /KAKAOTALK/i.test(navigator.userAgent);
const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
const isStandalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

const STAMP = `<svg viewBox="0 0 120 120" role="img" aria-label="사일랑郞"><rect width="120" height="120" fill="#f6f1e6"/><rect x="14" y="14" width="92" height="92" rx="9" fill="#b23b30"/><rect x="21" y="21" width="78" height="78" rx="5" fill="none" stroke="#f6f1e6" stroke-width="2.5"/><text x="60" y="57" text-anchor="middle" font-family="Noto Serif KR,serif" font-weight="900" font-size="29" fill="#f6f1e6">사일</text><text x="60" y="89" text-anchor="middle" font-family="Noto Serif KR,serif" font-weight="900" font-size="29" fill="#f6f1e6">랑郞</text></svg>`;
const icons = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  roster: '<circle cx="9" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 5.5a3 3 0 010 5.6M18 14.8c1.8.7 3 2.6 3 5.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  meet: '<rect x="3.5" y="5" width="17" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  dues: '<rect x="3" y="6" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 10.5h18" stroke="currentColor" stroke-width="1.8"/><circle cx="16.5" cy="15" r="1.3" fill="currentColor"/>',
  photo: '<rect x="3" y="5" width="18" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="10.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4 18l5-4.5 3.5 3 3-2.5L20 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  news: '<path d="M5 4h11l3 3v13H5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 10h8M8 13.5h8M8 17h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
};
const tabsDef = [["home", "홈"], ["roster", "명부"], ["meet", "모임"], ["dues", "회비"], ["photo", "사진"], ["news", "소식"]];
const KAKAO_LOGO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#191600" d="M12 3C6.5 3 2 6.5 2 10.8c0 2.8 1.9 5.2 4.7 6.6l-1 3.6c-.1.3.3.6.6.4l4.2-2.8c.5.1 1 .1 1.5.1 5.5 0 10-3.5 10-7.9S17.5 3 12 3z"/></svg>';

function toast(msg, ms = 2200) { document.querySelectorAll(".toast").forEach(t => t.remove()); const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
function sheet(html) {
  const o = $("#overlay"); o.innerHTML = `<div class="sheet-bg" id="sbg"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`;
  $("#sbg").addEventListener("click", e => { if (e.target.id === "sbg" || e.target.closest("[data-close]")) closeSheet(); });
}
function closeSheet() { $("#overlay").innerHTML = ""; }
function busy(on) { let b = $("#busy"); if (on && !b) { b = document.createElement("div"); b.id = "busy"; b.className = "busy"; b.innerHTML = "<i></i>"; document.body.appendChild(b); } else if (!on && b) b.remove(); }
async function copyText(text, okMsg) {
  try { await navigator.clipboard.writeText(text); toast(okMsg); }
  catch (_) { toast(text + "  (길게 눌러 복사하세요)", 4000); }
}

// ───────── 상태 ─────────
let store, S = null, tab = "home", q = "", duesYm = null, duesYear = null, installEvt = null;
const me = () => S.members.find(m => m.id === S.me);
const staff = () => ["admin", "treasurer"].includes(me()?.role);
const isAdmin = () => me()?.role === "admin";
const active = () => S.members.filter(m => m.status === "active");
const nameOf = id => S.members.find(m => m.id === id)?.name || "(알 수 없음)";
const curYm = () => ymOf(new Date());
const started = () => curYm() >= S.settings.start_ym;
const lastClosedYm = () => started() ? curYm() : null;
function unpaidStreak(id) {
  if (!started()) return 0; const r = S.dues[id] || {}; let c = 0;
  for (let ym = curYm(); ym >= S.settings.start_ym; ym = ymAdd(ym, -1)) { if (r[ym] === false) c++; else break; }
  return c;
}
const roleLabel = m => m.role === "admin" ? "앱 관리자" : m.role === "treasurer" ? "총무" : "회원";
const rolePills = m => (m.role === "treasurer" ? ' <span class="pill p-brass">총무</span>' : "") + (m.role === "admin" ? ' <span class="pill p-acc">관리자</span>' : "");
const canTouch = m => staff() && m.id !== S.me && (m.role !== "admin" || isAdmin());

async function reload() { S = await store.load(); if (!duesYm) duesYm = started() ? curYm() : S.settings.start_ym; if (!duesYear) duesYear = duesYm.slice(0, 4); }
async function act(fn, okMsg) {
  busy(true);
  try { const r = await fn(); await reload(); render(); if (okMsg) toast(typeof okMsg === "function" ? okMsg(r) : okMsg); return r; }
  catch (e) { console.error(e); toast("실패했습니다: " + (e.message || e), 3500); }
  finally { busy(false); }
}

// ───────── 들어가기 전 화면 (로그인·승인) ─────────
function gate(inner) { $("#root").innerHTML = `<div class="gate">${store && store.mode === "demo" ? '<div class="banner" style="padding:0">시험판 체험 중입니다 <button id="endJoinDemo">체험 그만하기</button></div>' : ""}<div class="stamp">${STAMP}</div><h1>사일랑郞</h1><div class="muted" style="margin-top:-12px">세광고 41회 모임</div>${inner}</div>`; }
function inAppHint() {
  if (!isKakaoInApp) return "";
  return `<section class="card"><b>카카오톡 안에서 열렸습니다</b><div class="muted">앱처럼 "홈 화면에 추가"하려면 ${isIOS ? "사파리" : "크롬"}로 열어주세요.</div><button class="btn" id="openExternal">${isIOS ? "사파리" : "다른 브라우저"}로 열기</button></section>`;
}
const simpleLogin = () => store.login !== "kakao";
function showSignedOut() {
  gate(`${simpleLogin() ? '<button class="btn primary" style="width:100%;padding:14px 0;font-size:16px" id="kakaoLogin">시작하기</button>' : `<button class="kakao" id="kakaoLogin">${KAKAO_LOGO}카카오로 시작하기</button>`}
  <div class="muted">처음 한 번만 하면 됩니다. 본인 이름을 고르면 관리자나 총무가 확인하고 들어올 수 있게 해 드립니다.</div>${moveLink()}
  ${simpleLogin() && !isStandalone && store.mode !== "demo" ? `<section class="card"><b>먼저 홈 화면에 추가하세요</b><div class="muted">${isKakaoInApp ? `아래 버튼으로 ${isIOS ? "사파리" : "브라우저"}에서 연 다음, ` : ""}${isIOS ? "아래쪽 공유 버튼 → \"홈 화면에 추가\"" : "브라우저 메뉴(⋮) → \"홈 화면에 추가\""}를 누르고, 바탕화면에 생긴 도장 아이콘으로 열어서 "시작하기"를 누르세요. 여기서 시작하면 아이콘으로 열 때 승인을 한 번 더 받아야 합니다.</div>${isKakaoInApp ? `<button class="btn" id="openExternal">${isIOS ? "사파리" : "다른 브라우저"}로 열기</button>` : ""}</section>` : inAppHint()}`);
}
async function showPick(kakaoName) {
  const list = await store.unclaimed();
  gate(`<section class="card"><b>본인 이름을 골라주세요</b><div class="muted">${kakaoName ? esc(kakaoName) + "님, " : ""}고른 뒤 관리자·총무가 확인하면 들어올 수 있습니다.</div>
    ${simpleLogin() ? '<label class="field">확인용 메모 (휴대폰 번호 뒷자리 4개)<input id="memo" inputmode="numeric" maxlength="20" placeholder="예: 5678"></label>' : ""}
    <div class="list">${list.map(m => `<button class="item" data-claim="${m.id}" data-name="${esc(m.name)}"><span class="avatar">${esc(m.name[0])}</span><b class="grow">${esc(m.name)}</b></button>`).join("") || '<div class="muted">고를 수 있는 이름이 없습니다. 관리자에게 이름 추가를 부탁하세요.</div>'}</div></section>
    <div class="muted">내 이름이 목록에 없다면 이미 다른 곳에서 가입한 것입니다. 아래를 눌러 옮겨 오세요.</div>${moveLink()}
    ${simpleLogin() ? "" : '<button class="link" id="signOut">다른 카카오 계정으로 로그인</button>'}`);
  document.querySelectorAll("[data-claim]").forEach(b => b.onclick = () => {
    const memo = simpleLogin() ? ($("#memo")?.value.trim() || "") : kakaoName;
    if (simpleLogin() && !memo) { toast("확인용 메모(휴대폰 뒷자리)를 먼저 적어주세요"); $("#memo")?.focus(); return; }
    sheet(`<b style="font-size:17px">${esc(b.dataset.name)}님이 맞나요?</b><div class="muted">관리자·총무에게 확인 요청이 갑니다. 승인되면 바로 쓸 수 있습니다.</div>
    <div class="row"><button class="btn grow" data-close>아니요</button><button class="btn primary grow" id="doClaim">맞습니다</button></div>`);
    $("#doClaim").onclick = async () => {
      busy(true);
      try { await store.requestJoin(b.dataset.claim, memo); closeSheet(); await boot(); }
      catch (e) { toast("실패했습니다: " + e.message, 3500); } finally { busy(false); }
    };
  });
}
function showPending(name) {
  gate(`<section class="card"><b>${esc(name)}님, 승인을 기다리고 있습니다</b><div class="muted">관리자(고우석)나 총무(오호영)가 확인하면 들어올 수 있습니다. 확인되면 이 화면을 다시 열어주세요.</div>
  <button class="btn primary" id="recheck">다시 확인</button></section>
  <button class="link" id="cancelJoin">이름을 잘못 골랐어요</button>
  ${store.mode === "demo" ? `<section class="card" style="border-color:var(--brass)"><b>시험판 체험 안내</b><div class="muted">실제 앱에서는 여기서 기다리면 관리자 휴대폰의 명부 화면에 승인 요청이 뜹니다. 아래 버튼을 누르면 관리자(고우석) 화면으로 바뀌니, 명부 맨 위 "가입 승인 대기"에서 승인을 눌러보세요.</div><button class="btn primary" id="demoToAdmin">관리자 화면에서 승인해 보기</button></section>` : ""}`);
}
function showMoved(tok, toBrowser) {
  gate(`<section class="card"><b>${toBrowser ? "브라우저로 옮겼습니다" : "옮기기 코드를 복사했습니다"}</b><div class="muted">${toBrowser
    ? "새로 열린 브라우저에서 앱이 바로 이어집니다. 거기서 \"홈 화면에 추가\"를 하세요. 이 카카오톡 창은 닫아도 됩니다."
    : "이제 휴대폰 바탕화면의 도장 아이콘으로 앱을 열고, 아래쪽 \"이미 승인받았어요\"를 눌러 붙여 넣으세요."}</div>
  <div class="muted">잘 안 되면 아래 코드를 복사해서 새 창의 "이미 승인받았어요"에 붙여 넣으세요.</div>
  <div class="card" style="word-break:break-all;font-family:monospace">${esc(tok)}</div>
  <button class="btn primary" data-copy="${esc(tok)}" data-copymsg="옮기기 코드를 복사했습니다">코드 복사</button></section>`);
}
function moveSheet() {
  sheet(`<b style="font-size:17px">이미 승인받았어요</b><div class="muted">처음 가입한 곳(카카오톡이나 인터넷 창)에서 앱을 열고 홈 화면의 "옮기기 코드 복사"를 누른 뒤, 여기에 붙여 넣으세요.</div>
  <label class="field">옮기기 코드<input id="mvcode" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
  <div class="row"><button class="btn grow" data-close>취소</button><button class="btn primary grow" id="doMove">옮기기</button></div>`);
  $("#doMove").onclick = async () => {
    busy(true);
    try { await store.useMoveCode($("#mvcode").value); closeSheet(); toast("옮겼습니다"); await boot(); }
    catch (e) { toast("옮기지 못했습니다. 코드를 새로 복사해 주세요 (" + e.message + ")", 4000); } finally { busy(false); }
  };
}
const moveLink = () => store.mode === "live" ? '<button class="link" id="pasteMove">이미 승인받았는데 이 화면이 나와요 (이미 승인받았어요)</button>' : "";
function showRemoved(name) {
  gate(`<section class="card"><b>${esc(name)}님은 탈퇴 처리된 상태입니다</b><div class="muted">다시 들어오려면 관리자나 총무에게 연락해 주세요.</div></section><button class="link" id="signOut">로그아웃</button>`);
}

// ───────── 본 화면 ─────────
function shell() {
  const demo = store.mode === "demo";
  $("#root").innerHTML = `<div class="app">
  <header class="top">
    <div class="brand"><span style="display:flex;align-items:center;gap:10px"><span style="width:38px;height:38px;display:block;border-radius:9px;overflow:hidden;flex:none">${STAMP}</span><h1>사일랑郞</h1></span><small>세광고 41회</small></div>
    ${demo ? `<div class="role" role="group" aria-label="보기 전환"><button id="v-member" aria-pressed="${store.viewAs() === "member"}">회원으로 보기</button><button id="v-admin" aria-pressed="${store.viewAs() === "admin"}">관리자(고우석)로 보기</button></div>` : ""}
  </header>
  ${demo ? `<div class="banner">시험판입니다 · 입력한 내용은 이 기기에만 저장됩니다 <button id="joinDemo">새 회원 가입·승인 체험</button> <button id="demoReset">처음 상태로</button></div>` : ""}
  ${isKakaoInApp ? `<div class="banner">카카오톡 안에서 열렸습니다 <button id="openExternal">${isIOS ? "사파리" : "브라우저"}로 열기</button></div>` : ""}
  <main id="main"></main>
  </div>
  <nav class="tabs" aria-label="화면 이동"><div class="in" id="tabs"></div></nav>`;
}
function render() {
  if (!$("#main")) shell();
  const v = { home: viewHome, roster: viewRoster, meet: viewMeet, dues: viewDues, photo: viewPhoto, news: viewNews }[tab]();
  $("#main").innerHTML = v;
  $("#tabs").innerHTML = tabsDef.map(([k, l]) => `<button data-tab="${k}" ${k === tab ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${icons[k]}</svg>${l}</button>`).join("");
  const qi = $("#q");
  if (qi) qi.addEventListener("input", e => { q = e.target.value; const pos = qi.selectionStart; render(); const n = $("#q"); n.focus(); n.setSelectionRange(pos, pos); });
}

// 홈
function openPolls() { return S.polls.filter(p => !p.closed_option); }
function upcoming() { return S.meetings.filter(m => m.day >= today()).sort((a, b) => a.day.localeCompare(b.day)); }
function installCard() {
  if (isStandalone || localStorage.getItem("silo-hide-install")) return "";
  const how = isKakaoInApp ? `먼저 위의 "${isIOS ? "사파리" : "브라우저"}로 열기"를 누르세요.` : isIOS ? "아래쪽 공유 버튼(네모에 위 화살표)을 누르고 \"홈 화면에 추가\"를 고르세요." : installEvt ? "아래 버튼을 누르면 바로 추가됩니다." : "브라우저 메뉴(⋮)에서 \"홈 화면에 추가\" 또는 \"앱 설치\"를 고르세요.";
  return `<section class="card" style="border-color:var(--accent)"><div class="row"><span class="eyebrow">홈 화면에 추가하기</span><button class="link" id="hideInstall">닫기</button></div>
  <div class="muted">${how} 그러면 휴대폰 바탕화면에 도장 아이콘이 생기고 앱처럼 열립니다.</div>${installEvt && !isKakaoInApp ? '<button class="btn primary" id="doInstall">홈 화면에 추가</button>' : ""}
  ${store.mode === "live" && !isKakaoInApp ? `<div class="muted">아이콘으로 열었는데 이름 고르기 화면이 나오면, 여기서 아래 버튼을 누른 뒤 아이콘 앱의 "이미 승인받았어요"에 붙여 넣으세요.</div><button class="btn" id="copyMove">옮기기 코드 복사</button>` : ""}</section>`;
}
function viewHome() {
  const m = me(), s = unpaidStreak(m.id), op = openPolls(), up = upcoming();
  const cur = started() ? curYm() : S.settings.start_ym;
  const arrears = active().filter(x => unpaidStreak(x.id) > 0);
  const recentNews = [...S.events.filter(e => e.status === "approved").map(e => ({ ...e, _t: "e" })), ...S.notices.map(n => ({ ...n, _t: "n" }))].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3);
  return `
  <h2>안녕하세요, ${esc(m.name)}님</h2>
  ${installCard()}
  ${op.map(p => { const voted = p.options.some(o => o.votes.includes(S.me)); return `<section class="card"><div class="row"><span><span class="eyebrow">날짜 투표 중</span><br><b>${esc(p.title)}</b></span><button class="btn primary" data-go="meet">${voted ? "투표 보기" : "투표하기"}</button></div><div class="muted">${voted ? "투표했습니다. 마감 전까지 바꿀 수 있습니다." : "아직 투표하지 않았습니다" + (p.deadline ? " · 마감 " + fmtDay(p.deadline) : "")}</div></section>`; }).join("")}
  ${up.slice(0, 1).map(x => `<section class="card"><div class="row"><span class="eyebrow">다음 모임</span>${x.rsvp[S.me] ? `<span class="pill p-ok">${esc(x.rsvp[S.me])}</span>` : '<span class="pill p-warn">응답 전</span>'}</div><div class="big">${fmtDay(x.day)} ${esc(x.time)}</div><div class="muted">${esc(x.title)}${x.place ? " · " + esc(x.place) : ""}</div><button class="btn" data-go="meet">참석 여부 알리기</button></section>`).join("")}
  ${staff() ? `
  <section class="card">
    <div class="row"><span class="eyebrow">총무 할 일</span></div>
    ${S.requests.length ? `<div class="row"><span>가입 승인 대기</span><button class="pill p-warn" style="border:0;cursor:pointer" data-go="roster">${S.requests.length}명</button></div>` : ""}
    ${S.events.filter(e => e.status === "pending").length ? `<div class="row"><span>경조사 제보 확인</span><button class="pill p-warn" style="border:0;cursor:pointer" data-go="news">${S.events.filter(e => e.status === "pending").length}건</button></div>` : ""}
    <div class="row"><span>${ymLabel(cur).slice(6)} 회비 입금 확인</span><span class="pill p-acc num">${active().filter(x => (S.dues[x.id] || {})[cur] === true).length} / ${active().length}명</span></div>
    <div class="row"><span>미납 회원</span><span class="pill ${arrears.length ? "p-warn" : "p-ok"} num">${arrears.length}명</span></div>
    <button class="btn primary" data-go="dues">회비 납부표 열기</button>
  </section>` : `
  <section class="card">
    <div class="row"><span class="eyebrow">내 회비</span>${started() ? (s ? `<span class="pill p-warn">${s}개월 미납</span>` : '<span class="pill p-ok">미납 없음</span>') : `<span class="pill p-acc">${ymLabel(S.settings.start_ym)} 시작</span>`}</div>
    <div class="row"><span class="muted">매월 ${S.settings.dues_day}일 자동이체</span><span class="num" style="font-weight:600">${won(S.settings.dues_amount)}</span></div>
  </section>`}
  <section class="card">
    <div class="row"><span class="eyebrow">최근 사진</span><span class="row" style="gap:6px"><label class="btn primary upload small" for="homeup">+ 사진 올리기<input id="homeup" type="file" accept="image/*" multiple></label><button class="btn small" data-go="photo">사진첩</button></span></div>
    ${S.photos.length ? `<div class="strip">${S.photos.slice(0, 4).map(p => `<button data-pic="${p.id}" aria-label="사진 보기"><img src="${esc(p.url)}" alt="" loading="lazy"></button>`).join("")}</div>` : '<div class="muted">아직 올린 사진이 없습니다. 첫 사진을 올려보세요.</div>'}
  </section>
  <section class="card">
    <div class="row"><span class="eyebrow">최근 소식</span><button class="btn small" data-go="news">전체 보기</button></div>
    ${recentNews.length ? recentNews.map(x => x._t === "e" ? eventItem(x) : newsItem(x)).join("") : '<div class="muted">아직 공지나 경조사 소식이 없습니다.</div>'}
  </section>`;
}

// 명부
function viewRoster() {
  const list = active().filter(m => !q || (m.name + m.cls + m.area).includes(q));
  const removed = S.members.filter(m => m.status === "removed");
  const rot = S.settings.rotation || [];
  return `
  <h2>회원명부 <span class="muted num">${active().length}명</span></h2>
  ${staff() && S.requests.length ? `<section class="card" style="border-color:var(--brass)"><div class="eyebrow">가입 승인 대기 ${S.requests.length}명</div>
    ${S.requests.map(r => `<div class="row"><span><b>${esc(nameOf(r.member_id))}</b><br><span class="muted">${simpleLogin() ? "메모" : "카카오 이름"}: ${esc(r.kakao_name || "없음")} · ${ago(r.created_at)}</span></span><span class="row" style="gap:6px"><button class="btn small" data-reject-join="${r.id}">거절</button><button class="btn primary small" data-approve-join="${r.id}">승인</button></span></div>`).join("")}
    <div class="muted">${simpleLogin() ? "메모(휴대폰 뒷자리)가 그 회원과 맞는지 확인하고 승인하세요." : "카카오 이름이 본인과 맞는지 확인하고 승인하세요."} 모르는 사람이면 거절하세요.</div></section>` : ""}
  <input id="q" class="search" type="search" placeholder="이름, 반, 지역으로 찾기" value="${esc(q)}">
  <section class="card"><div class="list">${list.map(m => `
    <button class="item" data-member="${m.id}"><span class="avatar">${esc(m.name[0])}</span>
      <span class="grow"><b>${esc(m.name)}</b>${rolePills(m)}${staff() && !m.linked ? ' <span class="pill" style="border:1px solid var(--line);color:var(--muted)">앱 미가입</span>' : ""}<br><span class="muted">${[m.cls && esc(m.cls) + "반", esc(m.area)].filter(Boolean).join(" · ") || (m.phone ? esc(m.phone) : "연락처·지역은 본인이 입력")}</span></span></button>`).join("") || '<div class="muted">찾는 회원이 없습니다.</div>'}
  </div></section>
  ${staff() ? `<button class="btn" id="addMember">+ 회원 추가</button>` : ""}
  ${staff() && removed.length ? `<section class="card"><div class="eyebrow">탈퇴한 회원 ${removed.length}명</div>${removed.map(m => `<div class="row"><span>${esc(m.name)} <span class="muted">${esc(m.removed_reason || "")}</span></span><button class="btn small" data-restore="${m.id}">되돌리기</button></div>`).join("")}</section>` : ""}
  ${staff() ? '<div class="muted">관리자·총무는 회원을 눌러 탈퇴 처리할 수 있습니다. 관리자 계정은 관리자만 바꿀 수 있습니다.</div>' : ""}
  <section class="card">
    <div class="eyebrow">총무 순번 (3년 임기, 다음 분에게 인계)</div>
    <div class="rot">${rot.map(r => `<div><span class="yr num">${esc(r.yr)}</span><b class="grow">${esc(r.name)}</b><span class="pill ${r.st === "현재 총무" ? "p-brass" : "p-acc"}">${esc(r.st)}</span></div>`).join("")}</div>
    <div class="muted">총무는 3년씩 맡고 다음 분에게 넘깁니다. 다음 총무가 정해지면 관리자·총무가 여기서 지정합니다.</div>
    ${staff() ? `<button class="btn" id="handover">다음 총무 지정하기</button>` : ""}
  </section>`;
}
function memberSheet(id) {
  const m = S.members.find(x => x.id === id), s = unpaidStreak(id), mine = id === S.me, tel = (m.phone || "").replace(/[^0-9]/g, "");
  sheet(`<div class="row"><div class="row" style="justify-content:flex-start"><span class="avatar">${esc(m.name[0])}</span><b style="font-size:18px">${esc(m.name)}</b></div><button class="btn" data-close>닫기</button></div>
  <dl class="kv"><dt>역할</dt><dd>${roleLabel(m)}</dd><dt>연락처</dt><dd class="num">${esc(m.phone) || "아직 입력 안 함"}</dd>
  ${m.cls ? `<dt>반</dt><dd>${esc(m.cls)}반</dd>` : ""}${m.area ? `<dt>사는 곳</dt><dd>${esc(m.area)}</dd>` : ""}
  ${staff() && started() ? `<dt>회비</dt><dd>${s ? `<span class="pill ${s >= 3 ? "p-bad" : "p-warn"}">${s}개월 미납</span>` : '<span class="pill p-ok">정상 납부</span>'}</dd>` : ""}
  ${staff() ? `<dt>앱</dt><dd>${m.linked ? "가입함" : "아직 가입 안 함"}</dd>` : ""}</dl>
  ${tel && !mine ? `<div class="acts"><a class="btn primary" href="tel:${tel}">전화 걸기</a><a class="btn" href="sms:${tel}">문자</a><button class="btn" data-copy="${esc(m.phone)}" data-copymsg="번호를 복사했습니다">번호 복사</button></div>` : ""}
  ${mine ? `<div class="eyebrow">내 정보 수정</div>
    <label class="field">휴대폰 번호<input id="myphone" type="tel" inputmode="tel" placeholder="010-0000-0000" value="${esc(m.phone)}"></label>
    <div class="row"><label class="field grow">고3 때 반<input id="mycls" inputmode="numeric" maxlength="3" placeholder="예: 7" value="${esc(m.cls)}"></label><label class="field grow">사는 곳<input id="myarea" maxlength="20" placeholder="예: 청주 흥덕" value="${esc(m.area)}"></label></div>
    <button class="btn primary" id="saveProfile">저장</button>
    ${store.mode === "live" && !simpleLogin() ? '<button class="link" id="signOut">로그아웃</button>' : ""}` : ""}
  ${canTouch(m) && m.status === "active" ? `<div class="row">${m.linked && store.mode === "live" ? `<button class="btn grow" data-unlink="${m.id}">앱 계정 연결 해제</button>` : ""}<button class="btn danger grow" data-kick="${m.id}">탈퇴 처리</button></div>` : ""}
  ${isAdmin() && m.role === "member" && m.status === "active" ? `<button class="btn" data-maketreas="${m.id}">지금 총무로 넘기기</button>` : ""}`);
}

// 모임
function pollCard(p) {
  const tot = active().length, voters = new Set(); p.options.forEach(o => o.votes.forEach(x => voters.add(x)));
  const max = Math.max(0, ...p.options.map(o => o.votes.length));
  return `<section class="card">
    <div class="row"><span class="eyebrow">${esc(p.title)} 날짜 투표</span>${p.deadline ? `<span class="pill p-brass">마감 ${fmtDay(p.deadline)}</span>` : ""}</div>
    <div class="muted">가능한 날을 모두 고르세요(중복 선택 가능). 다시 누르면 취소됩니다.</div>
    ${p.options.map(o => { const mine = o.votes.includes(S.me); return `<button class="item" data-vote="${o.id}" aria-pressed="${mine}" style="flex-direction:column;align-items:stretch;gap:6px">
      <span class="row"><span><b>${esc(o.label)}</b>${o.votes.length === max && max > 0 ? ' <span class="pill p-acc">최다</span>' : ""}</span><span class="row" style="gap:8px"><span class="num muted">${o.votes.length}명</span><span class="pill ${mine ? "p-ok" : ""}" style="${mine ? "" : "border:1px solid var(--line);color:var(--muted)"}">${mine ? "내 선택 ✓" : "선택"}</span></span></span>
      <span class="bar"><i style="width:${tot ? o.votes.length / tot * 100 : 0}%;background:var(--accent)"></i></span>
      ${staff() ? `<span class="muted" style="font-size:12px">${o.votes.map(nameOf).map(esc).join(", ") || "아직 없음"}</span>` : ""}</button>`; }).join("")}
    <div class="muted num">${voters.size} / ${tot}명 투표</div>
    ${staff() ? `<div class="row"><button class="btn small" data-delpoll="${p.id}">투표 삭제</button><button class="btn primary grow" data-closepoll="${p.id}">투표 마감하고 날짜 확정</button></div>` : ""}
  </section>`;
}
function meetingCard(x) {
  const c = { 참석: 0, 불참: 0, 미정: 0 }; active().forEach(m => { const r = x.rsvp[m.id]; if (r) c[r]++; });
  const none = active().filter(m => !x.rsvp[m.id]);
  const names = v => active().filter(m => x.rsvp[m.id] === v).map(m => esc(m.name)).join(", ") || "없음";
  return `<section class="card">
    <div class="row"><span class="eyebrow">${esc(x.title)}</span><span class="pill p-ok">확정</span></div>
    <div class="big">${fmtDay(x.day)} ${esc(x.time)}</div>${x.place ? `<div class="muted">${esc(x.place)}</div>` : ""}
    <div class="seg" role="group" aria-label="내 참석 여부">${["참석", "불참", "미정"].map(v => `<button data-rsvp="${x.id}" data-ans="${v}" aria-pressed="${x.rsvp[S.me] === v}">${v}</button>`).join("")}</div>
    <div class="muted num">참석 ${c.참석} · 불참 ${c.불참} · 미정 ${c.미정} · 응답 전 ${none.length}</div>
    ${staff() ? `<div class="muted" style="font-size:12px">참석: ${names("참석")}<br>응답 전: ${none.map(m => esc(m.name)).join(", ") || "없음"}</div>
      <div class="row"><button class="btn small" data-delmeet="${x.id}">일정 삭제</button><button class="btn small grow" data-copy="${esc(`[사일랑郞] ${x.title}\n${fmtDayY(x.day)} ${x.time}\n${x.place}\n참석 여부를 앱에서 알려주세요: ${location.href.split("#")[0]}`)}" data-copymsg="카톡에 붙여넣을 안내문을 복사했습니다">카톡 안내문 복사</button></div>` : ""}
  </section>`;
}
function viewMeet() {
  const up = upcoming(), past = S.meetings.filter(m => m.day < today()).sort((a, b) => b.day.localeCompare(a.day));
  return `
  <h2>모임 일정</h2>
  ${openPolls().map(pollCard).join("")}
  ${up.map(meetingCard).join("")}
  ${!openPolls().length && !up.length ? `<section class="card"><div class="muted">진행 중인 투표나 예정된 모임이 없습니다.${staff() ? " 아래에서 분기 모임 날짜 투표를 만들어 보세요." : ""}</div></section>` : ""}
  ${staff() ? `<div class="row"><button class="btn primary grow" id="newPoll">+ 정기모임 날짜 투표</button><button class="btn grow" id="newMeet">+ 번개·모임 등록</button></div>` : ""}
  <section class="card">
    <div class="eyebrow">지난 모임 참석</div>
    ${past.length ? past.slice(0, 12).map(x => { const n = active().filter(m => x.rsvp[m.id] === "참석").length; return `<div class="row"><span>${esc(x.title)} <span class="muted">${fmtDay(x.day)}</span></span><span class="pill p-acc num">${n}명</span></div>`; }).join("") : '<div class="muted">아직 지난 모임이 없습니다.</div>'}
  </section>`;
}
// 정기모임 달: 각 분기의 가운데 달 (2·5·8·11월)
const qMonth = q => q * 3 - 1;
function nextQuarters() {
  const out = [], d = new Date(); let y = d.getFullYear(), qq = Math.ceil((d.getMonth() + 1) / 3);
  const lastFri = fridaysOf(y, qMonth(qq)).pop(); if (lastFri < today()) { qq++; if (qq > 4) { qq = 1; y++; } }
  for (let i = 0; i < 4; i++) { out.push({ y, q: qq }); qq++; if (qq > 4) { qq = 1; y++; } }
  return out;
}
function pollSheet() {
  const qs = nextQuarters();
  sheet(`<b style="font-size:17px">정기모임 날짜 투표 만들기</b>
  <label class="field">분기<select id="pq">${qs.map((x, i) => `<option value="${i}">${x.y}년 ${x.q}분기 (${qMonth(x.q)}월)</option>`).join("")}</select></label>
  <div class="field">후보 날짜 (2·5·8·11월 금요일)<div class="checks" id="pdays"></div></div>
  <label class="field">투표 마감일<input id="pdl" type="date"></label>
  <div class="row"><button class="btn grow" data-close>취소</button><button class="btn primary grow" id="savePoll">투표 올리기</button></div>`);
  const fill = () => {
    const x = qs[+$("#pq").value], days = fridaysOf(x.y, qMonth(x.q));
    $("#pdays").innerHTML = days.map(d => `<label><input type="checkbox" value="${d}" ${d >= today() ? "checked" : "disabled"}>${fmtDay(d)}</label>`).join("");
    const first = parseDay(days.find(d => d >= today()) || days[0]); first.setDate(first.getDate() - 7);
    $("#pdl").value = ymd(first < new Date() ? new Date() : first);
  };
  $("#pq").onchange = fill; fill();
  $("#savePoll").onclick = () => {
    const x = qs[+$("#pq").value], picks = [...document.querySelectorAll("#pdays input:checked")].map(i => i.value);
    if (!picks.length) return toast("후보 날짜를 하나 이상 고르세요");
    const deadline = $("#pdl").value;
    closeSheet();
    act(() => store.createPoll({ title: `${x.y}년 ${x.q}분기 정기모임`, deadline, options: picks.map(d => ({ day: d, label: fmtDay(d) })) }), "날짜 투표를 올렸습니다");
  };
}
function closePollSheet(pid) {
  const p = S.polls.find(x => x.id === pid), max = Math.max(0, ...p.options.map(o => o.votes.length));
  sheet(`<b style="font-size:17px">${esc(p.title)} 날짜 확정</b>
  <div class="field">날짜<div class="checks">${p.options.map(o => `<label><input type="radio" name="pick" value="${o.id}" ${o.votes.length === max ? "checked" : ""}>${esc(o.label)} <span class="muted">${o.votes.length}명</span></label>`).join("")}</div></div>
  <label class="field">시간<input id="mt" value="오후 7시"></label>
  <label class="field">장소<input id="mp" placeholder="예: 청주 ○○식당 (정해지면 나중에 공지로)"></label>
  <div class="muted">확정하면 투표가 닫히고, 모임 일정에 올라가 회원들이 참석 여부를 답할 수 있습니다.</div>
  <div class="row"><button class="btn grow" data-close>취소</button><button class="btn primary grow" id="confirmPoll">확정</button></div>`);
  $("#confirmPoll").onclick = () => { const o = document.querySelector('input[name="pick"]:checked'); if (!o) return toast("날짜를 고르세요"); const t = $("#mt").value.trim(), pl = $("#mp").value.trim(); closeSheet(); act(() => store.closePoll(pid, o.value, { time: t, place: pl }), "모임 날짜를 확정했습니다"); };
}
function meetSheet() {
  sheet(`<b style="font-size:17px">모임·번개 등록</b>
  <label class="field">이름<input id="nt" maxlength="30" placeholder="예: 12월 번개, 송년회"></label>
  <label class="field">날짜<input id="nd" type="date" value="${today()}"></label>
  <label class="field">시간<input id="ntm" value="오후 7시"></label>
  <label class="field">장소<input id="npl" placeholder="예: 청주 ○○식당"></label>
  <div class="row"><button class="btn grow" data-close>취소</button><button class="btn primary grow" id="saveMeet">등록</button></div>`);
  $("#saveMeet").onclick = () => { const title = $("#nt").value.trim(), day = $("#nd").value; if (!title || !day) return toast("이름과 날짜를 입력하세요"); const time = $("#ntm").value.trim(), place = $("#npl").value.trim(); closeSheet(); act(() => store.createMeeting({ title, day, time, place }), "모임을 등록했습니다"); };
}

// 회비
function monthsGrid(id, year) {
  const r = S.dues[id] || {};
  return `<div class="months">${Array.from({ length: 12 }, (_, k) => { const ym = `${year}-${String(k + 1).padStart(2, "0")}`; const v = r[ym]; const before = ym < S.settings.start_ym;
    return `<div class="m ${v === true ? "paid" : v === false ? "unpaid" : "future"}" ${before ? 'style="opacity:.35"' : ""}><b>${k + 1}월</b>${before ? "-" : v === true ? "납부" : v === false ? "미납" : ym <= curYm() ? "확인 전" : "예정"}</div>`; }).join("")}</div>`;
}
function accountCard() {
  const st = S.settings;
  return `<section class="card">
    <div class="row"><span class="eyebrow">회비 통장 계좌</span>${staff() ? '<button class="link" id="editSettings">수정</button>' : ""}</div>
    ${st.account_no ? `<div class="big num">${esc(st.bank_name)} ${esc(st.account_no)}</div>
    <div class="muted">예금주 ${esc(st.account_holder)} · 매월 ${st.dues_day}일 ${won(st.dues_amount)} · 입금자명은 본인 이름으로</div>
    <button class="btn primary" data-copy="${esc(st.account_no)}" data-copymsg="계좌번호를 복사했습니다">계좌번호 복사</button>` : `<div class="muted">${staff() ? "아직 계좌가 없습니다. 오른쪽 위 \"수정\"을 눌러 회비 통장 계좌를 넣어주세요." : "총무가 계좌를 넣으면 여기에 보입니다."}</div>`}
  </section>`;
}
function startNote() { return started() ? "" : `<div class="card" style="background:var(--brass-soft);border-color:transparent;color:var(--brass);font-size:13px"><div>회비는 <b>${ymLabel(S.settings.start_ym)}</b>부터 시작합니다. 첫 자동이체는 <b>${+S.settings.start_ym.slice(5)}월 ${S.settings.dues_day}일</b>입니다.</div></div>`; }
function yearNav() {
  const y0 = +S.settings.start_ym.slice(0, 4), y1 = Math.max(y0, new Date().getFullYear());
  return `<span class="monthnav"><button data-year="-1" ${+duesYear <= y0 ? "disabled" : ""} aria-label="이전 해">‹</button><b class="num">${duesYear}년</b><button data-year="1" ${+duesYear >= y1 ? "disabled" : ""} aria-label="다음 해">›</button></span>`;
}
function viewDues() {
  const st = S.settings;
  if (!staff()) {
    const s = unpaidStreak(S.me);
    return `<h2>내 회비</h2>${startNote()}
    <section class="card">
      <div class="row">${yearNav()}${started() ? (s ? `<span class="pill p-warn">${s}개월 미납</span>` : '<span class="pill p-ok">미납 없음</span>') : ""}</div>
      ${monthsGrid(S.me, duesYear)}
      <div class="muted">월 ${won(st.dues_amount)} · 매월 ${st.dues_day}일 자동이체 · 3개월 연속 미납 시 회칙에 따라 탈퇴</div>
    </section>
    ${accountCard()}
    <section class="card"><div class="eyebrow">모임 통장 회비 입금 합계</div><div class="big num">${won(S.duesTotal)}</div><div class="muted">총무가 입금을 확인한 회비를 모두 더한 금액입니다.</div></section>`;
  }
  const act_ = active(), r = id => (S.dues[id] || {})[duesYm];
  const lvl = s => s >= 3 ? ["p-bad", "탈퇴 대상"] : s === 2 ? ["p-warn", "2개월 · 경고"] : ["p-warn", "1개월 · 안내"];
  const flagged = act_.map(m => ({ m, s: unpaidStreak(m.id) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
  const minYm = st.start_ym, maxYm = started() ? curYm() : st.start_ym;
  return `<h2>회비 관리 <span class="muted">${roleLabel(me())}</span></h2>${startNote()}
  <section class="card">
    <div class="row"><span class="monthnav"><button data-ym="-1" ${duesYm <= minYm ? "disabled" : ""} aria-label="이전 달">‹</button><b>${ymLabel(duesYm)}</b><button data-ym="1" ${duesYm >= maxYm ? "disabled" : ""} aria-label="다음 달">›</button></span><span class="num muted">${act_.filter(m => r(m.id) === true).length} / ${act_.length}명</span></div>
    <div class="muted">통장 내역을 보고 회원을 누르세요. 누를 때마다 확인 전 → 입금 확인 → 미입금 순서로 바뀝니다.</div>
    <div class="list">${act_.map(m => `<button class="item" data-pay="${m.id}"><span class="grow">${esc(m.name)}</span>${r(m.id) === true ? '<span class="pill p-ok">입금 확인</span>' : r(m.id) === false ? '<span class="pill p-bad">미입금</span>' : '<span class="pill" style="border:1px solid var(--line);color:var(--muted)">확인 전</span>'}</button>`).join("")}</div>
    <button class="btn small" id="allPaid">확인 전인 회원 모두 입금 확인</button>
  </section>
  <section class="card">
    <div class="eyebrow">미납 단계</div>
    ${flagged.length ? flagged.map(x => { const L = lvl(x.s); return `<div class="row"><span>${esc(x.m.name)}</span><span class="row" style="gap:6px"><span class="pill ${L[0]}">${L[1]}</span>${x.s >= 3 && canTouch(x.m) ? `<button class="btn danger small" data-kick="${x.m.id}" data-reason="회비 3개월 미납">탈퇴 처리</button>` : ""}</span></div>`; }).join("") : '<div class="muted">미납 회원이 없습니다.</div>'}
    <div class="muted">1개월 미납은 안내, 2개월은 "다음 달도 미납이면 탈퇴" 경고 대상입니다. 3개월이면 이체 지연이 아닌지 확인한 뒤 처리하세요.</div>
  </section>
  <section class="card">
    <div class="row"><span class="eyebrow">월별 납부표</span>${yearNav()}</div>
    <div class="tablewrap"><table><thead><tr><th>이름</th>${Array.from({ length: 12 }, (_, m) => `<th>${m + 1}</th>`).join("")}</tr></thead>
    <tbody>${act_.map(m => `<tr><td>${esc(m.name)}</td>${Array.from({ length: 12 }, (_, k) => { const v = (S.dues[m.id] || {})[`${duesYear}-${String(k + 1).padStart(2, "0")}`]; return `<td><span class="dot ${v === true ? "y" : v === false ? "n" : "f"}" title="${k + 1}월"></span></td>`; }).join("")}</tr>`).join("")}</tbody></table></div>
    <div class="muted">초록 납부 · 빨강 미납 · 점선 확인 전/예정</div>
    <button class="btn" id="csv">${duesYear}년 납부표 엑셀로 내려받기</button>
  </section>
  ${accountCard()}
  <section class="card"><div class="eyebrow">회비 입금 합계 (전체 기간)</div><div class="big num">${won(S.duesTotal)}</div></section>`;
}
function settingsSheet() {
  const st = S.settings;
  sheet(`<b style="font-size:17px">회비 설정</b>
  <div class="row"><label class="field grow">은행<input id="sb" value="${esc(st.bank_name)}" placeholder="예: 농협"></label><label class="field grow">예금주<input id="sh" value="${esc(st.account_holder)}"></label></div>
  <label class="field">계좌번호<input id="sa" inputmode="numeric" value="${esc(st.account_no)}" placeholder="예: 123-4567-8901-23"></label>
  <div class="row"><label class="field grow">월 회비(원)<input id="sm" type="number" inputmode="numeric" value="${st.dues_amount}"></label><label class="field grow">이체일<input id="sd" type="number" min="1" max="31" value="${st.dues_day}"></label></div>
  <div class="row"><button class="btn grow" data-close>취소</button><button class="btn primary grow" id="saveSettings">저장</button></div>`);
  $("#saveSettings").onclick = () => {
    const p = { bank_name: $("#sb").value.trim(), account_holder: $("#sh").value.trim(), account_no: $("#sa").value.trim(), dues_amount: Math.max(0, parseInt($("#sm").value) || 0), dues_day: Math.min(31, Math.max(1, parseInt($("#sd").value) || 25)) };
    closeSheet(); act(() => store.updateSettings(p), "저장했습니다");
  };
}
function downloadCsv() {
  const head = ["이름", ...Array.from({ length: 12 }, (_, k) => `${k + 1}월`), "납부 개월", "납부액"];
  const rows = active().map(m => { const r = S.dues[m.id] || {}; const cells = Array.from({ length: 12 }, (_, k) => { const v = r[`${duesYear}-${String(k + 1).padStart(2, "0")}`]; return v === true ? "O" : v === false ? "X" : ""; }); const n = cells.filter(c => c === "O").length; return [m.name, ...cells, n, n * S.settings.dues_amount]; });
  const csv = "﻿" + [head, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = `사일랑_회비_${duesYear}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// 사진
function viewPhoto() {
  return `<h2>사진첩 <span class="muted num">${S.photos.length}장</span></h2>
  <label class="btn primary upload" for="camq">+ 사진 올리기 (찍기·고르기)<input id="camq" type="file" accept="image/*" multiple></label>
  <div class="muted">최신 사진이 맨 앞에 보입니다. 사진을 누르면 크게 보고 저장할 수 있습니다.</div>
  ${S.photos.length ? `<div class="grid">${S.photos.map(p => `<button data-pic="${p.id}" aria-label="사진 크게 보기"><img src="${esc(p.url)}" alt="" loading="lazy"></button>`).join("")}</div>` : '<div class="card"><div class="muted">아직 사진이 없습니다. 위 버튼으로 첫 사진을 올려보세요.</div></div>'}`;
}
function photoSheet(id) {
  const p = S.photos.find(x => x.id === id), canDel = staff() || p.uploader === S.me;
  sheet(`<div class="viewer"><img src="${esc(p.url)}" alt=""></div>
  <div class="row"><span><b>${esc(nameOf(p.uploader))}</b><br><span class="muted">${ago(p.created_at)}</span></span><button class="btn" data-close>닫기</button></div>
  <div class="row"><a class="btn grow" href="${esc(p.url)}" download="사일랑_${p.id.slice(0, 8)}.jpg" target="_blank" rel="noopener">원본 열기·저장</a>${canDel ? `<button class="btn danger grow" data-delphoto="${p.id}">삭제</button>` : ""}</div>`);
}

// 소식
function newsItem(n) { return `<div class="notice"><h3>${n.pinned ? '<span class="pill p-brass">고정</span> ' : ""}${esc(n.title)}</h3><p>${ago(n.created_at)}${n.body ? " · " + esc(n.body).replace(/\n/g, "<br>") : ""}</p>${staff() && tab === "news" ? `<button class="link" data-delnotice="${n.id}">삭제</button>` : ""}</div>`; }
function eventItem(e) { return `<div class="notice"><h3><span class="pill p-acc">${esc(e.kind)}</span> ${esc(e.who)}</h3><p>${ago(e.created_at)}${e.body ? " · " + esc(e.body) : ""}</p>${staff() && tab === "news" && e.status === "approved" ? `<button class="link" data-delevent="${e.id}">삭제</button>` : ""}</div>`; }
function viewNews() {
  const notices = [...S.notices].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.created_at.localeCompare(a.created_at));
  const pend = S.events.filter(e => e.status === "pending"), ok = S.events.filter(e => e.status === "approved");
  return `<h2>소식</h2>
  ${staff() ? `<button class="btn primary" id="write">+ 공지 쓰기</button>` : ""}
  <section class="card"><div class="eyebrow">공지사항</div>
    ${notices.length ? notices.map(newsItem).join("") : '<div class="muted">아직 공지가 없습니다.</div>'}
  </section>
  ${pend.length ? `<section class="card" style="border-color:var(--brass)"><div class="eyebrow">${staff() ? "확인 대기 중인 경조사 제보" : "내가 알린 소식 (확인 대기 중)"} ${pend.length}건</div>
    ${pend.map(e => `${eventItem(e)}<div class="muted" style="font-size:12px">알린 사람 ${esc(nameOf(e.reported_by))}</div>${staff() ? `<div class="row"><button class="btn grow" data-delevent="${e.id}">삭제</button><button class="btn primary grow" data-approve="${e.id}">확인하고 올리기</button></div>` : ""}`).join("")}</section>` : ""}
  <section class="card"><div class="eyebrow">경조사</div>
    ${ok.length ? ok.map(eventItem).join("") : '<div class="muted">아직 경조사 소식이 없습니다.</div>'}
    <button class="btn" id="report">경조사 소식 알리기</button>
    <div class="muted">${staff() ? "관리자·총무가 올리면 바로 회원 모두에게 보입니다." : "회원이 알리면 관리자·총무가 확인한 뒤 모두에게 보입니다."}</div>
  </section>
  <div class="muted">휴대폰 알림(푸시)은 다음 단계에서 켭니다. 그전까지 급한 소식은 카톡방에도 함께 알려주세요.</div>`;
}
function noticeSheet() {
  sheet(`<b style="font-size:17px">공지 쓰기</b>
  <label class="field">제목<input id="nt" maxlength="40" placeholder="예: 1분기 정기모임 안내"></label>
  <label class="field">내용<textarea id="nb" placeholder="날짜, 장소, 전달할 내용"></textarea></label>
  <label class="row" style="justify-content:flex-start;gap:8px;font-size:14px"><input type="checkbox" id="npin">맨 위에 고정</label>
  <div class="row"><button class="btn grow" data-close>취소</button><button class="btn primary grow" id="postNotice">올리기</button></div>`);
  $("#postNotice").onclick = () => { const title = $("#nt").value.trim(), body = $("#nb").value.trim(), pinned = $("#npin").checked; if (!title) return toast("제목을 입력하세요"); closeSheet(); act(() => store.postNotice({ title, body, pinned }), "공지를 올렸습니다"); };
}
function reportSheet() {
  sheet(`<b style="font-size:17px">경조사 소식 알리기</b>
  <div class="seg" role="group" aria-label="종류">${["부고", "결혼", "기타"].map((r, i) => `<button class="kind" data-kind="${r}" aria-pressed="${i === 0}">${r}</button>`).join("")}</div>
  <label class="field">누구의 소식인가요<input id="ew" maxlength="40" placeholder="예: 김○○ 회원 부친상"></label>
  <label class="field">장소·일시<input id="eb" maxlength="80" placeholder="예: 청주 ○○장례식장 3호실, 발인 3일 오전"></label>
  <div class="muted">${staff() ? "올리면 바로 회원 모두에게 보입니다." : "관리자·총무가 확인하면 회원 모두에게 보입니다."}</div>
  <div class="row"><button class="btn grow" data-close>취소</button><button class="btn primary grow" id="postEvent">${staff() ? "올리기" : "알리기"}</button></div>`);
  document.querySelectorAll(".kind").forEach(b => b.onclick = () => document.querySelectorAll(".kind").forEach(x => x.setAttribute("aria-pressed", x === b)));
  $("#postEvent").onclick = () => {
    const who = $("#ew").value.trim(), body = $("#eb").value.trim(), kind = document.querySelector('.kind[aria-pressed="true"]')?.dataset.kind || "부고";
    if (!who) return toast("누구의 소식인지 입력하세요");
    closeSheet(); act(() => store.reportEvent({ kind, who, body }), r => r === "approved" ? "소식을 올렸습니다" : "관리자·총무에게 전달했습니다. 확인 후 모두에게 보입니다");
  };
}

// ───────── 누르기 처리 ─────────
document.addEventListener("click", async e => {
  const b = e.target.closest("button, a"); if (!b) return;
  const d = b.dataset;
  if (b.id === "openExternal") {
    const base = location.origin + location.pathname;
    const tok = store?.mode === "live" ? await store.moveToken() : "";
    location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(base + (tok ? "#move=" + encodeURIComponent(tok) : ""));
    if (tok) showMoved(tok, true);
    return;
  }
  if (b.id === "copyMove") { const tok = await store.moveToken(); if (!tok) return toast("옮길 가입 정보가 없습니다"); showMoved(tok, false); copyText(tok, "옮기기 코드를 복사했습니다"); return; }
  if (b.id === "pasteMove") { moveSheet(); return; }
  if (b.id === "kakaoLogin") { busy(true); try { await store.signIn(); if (store.mode === "demo") { busy(false); boot(); } } catch (err) { busy(false); toast("로그인 실패: " + err.message, 3500); } return; }
  if (b.id === "signOut") { closeSheet(); await store.signOut(); location.reload(); return; }
  if (b.id === "recheck") { boot(); return; }
  if (b.id === "demoToAdmin") { store.setViewAs("admin"); tab = "roster"; await boot(); toast("관리자 화면입니다. 명부 맨 위에서 승인해 보세요", 3500); return; }
  if (b.id === "endJoinDemo") { store.endJoinDemo(); store.setViewAs("admin"); tab = "home"; boot(); return; }
  if (b.id === "joinDemo") { store.startJoinDemo(); tab = "home"; boot(); return; }
  if (b.id === "cancelJoin") { await store.cancelJoin(); boot(); return; }
  if (!S) return;
  if (d.tab) { tab = d.tab; q = ""; render(); scrollTo(0, 0); return; }
  if (d.go) { tab = d.go; render(); scrollTo(0, 0); return; }
  if (b.id === "v-member" || b.id === "v-admin") { store.setViewAs(b.id === "v-admin" ? "admin" : "member"); await reload(); $("#root").innerHTML = ""; render(); return; }
  if (b.id === "demoReset") { sheet(`<b style="font-size:17px">시험판을 처음 상태로 되돌릴까요?</b><div class="muted">이 기기에서 눌러본 기록이 모두 지워집니다.</div><div class="row"><button class="btn grow" data-close>취소</button><button class="btn danger grow" id="doReset">되돌리기</button></div>`); return; }
  if (b.id === "doReset") { store.reset(); closeSheet(); await reload(); render(); toast("처음 상태로 되돌렸습니다"); return; }
  if (b.id === "hideInstall") { try { localStorage.setItem("silo-hide-install", "1"); } catch (_) { } render(); return; }
  if (b.id === "doInstall" && installEvt) { installEvt.prompt(); installEvt = null; return; }
  if (d.copy) { copyText(d.copy, d.copymsg || "복사했습니다"); return; }

  // 명부
  if (d.member) { memberSheet(d.member); return; }
  if (b.id === "saveProfile") {
    const raw = $("#myphone").value.replace(/[^0-9]/g, "");
    if (raw && !/^01[0-9]{8,9}$/.test(raw)) return toast("휴대폰 번호 10~11자리를 입력하세요");
    const p = { phone: fmtPhone(raw), cls: $("#mycls").value.trim(), area: $("#myarea").value.trim() };
    closeSheet(); act(() => store.updateMyProfile(p), "저장했습니다"); return;
  }
  if (d.kick) {
    const m = S.members.find(x => x.id === d.kick), pre = d.reason || "본인 요청";
    sheet(`<b style="font-size:17px">${esc(m.name)} 회원을 탈퇴 처리할까요?</b><div class="muted">사유를 고르세요. 탈퇴하면 명부·회비·모임 명단에서 빠지고 앱에 들어올 수 없습니다. 실수라면 명부 아래 "탈퇴한 회원"에서 되돌릴 수 있습니다.</div>
    <div class="seg" role="group" aria-label="탈퇴 사유">${["본인 요청", "회비 3개월 미납", "기타"].map(r => `<button class="why" data-why="${r}" aria-pressed="${r === pre}">${r}</button>`).join("")}</div>
    <div class="row"><button class="btn grow" data-close>취소</button><button class="btn danger grow" id="confirmKick" data-id="${m.id}">탈퇴 처리</button></div>`); return;
  }
  if (d.why) { document.querySelectorAll(".why").forEach(x => x.setAttribute("aria-pressed", x === b)); return; }
  if (b.id === "confirmKick") { const w = document.querySelector('.why[aria-pressed="true"]')?.dataset.why || "기타"; closeSheet(); act(() => store.removeMember(d.id, w), "탈퇴 처리했습니다"); return; }
  if (d.restore) { act(() => store.restoreMember(d.restore), "되돌렸습니다"); return; }
  if (d.unlink) { closeSheet(); act(() => store.unlinkMember(d.unlink), "연결을 풀었습니다. 본인이 다시 로그인해 이름을 고르면 됩니다"); return; }
  if (d.approveJoin) {
    const r = S.requests.find(x => x.id === d.approveJoin), nm = r ? nameOf(r.member_id) : "";
    await act(() => store.approveJoin(d.approveJoin), "승인했습니다");
    if (store.mode === "demo" && nm) sheet(`<b style="font-size:17px">${esc(nm)}님을 승인했습니다</b><div class="muted">이제 ${esc(nm)}님 휴대폰에서는 "안녕하세요, ${esc(nm)}님" 화면이 열리고 모임·회비·사진을 쓸 수 있습니다.</div><div class="row"><button class="btn grow" data-close>닫기</button><button class="btn primary grow" id="demoSeeMember" data-id="${r.member_id}">${esc(nm)}님 화면 보기</button></div>`);
    return;
  }
  if (b.id === "demoSeeMember") { closeSheet(); store.setViewAs("member"); await store.init(); tab = "home"; await reload(); $("#root").innerHTML = ""; render(); return; }
  if (d.rejectJoin) { act(() => store.rejectJoin(d.rejectJoin), "거절했습니다"); return; }
  if (b.id === "addMember") {
    sheet(`<b style="font-size:17px">회원 추가</b><label class="field">이름<input id="nm" maxlength="10"></label><div class="row"><button class="btn grow" data-close>취소</button><button class="btn primary grow" id="saveMember">추가</button></div>`);
    $("#saveMember").onclick = () => { const n = $("#nm").value.trim(); if (!n) return toast("이름을 입력하세요"); closeSheet(); act(() => store.addMember(n), `${n} 회원을 추가했습니다`); }; return;
  }
  if (b.id === "handover") {
    const rot = S.settings.rotation || [], nxt = rot.find(r => r.st === "다음 차례");
    sheet(`<b style="font-size:17px">다음 총무 지정</b><div class="muted">순번표에만 올라갑니다. 실제로 권한을 넘길 때는 관리자가 그 회원을 눌러 "지금 총무로 넘기기"를 누르세요.</div>
    <label class="field">다음 총무<select id="nx"><option value="미정">미정</option>${active().filter(m => m.role === "member").map(m => `<option ${nxt && nxt.name === m.name ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></label>
    <div class="row"><button class="btn grow" data-close>취소</button><button class="btn primary grow" id="saveNext">저장</button></div>`);
    $("#saveNext").onclick = () => { const n = $("#nx").value; const r2 = rot.map(r => r.st === "다음 차례" ? { ...r, name: n } : r); if (!r2.some(r => r.st === "다음 차례")) r2.push({ yr: "다음", name: n, st: "다음 차례" }); closeSheet(); act(() => store.updateSettings({ rotation: r2 }), "순번표를 저장했습니다"); };
    return;
  }
  if (d.maketreas) {
    const m = S.members.find(x => x.id === d.maketreas);
    sheet(`<b style="font-size:17px">${esc(m.name)}님에게 총무를 넘길까요?</b><div class="muted">지금 총무는 일반 회원이 되고, ${esc(m.name)}님이 회비·공지·일정 관리 권한을 갖습니다. 순번표도 함께 바뀝니다.</div>
    <div class="row"><button class="btn grow" data-close>취소</button><button class="btn primary grow" id="doTreas">넘기기</button></div>`);
    $("#doTreas").onclick = () => {
      const y = new Date().getFullYear(), rot = S.settings.rotation || [];
      const r2 = [...rot.filter(r => r.st !== "다음 차례").map(r => r.st === "현재 총무" ? { ...r, st: "지난 임기" } : r), { yr: `${y}~${y + 2}`, name: m.name, st: "현재 총무" }, { yr: `${y + 3}~${y + 5}`, name: "미정", st: "다음 차례" }];
      closeSheet(); act(async () => { await store.setTreasurer(m.id); await store.updateSettings({ rotation: r2 }); }, "총무를 넘겼습니다");
    };
    return;
  }

  // 모임
  if (d.vote) { act(() => store.toggleVote(d.vote)); return; }
  if (b.id === "newPoll") { pollSheet(); return; }
  if (d.closepoll) { closePollSheet(d.closepoll); return; }
  if (d.delpoll) { sheet(`<b style="font-size:17px">이 투표를 지울까요?</b><div class="muted">투표 기록도 함께 지워집니다.</div><div class="row"><button class="btn grow" data-close>취소</button><button class="btn danger grow" id="doDelPoll">삭제</button></div>`); $("#doDelPoll").onclick = () => { closeSheet(); act(() => store.deletePoll(d.delpoll), "투표를 지웠습니다"); }; return; }
  if (b.id === "newMeet") { meetSheet(); return; }
  if (d.rsvp) { act(() => store.setRsvp(d.rsvp, d.ans), `'${d.ans}'으로 응답했습니다`); return; }
  if (d.delmeet) { sheet(`<b style="font-size:17px">이 일정을 지울까요?</b><div class="muted">참석 응답도 함께 지워집니다.</div><div class="row"><button class="btn grow" data-close>취소</button><button class="btn danger grow" id="doDelMeet">삭제</button></div>`); $("#doDelMeet").onclick = () => { closeSheet(); act(() => store.deleteMeeting(d.delmeet), "일정을 지웠습니다"); }; return; }

  // 회비
  if (d.ym) { const nx = ymAdd(duesYm, +d.ym); duesYm = nx; duesYear = nx.slice(0, 4); render(); return; }
  if (d.year) { duesYear = String(+duesYear + +d.year); render(); return; }
  if (d.pay) { const v = (S.dues[d.pay] || {})[duesYm]; const nv = v === undefined || v === null ? true : v === true ? false : null; act(() => store.setDues(d.pay, duesYm, nv)); return; }
  if (b.id === "allPaid") { const ids = active().filter(m => (S.dues[m.id] || {})[duesYm] === undefined).map(m => m.id); if (!ids.length) return toast("확인 전인 회원이 없습니다"); act(async () => { for (const id of ids) await store.setDues(id, duesYm, true); }, `${ids.length}명을 입금 확인했습니다`); return; }
  if (b.id === "editSettings") { settingsSheet(); return; }
  if (b.id === "csv") { downloadCsv(); return; }

  // 사진
  if (d.pic) { photoSheet(d.pic); return; }
  if (d.delphoto) { closeSheet(); act(() => store.deletePhoto(d.delphoto), "사진을 지웠습니다"); return; }

  // 소식
  if (b.id === "write") { noticeSheet(); return; }
  if (b.id === "report") { reportSheet(); return; }
  if (d.approve) { act(() => store.approveEvent(d.approve), "확인하고 올렸습니다"); return; }
  if (d.delevent) { act(() => store.deleteEvent(d.delevent), "지웠습니다"); return; }
  if (d.delnotice) { act(() => store.deleteNotice(d.delnotice), "공지를 지웠습니다"); return; }
});
document.addEventListener("change", e => {
  if (!["camq", "homeup"].includes(e.target.id)) return;
  const fs = [...e.target.files]; if (!fs.length) return;
  act(() => store.uploadPhotos(fs), `사진 ${fs.length}장을 올렸습니다`);
});
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; if (S && tab === "home") render(); });
document.addEventListener("visibilitychange", async () => { if (document.visibilityState === "visible" && S && store.mode === "live" && !$("#overlay").innerHTML) { try { await reload(); render(); } catch (_) { } } });

// ───────── 시작 ─────────
async function boot() {
  S = null;
  try {
    store ||= await createStore();
    const mv = location.hash.match(/^#move=(.+)$/);
    if (mv) {
      history.replaceState(null, "", location.pathname + location.search);
      try { await store.useMoveCode(decodeURIComponent(mv[1])); toast("가입 정보를 옮겼습니다"); }
      catch (e) { toast("옮기지 못했습니다: " + e.message, 4000); }
    }
    const st = await store.init();
    if (st.state === "signedOut") return showSignedOut();
    if (st.state === "none") return showPick(st.kakaoName);
    if (st.state === "pending") return showPending(st.name);
    if (st.state === "removed") return showRemoved(st.name);
    await reload(); $("#root").innerHTML = ""; render();
  } catch (e) {
    console.error(e);
    gate(`<section class="card"><b>앱을 여는 중 문제가 생겼습니다</b><div class="muted">${esc(e.message || e)}</div><button class="btn primary" id="recheck">다시 시도</button></section>`);
  }
}
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => { });
boot();
