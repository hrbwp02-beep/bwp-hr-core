// hrcore-master.jsx — Dashboard · Departments (Tree) · Positions · Employment Types · Organization Chart
const { useState: useM1, useEffect: useME1 } = React;

/* ================= Dashboard (STEP 17) ================= */
function HRCDashboard({ nav }) {
  const [docs, setDocs] = useM1(null);
  useME1(() => {
    (async () => {
      const { data } = await window.sb.from("employee_documents").select("id,employee_id,document_name,expiry_date").not("expiry_date", "is", null);
      setDocs(data || []);
    })();
  }, []);

  const emps = HRC.employees || [];
  const active = emps.filter((e) => HRC.isActive(e));
  const probation = emps.filter((e) => e._status === "PROBATION");
  const now = new Date(), ym = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
  const newThisMonth = emps.filter((e) => (e.hire_date || "").slice(0, 7) === ym);
  const leftThisMonth = emps.filter((e) => (e.resign_date || "").slice(0, 7) === ym);
  const expiring = (docs || []).filter((d) => ["expired", "soon"].indexOf(HRC.docStatus(d).key) > -1);

  const byDept = (HRC.departments || []).map((d) => ({
    label: d.name, n: active.filter((e) => e.dept === d.id).length, color: d.color || "#2563eb",
  })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const byType = (HRC.employmentTypes || []).map((t, i) => ({
    label: t.name, v: active.filter((e) => e.employment_type_id === t.id).length,
    color: ["#2563eb", "#0d9488", "#7c3aed", "#e08a00", "#db2777", "#0891b2"][i % 6],
  })).filter((x) => x.v > 0);
  const maxDept = Math.max(1, ...byDept.map((x) => x.n));

  // เข้าใหม่ย้อนหลัง 6 เดือน
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    months.push({
      key, label: d.toLocaleDateString("th-TH", { month: "short" }),
      hires: emps.filter((e) => (e.hire_date || "").slice(0, 7) === key).length,
      exits: emps.filter((e) => (e.resign_date || "").slice(0, 7) === key).length,
    });
  }
  const maxFlow = Math.max(1, ...months.map((m) => Math.max(m.hires, m.exits)));

  return (
    <div className="grid">
      <Crumb items={[{ label: "HR Core" }, { label: "ภาพรวม" }]} />
      <div className="page-head">
        <div><h1>ภาพรวมข้อมูลบุคลากร</h1><p>ศูนย์กลางข้อมูลพนักงาน · BWP HR Core</p></div>
        <button className="btn btn-ghost" onClick={async () => { await HRC.load(); toast("อัปเดตข้อมูลแล้ว", "refresh"); nav("dashboard"); }}>
          <Icon name="refresh" size={16} />รีเฟรช</button>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))" }}>
        <Stat icon="users" label="พนักงานทั้งหมด" value={emps.length} unit="คน" tone="#64748b" soft="#eef1f6" />
        <Stat icon="checkCircle" label="ปฏิบัติงานอยู่" value={active.length} unit="คน" tone="#16a34a" soft="#e7f6ec" />
        <Stat icon="clock" label="ทดลองงาน" value={probation.length} unit="คน" tone="#e08a00" soft="#fdf1dc" />
        <Stat icon="employee" label="เข้าใหม่เดือนนี้" value={newThisMonth.length} unit="คน" tone="#2563eb" soft="#e8effb" />
        <Stat icon="logout" label="พ้นสภาพเดือนนี้" value={leftThisMonth.length} unit="คน" tone="#e11d48" soft="#fde8ec" />
      </div>
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))" }}>
        <Stat icon="briefcase" label="หน่วยงาน" value={(HRC.departments || []).length} tone="#0d9488" soft="#e2f4f2" />
        <Stat icon="jd" label="ตำแหน่งงาน" value={(HRC.positions || []).length} tone="#7c3aed" soft="#f1ebfd" />
        <Stat icon="file" label="เอกสารใกล้/หมดอายุ" value={docs === null ? "…" : expiring.length} unit="ฉบับ"
          tone={expiring.length ? "#e11d48" : "#16a34a"} soft={expiring.length ? "#fde8ec" : "#e7f6ec"} />
        <Stat icon="users" label="ผู้ใช้ระบบ" value={(HRC.users || []).length} tone="#2563eb" soft="#e8effb" />
      </div>

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))" }}>
        <Card>
          <CardHead title="พนักงานตามหน่วยงาน" sub="เฉพาะผู้ปฏิบัติงานอยู่" />
          <div className="card-pad">
            {byDept.length === 0 ? <EmptyState icon="briefcase" title="ยังไม่มีข้อมูล" /> : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {byDept.map((d) => (
                  <div key={d.label} className="row" style={{ gap: 10, alignItems: "center" }}>
                    <span style={{ fontSize: 12.5, minWidth: 118, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.label}</span>
                    <div style={{ flex: 1, height: 18, borderRadius: 6, background: "var(--surface-3)", overflow: "hidden" }}>
                      <div style={{ width: (d.n / maxDept * 100) + "%", height: "100%", background: d.color, borderRadius: 6 }} />
                    </div>
                    <span className="mono" style={{ fontWeight: 600, minWidth: 34, textAlign: "right", fontSize: 13 }}>{d.n}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
        <Card>
          <CardHead title="ประเภทการจ้าง" sub="สัดส่วนพนักงานปัจจุบัน" />
          <div className="card-pad" style={{ display: "grid", placeItems: "center" }}>
            {byType.length === 0 ? <EmptyState icon="users" title="ยังไม่มีข้อมูล" />
              : <Donut data={byType} centerLabel="พนักงาน" centerValue={active.length} />}
          </div>
        </Card>
      </div>

      <Card>
        <CardHead title="พนักงานเข้าใหม่ / พ้นสภาพ" sub="ย้อนหลัง 6 เดือน" />
        <div className="card-pad">
          <div className="row" style={{ gap: 18, alignItems: "flex-end", justifyContent: "space-around", minHeight: 150 }}>
            {months.map((m) => (
              <div key={m.key} style={{ textAlign: "center", flex: 1 }}>
                <div className="row" style={{ gap: 5, alignItems: "flex-end", justifyContent: "center", height: 110 }}>
                  <div title={"เข้าใหม่ " + m.hires} style={{ width: 18, height: Math.max(3, m.hires / maxFlow * 105), background: "#16a34a", borderRadius: "5px 5px 0 0" }} />
                  <div title={"พ้นสภาพ " + m.exits} style={{ width: 18, height: Math.max(3, m.exits / maxFlow * 105), background: "#e11d48", borderRadius: "5px 5px 0 0" }} />
                </div>
                <div className="muted" style={{ fontSize: 11.5, marginTop: 6 }}>{m.label}</div>
                <div className="mono" style={{ fontSize: 11 }}>
                  <span style={{ color: "#16a34a" }}>{m.hires}</span> / <span style={{ color: "#e11d48" }}>{m.exits}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="row" style={{ gap: 18, justifyContent: "center", marginTop: 12, fontSize: 12.5 }}>
            <span className="row" style={{ gap: 6 }}><span style={{ width: 11, height: 11, borderRadius: 3, background: "#16a34a" }} />เข้าใหม่</span>
            <span className="row" style={{ gap: 6 }}><span style={{ width: 11, height: 11, borderRadius: 3, background: "#e11d48" }} />พ้นสภาพ</span>
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ================= Departments แบบ Tree (STEP 5) ================= */
function HRCDepartments({ nav }) {
  const [edit, setEdit] = useM1(null);
  const canManage = HRC.can("department.manage");
  const depts = HRC.departments || [];
  const emps = HRC.employees || [];

  const childrenOf = (pid) => depts.filter((d) => (d.parent_department_id || null) === pid);
  const headCount = (id) => emps.filter((e) => e.dept === id && HRC.isActive(e)).length;

  const Node = ({ d, depth }) => {
    const kids = childrenOf(d.id);
    const mgr = emps.find((e) => e.id === d.manager_id);
    return (
      <div>
        <div className="between" style={{ padding: "11px 14px", marginLeft: depth * 22, borderRadius: 11,
          border: "1px solid var(--border)", background: depth === 0 ? "var(--surface-2)" : "var(--surface)",
          marginBottom: 7, gap: 12 }}>
          <div className="row" style={{ gap: 11, minWidth: 0 }}>
            <span className="tag-dot" style={{ background: d.color || "#64748b", width: 11, height: 11, flex: "0 0 11px" }} />
            <div style={{ minWidth: 0 }}>
              <div className="row" style={{ gap: 8 }}>
                <span style={{ fontWeight: 600, fontSize: 13.5 }}>{d.name}</span>
                <span className="mono muted" style={{ fontSize: 11 }}>{d.department_code}</span>
                {d.status !== "ACTIVE" && <Badge cls="b-gray">ปิดใช้งาน</Badge>}
              </div>
              <div className="muted" style={{ fontSize: 11.5 }}>
                {headCount(d.id)} คน{mgr ? " · ผู้จัดการ: " + mgr._fullName : ""}
              </div>
            </div>
          </div>
          {canManage && (
            <button className="icon-btn" style={{ width: 30, height: 30 }} title="แก้ไข" onClick={() => setEdit(d)}><Icon name="edit" size={14} /></button>
          )}
        </div>
        {kids.map((k) => <Node key={k.id} d={k} depth={depth + 1} />)}
      </div>
    );
  };

  const roots = childrenOf(null);
  return (
    <div className="grid">
      <Crumb items={[{ label: "HR Core" }, { label: "หน่วยงาน" }]} />
      <div className="page-head">
        <div><h1>หน่วยงาน</h1><p>โครงสร้างแบบลำดับชั้น · {depts.length} หน่วยงาน</p></div>
        {canManage && <button className="btn btn-pri" onClick={() => setEdit({})}><Icon name="plus" size={16} />เพิ่มหน่วยงาน</button>}
      </div>
      <Card><div className="card-pad">
        {roots.length === 0 ? <EmptyState icon="briefcase" title="ยังไม่มีหน่วยงาน" />
          : roots.map((r) => <Node key={r.id} d={r} depth={0} />)}
      </div></Card>
      {edit && <HRCDeptForm dept={edit.id ? edit : null} onClose={() => setEdit(null)} />}
    </div>
  );
}

/* ลบหน่วยงาน — ตรวจสิ่งที่ยังอ้างถึงก่อนเสมอ ไม่ให้ลบจนข้อมูลพนักงานกำพร้า */
function HRCDeptDelete({ dept, onDone }) {
  const [busy, setBusy] = useM1(false);
  const [confirm, setConfirm] = useM1(false);
  const [err, setErr] = useM1("");

  // ถามฐานข้อมูลตรงๆ ว่าอะไรผูกอยู่บ้าง แม่นกว่าเดาจากข้อมูลที่โหลดไว้ในหน้าเว็บ
  const [chk, setChk] = useM1(null);
  useME1(() => { (async () => {
    const { data, error } = await window.sb.rpc("dept_delete_check", { p_dept: dept.id });
    setChk(error ? { error: error.message } : data);
  })(); }, []);

  const remove = async () => {
    setBusy(true); setErr("");
    const { error } = await window.sb.from("hr_departments").delete().eq("id", dept.id);
    setBusy(false);
    if (error) { setErr("ลบไม่สำเร็จ: " + error.message); return; }
    await HRC.audit("ลบหน่วยงาน", "DELETE", "hr_departments", dept.id, dept, null);
    await HRC.load();
    toast("ลบหน่วยงาน " + dept.name + " แล้ว", "check");
    if (onDone) onDone();
  };

  return (
    <div style={{ marginTop: 6, paddingTop: 14, borderTop: "1px solid var(--border-2)" }}>
      <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6, color: "var(--danger, #e11d48)" }}>ลบหน่วยงานนี้</div>

      {err ? <div style={{ padding: "9px 12px", borderRadius: 9, background: "var(--red-soft, #fde8ec)",
                           color: "#be123c", fontSize: 12.5, marginBottom: 10 }}>{err}</div> : null}

      {chk === null ? (
        <div className="muted" style={{ fontSize: 12.5 }}>กำลังตรวจสอบข้อมูลที่ผูกอยู่…</div>
      ) : chk.error ? (
        <div className="muted" style={{ fontSize: 12.5 }}>ตรวจสอบไม่สำเร็จ: {chk.error}</div>
      ) : !chk.can_delete ? (
        <div className="muted" style={{ fontSize: 12.5, lineHeight: 1.85 }}>
          <b style={{ color: "var(--text)" }}>ลบไม่ได้</b> เพราะยังมีข้อมูลผูกอยู่:
          <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
            {(chk.blockers || []).map((b, i) => (
              <li key={i} style={{ marginBottom: 4 }}>
                <b style={{ color: "var(--text)" }}>{b.what} {b.n} รายการ</b>
                <br /><span style={{ fontSize: 12 }}>{b.fix}</span>
              </li>
            ))}
          </ul>
          <div style={{ marginTop: 9, paddingTop: 8, borderTop: "1px dashed var(--border-2)" }}>
            ถ้าแค่ต้องการเลิกใช้ ไม่ได้จะลบประวัติทิ้ง ให้เปลี่ยน <b>สถานะ</b> ด้านบนเป็น
            "ปิดใช้งาน" แทน — ใช้งานไม่ได้แล้วแต่ประวัติยังอยู่ครบ
          </div>
        </div>
      ) : !confirm ? (
        <div>
          <div className="muted" style={{ fontSize: 12.5, lineHeight: 1.8, marginBottom: 9 }}>
            ไม่มีข้อมูลสำคัญผูกอยู่ ลบได้
            {(chk.warnings || []).length ? (
              <>
                <br /><b style={{ color: "var(--warn, #e08a00)" }}>แต่สิ่งเหล่านี้จะได้รับผลกระทบ:</b>
                <ul style={{ margin: "5px 0 0", paddingLeft: 18 }}>
                  {chk.warnings.map((w, i) => (
                    <li key={i}>{w.what} {w.n} รายการ — {w.effect}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
          <button className="btn btn-ghost" style={{ color: "var(--danger, #e11d48)" }}
            onClick={() => setConfirm(true)} disabled={busy}>ลบหน่วยงาน</button>
        </div>
      ) : (
        <div>
          <div style={{ fontSize: 12.5, lineHeight: 1.8, marginBottom: 9 }}>
            ยืนยันลบ <b>{dept.name}</b> ถาวร? การลบย้อนกลับไม่ได้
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

function HRCDeptForm({ dept, onClose }) {
  const isEdit = !!dept;
  const [f, setF] = useM1(() => ({
    id: (dept && dept.id) || "",
    department_code: (dept && dept.department_code) || "",
    name: (dept && dept.name) || "",
    short: (dept && dept.short) || "",
    parent_department_id: (dept && dept.parent_department_id) || "",
    manager_id: (dept && dept.manager_id) || "",
    supervisor_id: (dept && dept.supervisor_id) || "",
    description: (dept && dept.description) || "",
    status: (dept && dept.status) || "ACTIVE",
  }));
  const [busy, setBusy] = useM1(false);
  const [err, setErr] = useM1("");
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  const save = async () => {
    if (!f.name.trim()) { setErr("กรุณากรอกชื่อหน่วยงาน"); return; }
    if (!f.department_code.trim()) { setErr("กรุณากรอกรหัสหน่วยงาน"); return; }
    if (isEdit && f.parent_department_id === dept.id) { setErr("หน่วยงานแม่ต้องไม่ใช่ตัวเอง"); return; }
    setErr(""); setBusy(true);
    const row = {
      department_code: f.department_code.trim().toUpperCase(), name: f.name.trim(),
      short: f.short.trim() || f.name.trim(), parent_department_id: f.parent_department_id || null,
      manager_id: f.manager_id || null, supervisor_id: f.supervisor_id || null,
      description: f.description.trim() || null, status: f.status,
    };
    let error;
    if (isEdit) ({ error } = await window.sb.from("hr_departments").update(row).eq("id", dept.id));
    else {
      row.id = f.department_code.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
      row.color = ["#2563eb", "#0d9488", "#7c3aed", "#e08a00", "#db2777"][(HRC.departments || []).length % 5];
      row.sort = (HRC.departments || []).length;
      ({ error } = await window.sb.from("hr_departments").insert(row));
    }
    setBusy(false);
    if (error) { setErr(/duplicate|unique/i.test(error.message) ? "รหัสหน่วยงานนี้มีอยู่แล้ว" : "บันทึกไม่สำเร็จ: " + error.message); return; }
    await HRC.audit(isEdit ? "แก้ไขหน่วยงาน" : "เพิ่มหน่วยงาน", isEdit ? "UPDATE" : "CREATE", "departments", isEdit ? dept.id : row.id, dept || null, row);
    await HRC.load(); toast("บันทึกหน่วยงานแล้ว", "check"); onClose();
  };

  return (
    <HRCDrawer title={isEdit ? "แก้ไขหน่วยงาน" : "เพิ่มหน่วยงาน"} sub={isEdit ? dept.name : "กำหนดรหัสและหน่วยงานแม่"}
      onClose={onClose} width={480}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose} disabled={busy}>ยกเลิก</button>
        <button className="btn btn-pri" onClick={save} disabled={busy}><Icon name="check" size={15} />{busy ? "กำลังบันทึก…" : "บันทึก"}</button>
      </>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {err && <div style={{ padding: "10px 13px", borderRadius: 10, background: "var(--red-soft)", color: "#be123c", fontSize: 13 }}>{err}</div>}
        <div className="field"><label>รหัสหน่วยงาน *</label>
          <input className="input mono" value={f.department_code} onChange={(e) => set("department_code", e.target.value)} disabled={isEdit} placeholder="เช่น PROD" /></div>
        <div className="field"><label>ชื่อหน่วยงาน *</label><input className="input" value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
        <div className="field"><label>ชื่อย่อ</label><input className="input" value={f.short} onChange={(e) => set("short", e.target.value)} /></div>
        <div className="field"><label>หน่วยงานแม่</label>
          <select className="select" value={f.parent_department_id} onChange={(e) => set("parent_department_id", e.target.value)}>
            <option value="">— ไม่มี (ระดับบนสุด) —</option>
            {(HRC.departments || []).filter((d) => !isEdit || d.id !== dept.id).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select></div>
        <div className="field"><label>ผู้จัดการหน่วยงาน</label>
          <select className="select" value={f.manager_id} onChange={(e) => set("manager_id", e.target.value)}>
            <option value="">— ไม่ระบุ —</option>
            {(HRC.employees || []).filter((e) => HRC.isActive(e)).map((e) => <option key={e.id} value={e.id}>{e._fullName}</option>)}
          </select>
          <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
            ใช้ในผังองค์กรและสายอนุมัติประเมิน · บัญชีหน่วยงานเห็นเฉพาะพนักงานในหน่วยงานตนเอง (ผู้จัดการที่สังกัดหน่วยงานอื่นจะไม่ปรากฏในผังของบัญชีนั้น)
          </div></div>
        <div className="field"><label>หัวหน้าหน่วยงาน</label>
          <select className="select" value={f.supervisor_id} onChange={(e) => set("supervisor_id", e.target.value)}>
            <option value="">— ไม่ระบุ —</option>
            {(HRC.employees || []).filter((e) => HRC.isActive(e)).map((e) => <option key={e.id} value={e.id}>{e._fullName}</option>)}
          </select>
          <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
            ใช้คู่กับผู้จัดการในการกำหนดสิทธิ์ · เว้นว่างได้ถ้าไม่มีหัวหน้าแยกต่างหาก
          </div></div>
        {isEdit ? <HRCDeptDelete dept={dept} onDone={onClose} /> : null}
        <div className="field"><label>สถานะ</label>
          <select className="select" value={f.status} onChange={(e) => set("status", e.target.value)}>
            <option value="ACTIVE">เปิดใช้งาน</option><option value="INACTIVE">ปิดใช้งาน</option>
          </select></div>
        <div className="field"><label>คำอธิบาย</label><textarea className="input" rows={2} value={f.description} onChange={(e) => set("description", e.target.value)} /></div>
      </div>
    </HRCDrawer>
  );
}

/* ================= Positions (STEP 6) ================= */
function HRCPositions() {
  const [edit, setEdit] = useM1(null);
  const canManage = HRC.can("position.manage");
  const emps = HRC.employees || [];

  const columns = [
    { key: "position_code", label: "รหัส", width: 92, render: (r) => <span className="mono" style={{ fontWeight: 600 }}>{r.position_code}</span> },
    { key: "position_name", label: "ชื่อตำแหน่ง", render: (r) => <span style={{ fontWeight: 600 }}>{r.position_name}</span> },
    { key: "department_id", label: "หน่วยงาน", sortValue: (r) => HRC.deptName(r.department_id), render: (r) => HRC.deptName(r.department_id) },
    { key: "job_level", label: "ระดับ", render: (r) => <span className="muted">{r.job_level || "—"}</span> },
    { key: "count", label: "พนักงาน", align: "center", sortable: false,
      sortValue: (r) => emps.filter((e) => e.position_id === r.id).length,
      render: (r) => <span className="mono">{emps.filter((e) => e.position_id === r.id && HRC.isActive(e)).length}</span> },
    { key: "status", label: "สถานะ", align: "center",
      render: (r) => <Badge cls={r.status === "ACTIVE" ? "b-green" : "b-gray"} dot>{r.status === "ACTIVE" ? "ใช้งาน" : "ปิด"}</Badge> },
  ];

  return (
    <div className="grid">
      <Crumb items={[{ label: "HR Core" }, { label: "ตำแหน่งงาน" }]} />
      <div className="page-head">
        <div><h1>ตำแหน่งงาน</h1><p>แยกจากข้อมูลพนักงานและหน่วยงาน · {(HRC.positions || []).length} ตำแหน่ง</p></div>
        {canManage && <button className="btn btn-pri" onClick={() => setEdit({})}><Icon name="plus" size={16} />เพิ่มตำแหน่ง</button>}
      </div>
      <Card>
        <DataTable rows={HRC.positions || []} columns={columns} rowKey={(r) => r.id}
          onRowClick={canManage ? (r) => setEdit(r) : undefined}
          searchFields={["position_code", "position_name", "job_level", (r) => HRC.deptName(r.department_id)]}
          filters={[{ key: "dept", label: "หน่วยงาน", options: (HRC.departments || []).map((d) => ({ value: d.id, label: d.name })), test: (r, v) => r.department_id === v }]}
          exportName="hr_core_positions" emptyTitle="ไม่พบตำแหน่งงาน" />
      </Card>
      {edit && <HRCPositionForm pos={edit.id ? edit : null} onClose={() => setEdit(null)} />}
    </div>
  );
}

function HRCPositionForm({ pos, onClose }) {
  const isEdit = !!pos;
  const [f, setF] = useM1(() => ({
    position_code: (pos && pos.position_code) || "",
    position_name: (pos && pos.position_name) || "",
    department_id: (pos && pos.department_id) || ((HRC.departments[0] || {}).id || ""),
    job_level: (pos && pos.job_level) || "",
    description: (pos && pos.description) || "",
    status: (pos && pos.status) || "ACTIVE",
  }));
  const [busy, setBusy] = useM1(false);
  const [err, setErr] = useM1("");
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const levels = [...new Set((HRC.employees || []).map((e) => e.level).filter(Boolean))];

  const save = async () => {
    if (!f.position_name.trim()) { setErr("กรุณากรอกชื่อตำแหน่ง"); return; }
    if (!f.position_code.trim()) { setErr("กรุณากรอกรหัสตำแหน่ง"); return; }
    setErr(""); setBusy(true);
    const row = {
      position_code: f.position_code.trim().toUpperCase(), position_name: f.position_name.trim(),
      department_id: f.department_id || null, job_level: f.job_level || null,
      description: f.description.trim() || null, status: f.status,
    };
    let error;
    if (isEdit) ({ error } = await window.sb.from("positions").update(row).eq("id", pos.id));
    else { row.id = "pos_" + Date.now().toString(36); ({ error } = await window.sb.from("positions").insert(row)); }
    setBusy(false);
    if (error) { setErr(/duplicate|unique/i.test(error.message) ? "รหัสตำแหน่งนี้มีอยู่แล้ว" : "บันทึกไม่สำเร็จ: " + error.message); return; }
    await HRC.audit(isEdit ? "แก้ไขตำแหน่ง" : "เพิ่มตำแหน่ง", isEdit ? "UPDATE" : "CREATE", "positions", isEdit ? pos.id : row.id, pos || null, row);
    await HRC.load(); toast("บันทึกตำแหน่งแล้ว", "check"); onClose();
  };

  return (
    <HRCDrawer title={isEdit ? "แก้ไขตำแหน่งงาน" : "เพิ่มตำแหน่งงาน"} onClose={onClose} width={470}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose} disabled={busy}>ยกเลิก</button>
        <button className="btn btn-pri" onClick={save} disabled={busy}><Icon name="check" size={15} />{busy ? "กำลังบันทึก…" : "บันทึก"}</button>
      </>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {err && <div style={{ padding: "10px 13px", borderRadius: 10, background: "var(--red-soft)", color: "#be123c", fontSize: 13 }}>{err}</div>}
        <div className="field"><label>รหัสตำแหน่ง *</label><input className="input mono" value={f.position_code} onChange={(e) => set("position_code", e.target.value)} disabled={isEdit} /></div>
        <div className="field"><label>ชื่อตำแหน่ง *</label><input className="input" value={f.position_name} onChange={(e) => set("position_name", e.target.value)} /></div>
        <div className="field"><label>หน่วยงาน</label>
          <select className="select" value={f.department_id} onChange={(e) => set("department_id", e.target.value)}>
            <option value="">— ไม่ระบุ —</option>
            {(HRC.departments || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select></div>
        <div className="field"><label>ระดับตำแหน่ง</label>
          <input className="input" list="hrc-levels" value={f.job_level} onChange={(e) => set("job_level", e.target.value)} />
          <datalist id="hrc-levels">{levels.map((l) => <option key={l} value={l} />)}</datalist></div>
        <div className="field"><label>สถานะ</label>
          <select className="select" value={f.status} onChange={(e) => set("status", e.target.value)}>
            <option value="ACTIVE">ใช้งาน</option><option value="INACTIVE">ปิดใช้งาน</option>
          </select></div>
        <div className="field"><label>คำอธิบาย</label><textarea className="input" rows={2} value={f.description} onChange={(e) => set("description", e.target.value)} /></div>
      </div>
    </HRCDrawer>
  );
}

/* ================= Master Data: ประเภทการจ้าง (STEP 7) ================= */
function HRCMasterData() {
  const [rows, setRows] = useM1(HRC.employmentTypes || []);
  const [edit, setEdit] = useM1(null);
  const canManage = HRC.can("position.manage");

  const toggle = async (t) => {
    const { error } = await window.sb.from("employment_types").update({ is_active: !t.is_active }).eq("id", t.id);
    if (error) { toast("ไม่สำเร็จ: " + error.message, "x"); return; }
    await HRC.audit("เปลี่ยนสถานะประเภทการจ้าง", "STATUS_CHANGE", "employment_types", t.id, { is_active: t.is_active }, { is_active: !t.is_active });
    await HRC.load(); setRows(HRC.employmentTypes); toast("อัปเดตแล้ว", "check");
  };

  return (
    <div className="grid">
      <Crumb items={[{ label: "HR Core" }, { label: "ข้อมูลตั้งต้น" }]} />
      <div className="page-head">
        <div><h1>ข้อมูลตั้งต้น (Master Data)</h1><p>ประเภทการจ้างงาน · ปรับได้โดยไม่ต้องแก้โปรแกรม</p></div>
        {canManage && <button className="btn btn-pri" onClick={() => setEdit({})}><Icon name="plus" size={16} />เพิ่มประเภท</button>}
      </div>
      <Card>
        <CardHead title="ประเภทการจ้างงาน" sub={(HRC.employmentTypes || []).length + " ประเภท"} />
        <div style={{ padding: "8px 14px" }}>
          {(HRC.employmentTypes || []).map((t) => (
            <div key={t.id} className="between" style={{ padding: "11px 6px", borderBottom: "1px solid var(--border-2)", gap: 10 }}>
              <div className="row" style={{ gap: 11, minWidth: 0 }}>
                <span className="mono muted" style={{ fontSize: 11.5, minWidth: 84 }}>{t.code}</span>
                <span style={{ fontWeight: 600, fontSize: 13.5 }}>{t.name}</span>
                <span className="muted" style={{ fontSize: 12 }}>
                  · ใช้อยู่ {(HRC.employees || []).filter((e) => e.employment_type_id === t.id && HRC.isActive(e)).length} คน
                </span>
              </div>
              <div className="row" style={{ gap: 8 }}>
                <Badge cls={t.is_active ? "b-green" : "b-gray"} dot>{t.is_active ? "เปิดใช้งาน" : "ปิด"}</Badge>
                {canManage && <>
                  <span title={t.is_active ? "กดเพื่อปิดใช้งาน" : "กดเพื่อเปิดใช้งาน"}><HRCToggle on={t.is_active} onChange={() => toggle(t)} /></span>
                  <button className="icon-btn" style={{ width: 30, height: 30 }} title="แก้ไข" onClick={() => setEdit(t)}><Icon name="edit" size={14} /></button>
                </>}
              </div>
            </div>
          ))}
        </div>
      </Card>
      {edit && <HRCEtypeForm et={edit.id ? edit : null} onClose={() => { setEdit(null); setRows(HRC.employmentTypes); }} />}
    </div>
  );
}

function HRCEtypeForm({ et, onClose }) {
  const isEdit = !!et;
  const [code, setCode] = useM1((et && et.code) || "");
  const [name, setName] = useM1((et && et.name) || "");
  const [busy, setBusy] = useM1(false);
  const [err, setErr] = useM1("");
  const save = async () => {
    if (!name.trim() || !code.trim()) { setErr("กรุณากรอกรหัสและชื่อ"); return; }
    setErr(""); setBusy(true);
    const row = { code: code.trim().toUpperCase(), name: name.trim() };
    let error;
    if (isEdit) ({ error } = await window.sb.from("employment_types").update(row).eq("id", et.id));
    else { row.id = code.trim().toLowerCase().replace(/[^a-z0-9]/g, ""); row.sort = (HRC.employmentTypes || []).length + 1;
           ({ error } = await window.sb.from("employment_types").insert(row)); }
    setBusy(false);
    if (error) { setErr(/duplicate|unique/i.test(error.message) ? "รหัสนี้มีอยู่แล้ว" : "บันทึกไม่สำเร็จ: " + error.message); return; }
    await HRC.load(); toast("บันทึกแล้ว", "check"); onClose();
  };
  return (
    <Modal title={isEdit ? "แก้ไขประเภทการจ้าง" : "เพิ่มประเภทการจ้าง"} onClose={onClose}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose} disabled={busy}>ยกเลิก</button>
        <button className="btn btn-pri" onClick={save} disabled={busy}><Icon name="check" size={15} />บันทึก</button>
      </>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
        {err && <div style={{ padding: "10px 13px", borderRadius: 10, background: "var(--red-soft)", color: "#be123c", fontSize: 13 }}>{err}</div>}
        <div className="field"><label>รหัส *</label><input className="input mono" value={code} onChange={(e) => setCode(e.target.value)} disabled={isEdit} placeholder="เช่น PERMANENT" /></div>
        <div className="field"><label>ชื่อประเภท *</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
      </div>
    </Modal>
  );
}

/* ===== ผังโครงสร้างองค์กรตามตำแหน่ง — คัดลอกจากระบบประเมิน (screens-people.jsx HROrgStructure) 16/12/2569 HR สั่งให้ผังสองระบบตรงกัน =====
   ถ้าแก้ผังหรือรายการตำแหน่งว่าง (ORG_SLOTS) ในระบบประเมิน ต้องแก้ที่นี่ด้วย */
// ตำแหน่งตามโครงสร้างที่มีอัตรา ≥ 1 — จากไฟล์ "ORG BWP ผังองค์กรตาม JD Rev.01 09-11-2569 v5.xlsm" ชีต โครงสร้างตาม JD (HR แก้ล่าสุด 11/11/2569)
// [หน่วยงาน, ตำแหน่ง, ระดับในไฟล์ 2=ผจก. 4=หัวหน้าแผนก 5=หัวหน้าส่วน 6=เจ้าหน้าที่/ช่าง 7=พนักงาน] · ตำแหน่งที่ไม่มีคนเลย → กล่อง "ว่าง" (HR สั่ง 24/11/2569)
// ถ้า HR เปลี่ยนโครงสร้าง/อัตราในไฟล์ ต้องแก้รายการนี้ตาม
const HRC_ORG_SLOTS = [["hr","ผู้จัดการฝ่ายทรัพยากรบุคคลและธุรการ",2],["hr","หัวหน้าแผนกบุคคล",4],["hr","เจ้าหน้าที่สรรหา",6],["hr","เจ้าหน้าที่จัดทำ Time Attendance & General",6],["hr","เจ้าหน้าที่อบรม",6],["hr","เจ้าหน้าที่จัดส่งเอกสาร",6],["hr","พนักงานขับรถผู้บริหาร",7],["hr","แม่บ้าน",7],["hr","พ่อบ้าน",7],["hr","เจ้าหน้าที่ จป.วิชาชีพ",6],["hr","ผู้ช่วยเจ้าหน้าที่ จป.วิชาชีพ",7],["sales","หัวหน้าแผนกขาย",4],["sales","เจ้าหน้าที่ฝ่ายขาย (Sale)",6],["sales","เจ้าหน้าที่ธุรการฝ่ายขาย",6],["sales","หัวหน้าแผนกการตลาด",4],["sales","เจ้าหน้าที่ฝ่ายการตลาด",6],["sales","เจ้าหน้าที่สารสนเทศ (IT)",6],["purch","ผู้จัดการฝ่ายจัดซื้อ",2],["purch","เจ้าหน้าที่ฝ่ายจัดซื้อ",6],["fin","ผู้จัดการฝ่ายบัญชีการเงินและต้นทุน",2],["fin","เจ้าหน้าที่บัญชีเจ้าหนี้และการเงิน",6],["fin","เจ้าหน้าที่บัญชีลูกหนี้และการเงิน",6],["fin","เจ้าหน้าที่บัญชีต้นทุน",6],["wh","ผู้จัดการฝ่ายคลังสินค้าและขนส่ง",2],["wh","หัวหน้าแผนกคลังสินค้า",4],["wh","เจ้าหน้าที่คลังสินค้า",6],["wh","เจ้าหน้าที่ธุรการคลังสินค้า",6],["wh","พนักงานคลังสินค้า",7],["wh","หัวหน้าแผนกขนส่ง",4],["wh","เจ้าหน้าที่ธุรการขนส่ง",6],["wh","พนักงานขับรถขนส่ง",7],["wh","พนักงานติดรถขนส่ง (เด็กรถ)",7],["rnd","หัวหน้าแผนกวิจัยและพัฒนาผลิตภัณฑ์",4],["rnd","เจ้าหน้าที่วิจัยและพัฒนาผลิตภัณฑ์",6],["plan","เจ้าหน้าที่ฝ่ายวางแผนการผลิต",6],["prod","ผู้จัดการฝ่ายผลิต",2],["prod","วิศวกรการผลิต",6],["prod","หัวหน้าแผนกผลิต ส่วนงานเป่า",4],["prod","เจ้าหน้าที่ธุรการผลิต (ส่วนงานเป่า)",6],["prod","พนักงานฝ่ายผลิต ส่วนงานเป่า",7],["prod","หัวหน้าส่วนงานกรอ",5],["prod","พนักงานฝ่ายผลิต ส่วนงานกรอ",7],["prod","หัวหน้าส่วนผสมเม็ด",5],["prod","พนักงานฝ่ายผลิต ส่วนงานผสมเม็ด",7],["prod","พนักงานฝ่ายผลิต ส่วนงานโรงซีล",7],["prod","หัวหน้าแผนกผลิต ส่วนงานพิมพ์",4],["prod","เจ้าหน้าที่ธุรการผลิต (ส่วนงานพิมพ์)",6],["prod","ช่างพิมพ์",6],["prod","ผู้ช่วยช่างพิมพ์",7],["prod","ช่างสลิท",6],["qa","เจ้าหน้าที่ควบคุมเอกสาร (DCC)",6],["qa","หัวหน้าควบคุมคุณภาพ",4],["qa","เจ้าหน้าที่ตรวจสอบคุณภาพ",6],["eng","ผู้จัดการฝ่ายซ่อมบำรุง",2],["eng","หัวหน้าแผนกซ่อมบำรุง",4],["eng","ช่างซ่อมบำรุง",6]];

// ผังองค์กรแบบต้นไม้ (ตำแหน่งสูงบนสุด + เส้นเชื่อม · ไม่ระบุชื่อ)
function HRCOrgStructure({ employees }) {
  const LRANK = { "ผู้บริหารระดับสูง": 0, "ผู้บริหาร": 1, "ผู้จัดการ": 1, "ผู้ช่วยผู้จัดการ": 2, "หัวหน้างาน": 3, "วิศวกร": 4, "วิชาชีพ": 4, "เจ้าหน้าที่": 5, "ช่างฝีมือ": 6, "พนักงาน": 7, "ปฏิบัติการ": 7 };
  const rankOf = (lv) => LRANK[lv] != null ? LRANK[lv] : (/ผู้จัดการ|ผจก|กรรมการ|ประธาน/.test(lv || "") ? 1 : /หัวหน้า/.test(lv || "") ? 3 : /เจ้าหน้าที่/.test(lv || "") ? 5 : 8);
  // ระดับจากชื่อตำแหน่งก่อน (ข้อมูลระดับใน Bplus บางคนไม่ตรง เช่น พนักงานเป่า 2 คนติดระดับหัวหน้างาน) แล้วค่อยใช้ระดับ
  const rankPos = (pos, lv) => /^ผู้จัดการ/.test(pos || "") ? 1 : /^ผู้ช่วยผู้จัดการ/.test(pos || "") ? 2 : /^หัวหน้า/.test(pos || "") ? 3 : /^พนักงาน|^แม่บ้าน|^พ่อบ้าน/.test(pos || "") ? 7 : /^ช่าง|^ผู้ช่วยช่าง/.test(pos || "") ? 6 : rankOf(lv);
  const col = (r) => r <= 0 ? "#1e3a8a" : r <= 1 ? "#15803d" : r <= 2 ? "#0d9488" : r <= 3 ? "#0891b2" : r <= 5 ? "#2563eb" : "#64748b";
  const LINE = "var(--border)";
  // หาตำแหน่งสูงสุด (root)
  let rootEmp = null; employees.forEach((e) => { if (!rootEmp || rankOf(e.level) < rankOf(rootEmp.level)) rootEmp = e; });
  const rootPos = rootEmp ? rootEmp.position : "องค์กร"; const rootDept = rootEmp ? rootEmp.dept : null;
  const byDept = {}; employees.forEach((e) => { (byDept[e.dept] = byDept[e.dept] || []).push(e); });
  // ===== ฝ่ายบริหาร (แกนบนสุด) =====
  const mgmt = byDept["mgmt"] || [];
  const mPos = (re) => { const e = mgmt.find((x) => re.test(x.position || "")); return e ? e.position : null; };
  const president = mPos(/^ประธาน/) || "ประธานกรรมการบริษัท"; // ^ กันไปจับ "ที่ปรึกษาประธานบริษัท"
  const mdPos = (mgmt.find((x) => /กรรมการผู้จัดการ/.test(x.position || "") && !/ผู้ช่วย/.test(x.position || "")) || {}).position;
  const asstMd = mPos(/ผู้ช่วย.*กรรมการ/);
  const advisor = mPos(/ที่ปรึกษา/);
  const secretary = mPos(/เลขา/);
  // ===== หน่วยงานอื่น (ใต้ผู้ช่วยกรรมการ) =====
  // ลำดับฝ่ายคงที่ (24/11/2569) · หน่วยงานที่ไม่อยู่ในลิสต์ต่อท้าย
  const DORDER = ["prod", "plan", "wh", "eng", "qa", "rnd", "sales", "purch", "fin", "hr"];
  const dIdx = (id) => { const i = DORDER.indexOf(id); return i < 0 ? 99 : i; };
  const depts = Object.keys(byDept).filter((id) => id !== "mgmt").map((id) => {
    const list = byDept[id]; const posMap = {};
    list.forEach((e) => { const p = e.position || "-"; (posMap[p] = posMap[p] || { position: p, level: e.level, rank: rankPos(p, e.level), n: 0 }).n++; });
    // ตำแหน่งในโครงสร้างที่ยังไม่มีคน → กล่องว่าง
    HRC_ORG_SLOTS.filter(([d, t]) => d === id && !posMap[t]).forEach(([, t, lv]) => {
      posMap[t] = { position: t, rank: lv <= 2 ? 1 : lv === 3 ? 2 : lv <= 5 ? 3 : lv === 7 ? 7 : rankPos(t, /^วิศวกร/.test(t) ? "วิศวกร" : "เจ้าหน้าที่"), n: 0, vacant: true };
    });
    const positions = Object.values(posMap).sort((a, b) => a.rank - b.rank || b.n - a.n);
    return { id, name: HRC.deptName(id), head: list.length, positions, minRank: positions.length ? Math.min(...positions.map((p) => p.rank)) : 9 };
  }).filter((d) => d.positions.length).sort((a, b) => dIdx(a.id) - dIdx(b.id));
  // แถวระดับ: ตำแหน่งระดับเดียวกันอยู่แถวเดียวกันทุกฝ่าย (ตามที่ HR กำหนดผังหลัก 06/11/2569)
  const TIERS = [[1, "ผู้จัดการ"], [2, "ผู้ช่วยผู้จัดการ"], [3, "หัวหน้างาน"], [4, "วิศวกร / วิชาชีพ"], [5, "เจ้าหน้าที่"], [6, "ช่างฝีมือ"], [7, "ปฏิบัติการ"], [8, "อื่นๆ"]]
    .filter(([t]) => depts.some((d) => d.positions.some((p) => Math.min(8, Math.max(1, p.rank)) === t)));
  const tierOf = (p) => Math.min(8, Math.max(1, p.rank));
  const CW = 168, LW = 96;
  const Box = ({ label, sub, count, r, w, vacant }) => vacant ? (
    <div style={{ width: w || 168, border: "1.5px dashed #94a3b8", borderRadius: 9, overflow: "hidden", background: "var(--surface)", flex: "0 0 auto" }}>
      <div style={{ background: "#e2e8f0", color: "#475569", padding: "7px 10px", fontSize: 12, fontWeight: 700, lineHeight: 1.3, minHeight: 34, display: "flex", alignItems: "center" }}>{label}</div>
      <div className="between" style={{ padding: "5px 10px", fontSize: 11.5 }}><span className="muted">จำนวน</span><span style={{ fontWeight: 700, color: "#b45309" }}>ว่าง</span></div>
    </div>
  ) : (
    <div style={{ width: w || 168, border: "1px solid var(--border)", borderRadius: 9, overflow: "hidden", background: "var(--surface)", boxShadow: "var(--shadow-sm)", flex: "0 0 auto" }}>
      <div style={{ background: col(r), color: "#fff", padding: "7px 10px", fontSize: 12, fontWeight: 700, lineHeight: 1.3, minHeight: 34, display: "flex", alignItems: "center" }}>{label}</div>
      <div className="between" style={{ padding: "5px 10px", fontSize: 11.5 }}><span className="muted">{sub || "จำนวน"}</span><span className="num" style={{ fontWeight: 700 }}>{count != null ? count : 1}{sub ? "" : " คน"}</span></div>
    </div>
  );
  const vline = (h) => <div style={{ width: 2, height: h, background: LINE, margin: "0 auto" }} />;
  const stub = (h) => <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>{vline(h)}</div>;
  return (
    <div style={{ overflowX: "auto", paddingBottom: 10 }}>
      <div style={{ minWidth: "min-content", display: "flex", flexDirection: "column", alignItems: "center", padding: "4px 10px" }}>
        {/* ประธาน */}
        <Box label={president} r={0} sub="ประธาน" count={1} w={210} />
        {vline(12)}
        {/* เส้น bus ใต้ประธาน — แตกเป็น ที่ปรึกษา / สายหลัก / เลขานุการ */}
        <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "stretch" }}>
          <div style={{ height: 2, background: LINE, margin: "0 80px" }} />
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "center", gap: 28 }}>
            {/* ซ้าย: ที่ปรึกษา — เชื่อมกับประธาน แต่อยู่ต่ำกว่าผู้ช่วยกรรมการ */}
            {advisor && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                {vline(140)}
                <Box label={advisor} r={4} sub="ที่ปรึกษา" count={1} />
              </div>
            )}
            {/* กลาง: สายหลัก ประธาน → กรรมการผู้จัดการ → ผู้ช่วยกรรมการ → หน่วยงาน */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              {vline(14)}
              {mdPos && <Box label={mdPos} r={1} sub="กรรมการผู้จัดการ" count={1} w={200} />}
              {vline(12)}
              <Box label={asstMd || mdPos} r={2} sub="ผู้ช่วยกรรมการ" count={1} w={200} />
              {vline(12)}
              <div style={{ height: 2, background: LINE, alignSelf: "stretch", margin: "0 90px" }} />
              <div style={{ display: "grid", gridTemplateColumns: LW + "px repeat(" + depts.length + ", " + CW + "px)", columnGap: 14, rowGap: 0, position: "relative" }}>
                {/* หัวคอลัมน์: ชื่อฝ่าย */}
                <div />
                {depts.map((d) => (
                  <div key={d.id} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    {vline(14)}
                    <Box label={d.name} sub="พนักงาน" count={d.head} r={d.minRank} w={CW} />
                  </div>
                ))}
                {/* แถวระดับ */}
                {TIERS.map(([t, tl], ti) => (
                  <React.Fragment key={t}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", padding: "10px 6px 0 0", borderTop: "1px dashed var(--border)", marginTop: 0 }}>
                      <span className="muted" style={{ fontSize: 11, fontWeight: 600, textAlign: "right" }}>{tl}</span>
                    </div>
                    {depts.map((d) => {
                      const ps = d.positions.filter((p) => tierOf(p) === t);
                      const later = d.positions.some((p) => tierOf(p) > t);
                      return (
                        <div key={d.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", borderTop: "1px dashed var(--border)", position: "relative" }}>
                          {/* เส้นแนวตั้งของฝ่ายลากผ่านทุกแถว */}
                          {(later || ps.length > 0) && <div style={{ position: "absolute", top: 0, bottom: later ? 0 : undefined, height: later ? undefined : 12, left: "50%", width: 2, marginLeft: -1, background: LINE, zIndex: 0 }} />}
                          <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "10px 0", position: "relative", zIndex: 1 }}>
                            {ps.map((p, i) => <Box key={i} label={p.position} count={p.n} r={tierOf(p)} w={CW} vacant={p.vacant} />)}
                          </div>
                        </div>
                      );
                    })}
                  </React.Fragment>
                ))}
              </div>
            </div>
            {/* ขวา: เลขานุการ — เชื่อมกับประธาน แต่อยู่ต่ำกว่าผู้ช่วยกรรมการ */}
            {secretary && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                {vline(140)}
                <Box label={secretary} r={4} sub="เลขานุการ" count={1} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= Organization Chart (STEP 14) ================= */
function HRCOrgChart({ nav }) {
  const emps = (HRC.employees || []).filter((e) => HRC.isActive(e));
  const byId = {}; emps.forEach((e) => { byId[e.id] = e; });
  const supOf = (e) => e.supervisor_fk || e.supervisor_id || null;
  const roots = emps.filter((e) => !supOf(e) || !byId[supOf(e)]);
  const childrenOf = (id) => emps.filter((e) => supOf(e) === id);
  const [open, setOpen] = useM1({});
  const [tab, setTab] = useM1("struct");
  // คนที่ "ไม่ต้องประเมิน" ไม่อยู่ในผัง ยกเว้นฝ่ายบริหาร — ใช้เกณฑ์เดียวกับระบบประเมิน (window.ORG_EMPLOYEES)
  const [excl, setExcl] = useM1(null);
  useME1(() => {
    window.sb.from("perf_exclusions").select("employee_id")
      .then(({ data }) => setExcl(new Set((data || []).map((x) => String(x.employee_id)))));
  }, []);
  const orgEmps = excl ? emps.filter((e) => !excl.has(String(e.id)) || e.dept === "mgmt") : null;

  const Node =({ e, depth }) => {
    const kids = childrenOf(e.id);
    const isOpen = open[e.id] !== false;
    return (
      <div style={{ marginLeft: depth ? 26 : 0, borderLeft: depth ? "1px solid var(--border)" : "none", paddingLeft: depth ? 14 : 0 }}>
        <div className="row" style={{ gap: 8, padding: "7px 0" }}>
          {kids.length > 0
            ? <button className="icon-btn" style={{ width: 24, height: 24, flex: "0 0 24px" }}
                aria-label={isOpen ? "ย่อ" : "ขยาย"} onClick={() => setOpen((p) => ({ ...p, [e.id]: !isOpen }))}>
                <Icon name={isOpen ? "chevDown" : "chevRight"} size={13} /></button>
            : <span style={{ width: 24, flex: "0 0 24px" }} />}
          <button className="row" onClick={() => nav("employee", e.id)}
            style={{ gap: 10, border: "1px solid var(--border)", borderRadius: 11, padding: "8px 14px 8px 8px",
                     background: "var(--surface)", cursor: "pointer", textAlign: "left", minWidth: 0 }}>
            <Avatar name={e._fullName} initials={(e._fullName || "?").trim()[0]} color={e.color || "#2563eb"} size={30} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{e._fullName}</div>
              <div className="muted" style={{ fontSize: 11.5 }}>
                {(e._position ? e._position.position_name : e.position)} · {HRC.deptName(e.dept)}
              </div>
            </div>
            {kids.length > 0 && <span className="badge b-blue" style={{ marginLeft: 8 }}>{kids.length}</span>}
          </button>
        </div>
        {isOpen && kids.map((k) => <Node key={k.id} e={k} depth={depth + 1} />)}
      </div>
    );
  };

  return (
    <div className="grid">
      <Crumb items={[{ label: "HR Core" }, { label: "ผังองค์กร" }]} />
      <div className="page-head">
        <div><h1>ผังองค์กร</h1><p>{tab === "struct" ? "ตามตำแหน่งงาน · แบบเดียวกับหน้าระบบประเมิน · ตัวเลข = จำนวนคนต่อตำแหน่ง (เลื่อนแนวนอนเพื่อดูทุกหน่วยงาน)" : "ตามสายบังคับบัญชาจริง · กดที่ชื่อเพื่อดูโปรไฟล์"}</p></div>
      </div>
      <Card><div style={{ padding: "0 8px" }}><Tabs tabs={[{ id: "struct", label: "โครงสร้างองค์กร (ตามตำแหน่ง)" }, { id: "tree", label: "รายชื่อตามสายบังคับบัญชา" }]} active={tab} onChange={setTab} /></div></Card>
      {tab === "struct" ? (
        <Card><div className="card-pad">
          {orgEmps ? <HRCOrgStructure employees={orgEmps} /> : <div className="muted" style={{ padding: 20 }}>กำลังโหลด…</div>}
        </div></Card>
      ) :
      <Card><div className="card-pad" style={{ overflowX: "auto" }}>
        {roots.length === 0 ? <EmptyState icon="users" title="ยังไม่มีข้อมูลสายบังคับบัญชา" sub="กำหนดผู้บังคับบัญชาให้พนักงานก่อน" />
          : <div style={{ minWidth: 420 }}>{roots.map((r) => <Node key={r.id} e={r} depth={0} />)}</div>}
      </div></Card>}
    </div>
  );
}

Object.assign(window, { HRCDashboard, HRCDepartments, HRCPositions, HRCMasterData, HRCOrgChart });
