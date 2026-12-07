// 데이터 저장 담당. 서버(Supabase)가 설정돼 있으면 서버에, 아니면 이 휴대폰(시험판)에 저장합니다.
// 화면 코드(app.js)는 어느 쪽이든 같은 함수만 부릅니다.

const NAMES = ["강수연","고상섬","고우석","공병일","김동연","김명규","김종현","박태용","심경한","연정환","오호영","유경태","이교은","이재승","임정곤","조형권","허격"];
const ROLE = { "고우석": "admin", "오호영": "treasurer" };
const DEFAULT_SETTINGS = {
  dues_amount: 20000, dues_day: 25, start_ym: "2027-01",
  bank_name: "", account_no: "", account_holder: "오호영",
  rotation: [{ yr: "2027~2029", name: "오호영", st: "현재 총무" }, { yr: "2030~2032", name: "미정", st: "다음 차례" }]
};

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

// 사진은 올리기 전에 줄여서 용량을 아낍니다 (긴 변 1600px, JPEG)
export async function shrinkImage(file, max = 1600) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || file), "image/jpeg", 0.85));
  } catch (_) { return file; }
}

// ───────────────── 시험판 (서버 없음, 이 기기에만 저장) ─────────────────
function demoStore() {
  const KEY = "silo-demo-v1";
  let db;
  const blank = () => ({
    members: NAMES.map(n => ({ id: uid(), name: n, phone: "", cls: "", area: "", role: ROLE[n] || "member", status: "active", removed_reason: null, linked: true })),
    settings: structuredClone(DEFAULT_SETTINGS),
    dues: {}, polls: [], meetings: [], notices: [], events: [], photos: [], requests: [], viewAs: "admin"
  });
  try { db = JSON.parse(localStorage.getItem(KEY)) || blank(); } catch (_) { db = blank(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (_) { /* 저장 공간 부족 등 */ } };
  const byName = n => db.members.find(m => m.name === n);
  const meId = () => db.viewAs === "admin" ? byName("고우석").id
    : (db.joinDemo && db.joinDemo.member_id && db.members.find(m => m.id === db.joinDemo.member_id && m.linked)) ? db.joinDemo.member_id
    : (db.members.find(m => m.status === "active" && m.role === "member") || byName("강수연")).id;
  const me = () => db.members.find(m => m.id === meId());
  const isStaff = () => ["admin", "treasurer"].includes(me().role);
  const guardAdmin = id => { const t = db.members.find(m => m.id === id); if (t && t.role === "admin" && me().role !== "admin") throw new Error("관리자 계정은 관리자만 수정할 수 있습니다"); };
  const mustStaff = () => { if (!isStaff()) throw new Error("권한이 없습니다"); };

  return {
    mode: "demo",
    async init() {
      const j = db.joinDemo;
      if (!j || db.viewAs === "admin") return { state: "linked" };
      if (j.stage === "pending") { const m = db.members.find(x => x.id === j.member_id); if (m && m.linked) { db.joinDemo = { stage: "approved", member_id: m.id }; save(); return { state: "linked" }; } return { state: "pending", member_id: j.member_id, name: m?.name }; }
      if (j.stage === "approved") return { state: "linked" };
      return { state: j.stage };
    },
    // 가입 과정 체험: 새 회원이 처음 들어오는 과정을 그대로 보여줌
    startJoinDemo() {
      db.members.forEach(m => { if (m.role === "member") m.linked = false; });
      db.requests = []; db.joinDemo = { stage: "signedOut" }; db.viewAs = "member"; save();
    },
    joinDemoState() { return db.joinDemo; },
    endJoinDemo() { db.joinDemo = null; save(); },
    async signIn() { db.joinDemo = { stage: "none" }; save(); },
    async unclaimed() { return db.members.filter(m => !m.linked && m.status === "active").map(m => ({ id: m.id, name: m.name })); },
    async requestJoin(memberId, memo) {
      db.requests = db.requests.filter(r => r.member_id !== memberId);
      db.requests.push({ id: uid(), member_id: memberId, kakao_name: memo || "", created_at: new Date().toISOString() });
      db.joinDemo = { stage: "pending", member_id: memberId }; save(); return "pending";
    },
    async cancelJoin() { const j = db.joinDemo; if (j) db.requests = db.requests.filter(r => r.member_id !== j.member_id); db.joinDemo = { stage: "none" }; save(); },
    viewAs() { return db.viewAs; },
    setViewAs(v) { db.viewAs = v; save(); },
    reset() { db = blank(); save(); },
    async load() {
      const m = me();
      return {
        me: m.id,
        members: structuredClone(db.members),
        settings: structuredClone(db.settings),
        dues: isStaff() ? structuredClone(db.dues) : { [m.id]: structuredClone(db.dues[m.id] || {}) },
        duesTotal: Object.values(db.dues).reduce((s, r) => s + Object.values(r).filter(v => v === true).length, 0) * db.settings.dues_amount,
        polls: structuredClone(db.polls),
        meetings: structuredClone(db.meetings),
        notices: structuredClone(db.notices),
        events: structuredClone(db.events.filter(e => e.status === "approved" || isStaff() || e.reported_by === m.id)),
        photos: structuredClone(db.photos),
        requests: isStaff() ? structuredClone(db.requests) : []
      };
    },
    async updateMyProfile(p) { Object.assign(me(), { phone: p.phone || "", cls: p.cls || "", area: p.area || "" }); save(); },
    async setDues(memberId, ym, val) { mustStaff(); const r = db.dues[memberId] ||= {}; if (val === null) delete r[ym]; else r[ym] = val; save(); },
    async removeMember(id, reason) { mustStaff(); guardAdmin(id); Object.assign(db.members.find(m => m.id === id), { status: "removed", removed_reason: reason }); save(); },
    async restoreMember(id) { mustStaff(); Object.assign(db.members.find(m => m.id === id), { status: "active", removed_reason: null }); save(); },
    async addMember(name) { mustStaff(); if (byName(name)) throw new Error("이미 있는 이름입니다"); db.members.push({ id: uid(), name, phone: "", cls: "", area: "", role: "member", status: "active", linked: false }); save(); },
    async unlinkMember(id) { mustStaff(); guardAdmin(id); db.members.find(m => m.id === id).linked = false; save(); },
    async setTreasurer(id) {
      mustStaff(); const t = db.members.find(m => m.id === id); guardAdmin(id);
      db.members.forEach(m => { if (m.role === "treasurer") m.role = "member"; }); t.role = "treasurer"; save();
    },
    async updateSettings(p) { mustStaff(); Object.assign(db.settings, p); save(); },
    async createPoll({ title, deadline, options }) {
      mustStaff();
      db.polls.unshift({ id: uid(), title, deadline, closed_option: null, created_at: new Date().toISOString(),
        options: options.map((o, i) => ({ id: uid(), label: o.label, day: o.day, sort: i, votes: [] })) });
      save();
    },
    async deletePoll(id) { mustStaff(); db.polls = db.polls.filter(p => p.id !== id); save(); },
    async toggleVote(optionId) {
      const mid = meId();
      for (const p of db.polls) for (const o of p.options) if (o.id === optionId) {
        const i = o.votes.indexOf(mid); i >= 0 ? o.votes.splice(i, 1) : o.votes.push(mid);
      }
      save();
    },
    async closePoll(pollId, optionId, { time, place }) {
      mustStaff(); const p = db.polls.find(x => x.id === pollId); const o = p.options.find(x => x.id === optionId);
      p.closed_option = optionId;
      db.meetings.unshift({ id: uid(), title: p.title, day: o.day, time, place, poll_id: pollId, rsvp: {}, created_at: new Date().toISOString() });
      save();
    },
    async createMeeting({ title, day, time, place }) { mustStaff(); db.meetings.unshift({ id: uid(), title, day, time, place, poll_id: null, rsvp: {}, created_at: new Date().toISOString() }); save(); },
    async deleteMeeting(id) { mustStaff(); db.meetings = db.meetings.filter(m => m.id !== id); save(); },
    async setRsvp(meetingId, answer) { db.meetings.find(m => m.id === meetingId).rsvp[meId()] = answer; save(); },
    async postNotice({ title, body, pinned }) { mustStaff(); db.notices.unshift({ id: uid(), title, body, pinned, author: meId(), created_at: new Date().toISOString() }); save(); },
    async deleteNotice(id) { mustStaff(); db.notices = db.notices.filter(n => n.id !== id); save(); },
    async reportEvent({ kind, who, body }) {
      db.events.unshift({ id: uid(), kind, who, body, status: isStaff() ? "approved" : "pending", reported_by: meId(), created_at: new Date().toISOString() }); save();
      return isStaff() ? "approved" : "pending";
    },
    async approveEvent(id) { mustStaff(); db.events.find(e => e.id === id).status = "approved"; save(); },
    async deleteEvent(id) { mustStaff(); db.events = db.events.filter(e => e.id !== id); save(); },
    async uploadPhotos(files) {
      for (const f of files) {
        const b = await shrinkImage(f, 900); // 시험판은 이 기기 저장 공간이 작아서 더 작게
        const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
        db.photos.unshift({ id: uid(), url, uploader: meId(), created_at: new Date().toISOString() });
      }
      const before = JSON.stringify(db).length; save();
      if (before > 4.5e6) throw new Error("시험판 저장 공간이 거의 찼습니다. 사진 몇 장을 지워주세요");
    },
    async deletePhoto(id) { const p = db.photos.find(x => x.id === id); if (!isStaff() && p.uploader !== meId()) throw new Error("본인이 올린 사진만 지울 수 있습니다"); db.photos = db.photos.filter(x => x.id !== id); save(); },
    async approveJoin(id) {
      mustStaff(); const r = db.requests.find(x => x.id === id); if (!r) throw new Error("요청이 없습니다");
      const m = db.members.find(x => x.id === r.member_id); if (m.linked) throw new Error("이미 다른 사람과 연결된 이름입니다");
      m.linked = true; db.requests = db.requests.filter(x => x.id !== id); save();
    },
    async rejectJoin(id) { mustStaff(); db.requests = db.requests.filter(x => x.id !== id); save(); },
    async signOut() { },
    async moveToken() { return ""; },
    async useMoveCode() { throw new Error("시험판에서는 옮기기를 쓸 수 없습니다"); }
  };
}

// ───────────────── 실제 서버 (Supabase) ─────────────────
async function liveStore(cfg) {
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm");
  const sb = createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY, { auth: { persistSession: true, detectSessionInUrl: true, flowType: "pkce" } });
  let status = null, memberId = null, role = null;
  const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  const staff = () => role === "admin" || role === "treasurer";

  return {
    mode: "live", sb, login: cfg.LOGIN || "simple",
    async init() {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return { state: "signedOut" };
      status = ok(await sb.rpc("my_status"));
      memberId = status.member_id || null;
      return { ...status, kakaoName: session.user.user_metadata?.name || session.user.user_metadata?.full_name || "" };
    },
    async signIn() {
      if ((cfg.LOGIN || "simple") !== "kakao") { ok(await sb.auth.signInAnonymously()); location.reload(); return; }
      const redirectTo = location.origin + location.pathname;
      ok(await sb.auth.signInWithOAuth({ provider: "kakao", options: { redirectTo, scopes: "profile_nickname profile_image" } }));
    },
    async signOut() { await sb.auth.signOut(); },
    // 다른 창(브라우저·홈 화면 아이콘)으로 가입 상태 옮기기: 이 창은 로그인 기록만 지우고(서버 세션은 유지) 열쇠를 넘김
    async moveToken() {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return "";
      sb.auth.stopAutoRefresh();
      Object.keys(localStorage).filter(k => k.startsWith("sb-")).forEach(k => localStorage.removeItem(k));
      return session.refresh_token;
    },
    async useMoveCode(code) {
      code = String(code || "").replace(/\s/g, "");
      if (!code) throw new Error("옮기기 코드가 비어 있습니다");
      Object.keys(localStorage).filter(k => k.startsWith("sb-")).forEach(k => localStorage.removeItem(k));
      ok(await sb.auth.refreshSession({ refresh_token: code }));
    },
    async unclaimed() { return ok(await sb.rpc("unclaimed_members")); },
    async requestJoin(memberIdPick, kakaoName) { return ok(await sb.rpc("request_join", { p_member: memberIdPick, p_kakao_name: kakaoName })); },
    async cancelJoin() { ok(await sb.from("join_requests").delete().not("id", "is", null)); },

    async load() {
      const [members, settings, dues, polls, opts, votes, meetings, rsvp, notices, events, photos, requests, total] = await Promise.all([
        sb.from("members").select("id,name,phone,cls,area,role,status,removed_reason,user_id").order("name"),
        sb.from("settings").select("*").eq("id", 1).single(),
        sb.from("dues").select("member_id,ym,paid"),
        sb.from("polls").select("*").order("created_at", { ascending: false }),
        sb.from("poll_options").select("*").order("sort"),
        sb.from("votes").select("*"),
        sb.from("meetings").select("*").order("day", { ascending: false }),
        sb.from("rsvp").select("*"),
        sb.from("notices").select("*").order("created_at", { ascending: false }),
        sb.from("events").select("*").order("created_at", { ascending: false }),
        sb.from("photos").select("*").order("created_at", { ascending: false }).limit(300),
        sb.from("join_requests").select("*").order("created_at"),
        sb.rpc("dues_total")
      ].map(p => p.then(ok)));
      const me = members.find(m => m.id === memberId);
      role = me ? me.role : null;
      const duesMap = {};
      dues.forEach(d => { (duesMap[d.member_id] ||= {})[d.ym] = d.paid; });
      const pollsFull = polls.map(p => ({ ...p, options: opts.filter(o => o.poll_id === p.id).map(o => ({ ...o, votes: votes.filter(v => v.option_id === o.id).map(v => v.member_id) })) }));
      const meetingsFull = meetings.map(m => ({ ...m, rsvp: Object.fromEntries(rsvp.filter(r => r.meeting_id === m.id).map(r => [r.member_id, r.answer])) }));
      let photoList = photos;
      if (photos.length) {
        const signed = ok(await sb.storage.from("photos").createSignedUrls(photos.map(p => p.path), 60 * 60 * 6));
        photoList = photos.map((p, i) => ({ ...p, url: signed[i]?.signedUrl || "" }));
      }
      return {
        me: memberId,
        members: members.map(m => ({ ...m, linked: !!m.user_id })),
        settings, dues: duesMap, duesTotal: total || 0,
        polls: pollsFull, meetings: meetingsFull, notices, events, photos: photoList, requests
      };
    },
    async updateMyProfile(p) { ok(await sb.rpc("update_my_profile", { p_phone: p.phone || "", p_cls: p.cls || "", p_area: p.area || "" })); },
    async setDues(member_id, ym, val) {
      if (val === null) ok(await sb.from("dues").delete().match({ member_id, ym }));
      else ok(await sb.from("dues").upsert({ member_id, ym, paid: val, updated_at: new Date().toISOString() }));
    },
    async removeMember(id, reason) { ok(await sb.from("members").update({ status: "removed", removed_reason: reason, removed_at: new Date().toISOString() }).eq("id", id)); },
    async restoreMember(id) { ok(await sb.from("members").update({ status: "active", removed_reason: null, removed_at: null }).eq("id", id)); },
    async addMember(name) { ok(await sb.from("members").insert({ name })); },
    async unlinkMember(id) { ok(await sb.rpc("unlink_member", { p_member: id })); },
    async setTreasurer(id) {
      ok(await sb.from("members").update({ role: "member" }).eq("role", "treasurer"));
      ok(await sb.from("members").update({ role: "treasurer" }).eq("id", id));
    },
    async updateSettings(p) { ok(await sb.from("settings").update(p).eq("id", 1)); },
    async createPoll({ title, deadline, options }) {
      const p = ok(await sb.from("polls").insert({ title, deadline: deadline || null }).select().single());
      ok(await sb.from("poll_options").insert(options.map((o, i) => ({ poll_id: p.id, label: o.label, day: o.day, sort: i }))));
    },
    async deletePoll(id) { ok(await sb.from("polls").delete().eq("id", id)); },
    async toggleVote(option_id) {
      const has = ok(await sb.from("votes").select("option_id").match({ option_id, member_id: memberId }));
      if (has.length) ok(await sb.from("votes").delete().match({ option_id, member_id: memberId }));
      else ok(await sb.from("votes").insert({ option_id, member_id: memberId }));
    },
    async closePoll(pollId, optionId, { time, place }) {
      const p = ok(await sb.from("polls").update({ closed_option: optionId }).eq("id", pollId).select().single());
      const o = ok(await sb.from("poll_options").select("*").eq("id", optionId).single());
      ok(await sb.from("meetings").insert({ title: p.title, day: o.day, time, place, poll_id: pollId }));
    },
    async createMeeting(m) { ok(await sb.from("meetings").insert(m)); },
    async deleteMeeting(id) { ok(await sb.from("meetings").delete().eq("id", id)); },
    async setRsvp(meeting_id, answer) { ok(await sb.from("rsvp").upsert({ meeting_id, member_id: memberId, answer })); },
    async postNotice({ title, body, pinned }) { ok(await sb.from("notices").insert({ title, body, pinned, author: memberId })); },
    async deleteNotice(id) { ok(await sb.from("notices").delete().eq("id", id)); },
    async reportEvent({ kind, who, body }) {
      const st = staff() ? "approved" : "pending";
      ok(await sb.from("events").insert({ kind, who, body, status: st, reported_by: memberId }));
      return st;
    },
    async approveEvent(id) { ok(await sb.from("events").update({ status: "approved" }).eq("id", id)); },
    async deleteEvent(id) { ok(await sb.from("events").delete().eq("id", id)); },
    async uploadPhotos(files) {
      for (const f of files) {
        const blob = await shrinkImage(f);
        const path = `${new Date().getFullYear()}/${uid()}.jpg`;
        ok(await sb.storage.from("photos").upload(path, blob, { contentType: "image/jpeg" }));
        ok(await sb.from("photos").insert({ path, uploader: memberId }));
      }
    },
    async deletePhoto(id) {
      const p = ok(await sb.from("photos").select("path").eq("id", id).single());
      ok(await sb.storage.from("photos").remove([p.path]));
      ok(await sb.from("photos").delete().eq("id", id));
    },
    async approveJoin(id) { ok(await sb.rpc("approve_join", { p_request: id })); },
    async rejectJoin(id) { ok(await sb.from("join_requests").delete().eq("id", id)); }
  };
}

export async function createStore() {
  const cfg = window.SILO_CONFIG || {};
  if (cfg.SUPABASE_URL && cfg.SUPABASE_KEY) return liveStore(cfg);
  return demoStore();
}
