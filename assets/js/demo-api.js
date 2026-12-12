/* โหมดเดโม: จำลอง API ของ server.js (Node + SQL Server) ไว้ในเบราว์เซอร์ เพื่อให้เปิดเป็นเว็บ static ได้ (GitHub Pages / Netlify)
   - ข้อมูลเก็บใน localStorage ของแต่ละเบราว์เซอร์ (ไม่มีฐานข้อมูลจริง) | ล็อกอินเก็บใน sessionStorage
   - กฎธุรกิจ BR-1,3,4,5,6,8,10,12,13,14,15,16,17 ใช้ตรรกะเดียวกับ server.js */
(() => {
  const KEY = 'fitness-demo-db-v5', SKEY = 'fitness-demo-user';
  const PAY = ['CASH', 'TRANSFER', 'CREDIT_CARD', 'PROMPTPAY'];
  const pad = n => String(n).padStart(2, '0');
  const fmt = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const pd = s => new Date(s + 'T00:00:00');
  const addDays = (n, s) => { const d = s ? pd(s) : new Date(); d.setDate(d.getDate() + n); return fmt(d); };
  const today = () => fmt(new Date());
  const nowDT = () => { const d = new Date(); return `${fmt(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
  const str = v => String(v ?? '').trim();
  const tm = v => { v = str(v); return v.length === 5 ? v + ':00' : v; };
  const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(pd(s)) && fmt(pd(s)) === s;
  class Err extends Error { constructor(st, m) { super(m); this.st = st; } }
  const fail = (st, m) => { throw new Err(st, m); };

  function seed() {
    const t = today(), dt = n => `${addDays(n)} 09:00:00`;
    return {
      admins: [{ admin_id: 'A001', first_name: 'สมชาย', last_name: 'ผู้ดูแล', username: 'admin', password: 'admin1234' }],
      trainers: [
        { trainer_id: 'T001', first_name: 'ปรีชา', last_name: 'แข็งแรง', phone: '0811111111', specialty: 'Yoga', username: 'trainer1', password: 'trainer1234' },
        { trainer_id: 'T002', first_name: 'มานี', last_name: 'ใจดี', phone: '0822222222', specialty: 'HIIT', username: 'trainer2', password: 'trainer1234' }],
      plans: [
        { plan_id: 'P001', plan_name: 'Monthly', duration_months: 1, price: 1200 },
        { plan_id: 'P002', plan_name: 'Quarterly', duration_months: 3, price: 3200 },
        { plan_id: 'P003', plan_name: 'Annual', duration_months: 12, price: 11000 }],
      members: [
        { member_id: 'M00001', first_name: 'สมศรี', last_name: 'รักสุข', phone: '0891111111', email: 'somsri@example.com', birth_date: '1998-04-12', join_date: addDays(-40), password: 'member1234', admin_id: 'A001' },
        { member_id: 'M00002', first_name: 'วิชัย', last_name: 'มั่นคง', phone: '0892222222', email: 'wichai@example.com', birth_date: '1990-09-30', join_date: addDays(-200), password: 'member1234', admin_id: null },
        { member_id: 'M00003', first_name: 'นภา', last_name: 'สดใส', phone: '0893333333', email: 'napa@example.com', birth_date: '2001-01-05', join_date: addDays(-5), password: 'member1234', admin_id: 'A001' }],
      subs: [
        { member_id: 'M00001', plan_id: 'P002', start_date: addDays(-40), end_date: addDays(50), payment_method: 'TRANSFER', amount_paid: 3200, payment_date: addDays(-40) },
        { member_id: 'M00002', plan_id: 'P001', start_date: addDays(-200), end_date: addDays(-171), payment_method: 'CASH', amount_paid: 1200, payment_date: addDays(-200) },
        { member_id: 'M00003', plan_id: 'P003', start_date: addDays(-5), end_date: addDays(359), payment_method: 'PROMPTPAY', amount_paid: 10500, payment_date: addDays(-5) }],
      classes: [
        { schedule_id: 'S00001', class_name: 'Morning Yoga', class_date: addDays(-1), start_time: '07:00:00', end_time: '08:00:00', room: 'Room A', max_seats: 10, trainer_id: 'T001' },
        { schedule_id: 'S00002', class_name: 'HIIT Burn', class_date: addDays(1), start_time: '18:00:00', end_time: '19:00:00', room: 'Room B', max_seats: 2, trainer_id: 'T002' },
        { schedule_id: 'S00003', class_name: 'Evening Yoga', class_date: addDays(2), start_time: '19:00:00', end_time: '20:00:00', room: 'Room A', max_seats: 15, trainer_id: 'T001' },
        { schedule_id: 'S00004', class_name: 'HIIT Express', class_date: addDays(3), start_time: '12:00:00', end_time: '12:45:00', room: 'Room B', max_seats: 12, trainer_id: 'T002' }],
      bookings: [
        { member_id: 'M00001', schedule_id: 'S00001', booking_datetime: dt(-3), booking_status: 'ATTENDED' },
        { member_id: 'M00001', schedule_id: 'S00002', booking_datetime: nowDT(), booking_status: 'BOOKED' }],
      checkins: [
        { member_id: 'M00001', check_in_no: 1, check_in_time: `${addDays(-1)} 10:00:00` },
        { member_id: 'M00001', check_in_no: 2, check_in_time: nowDT() }],
      seededOn: t
    };
  }
  const load = () => { try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch (_) {} const d = seed(); save(d); return d; };
  const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (_) {} };
  const sess = () => { try { return JSON.parse(sessionStorage.getItem(SKEY)); } catch (_) { return null; } };
  const setSess = u => { try { u ? sessionStorage.setItem(SKEY, JSON.stringify(u)) : sessionStorage.removeItem(SKEY); } catch (_) {} };
  const need = roles => { const u = sess(); if (!u || !roles.includes(u.role)) fail(401, 'Unauthorized'); return u; };
  const nextCode = (rows, col, prefix, digits) => prefix + String(Math.max(0, ...rows.map(r => parseInt(r[col].slice(1), 10))) + 1).padStart(digits, '0');
  const cp = o => JSON.parse(JSON.stringify(o));

  function addMonths(start, m) {
    const s = pd(start), y = s.getFullYear(), mo = s.getMonth() + m, last = new Date(y, mo + 1, 0).getDate();
    const e = new Date(y, mo, Math.min(s.getDate(), last)); e.setDate(e.getDate() - 1); return fmt(e);
  }
  function payFields(d, price) {
    const method = str(d.payment_method).toUpperCase();
    if (!PAY.includes(method)) fail(422, 'กรุณาเลือกช่องทางชำระเงิน (CASH, TRANSFER, CREDIT_CARD, PROMPTPAY)');
    const raw = str(d.amount_paid); let amount = Number(price);
    if (raw !== '') { if (isNaN(Number(raw)) || Number(raw) < 0) fail(422, 'ยอดที่ชำระต้องเป็นตัวเลขและไม่ติดลบ'); amount = Number(raw); }
    let date = str(d.payment_date); if (date === '') date = today(); else if (!validDate(date)) fail(422, 'วันที่ชำระเงินไม่ถูกต้อง');
    return [method, amount, date];
  }
  function addSub(db, memberId, planId, start, months, [method, amount, payDate]) {
    const end = addMonths(start, months);
    db.subs.push({ member_id: memberId, plan_id: planId, start_date: start, end_date: end, payment_method: method, amount_paid: amount, payment_date: payDate });
    return end;
  }
  const memberEnd = (db, id) => db.subs.filter(s => s.member_id === id).map(s => s.end_date).sort().pop() || null;
  const active = (db, id, on) => db.subs.some(s => s.member_id === id && s.start_date <= on && s.end_date >= on);
  const live = (db, sid) => db.bookings.filter(b => b.schedule_id === sid && b.booking_status !== 'CANCELLED').length;
  const strip = ({ password, ...r }) => r;
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const H = {
    auth({ q, method, body, db }) {
      if (q.action === 'me') return { user: sess() };
      if (q.action === 'logout') { setSess(null); return { ok: true }; }
      if (q.action !== 'login' || method !== 'POST') fail(404, 'Not found');
      const { role, password } = body, identity = str(body.identity);
      const t = { member: ['members', 'email', 'member_id'], trainer: ['trainers', 'username', 'trainer_id'], admin: ['admins', 'username', 'admin_id'] }[role];
      if (!t || !identity || !password) fail(422, 'กรุณากรอกข้อมูลให้ครบ');
      const row = db[t[0]].find(r => r[t[1]] === identity);
      if (!row || row.password !== password) fail(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
      const u = { id: row[t[2]], role, first_name: row.first_name, last_name: row.last_name }; setSess(u); return { ok: true, user: u };
    },
    register({ method, body: d, db }) {
      if (method === 'GET') return { plans: cp(db.plans) };
      if (method !== 'POST') fail(405, 'Method not allowed');
      for (const k of ['first_name', 'last_name', 'phone', 'email', 'birth_date', 'password', 'plan_id', 'payment_method']) if (!str(d[k])) fail(422, `กรุณากรอก ${k}`);
      if (str(d.first_name).length > 50 || str(d.last_name).length > 50) fail(422, 'ชื่อและนามสกุลยาวไม่เกิน 50 ตัวอักษร');
      if (!/^[0-9]{10}$/.test(str(d.phone))) fail(422, 'เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลัก');
      if (!EMAIL.test(str(d.email)) || str(d.email).length > 100) fail(422, 'รูปแบบอีเมลไม่ถูกต้อง');
      if (!validDate(str(d.birth_date)) || str(d.birth_date) > today()) fail(422, 'วันเกิดไม่ถูกต้อง');
      if (String(d.password).length < 8) fail(422, 'รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร');
      const p = db.plans.find(x => x.plan_id === str(d.plan_id)); if (!p) fail(422, 'ไม่พบแผนสมาชิกที่เลือก');
      const pay = payFields(d, p.price);
      if (db.members.some(m => m.email === str(d.email))) fail(409, 'ข้อมูลซ้ำกับที่มีอยู่แล้ว (รหัส/อีเมล/username/ชื่อแผน)');
      const id = nextCode(db.members, 'member_id', 'M', 5);
      db.members.push({ member_id: id, first_name: str(d.first_name), last_name: str(d.last_name), phone: str(d.phone), email: str(d.email), birth_date: str(d.birth_date), join_date: today(), password: String(d.password), admin_id: null });
      addSub(db, id, p.plan_id, today(), p.duration_months, pay);
      setSess({ id, role: 'member', first_name: str(d.first_name), last_name: str(d.last_name) });
      return [201, { ok: true, member_id: id }];
    },
    members({ method, body: d, db }) {
      const u = need(['admin']);
      if (method === 'GET') return { items: db.members.map(m => ({ ...strip(m), end_date: memberEnd(db, m.member_id) })).sort((a, b) => b.join_date.localeCompare(a.join_date) || b.member_id.localeCompare(a.member_id)) };
      if (method !== 'POST') fail(405, 'Method not allowed');
      for (const k of ['first_name', 'last_name', 'phone', 'email', 'birth_date', 'join_date', 'password', 'plan_id', 'subscription_start', 'payment_method']) if (!str(d[k])) fail(422, `กรุณากรอก ${k}`);
      if (!/^[0-9]{10}$/.test(str(d.phone))) fail(422, 'เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลัก');
      if (!EMAIL.test(str(d.email))) fail(422, 'รูปแบบอีเมลไม่ถูกต้อง');
      for (const k of ['birth_date', 'join_date', 'subscription_start']) if (!validDate(str(d[k]))) fail(422, `วันที่ ${k} ไม่ถูกต้อง`);
      let id = str(d.member_id).toUpperCase();
      if (id && !/^M[0-9]{5}$/.test(id)) fail(422, 'รหัสสมาชิกต้องเป็นรูปแบบ M00001');
      const p = db.plans.find(x => x.plan_id === str(d.plan_id)); if (!p) fail(422, 'ไม่พบแผนสมาชิก');
      const pay = payFields(d, p.price); id = id || nextCode(db.members, 'member_id', 'M', 5);
      if (db.members.some(m => m.member_id === id || m.email === str(d.email))) fail(409, 'ข้อมูลซ้ำกับที่มีอยู่แล้ว (รหัส/อีเมล/username/ชื่อแผน)');
      db.members.push({ member_id: id, first_name: str(d.first_name), last_name: str(d.last_name), phone: str(d.phone), email: str(d.email), birth_date: str(d.birth_date), join_date: str(d.join_date), password: String(d.password), admin_id: u.id }); // BR-10
      addSub(db, id, p.plan_id, str(d.subscription_start), p.duration_months, pay);
      return [201, { ok: true, member_id: id }];
    },
    plans({ method, body: d, db }) {
      need(['admin']);
      if (method === 'GET') return { items: cp(db.plans).sort((a, b) => a.plan_id.localeCompare(b.plan_id)) };
      if (method === 'DELETE') {
        const id = str(d.plan_id); if (db.subs.some(s => s.plan_id === id)) fail(409, 'บันทึก/ลบไม่ได้: ข้อมูลอ้างอิงไม่ถูกต้อง หรือมีข้อมูลอื่นอ้างอิงอยู่');
        db.plans = db.plans.filter(p => p.plan_id !== id); return { ok: true };
      }
      if (method !== 'POST' && method !== 'PUT') fail(405, 'Method not allowed');
      const months = parseInt(d.duration_months, 10), price = Number(d.price);
      if (!str(d.plan_id) || !str(d.plan_name) || !(months >= 1 && months <= 99) || isNaN(price) || price < 0) fail(422, 'กรุณาตรวจสอบรหัส ชื่อ ระยะเวลา 1-99 เดือน และราคาไม่ติดลบ');
      const row = { plan_id: str(d.plan_id), plan_name: str(d.plan_name), duration_months: months, price };
      const dup = db.plans.some(p => p.plan_name === row.plan_name && p.plan_id !== row.plan_id);
      if (method === 'POST') { if (dup || db.plans.some(p => p.plan_id === row.plan_id)) fail(409, 'ข้อมูลซ้ำกับที่มีอยู่แล้ว (รหัส/อีเมล/username/ชื่อแผน)'); db.plans.push(row); }
      else { if (dup) fail(409, 'ข้อมูลซ้ำกับที่มีอยู่แล้ว (รหัส/อีเมล/username/ชื่อแผน)'); const i = db.plans.findIndex(p => p.plan_id === row.plan_id); if (i >= 0) db.plans[i] = row; }
      return { ok: true };
    },
    trainers({ method, body: d, db }) {
      need(['admin']);
      if (method === 'GET') return { items: db.trainers.map(strip).sort((a, b) => a.trainer_id.localeCompare(b.trainer_id)) };
      if (method === 'DELETE') {
        const id = str(d.trainer_id); if (db.classes.some(c => c.trainer_id === id)) fail(409, 'บันทึก/ลบไม่ได้: ข้อมูลอ้างอิงไม่ถูกต้อง หรือมีข้อมูลอื่นอ้างอิงอยู่');
        db.trainers = db.trainers.filter(t => t.trainer_id !== id); return { ok: true };
      }
      if (method !== 'POST' && method !== 'PUT') fail(405, 'Method not allowed');
      for (const k of ['trainer_id', 'first_name', 'last_name', 'phone', 'specialty', 'username']) if (!str(d[k])) fail(422, `กรุณากรอก ${k}`);
      const row = { trainer_id: str(d.trainer_id), first_name: str(d.first_name), last_name: str(d.last_name), phone: str(d.phone), specialty: str(d.specialty), username: str(d.username) };
      const dupUser = db.trainers.some(t => t.username === row.username && t.trainer_id !== row.trainer_id);
      if (method === 'POST') {
        if (!d.password) fail(422, 'กรุณากำหนดรหัสผ่าน');
        if (dupUser || db.trainers.some(t => t.trainer_id === row.trainer_id)) fail(409, 'ข้อมูลซ้ำกับที่มีอยู่แล้ว (รหัส/อีเมล/username/ชื่อแผน)');
        db.trainers.push({ ...row, password: String(d.password) });
      } else {
        if (dupUser) fail(409, 'ข้อมูลซ้ำกับที่มีอยู่แล้ว (รหัส/อีเมล/username/ชื่อแผน)');
        const t = db.trainers.find(x => x.trainer_id === row.trainer_id); if (t) { Object.assign(t, row); if (d.password) t.password = String(d.password); }
      }
      return { ok: true };
    },
    classes(ctx) {
      const { method, q, body: d, db } = ctx; need(['admin', 'trainer', 'member']);
      if (method === 'GET') {
        const m = new Date(), a = q.start || `${m.getFullYear()}-${pad(m.getMonth() + 1)}-01`, b = q.end || `${m.getFullYear()}-${pad(m.getMonth() + 1)}-${pad(new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate())}`;
        const items = db.classes.filter(c => c.class_date >= a && c.class_date <= b).map(c => { const t = db.trainers.find(x => x.trainer_id === c.trainer_id); return { ...c, first_name: t.first_name, last_name: t.last_name, seats_remaining: c.max_seats - live(db, c.schedule_id) }; })
          .sort((x, y) => x.class_date.localeCompare(y.class_date) || x.start_time.localeCompare(y.start_time));
        return { items, trainers: db.trainers.map(({ trainer_id, first_name, last_name }) => ({ trainer_id, first_name, last_name })).sort((x, y) => x.first_name.localeCompare(y.first_name)) };
      }
      need(['admin']);
      if (method === 'DELETE') {
        const id = str(d.schedule_id); if (db.bookings.some(b => b.schedule_id === id)) fail(409, 'บันทึก/ลบไม่ได้: ข้อมูลอ้างอิงไม่ถูกต้อง หรือมีข้อมูลอื่นอ้างอิงอยู่');
        db.classes = db.classes.filter(c => c.schedule_id !== id); return { ok: true };
      }
      if (method !== 'POST' && method !== 'PUT') fail(405, 'Method not allowed');
      for (const k of ['schedule_id', 'class_name', 'class_date', 'start_time', 'end_time', 'room', 'max_seats', 'trainer_id']) if (!str(d[k])) fail(422, `กรุณากรอก ${k}`);
      const seats = parseInt(d.max_seats, 10);
      if (tm(d.end_time) <= tm(d.start_time) || !(seats >= 1 && seats <= 999)) fail(422, 'เวลาเลิกต้องมากกว่าเวลาเริ่ม และจำนวนที่นั่ง 1-999'); // BR-3
      if (!db.trainers.some(t => t.trainer_id === str(d.trainer_id))) fail(409, 'บันทึก/ลบไม่ได้: ข้อมูลอ้างอิงไม่ถูกต้อง หรือมีข้อมูลอื่นอ้างอิงอยู่');
      const row = { schedule_id: str(d.schedule_id), class_name: str(d.class_name), class_date: str(d.class_date), start_time: tm(d.start_time), end_time: tm(d.end_time), room: str(d.room), max_seats: seats, trainer_id: str(d.trainer_id) };
      if (method === 'POST') { if (db.classes.some(c => c.schedule_id === row.schedule_id)) fail(409, 'ข้อมูลซ้ำกับที่มีอยู่แล้ว (รหัส/อีเมล/username/ชื่อแผน)'); db.classes.push(row); }
      else { const i = db.classes.findIndex(c => c.schedule_id === row.schedule_id); if (i >= 0) db.classes[i] = row; }
      return { ok: true };
    },
    subscriptions({ method, body: d, db }) {
      need(['admin']);
      if (method === 'GET') return {
        items: db.subs.map(s => ({ ...s, first_name: db.members.find(m => m.member_id === s.member_id).first_name, last_name: db.members.find(m => m.member_id === s.member_id).last_name, plan_name: db.plans.find(p => p.plan_id === s.plan_id)?.plan_name, subscription_status: s.end_date >= today() ? 'ACTIVE' : 'EXPIRED' }))
          .sort((a, b) => b.start_date.localeCompare(a.start_date) || a.member_id.localeCompare(b.member_id)),
        members: db.members.map(({ member_id, first_name, last_name }) => ({ member_id, first_name, last_name })).sort((a, b) => a.member_id.localeCompare(b.member_id)),
        plans: cp(db.plans).sort((a, b) => a.plan_id.localeCompare(b.plan_id)),
      };
      if (method !== 'POST') fail(405, 'Method not allowed');
      for (const k of ['member_id', 'plan_id', 'start_date', 'payment_method']) if (!str(d[k])) fail(422, `กรุณากรอก ${k}`);
      if (!validDate(str(d.start_date))) fail(422, 'วันเริ่มสมัครไม่ถูกต้อง');
      const p = db.plans.find(x => x.plan_id === str(d.plan_id)); if (!p) fail(422, 'ไม่พบแผนสมาชิก');
      const pay = payFields(d, p.price);
      if (!db.members.some(m => m.member_id === str(d.member_id))) fail(409, 'บันทึก/ลบไม่ได้: ข้อมูลอ้างอิงไม่ถูกต้อง หรือมีข้อมูลอื่นอ้างอิงอยู่');
      if (db.subs.some(s => s.member_id === str(d.member_id) && s.start_date === str(d.start_date))) fail(409, 'ข้อมูลซ้ำกับที่มีอยู่แล้ว (รหัส/อีเมล/username/ชื่อแผน)');
      return [201, { ok: true, end_date: addSub(db, str(d.member_id), p.plan_id, str(d.start_date), p.duration_months, pay) }];
    },
    bookings({ method, body: d, db }) {
      const u = need(['admin', 'trainer', 'member']);
      if (method === 'GET') {
        const rows = db.bookings.map(b => { const s = db.classes.find(c => c.schedule_id === b.schedule_id), m = db.members.find(x => x.member_id === b.member_id); return { member_id: b.member_id, first_name: m.first_name, last_name: m.last_name, schedule_id: b.schedule_id, class_name: s.class_name, class_date: s.class_date, start_time: s.start_time, booking_datetime: b.booking_datetime, booking_status: b.booking_status, _t: s.trainer_id }; })
          .filter(r => u.role === 'member' ? r.member_id === u.id : u.role === 'trainer' ? r._t === u.id : true)
          .sort((a, b) => b.class_date.localeCompare(a.class_date) || a.start_time.localeCompare(b.start_time));
        return { items: rows.map(({ _t, ...r }) => r) };
      }
      if (method === 'POST') {
        if (u.role === 'trainer') fail(403, 'เทรนเนอร์ไม่มีสิทธิ์สร้างการจอง');
        const sid = str(d.schedule_id), mid = u.role === 'member' ? u.id : str(d.member_id);
        if (!sid || !mid) fail(422, 'กรุณาระบุสมาชิกและรอบคลาส');
        const s = db.classes.find(c => c.schedule_id === sid); if (!s) fail(422, 'ไม่พบรอบคลาส');
        if (new Date(`${s.class_date}T${s.start_time}`) < new Date()) fail(422, 'รอบคลาสนี้เริ่มไปแล้ว ไม่สามารถจองได้'); // BR-13
        if (!db.members.some(m => m.member_id === mid)) fail(422, 'ไม่พบสมาชิก');
        if (!db.subs.some(x => x.member_id === mid && x.start_date <= s.class_date && x.end_date >= s.class_date)) fail(422, 'แพ็กเกจของสมาชิกไม่ครอบคลุมวันที่เรียน'); // BR-12
        const old = db.bookings.find(b => b.member_id === mid && b.schedule_id === sid);
        if (old && old.booking_status !== 'CANCELLED') fail(422, 'สมาชิกจองรอบนี้ไว้แล้ว');
        if (live(db, sid) >= s.max_seats) fail(422, 'คลาสเต็มแล้ว ไม่สามารถจองเพิ่มได้'); // BR-1
        if (old) { old.booking_status = 'BOOKED'; old.booking_datetime = nowDT(); } else db.bookings.push({ member_id: mid, schedule_id: sid, booking_datetime: nowDT(), booking_status: 'BOOKED' });
        return [201, { ok: true }];
      }
      if (method !== 'PATCH') fail(405, 'Method not allowed');
      const status = d.booking_status, mid = d.member_id || '', sid = d.schedule_id || '';
      if (!['BOOKED', 'CANCELLED', 'ATTENDED', 'NO_SHOW'].includes(status)) fail(422, 'สถานะไม่ถูกต้อง'); // BR-5
      if (u.role === 'trainer' && !db.classes.some(c => c.schedule_id === sid && c.trainer_id === u.id)) fail(403, 'ไม่มีสิทธิ์จัดการรอบคลาสนี้');
      if (u.role === 'member' && mid !== u.id) fail(403, 'ไม่มีสิทธิ์');
      if (u.role === 'member' && status !== 'CANCELLED') fail(403, 'สมาชิกยกเลิกได้เท่านั้น');
      const s = db.classes.find(c => c.schedule_id === sid); if (!s) fail(422, 'ไม่พบรอบคลาส');
      if (status !== 'CANCELLED' && db.bookings.filter(b => b.schedule_id === sid && b.booking_status !== 'CANCELLED' && b.member_id !== mid).length >= s.max_seats) fail(422, 'จำนวนจองเต็มตาม max_seats');
      const b = db.bookings.find(x => x.member_id === mid && x.schedule_id === sid); if (b) b.booking_status = status;
      return { ok: true };
    },
    checkin({ method, body: d, db }) { // BR-8
      if (method === 'GET') {
        need(['admin']);
        return { items: db.checkins.map(c => { const m = db.members.find(x => x.member_id === c.member_id); return { ...c, first_name: m.first_name, last_name: m.last_name }; }).sort((a, b) => b.check_in_time.localeCompare(a.check_in_time) || a.member_id.localeCompare(b.member_id)) };
      }
      if (method !== 'POST') fail(405, 'Method not allowed');
      const mid = str(d.member_id).toUpperCase(); if (!mid) fail(422, 'กรุณาระบุรหัสสมาชิก');
      if (!db.members.some(m => m.member_id === mid)) fail(404, 'ไม่พบสมาชิก');
      if (!active(db, mid, today())) fail(403, 'สมาชิกไม่มีแพ็กเกจที่ใช้งานได้');
      const n = Math.max(0, ...db.checkins.filter(c => c.member_id === mid).map(c => c.check_in_no)) + 1, t = nowDT();
      db.checkins.push({ member_id: mid, check_in_no: n, check_in_time: t });
      return [201, { ok: true, check_in_no: n, check_in_time: t }];
    },
    profile({ db }) { // BR-14: ไม่ส่ง password
      const u = need(['member']), m = db.members.find(x => x.member_id === u.id); if (!m) fail(404, 'ไม่พบสมาชิก');
      const b = pd(m.birth_date), n = new Date(); let age = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) age--;
      const history = db.subs.filter(s => s.member_id === u.id).map(s => { const p = db.plans.find(x => x.plan_id === s.plan_id); return { ...s, plan_name: p.plan_name, duration_months: p.duration_months, price: p.price }; })
        .sort((a, b) => b.end_date.localeCompare(a.end_date) || b.start_date.localeCompare(a.start_date));
      const current = history[0] || null, { admin_id, password, ...pub } = m;
      return { profile: { ...pub, age, subscription_status: current && current.end_date >= today() ? 'ACTIVE' : 'EXPIRED' }, current, history };
    },
    dashboard({ db }) {
      need(['admin']);
      return { members: db.members.length, trainers: db.trainers.length, plans: db.plans.length, classes: db.classes.filter(c => c.class_date >= today()).length,
        expired: db.members.filter(m => !db.subs.some(s => s.member_id === m.member_id && s.end_date >= today())).length,
        total_revenue: db.subs.reduce((a, s) => a + Number(s.amount_paid), 0) }; // BR-17
    },
    trainer_report({ q, db }) {
      const u = need(['trainer', 'admin']), id = u.role === 'trainer' ? u.id : str(q.trainer_id);
      const items = db.classes.filter(c => !id || c.trainer_id === id).map(c => { const t = db.trainers.find(x => x.trainer_id === c.trainer_id); return { schedule_id: c.schedule_id, class_name: c.class_name, class_date: c.class_date, start_time: c.start_time, end_time: c.end_time, room: c.room, max_seats: c.max_seats, first_name: t.first_name, last_name: t.last_name, booked: live(db, c.schedule_id), attended: db.bookings.filter(b => b.schedule_id === c.schedule_id && b.booking_status === 'ATTENDED').length }; })
        .sort((a, b) => b.class_date.localeCompare(a.class_date) || b.start_time.localeCompare(a.start_time));
      return { items, trainers: u.role === 'admin' ? db.trainers.map(({ trainer_id, first_name, last_name }) => ({ trainer_id, first_name, last_name })).sort((a, b) => a.trainer_id.localeCompare(b.trainer_id)) : [] };
    }
  };
  H.schedule = H.classes;

  const realFetch = window.fetch.bind(window);
  window.fetch = async (url, opts = {}) => {
    const m = String(url).match(/\/api\/([a-z_]+)\.php(?:\?(.*))?$/);
    if (!m || !H[m[1]]) return realFetch(url, opts);
    const reply = (st, j) => new Response(JSON.stringify(j), { status: st, headers: { 'Content-Type': 'application/json' } });
    try {
      const db = load(), q = Object.fromEntries(new URLSearchParams(m[2] || '')), method = (opts.method || 'GET').toUpperCase();
      let body = {}; try { body = opts.body ? JSON.parse(opts.body) : {}; } catch (_) {}
      const r = H[m[1]]({ q, method, body, db }); save(db);
      return Array.isArray(r) ? reply(r[0], r[1]) : reply(200, r);
    } catch (e) {
      if (e instanceof Err) return reply(e.st, { error: e.message });
      console.error(e); return reply(500, { error: 'เกิดข้อผิดพลาดในโหมดเดโม: ' + e.message });
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('details');
    b.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:99999;font:12px/1.5 system-ui,sans-serif;background:#fff8e1;color:#5d4037;border:1px solid #ffca28;border-radius:8px;padding:6px 10px;max-width:290px;box-shadow:0 2px 8px rgba(0,0,0,.18)';
    b.innerHTML = '<summary style="cursor:pointer;font-weight:600">โหมดเดโม (ไม่มีฐานข้อมูลจริง)</summary>' +
      '<div style="margin-top:6px">ข้อมูลเก็บในเบราว์เซอร์ของคุณเท่านั้น คนอื่นไม่เห็น<br><b>บัญชีทดสอบ</b><br>แอดมิน: admin / admin1234<br>เทรนเนอร์: trainer1 / trainer1234<br>สมาชิก: somsri@example.com / member1234<br>สมาชิกหมดอายุ (ทดสอบ BR-8/12): wichai@example.com / member1234<br>' +
      '<button id="demo-reset" style="margin-top:6px;padding:2px 8px;cursor:pointer">รีเซ็ตข้อมูลเดโม</button></div>';
    document.body.appendChild(b);
    document.getElementById('demo-reset').onclick = () => { try { localStorage.removeItem(KEY); sessionStorage.removeItem(SKEY); } catch (_) {} location.href = location.pathname.replace(/pages\/.*$/, '') + 'pages/login/login.html'; };
  });
})();
