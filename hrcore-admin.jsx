// hrcore-admin.jsx — Users · Roles & Permissions · Audit Logs · รับพนักงานจากระบบสรรหา
const { useState: useA1, useEffect: useAE1 } = React;

/* ================= Users (STEP 15) ================= */
function HRCUsers() {
  const [edit, setEdit] = useA1(null);
  const canManage = HRC.can("user.manage");
  const users = HRC.users || [];
  const empName = (id) => { const e = (HRC.employees || []).find((x) => x.id === id); return e ? e._fullName : null; };

  const columns = [
    { key: "name", label: "ผู้ใช้", render: (r) => (
      <div className="row" style={{ gap: 9 }}>
        <Avatar name={r.name} initials={(r.name || "?").trim()[0]} color={r.active ? "#2563eb" : "#94a3b8"} size={28} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 600 }}>{r.name}</div>
          <div className="muted" style={{ fontSize: 11.5 }}>{r.email}</div>
        </div>
      </div>) },
    { key: "role_code", label: "บทบาท", render: (r) => <Badge cls="b-blue">{r.role_code || "—"}</Badge> },
    { key: "employee_id", label: "ผูกกับพนักงาน", sortValue: (r) => empName(r.employee_id) || "",
      render: (r) => r.employee_id
        ? <span>{empName(r.employee_id) || r.employee_id}<span className="mono muted" style={{ fontSize: 11 }}> · {r.employee_id}</span></span>
        : <span style={{ color: "var(--red)" }}>ยังไม่ผูก</span> },
    { key: "auth_uid", label: "บัญชีล็อกอิน", align: "center", sortValue: (r) => (r.auth_uid ? 1 : 0),
      render: (r) => <Badge cls={r.auth_uid ? "b-green" : "b-amber"} dot>{r.auth_uid ? "มี" : "ยังไม่มี"}</Badge> },
    { key: "active", label: "สถานะ", align: "center", sortValue: (r) => (r.active ? 1 : 0),
      render: (r) => <Badge cls={r.active ? "b-green" : "b-gray"} dot>{r.active ? "ใช้งาน" : "ระงับ"}</Badge> },
  ];

  return (
    <div className="grid">
      <Crumb items={[{ label: "HR Core" }, { label: "ผู้ใช้ระบบ" }]} />
      <div className="page-head">
        <div><h1>ผู้ใช้ระบบ</h1><p>บัญชีผู้ใช้ต้องผูกกับพนักงานใน HR Core · ไม่เก็บข้อมูลพนักงานซ้ำ</p></div>
      </div>
      <Card>
        <DataTable rows={users} columns={columns} rowKey={(r) => r.id}
          onRowClick={canManage ? (r) => setEdit(r) : undefined}
          searchFields={["name", "email", "role_code", (r) => empName(r.employee_id) || ""]}
          filters={[{ key: "role", label: "บทบาท", options: [...new Set(users.map((u) => u.role_code).filter(Boolean))].map((c) => ({ value: c, label: c })), test: (r, v) => r.role_code === v }]}
          exportName="hr_core_users" emptyTitle="ไม่พบผู้ใช้" />
      </Card>
      {edit && <HRCUserForm user={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

/* ลบบัญชีผู้ใช้ — กันลบตัวเองและกันลบผู้ดูแลคนสุดท้ายจนไม่มีใครเข้าระบบได้ */
function HRCUserDelete({ user, onDone }) {
  const [busy, setBusy] = useA1(false);
  const [confirm, setConfirm] = useA1(false);
  const [err, setErr] = useA1("");

  const [adminCount, setAdminCount] = useA1(null);

  const me = (HRC.user || {}).email || "";
  const isSelf = String(user.email || "").toLowerCase() === String(me).toLowerCase();
  const userIsAdmin = ["admin", "hr"].indexOf(String(user.role || "").toLowerCase()) > -1 && user.active;

  // นับผู้ดูแลที่เปิดใช้งานอยู่จากฐานข้อมูลโดยตรง เพื่อกันลบจนไม่เหลือใครเข้าระบบได้
  useAE1(() => { (async () => {
    const { count } = await window.sb.from("app_users")
      .select("id", { count: "exact", head: true })
      .eq("active", true).in("role", ["admin", "hr"]);
    setAdminCount(typeof count === "number" ? count : null);
  })(); }, []);

  const isLastAdmin = userIsAdmin && adminCount !== null && adminCount <= 1;

  const blocker = isSelf ? "ลบบัญชีของตัวเองไม่ได้"
    : isLastAdmin ? "ลบไม่ได้ — นี่คือผู้ดูแลระบบที่เปิดใช้งานคนสุดท้าย ถ้าลบจะไม่มีใครเข้าจัดการระบบได้อีก"
    : "";

  const remove = async () => {
    setBusy(true); setErr("");
    const { error } = await window.sb.from("app_users").delete().eq("id", user.id);
    setBusy(false);
    if (error) { setErr("ลบไม่สำเร็จ: " + error.message); return; }
    await HRC.audit("ลบบัญชีผู้ใช้", "DELETE", "app_users", user.id, user, null);
    await HRC.load();
    toast("ลบบัญชี " + user.email + " แล้ว", "check");
    if (onDone) onDone();
  };

  return (
    <div style={{ marginTop: 4, paddingTop: 14, borderTop: "1px solid var(--border-2)" }}>
      <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6, color: "var(--danger, #e11d48)" }}>ลบบัญชีนี้</div>

      {err ? <div style={{ padding: "9px 12px", borderRadius: 9, background: "var(--red-soft, #fde8ec)",
                           color: "#be123c", fontSize: 12.5, marginBottom: 10 }}>{err}</div> : null}

      {blocker ? (
        <div className="muted" style={{ fontSize: 12.5, lineHeight: 1.8 }}>{blocker}</div>
      ) : !confirm ? (
        <div>
          <div className="muted" style={{ fontSize: 12.5, lineHeight: 1.8, marginBottom: 9 }}>
            ถ้าแค่พนักงานลาออก แนะนำให้<b>เอาเครื่องหมายถูก "เปิดใช้งานบัญชี" ออก</b>แทนการลบ —
            ตัดสิทธิ์ได้ทันทีเหมือนกัน แต่ประวัติว่าใครทำอะไรไว้จะยังอ่านออก<br />
            การลบเหมาะกับตอนรีเซ็ตระบบใหม่เท่านั้น
          </div>
          <button className="btn btn-ghost" style={{ color: "var(--danger, #e11d48)" }}
            onClick={() => setConfirm(true)} disabled={busy}>ลบบัญชีถาวร</button>
        </div>
      ) : (
        <div>
          <div style={{ fontSize: 12.5, lineHeight: 1.8, marginBottom: 9 }}>
            ยืนยันลบ <b>{user.email}</b> ถาวร? ย้อนกลับไม่ได้<br />
            <span className="muted">บัญชีล็อกอินใน Supabase Auth จะยังอยู่ แต่จะไม่มีสิทธิ์อะไรเลย (เห็นข้อมูล 0 รายการ)</span>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn btn-pri" style={{ background: "var(--danger, #e11d48)" }}
              onClick={remove} disabled={busy}>{busy ? "กำลังลบ…" : "ยืนยันลบถาวร"}</button>
            <button className="btn btn-ghost" onClick={() => setConfirm(false)} disabled={busy}>ยกเลิก</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ตั้งรหัสผ่านใหม่ / สร้างบัญชีล็อกอิน (17/12/2569 HR สั่ง) — เฉพาะ admin
   เรียก Edge Function admin-users (ใช้ service role ฝั่งเซิร์ฟเวอร์ · ตรวจว่าผู้เรียกเป็น admin ใน app_users อีกชั้น)
   ระบบไม่เก็บ/ไม่แสดงรหัสผ่านเดิม — ทำได้แค่ตั้งใหม่ แล้วแจ้งผู้ใช้ให้เปลี่ยนเองที่เมนู "เปลี่ยนรหัสผ่าน" */
function HRCUserPassword({ user, onPending }) {
  // ฝั่งเซิร์ฟเวอร์ยอมเฉพาะ app_users.role = admin → ซ่อนส่วนนี้จากบทบาทอื่น
  const isAdmin = String((HRC.user || {}).role || "").toLowerCase() === "admin";
  const hasLogin = !!user.auth_uid;
  const [pwd, setPwd] = useA1("");
  const [show, setShow] = useA1(false);
  const [busy, setBusy] = useA1(false);
  const [msg, setMsg] = useA1(null); // { ok, text }
  const [cur, setCur] = useA1(null);  // รหัสที่ admin ตั้งไว้ล่าสุด { status, password, set_by, set_at }
  const [sent, setSent] = useA1(false); // กดตั้งรหัสสำเร็จแล้วสำหรับรหัสในช่องนี้
  // แจ้งฟอร์มแม่ว่ามีรหัสพิมพ์ค้างแต่ยังไม่กด "ตั้งรหัสผ่านใหม่" — กันกด "บันทึก" ด้านล่างแล้วเข้าใจว่าตั้งรหัสแล้ว
  useAE1(() => { if (onPending) onPending(!!pwd && !sent); }, [pwd, sent]);
  // ดูรหัสที่ admin ตั้งให้ (17/12/2569 HR สั่ง) — ดูได้จนกว่าผู้ใช้จะเปลี่ยนรหัสเอง · ทุกครั้งที่ดูถูกบันทึกใน hr_audit_log
  const view = async () => {
    const { data, error } = await window.sb.rpc("admin_temp_pw_get", { p_app_user_id: String(user.id) });
    if (error) { setCur({ status: "error", text: error.message }); return; }
    setCur(data);
  };
  if (!isAdmin) return null;
  // สุ่มรหัส 10 ตัว ตัดตัวที่สับสนง่าย (0/O, 1/l/I)
  const gen = () => {
    const cs = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    const a = new Uint32Array(10); crypto.getRandomValues(a);
    setPwd(Array.from(a, (n) => cs[n % cs.length]).join("")); setShow(true); setMsg(null); setSent(false);
  };
  const run = async () => {
    if (pwd.length < 8) { setMsg({ ok: false, text: "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร" }); return; }
    if (!window.confirm((hasLogin ? "ตั้งรหัสผ่านใหม่ให้ " : "สร้างบัญชีล็อกอินให้ ") + user.email + " ?\nรหัสเดิมจะใช้ไม่ได้ทันที")) return;
    setBusy(true); setMsg(null);
    const { data, error } = await window.sb.functions.invoke("admin-users", {
      body: { action: hasLogin ? "reset_password" : "provision", app_user_id: user.id, password: pwd },
    });
    setBusy(false);
    if (error || !data || !data.ok) { setMsg({ ok: false, text: (data && data.error) || (error && error.message) || "ดำเนินการไม่สำเร็จ" }); return; }
    // บันทึกว่าใครตั้งรหัสให้ใคร (ไม่เก็บตัวรหัสผ่าน)
    await HRC.audit(hasLogin ? "ตั้งรหัสผ่านใหม่ให้ผู้ใช้" : "สร้างบัญชีล็อกอินให้ผู้ใช้", "UPDATE", "app_users", user.id, null, { email: user.email });
    if (!hasLogin) await HRC.load();
    setCur(null); setSent(true);
    setMsg({ ok: true, text: (hasLogin ? "ตั้งรหัสผ่านใหม่แล้ว" : "สร้างบัญชีล็อกอินแล้ว") + " — จดรหัสด้านบนส่งให้ผู้ใช้ แล้วแนะนำให้เปลี่ยนเองที่เมนู \"เปลี่ยนรหัสผ่าน\"" });
  };
  return (
    <div style={{ paddingTop: 14, borderTop: "1px solid var(--border-2)" }}>
      <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>{hasLogin ? "ตั้งรหัสผ่านใหม่" : "สร้างบัญชีล็อกอิน"}</div>
      <div className="muted" style={{ fontSize: 12, lineHeight: 1.7, marginBottom: 9 }}>
        {hasLogin ? "ใช้เมื่อผู้ใช้ลืมรหัสผ่าน · รหัสที่แอดมินตั้งจะดูย้อนหลังได้จนกว่าผู้ใช้จะเปลี่ยนเอง" : "บัญชีนี้ยังล็อกอินไม่ได้ · ตั้งรหัสผ่านเพื่อเปิดให้ล็อกอิน"}
        {/@staff\.bwp\.co\.th$/i.test(user.email || "") ? " · บัญชีผู้ประเมินรายบุคคล: ล็อกอินด้วยรหัสพนักงาน + รหัสผ่านนี้" : ""}
      </div>
      {hasLogin && (
        <div style={{ marginBottom: 10, padding: "9px 12px", borderRadius: 9, background: "var(--surface-2, #f4f6fb)", fontSize: 12.5, lineHeight: 1.7 }}>
          <div className="between">
            <span>รหัสผ่านปัจจุบัน (ที่แอดมินตั้งให้)</span>
            {!cur || cur.status === "error"
              ? <button className="btn btn-ghost btn-sm" type="button" onClick={view}><Icon name="eye" size={13} />ดูรหัส</button>
              : <button className="btn btn-ghost btn-sm" type="button" onClick={() => setCur(null)}>ซ่อน</button>}
          </div>
          {cur && cur.status === "ok" && (<>
            <div className="row" style={{ gap: 8, marginTop: 4 }}>
              <b className="mono" style={{ fontSize: 15, letterSpacing: ".5px" }}>{cur.password}</b>
              <button className="btn btn-ghost btn-sm" type="button" onClick={() => { try { navigator.clipboard.writeText(cur.password); toast("คัดลอกรหัสแล้ว", "check"); } catch (e) {} }}>คัดลอก</button>
            </div>
            <div className="muted" style={{ fontSize: 11.5 }}>ตั้งโดย {cur.set_by || "—"} · {cur.set_at ? new Date(cur.set_at).toLocaleString("th-TH") : ""}</div>
          </>)}
          {cur && cur.status === "none" && <div className="muted">ไม่มีรหัสที่แอดมินตั้งไว้ — ผู้ใช้ตั้งรหัสเอง หรือตั้งก่อนมีระบบนี้ (ระบบดูรหัสที่ผู้ใช้ตั้งเองไม่ได้) · ถ้าผู้ใช้ลืม ให้ตั้งใหม่ด้านล่าง</div>}
          {cur && cur.status === "changed" && <div className="muted">ผู้ใช้เปลี่ยนเป็นรหัสของตัวเองแล้ว — ดูไม่ได้ (ถ้าผู้ใช้ลืม ให้ตั้งใหม่ด้านล่าง)</div>}
          {cur && cur.status === "error" && <div style={{ color: "#be123c" }}>{cur.text}</div>}
        </div>
      )}
      <div className="row" style={{ gap: 7 }}>
        <input className="input mono" type={show ? "text" : "password"} value={pwd} placeholder="อย่างน้อย 8 ตัวอักษร" autoComplete="new-password"
          onChange={(e) => { setPwd(e.target.value); setMsg(null); setSent(false); }} style={{ flex: 1 }} />
        <button className="btn btn-ghost btn-sm" type="button" onClick={() => setShow(!show)}>{show ? "ซ่อน" : "แสดง"}</button>
        <button className="btn btn-ghost btn-sm" type="button" onClick={gen}>สุ่มให้</button>
      </div>
      <button className="btn btn-soft" style={{ marginTop: 9 }} onClick={run} disabled={busy || !pwd}>
        <Icon name="lock" size={14} />{busy ? "กำลังบันทึก…" : hasLogin ? "ตั้งรหัสผ่านใหม่" : "สร้างบัญชีล็อกอิน"}</button>
      {msg && <div style={{ marginTop: 9, padding: "9px 12px", borderRadius: 9, fontSize: 12.5, lineHeight: 1.6,
        background: msg.ok ? "var(--green-soft, #e7f6ec)" : "var(--red-soft, #fde8ec)", color: msg.ok ? "#15803d" : "#be123c" }}>{msg.text}</div>}
    </div>
  );
}

function HRCUserForm({ user, onClose }) {
  const [roleCode, setRoleCode] = useA1(user.role_code || "EMPLOYEE");
  const [empId, setEmpId] = useA1(user.employee_id || "");
  const [active, setActive] = useA1(!!user.active);
  const [scope, setScope] = useA1(Array.isArray(user.dept_scope) ? user.dept_scope : []);
  const [roles, setRoles] = useA1([]);
  const [busy, setBusy] = useA1(false);
  const [err, setErr] = useA1("");
  const [pwdPending, setPwdPending] = useA1(false);

  useAE1(() => { (async () => {
    const { data } = await window.sb.from("roles").select("*").order("rank");
    setRoles(data || []);
  })(); }, []);

  const save = async () => {
    if (pwdPending) { setErr("มีรหัสผ่านที่พิมพ์ไว้แต่ยังไม่ได้ตั้ง — กดปุ่ม \"ตั้งรหัสผ่านใหม่\" ในส่วนตั้งรหัสผ่านก่อน (ปุ่ม บันทึก ใช้บันทึกสิทธิ์เท่านั้น)"); toast("ยังไม่ได้ตั้งรหัสผ่าน — กดปุ่ม ตั้งรหัสผ่านใหม่ ก่อน", "x"); return; }
    setErr(""); setBusy(true);
    // ⚠️ ต้องเขียน role คู่กับ role_code เสมอ
    // เพราะฟังก์ชันสิทธิ์ในฐานข้อมูล (app_role, in_my_scope, is_hr_admin, can_see_employee)
    // อ่านจากคอลัมน์ role ตัวเล็กเท่านั้น ถ้าเขียนแค่ role_code สิทธิ์จริงจะไม่เปลี่ยนตาม
    const ROLE_OF = {
      SUPER_ADMIN: "admin", HR_ADMIN: "admin", HR: "hr",
      MANAGER: "manager", SUPERVISOR: "supervisor", VIEWER: "viewer", EMPLOYEE: "viewer",
    };
    const allAccess = ["SUPER_ADMIN", "HR_ADMIN", "HR"].indexOf(roleCode) > -1;
    const before = { role: user.role, role_code: user.role_code, employee_id: user.employee_id,
                     active: user.active, dept_scope: user.dept_scope };
    const after = { role: ROLE_OF[roleCode] || "viewer", role_code: roleCode,
                    employee_id: empId || null, active,
                    dept_scope: allAccess ? null : (scope.length ? scope : null) };
    const { error } = await window.sb.from("app_users").update(after).eq("id", user.id);
    setBusy(false);
    if (error) { setErr("บันทึกไม่สำเร็จ: " + error.message); return; }
    await HRC.audit("แก้ไขสิทธิ์ผู้ใช้", "UPDATE", "app_users", user.id, before, after);
    await HRC.load(); toast("บันทึกผู้ใช้แล้ว", "check"); onClose();
  };

  return (
    <HRCDrawer title="แก้ไขผู้ใช้ระบบ" sub={user.email} onClose={onClose} width={460}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose} disabled={busy}>ยกเลิก</button>
        <button className="btn btn-pri" onClick={save} disabled={busy}><Icon name="check" size={15} />{busy ? "กำลังบันทึก…" : "บันทึก"}</button>
      </>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {err && <div style={{ padding: "10px 13px", borderRadius: 10, background: "var(--red-soft)", color: "#be123c", fontSize: 13 }}>{err}</div>}
        <div className="field"><label>บทบาท (Role)</label>
          <select className="select" value={roleCode} onChange={(e) => setRoleCode(e.target.value)}>
            {roles.map((r) => <option key={r.code} value={r.code}>{r.code} · {r.name}</option>)}
          </select></div>
        <div className="field"><label>ผูกกับพนักงาน</label>
          <select className="select" value={empId} onChange={(e) => setEmpId(e.target.value)}>
            <option value="">— ไม่ผูก —</option>
            {(HRC.employees || []).map((e) => <option key={e.id} value={e.id}>{e.employee_code} · {e._fullName}</option>)}
          </select>
          <span className="muted" style={{ fontSize: 11.5 }}>ข้อมูลพนักงานดึงจาก HR Core เท่านั้น ไม่เก็บซ้ำในบัญชีผู้ใช้</span>
        </div>
        <div className="field"><label>ขอบเขตหน่วยงานที่ดูแล</label>
          <div className="muted" style={{ fontSize: 11.5, marginBottom: 7, lineHeight: 1.7 }}>
            {["SUPER_ADMIN", "HR_ADMIN", "HR"].indexOf(roleCode) > -1
              ? "บทบาทนี้เห็นทั้งองค์กรอยู่แล้ว ไม่ต้องเลือกหน่วยงาน"
              : "ไม่เลือกเลย = เห็นเฉพาะหน่วยงานของตัวเอง · เลือกได้หลายหน่วยงานถ้าดูแลข้ามฝ่าย"}
          </div>
          {["SUPER_ADMIN", "HR_ADMIN", "HR"].indexOf(roleCode) > -1 ? null : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5,
                          maxHeight: 190, overflowY: "auto", border: "1px solid var(--border)",
                          borderRadius: 9, padding: 9 }}>
              {(HRC.departments || []).map((d) => (
                <label key={d.id} className="row" style={{ gap: 6, fontSize: 12.5, cursor: "pointer" }}>
                  <input type="checkbox" checked={scope.indexOf(d.id) > -1}
                    onChange={(e) => setScope(e.target.checked
                      ? scope.concat([d.id])
                      : scope.filter((x) => x !== d.id))}
                    style={{ width: 15, height: 15, accentColor: "var(--accent)" }} />
                  {d.short || d.name}
                </label>
              ))}
            </div>
          )}
        </div>
        <label className="row" style={{ gap: 9, fontSize: 13.5, cursor: "pointer" }}>
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} style={{ width: 16, height: 16, accentColor: "var(--accent)" }} />
          เปิดใช้งานบัญชี
        </label>
        <HRCUserPassword user={user} onPending={setPwdPending} />
        <HRCUserDelete user={user} onDone={onClose} />
      </div>
    </HRCDrawer>
  );
}

/* ================= Roles & Permissions (STEP 16) ================= */
function HRCRoles() {
  const [roles, setRoles] = useA1(null);
  const [perms, setPerms] = useA1([]);
  const [matrix, setMatrix] = useA1({});
  const [busy, setBusy] = useA1("");
  const canManage = HRC.can("role.manage");

  const reload = async () => {
    const [r, p, rp] = await Promise.all([
      window.sb.from("roles").select("*").order("rank"),
      window.sb.from("permissions").select("*").order("grp"),
      window.sb.from("role_permissions").select("*"),
    ]);
    setRoles(r.data || []); setPerms(p.data || []);
    const m = {}; (rp.data || []).forEach((x) => { m[x.role_code + "|" + x.permission_code] = true; });
    setMatrix(m);
  };
  useAE1(() => { reload(); }, []);

  const toggle = async (role, perm) => {
    if (!canManage) return;
    const key = role + "|" + perm, on = !!matrix[key];
    setBusy(key);
    const { error } = on
      ? await window.sb.from("role_permissions").delete().eq("role_code", role).eq("permission_code", perm)
      : await window.sb.from("role_permissions").insert({ role_code: role, permission_code: perm });
    setBusy("");
    if (error) { toast("ไม่สำเร็จ: " + error.message, "x"); return; }
    await HRC.audit((on ? "ถอน" : "ให้") + "สิทธิ์ " + perm + " แก่ " + role, "UPDATE", "role_permissions", role, { perm, had: on }, { perm, had: !on });
    setMatrix((p) => ({ ...p, [key]: !on }));
    await HRC.loadPermissions();
  };

  if (roles === null) return <LoadingState />;
  const groups = [...new Set(perms.map((p) => p.grp))];

  return (
    <div className="grid">
      <Crumb items={[{ label: "HR Core" }, { label: "บทบาทและสิทธิ์" }]} />
      <div className="page-head">
        <div><h1>บทบาทและสิทธิ์</h1><p>ตารางสิทธิ์ (RBAC) · ตรวจสอบซ้ำที่ฐานข้อมูลเสมอ</p></div>
      </div>
      {!canManage && (
        <div style={{ background: "var(--accent-soft)", color: "var(--accent-700)", borderRadius: 11, padding: "11px 15px", fontSize: 13 }}>
          <Icon name="lock" size={15} /> คุณดูได้อย่างเดียว — ต้องมีสิทธิ์ <b>role.manage</b> จึงจะแก้ไขได้
        </div>
      )}
      <Card>
        <CardHead title="ตารางสิทธิ์" sub={roles.length + " บทบาท · " + perms.length + " สิทธิ์"} />
        <div className="card-pad" style={{ overflowX: "auto" }}>
          <table className="tbl" style={{ minWidth: 760, fontSize: 12.5 }}>
            <thead><tr>
              <th scope="col" style={{ minWidth: 190 }}>สิทธิ์</th>
              {roles.map((r) => <th key={r.code} scope="col" style={{ textAlign: "center", whiteSpace: "nowrap" }}>{r.code}</th>)}
            </tr></thead>
            <tbody>
              {groups.map((g) => (
                <React.Fragment key={g}>
                  <tr><td colSpan={roles.length + 1} style={{ background: "var(--surface-2)", fontWeight: 700, fontSize: 11.5, textTransform: "uppercase", letterSpacing: ".05em", color: "var(--text-3)" }}>{g}</td></tr>
                  {perms.filter((p) => p.grp === g).map((p) => (
                    <tr key={p.code}>
                      <td><div style={{ fontWeight: 600 }}>{p.name}</div><div className="mono muted" style={{ fontSize: 10.5 }}>{p.code}</div></td>
                      {roles.map((r) => {
                        const key = r.code + "|" + p.code, on = !!matrix[key];
                        return (
                          <td key={r.code} style={{ textAlign: "center" }}>
                            <button aria-label={(on ? "ถอน" : "ให้") + "สิทธิ์"} disabled={!canManage || busy === key}
                              onClick={() => toggle(r.code, p.code)}
                              style={{ width: 24, height: 24, borderRadius: 7, cursor: canManage ? "pointer" : "default",
                                border: "1px solid " + (on ? "transparent" : "var(--border)"),
                                background: on ? "#16a34a" : "var(--surface)", color: "#fff", display: "grid", placeItems: "center" }}>
                              {on && <Icon name="check" size={13} />}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* ================= Audit Logs (STEP 18) ================= */
function HRCAudit() {
  const [rows, setRows] = useA1(null);
  const [err, setErr] = useA1("");
  const [detail, setDetail] = useA1(null);

  const reload = async () => {
    setErr("");
    const { data, error } = await window.sb.from("hr_audit_log").select("*").order("at", { ascending: false }).limit(400);
    if (error) { setErr(error.message); setRows([]); return; }
    setRows(data || []);
  };
  useAE1(() => { reload(); }, []);

  if (rows === null) return <LoadingState />;
  if (err) return <ErrorState text={err} onRetry={reload} />;

  const TYPE_CLS = { CREATE: "b-green", UPDATE: "b-blue", DELETE: "b-red", STATUS_CHANGE: "b-amber",
    UPLOAD: "b-teal", DOWNLOAD: "b-gray", LOGIN: "b-gray", LOGOUT: "b-gray" };

  const columns = [
    { key: "at", label: "เวลา", width: 150, render: (r) => <span className="mono" style={{ fontSize: 11.5 }}>{r.at ? new Date(r.at).toLocaleString("th-TH") : "—"}</span> },
    { key: "actor_email", label: "ผู้ทำ", render: (r) => <span style={{ fontSize: 12.5 }}>{r.actor_email || "ระบบ"}</span> },
    { key: "action_type", label: "ประเภท", align: "center",
      render: (r) => r.action_type ? <Badge cls={TYPE_CLS[r.action_type] || "b-gray"}>{r.action_type}</Badge> : <span className="muted">—</span> },
    { key: "action", label: "การกระทำ", render: (r) => <span style={{ fontWeight: 600, fontSize: 12.5 }}>{r.action}</span> },
    { key: "entity", label: "ข้อมูล", render: (r) => <span className="mono muted" style={{ fontSize: 11.5 }}>{r.entity || "—"}{r.entity_id ? " · " + r.entity_id : ""}</span> },
    { key: "diff", label: "", width: 60, sortable: false, export: false,
      render: (r) => (r.before || r.after) ? <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); setDetail(r); }}>ดู</button> : null },
  ];

  return (
    <div className="grid">
      <Crumb items={[{ label: "HR Core" }, { label: "บันทึกการใช้งาน" }]} />
      <div className="page-head">
        <div><h1>บันทึกการใช้งาน (Audit Log)</h1><p>บันทึกทุกการเปลี่ยนแปลงสำคัญ · แสดง 400 รายการล่าสุด</p></div>
        <button className="btn btn-ghost" onClick={reload}><Icon name="refresh" size={16} />รีเฟรช</button>
      </div>
      <HRCCleanupFiles />
      <Card>
        <DataTable rows={rows} columns={columns} rowKey={(r) => r.id} pageSize={30}
          searchFields={["actor_email", "action", "entity", "entity_id", "action_type"]}
          filters={[{ key: "type", label: "ประเภท", options: [...new Set(rows.map((r) => r.action_type).filter(Boolean))].map((t) => ({ value: t, label: t })), test: (r, v) => r.action_type === v }]}
          exportName="hr_core_audit" emptyTitle="ยังไม่มีบันทึก" />
      </Card>
      {detail && <AuditDetail row={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}

/* ===== ล้างไฟล์แนบกำพร้า (ไฟล์จากใบสมัครที่กรอกค้างไม่เสร็จ) ===== */
function HRCCleanupFiles() {
  const [busy, setBusy] = useA1(false);
  const [res, setRes] = useA1(null);
  const [err, setErr] = useA1("");

  const run = async (dryRun) => {
    setBusy(true); setErr(""); if (dryRun) setRes(null);
    const { data, error } = await window.sb.functions.invoke("cleanup-orphan-files", {
      body: { dry_run: dryRun },
    });
    setBusy(false);
    if (error || (data && data.error)) {
      setErr((data && data.error) || error.message || "เรียกใช้งานไม่สำเร็จ");
      return;
    }
    setRes(data);
    if (!dryRun) toast("ล้างไฟล์กำพร้า " + data.total_deleted + " ไฟล์แล้ว", "check");
  };

  return (
    <Card>
      <div className="card-pad">
        <div style={{ fontWeight: 700, marginBottom: 5 }}>ดูแลพื้นที่เก็บไฟล์</div>
        <p className="muted" style={{ fontSize: 12.5, lineHeight: 1.8, marginTop: 0 }}>
          ผู้สมัครที่อัปโหลดเอกสารแล้วปิดหน้าไปโดยไม่กดส่ง จะทิ้งไฟล์ค้างไว้โดยไม่มีใบสมัครอ้างถึง
          ปุ่มนี้จะหาไฟล์เหล่านั้นแล้วลบทิ้ง · <b>ตรวจก่อนเสมอ แล้วค่อยกดลบ</b><br />
          ระบบจะไม่แตะไฟล์ที่อัปโหลดภายใน 7 วันล่าสุด เพื่อกันลบของใบสมัครที่กำลังกรอกอยู่
        </p>

        {err ? (
          <div style={{ padding: "10px 13px", borderRadius: 10, background: "var(--red-soft, #fde8ec)",
                        color: "#be123c", fontSize: 12.5, marginBottom: 12 }}>{err}</div>
        ) : null}

        {res ? (
          <div style={{ padding: "11px 14px", borderRadius: 10, marginBottom: 12, fontSize: 12.5, lineHeight: 1.8,
                        background: res.dry_run ? "var(--accent-soft)" : "var(--green-soft, #e7f6ec)",
                        color: res.dry_run ? "var(--accent-700)" : "#15803d" }}>
            {res.dry_run
              ? <>พบไฟล์กำพร้า <b>{res.total_orphans}</b> ไฟล์ · รวม <b>{res.total_mb} MB</b>
                  {res.total_orphans > 0 ? " — กด “ลบไฟล์กำพร้า” เพื่อลบถาวร" : " — ไม่มีอะไรต้องลบ"}</>
              : <>ลบไปแล้ว <b>{res.total_deleted}</b> ไฟล์ · คืนพื้นที่ <b>{res.total_mb} MB</b></>}
            <br />
            <span className="muted" style={{ fontSize: 11.5 }}>
              เอกสาร {(res.by_bucket?.["applicant-docs"]?.["กำพร้า"]) ?? 0} ไฟล์ ·
              รูปถ่าย {(res.by_bucket?.["applicant-photos"]?.["กำพร้า"]) ?? 0} ไฟล์
            </span>
          </div>
        ) : null}

        <div className="row" style={{ gap: 9 }}>
          <button className="btn btn-ghost" onClick={() => run(true)} disabled={busy}>
            {busy ? "กำลังทำงาน…" : "ตรวจดูก่อน"}
          </button>
          {res && res.dry_run && res.total_orphans > 0 ? (
            <button className="btn btn-pri" onClick={() => run(false)} disabled={busy}>
              ลบไฟล์กำพร้า {res.total_orphans} ไฟล์
            </button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

function AuditDetail({ row, onClose }) {
  const before = row.before || {}, after = row.after || {};
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]))
    .filter((k) => ["updated_at", "created_at"].indexOf(k) === -1);
  const show = (v) => v == null ? "—" : (typeof v === "object" ? JSON.stringify(v) : String(v));

  return (
    <HRCDrawer title="รายละเอียดการเปลี่ยนแปลง" sub={row.action + " · " + (row.entity || "") + (row.entity_id ? " " + row.entity_id : "")}
      onClose={onClose} width={520}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="muted" style={{ fontSize: 12.5 }}>
          โดย {row.actor_email || "ระบบ"} · {row.at ? new Date(row.at).toLocaleString("th-TH") : ""}
        </div>
        {keys.length === 0 ? <EmptyState icon="file" title="ไม่มีความเปลี่ยนแปลงของฟิลด์" /> : (
          <table className="tbl" style={{ fontSize: 12.5 }}>
            <thead><tr><th scope="col">ฟิลด์</th><th scope="col">ก่อน</th><th scope="col">หลัง</th></tr></thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k}>
                  <td className="mono" style={{ fontSize: 11.5 }}>{k}</td>
                  <td style={{ color: "var(--red)" }}>{show(before[k])}</td>
                  <td style={{ color: "#16a34a" }}>{show(after[k])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </HRCDrawer>
  );
}

Object.assign(window, { HRCUsers, HRCRoles, HRCAudit });
