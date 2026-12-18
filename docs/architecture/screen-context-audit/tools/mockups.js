// SVG mockups following project tokens (AGENTS.md): primary #D71113, header #A21D22, bg #FAFAFC, surface #FFF, text #000,
// secondary #6F6F6F, divider #CACCCD, Roboto, radii md=10/sm=4/xl=20, 44px touch targets, FloatingActionBar, BottomSheetWindow.
const { esc } = require('./svg');
const P = '#D71113', H = '#A21D22', BG = '#FAFAFC', S = '#FFFFFF', T = '#000000', T2 = '#6F6F6F', D = '#CACCCD', OK = '#12B76A', WARN = '#F59E0B';
const F = 'font-family="Roboto, Segoe UI, Arial, sans-serif"';
const t = (x, y, s, o = {}) => `<text x="${x}" y="${y}" ${F} font-size="${o.size || 13}" font-weight="${o.w || 400}" fill="${o.fill || T}" text-anchor="${o.anchor || 'start'}">${esc(s)}</text>`;
const rect = (x, y, w, h, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 10}" fill="${o.fill || S}" ${o.stroke ? `stroke="${o.stroke}" stroke-width="${o.sw || 1}"` : ''} ${o.dash ? 'stroke-dasharray="6 4"' : ''}/>`;
const btn = (x, y, w, label, kind = 'primary', h = 44) => kind === 'primary' ? rect(x, y, w, h, { fill: P }) + t(x + w / 2, y + 27, label, { fill: '#fff', w: 600, anchor: 'middle', size: 14 }) : kind === 'outline' ? rect(x, y, w, h, { fill: S, stroke: P, sw: 1.5 }) + t(x + w / 2, y + 27, label, { fill: P, w: 600, anchor: 'middle', size: 14 }) : rect(x, y, w, h, { fill: '#F0F0F2' }) + t(x + w / 2, y + 27, label, { fill: T2, w: 600, anchor: 'middle', size: 14 });
const bullhorn = (x, y, hl) => (hl ? `<circle cx="${x + 22}" cy="${y + 22}" r="26" fill="none" stroke="${WARN}" stroke-width="2.5" stroke-dasharray="5 3"/>` : '') + `<path d="M${x + 10} ${y + 17} l16 -8 v26 l-16 -8 z M${x + 12} ${y + 27} l4 10" fill="none" stroke="${P}" stroke-width="2" stroke-linejoin="round"/>`;
function phone(x, y, caption, body, opts = {}) {
  const W = 393, Hh = 780;
  let s = `<g transform="translate(${x},${y})">`;
  s += `<rect x="0" y="0" width="${W}" height="${Hh}" rx="34" fill="${BG}" stroke="#1F2937" stroke-width="3"/>`;
  s += `<path d="M3 34 a31 31 0 0 1 31 -31 h325 a31 31 0 0 1 31 31 v78 h-387 z" fill="${H}"/>`;
  s += t(26, 30, '9:41', { fill: '#fff', size: 12, w: 600 });
  s += t(W / 2, 82, opts.title || '', { fill: '#fff', size: 17, w: 700, anchor: 'middle' });
  if (!opts.noBack) s += `<path d="M30 76 l-8 -6 l8 -6" fill="none" stroke="#fff" stroke-width="2.4"/>`;
  s += (opts.header || '');
  s += body;
  s += '</g>';
  s += t(x + W / 2, y + Hh + 26, caption, { size: 12.5, w: 600, fill: '#374151', anchor: 'middle' });
  return s;
}
function wrap(title, subtitle, content, w, h) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#EEF0F3"/>` + t(24, 34, title, { size: 19, w: 700 }) + t(24, 56, subtitle, { size: 12, fill: T2 }) + content + `<text x="24" y="${h - 14}" ${F} font-size="10.5" fill="#6B7280">Mockup ĐỀ XUẤT (PROPOSED) — không phải giao diện hiện có, trừ khung có nhãn "HIỆN TẠI". Token: project AGENTS.md (#D71113 / #A21D22 / #FAFAFC, Roboto, BottomSheetWindow, FloatingActionBar).</text></svg>`;
}
const card = (x, y, w, h, inner = '') => rect(x, y, w, h, { fill: S, stroke: '#ECECEF' }) + inner;
const row = (x, y, k, v, w = 345) => t(x, y, k, { size: 12, fill: T2 }) + t(x + w, y, v, { size: 13, w: 500, anchor: 'end' });
const chip = (x, y, label, on = false, w) => { const ww = w || (label.length * 7.2 + 24); return rect(x, y, ww, 30, { r: 15, fill: on ? '#FDECEC' : S, stroke: on ? P : D }) + t(x + ww / 2, y + 20, label, { size: 12, w: 600, fill: on ? P : T2, anchor: 'middle' }) + ''; };
const field = (x, y, w, label, val, locked) => t(x, y, label, { size: 12, w: 600 }) + rect(x, y + 6, w, 40, { r: 4, fill: locked ? '#F3F4F6' : S, stroke: D }) + t(x + 12, y + 31, val, { size: 13, fill: locked ? T2 : T }) + (locked ? `<path d="M${x + w - 28} ${y + 28} h12 v9 h-12 z M${x + w - 25} ${y + 28} v-4 a3 3 0 0 1 6 0 v4" fill="none" stroke="${T2}" stroke-width="1.5"/>` : '');
const sheetShell = (title, inner, hgt = 560) => `<rect x="0" y="${780 - hgt}" width="393" height="${hgt}" rx="20" fill="#000" opacity="0"/>` + `<rect x="0" y="0" width="393" height="780" rx="34" fill="#000" opacity="0.38"/>` + `<path d="M0 ${780 - hgt + 20} a20 20 0 0 1 20 -20 h353 a20 20 0 0 1 20 20 v${hgt - 20 - 0} a34 34 0 0 1 -34 34 h-325 a34 34 0 0 1 -34 -34 z" fill="${S}"/><rect x="166" y="${780 - hgt + 8}" width="60" height="5" rx="3" fill="${D}"/>` + t(24, 780 - hgt + 42, title, { size: 16, w: 700 }) + `<path d="M355 ${780 - hgt + 28} l12 12 m0 -12 l-12 12" stroke="${T2}" stroke-width="2"/>` + `<line x1="0" x2="393" y1="${780 - hgt + 56}" y2="${780 - hgt + 56}" stroke="#ECECEF"/>` + inner;
const warnBox = (x, y, w, lines, fill = '#FFFBEB', stroke = WARN) => rect(x, y, w, 12 + lines.length * 17, { r: 8, fill, stroke }) + lines.map((l, i) => t(x + 12, y + 20 + i * 17, l, { size: 11.5, fill: '#92400E' })).join('');

const out = {};

// 1) Session detail: current vs entry
{
  const cur = phone(30, 80, 'HIỆN TẠI — Chi tiết buổi tập (ClassSessionDetailScreen)',
    card(16, 130, 361, 120, t(32, 160, 'Taekwondo cơ bản A1', { size: 16, w: 700 }) + row(32, 190, 'Ngày', '12/01/2027', 329) + row(32, 214, 'Giờ', '18:00 – 19:30', 329) + row(32, 238, 'HLV', 'HLV (primaryCoach)', 329)) +
    card(16, 262, 361, 90, t(32, 292, 'Tiến độ học', { w: 600 }) + t(32, 320, 'scheduled / active / completed …', { size: 12, fill: T2 })) +
    card(16, 364, 361, 80, t(32, 394, 'Sức chứa khóa', { w: 600 }) + t(32, 420, 'currentStudentCount / capacity', { size: 12, fill: T2 })) +
    rect(0, 660, 393, 120, { r: 0, fill: S, stroke: '#ECECEF' }) + btn(16, 676, 110, 'Đánh giá', 'outline') + btn(136, 676, 190, 'Xin nghỉ phép', 'primary') + rect(336, 676, 44, 44, { r: 10, fill: '#fff' }) + `<path d="M349 700 h18 m-9 -9 v18" stroke="${P}" stroke-width="0"/>` + t(358, 704, '🗑', { anchor: 'middle', size: 20 }), { title: 'Chi tiết buổi tập' });
  const prop = phone(450, 80, 'ĐỀ XUẤT — thêm nút Bullhorn trong FloatingActionBar',
    card(16, 130, 361, 120, t(32, 160, 'Taekwondo cơ bản A1', { size: 16, w: 700 }) + row(32, 190, 'Ngày', '12/01/2027', 329) + row(32, 214, 'Giờ', '18:00 – 19:30', 329) + row(32, 238, 'HLV', 'HLV (primaryCoach)', 329)) +
    card(16, 262, 361, 90, t(32, 292, 'Tiến độ học', { w: 600 }) + t(32, 320, 'scheduled / active / completed …', { size: 12, fill: T2 })) +
    rect(0, 660, 393, 120, { r: 0, fill: S, stroke: '#ECECEF' }) + btn(16, 676, 96, 'Đánh giá', 'outline') + btn(120, 676, 150, 'Xin nghỉ phép', 'primary') + rect(278, 676, 44, 44, { r: 10, fill: '#fff' }) + bullhorn(278, 676, true) + t(358, 704, '🗑', { anchor: 'middle', size: 20 }) +
    rect(150, 596, 230, 54, { r: 8, fill: '#FFFBEB', stroke: WARN }) + t(160, 618, 'Chỉ hiện khi capabilities.canSend', { size: 11.5, fill: '#92400E', w: 600 }) + t(160, 636, 'và target CLASS_SESSION được phép', { size: 11.5, fill: '#92400E' }), { title: 'Chi tiết buổi tập' });
  out['01-session-detail-entry.svg'] = wrap('Chi tiết buổi tập — vị trí mở Composer', 'Entry: nút icon Bullhorn 44px cùng hàng FloatingActionBar; ẩn nếu không có quyền gửi', cur + prop, 900, 940);
}
// 2) Composer locked scope (session)
{
  const body = sheetShell('Gửi thông báo',
    t(24, 306, 'Phạm vi người nhận', { size: 12, w: 600 }) +
    rect(24, 314, 345, 54, { r: 10, fill: '#F3F4F6', stroke: D }) + t(40, 336, 'Buổi tập · Taekwondo cơ bản A1', { w: 600, size: 13.5 }) + t(40, 356, '12/01/2027 · 18:00–19:30 · CLASS_SESSION', { size: 11.5, fill: T2 }) + `<path d="M341 335 h12 v9 h-12 z M344 335 v-4 a3 3 0 0 1 6 0 v4" fill="none" stroke="${T2}" stroke-width="1.5"/>` +
    t(24, 392, 'Đối tượng nhận', { size: 12, w: 600 }) + chip(24, 400, 'Học viên', true) + chip(104, 400, 'Phụ huynh', true) + chip(194, 400, 'Nhân sự', false) + t(262, 420, '(khóa theo quyền)', { size: 10.5, fill: T2 }) +
    field(24, 454, 345, 'Tiêu đề', 'Nhớ mang giày thể thao buổi tới') +
    field(24, 512, 345, 'Nội dung', 'Buổi 12/01 tập trên sàn gỗ, các em mang giày…') +
    t(24, 592, 'Khẩn', { size: 13, w: 600 }) + rect(325, 576, 44, 24, { r: 12, fill: D }) + `<circle cx="337" cy="588" r="9" fill="#fff"/>` +
    btn(24, 612, 150, 'Xem trước', 'outline') + btn(184, 612, 185, 'Tiếp tục', 'primary') +
    t(196, 662, 'Phạm vi bị khóa theo màn nguồn', { size: 11, fill: T2, anchor: 'middle' }), 520);
  out['02-composer-session-scope-locked.svg'] = wrap('Composer — phạm vi bị KHÓA theo buổi tập', 'Bottom Sheet (BottomSheetWindow). Nguồn: classSessionId; FE không cho đổi target; BE vẫn kiểm tra phân công', phone(30, 80, 'Composer mở từ Chi tiết buổi tập', `<rect x="16" y="130" width="361" height="100" rx="10" fill="#fff" stroke="#ECECEF"/>` + t(32, 160, 'Taekwondo cơ bản A1', { size: 16, w: 700 }) + body, { title: 'Chi tiết buổi tập' }) + warnBox(460, 120, 330, ['Context truyền vào Composer (PROPOSED):', 'sourceScreenId = S-SESSION-DETAIL', 'targetType = CLASS_SESSION', 'targetId = classSessionId', 'targetDisplayName = (từ UI, BE tự lấy tên thật)', 'allowedTargetScopes = [CLASS_SESSION]', 'recipientPreview = từ POST /preview (không tính ở FE)']) , 820, 940);
}
// 3) Preview/confirm
{
  const body = sheetShell('Xác nhận gửi',
    t(24, 330, 'Buổi tập · Taekwondo cơ bản A1 (12/01/2027)', { size: 13.5, w: 600 }) +
    card(24, 346, 345, 138, row(40, 376, 'Học viên', '18', 313) + row(40, 402, 'Phụ huynh (tài khoản)', '15', 313) + row(40, 428, 'Tổng tài khoản duy nhất', '27', 313) + row(40, 454, 'Có thể nhận push', '25', 313) + row(40, 478, 'Học viên chưa có tài khoản', '3', 313)) +
    warnBox(24, 498, 345, ['Số liệu từ POST /preview (BE) — không tính ở FE.', 'Cảnh báo BE (warnings[]) hiển thị tại đây.']) +
    btn(24, 574, 150, 'Quay lại', 'outline') + btn(184, 574, 185, 'Gửi thông báo', 'primary'), 520);
  out['03-composer-confirm-preview.svg'] = wrap('Composer — bước xác nhận với preview người nhận', 'Dữ liệu minh họa; số thật do BE trả (PreviewResponse). Gửi dùng clientRequestId UUID sinh một lần', phone(30, 80, 'Bước xác nhận trước khi gửi', body, { title: 'Chi tiết buổi tập', noBack: false }), 460, 940);
}
// 4) Course detail + composer
{
  const base = card(16, 130, 361, 130, t(32, 160, 'Khóa Cơ bản A1', { size: 16, w: 700 }) + row(32, 190, 'Trạng thái', 'Đang mở', 329) + row(32, 214, 'Học viên', '18 / 25', 329) + row(32, 238, 'Lịch học', '3 lịch (REQUIRED/STANDARD)', 329)) + card(16, 272, 361, 70, t(32, 302, 'HLV · Trợ giảng · Học viên  ›', { w: 600 })) + rect(0, 660, 393, 120, { r: 0, fill: S, stroke: '#ECECEF' }) + btn(16, 676, 96, 'Chỉnh sửa', 'outline') + btn(120, 676, 150, 'Gói học', 'primary') + rect(278, 676, 44, 44, { r: 10, fill: '#fff' }) + bullhorn(278, 676, true) + t(358, 704, '🗑', { anchor: 'middle', size: 20 });
  const sheet = base + sheetShell('Gửi thông báo',
    t(24, 330, 'Phạm vi người nhận', { size: 12, w: 600 }) + rect(24, 338, 345, 54, { r: 10, fill: '#F3F4F6', stroke: D }) + t(40, 360, 'Khóa · Cơ bản A1 (cả khóa)', { w: 600, size: 13.5 }) + t(40, 380, 'COURSE — cần quyền gửi toàn tenant', { size: 11.5, fill: T2 }) +
    t(24, 412, 'Thu hẹp phạm vi (tùy chọn)', { size: 12, w: 600 }) + chip(24, 420, 'Cả khóa', true) + chip(112, 420, 'Lịch thứ 3 · 18:00', false) + chip(268, 420, 'Lịch thứ 5', false) +
    field(24, 466, 345, 'Tiêu đề', 'Kế hoạch kiểm tra cuối khóa') + t(24, 540, 'Nội dung: Kiểm tra cuối khóa dự kiến ngày …', { size: 12, fill: T2 }) +
    btn(24, 580, 150, 'Xem trước', 'outline') + btn(184, 580, 185, 'Tiếp tục', 'primary'), 520);
  out['04-course-detail-composer.svg'] = wrap('Chi tiết khóa học — Composer (phạm vi khóa, cho phép thu hẹp xuống CourseSchedule)', 'COURSE ≠ COURSE_SCHEDULE ≠ CLASS_SESSION. HLV phân công chỉ gửi được COURSE_SCHEDULE/CLASS_SESSION/PERSON (BE AnnouncementAccessPolicy)', phone(30, 80, 'Entry: nút Bullhorn trong FloatingActionBar', base, { title: 'Khóa Cơ bản A1' }) + phone(450, 80, 'Composer — scope COURSE, có thể thu hẹp', sheet, { title: 'Khóa Cơ bản A1' }), 880, 940);
}
// 5) Branch
{
  const base = card(16, 130, 361, 170, t(32, 160, 'Cơ sở Văn Quán', { size: 16, w: 700 }) + row(32, 190, 'Địa chỉ', '…', 329) + row(32, 214, 'Hotline', '…', 329) + row(32, 238, 'Trạng thái', 'Đang bảo trì', 329) + `<rect x="32" y="250" width="110" height="24" rx="12" fill="#FEF3C7"/>` + t(87, 267, 'MAINTENANCE', { size: 11, w: 700, fill: '#92400E', anchor: 'middle' })) + card(16, 312, 361, 50, t(32, 343, 'Khung giờ học  ›', { w: 600 })) + rect(0, 660, 393, 120, { r: 0, fill: S, stroke: '#ECECEF' }) + btn(16, 676, 200, 'Chỉnh sửa', 'outline') + rect(226, 676, 44, 44, { r: 10, fill: '#fff' }) + bullhorn(226, 676, true) + t(358, 704, '🗑', { anchor: 'middle', size: 20 });
  const sheet = base + sheetShell('Gửi thông báo',
    t(24, 330, 'Phạm vi người nhận', { size: 12, w: 600 }) + rect(24, 338, 345, 54, { r: 10, fill: '#F3F4F6', stroke: D }) + t(40, 360, 'Cơ sở · Văn Quán', { w: 600, size: 13.5 }) + t(40, 380, 'BRANCH (id số) — SEND_TENANT', { size: 11.5, fill: T2 }) +
    t(24, 412, 'Mẫu gợi ý theo trạng thái cơ sở', { size: 12, w: 600 }) + chip(24, 420, 'Tạm đóng phòng tập', true) + chip(168, 420, 'Mở cửa lại', false) +
    field(24, 466, 345, 'Tiêu đề', 'Cơ sở Văn Quán tạm đóng từ …') + field(24, 524, 345, 'Nội dung', 'Do bảo trì, các buổi tập tạm nghỉ…') +
    btn(24, 596, 150, 'Xem trước', 'outline') + btn(184, 596, 185, 'Tiếp tục', 'primary'), 520);
  out['05-branch-detail-composer.svg'] = wrap('Chi tiết cơ sở — báo tạm đóng phòng tập', 'Entry: Bullhorn trong FloatingActionBar; gợi ý nhắc sau khi đổi status sang MAINTENANCE/CLOSED. Người nhận do BE resolve (cần xác minh)', phone(30, 80, 'Entry ở Chi tiết cơ sở', base, { title: 'Cơ sở Văn Quán' }) + phone(450, 80, 'Composer — scope BRANCH khóa', sheet, { title: 'Cơ sở Văn Quán' }), 880, 940);
}
// 6) Timetable sheet (current stub vs gated)
{
  const sheetBody = (hl) => sheetShell('Chi tiết lịch', t(24, 322, 'Loại sự kiện', { size: 11, fill: T2 }) + t(24, 340, 'Buổi tập', { size: 13.5, w: 500 }) + t(24, 372, 'Tên học phần', { size: 11, fill: T2 }) + t(24, 390, 'Taekwondo cơ bản A1', { size: 13.5, w: 500 }) + t(24, 422, 'Giảng viên', { size: 11, fill: T2 }) + t(24, 440, 'HLV …', { size: 13.5, w: 500 }) + btn(16, 480, 96, 'Xem chi tiết', 'outline') + btn(120, 480, 96, 'Đánh giá', 'primary') + btn(224, 480, 100, 'Xin nghỉ', 'primary') + rect(332, 480, 44, 44, { r: 10, fill: '#fff' }) + bullhorn(332, 480, hl), 460);
  const bg = card(16, 130, 361, 70, t(32, 160, '18:00  Taekwondo cơ bản A1', { w: 600 }) + t(32, 184, 'HLV …', { size: 12, fill: T2 }));
  out['06-timetable-sheet-entry.svg'] = wrap('Thời khóa biểu — Bottom Sheet "Chi tiết lịch"', 'Hiện tại nút Bullhorn có sẵn nhưng onNotify rỗng và hiển thị cho mọi vai trò; đề xuất gate theo capabilities và mở Composer', phone(30, 80, 'HIỆN TẠI — nút Bullhorn (stub, không gate)', bg + sheetBody(false), { title: 'Thời khóa biểu', noBack: true }) + phone(450, 80, 'ĐỀ XUẤT — chỉ hiện cho người có quyền gửi', bg + sheetBody(true), { title: 'Thời khóa biểu', noBack: true }), 880, 940);
}
// 7) Student list bulk select -> composer
{
  const item = (y, name, sel) => rect(16, y, 361, 62, { fill: S, stroke: sel ? P : '#ECECEF', sw: sel ? 1.8 : 1 }) + `<circle cx="42" cy="${y + 31}" r="11" fill="${sel ? P : '#fff'}" stroke="${sel ? P : D}" stroke-width="1.5"/>` + (sel ? `<path d="M37 ${y + 31} l4 4 l7 -8" stroke="#fff" stroke-width="2" fill="none"/>` : '') + t(66, y + 28, name, { w: 600 }) + t(66, y + 47, 'Đang học · Đai xanh', { size: 11.5, fill: T2 });
  const list = item(130, 'Nguyễn Văn A', true) + item(200, 'Trần Thị B', true) + item(270, 'Lê Văn C', false) + item(340, 'Phạm Thị D', true) + rect(0, 676, 393, 104, { r: 0, fill: S, stroke: '#ECECEF' }) + t(24, 704, 'Đã chọn 3 học viên', { w: 600 }) + btn(24, 716, 160, 'Bỏ chọn', 'outline', 40) + btn(196, 716, 173, 'Gửi thông báo', 'primary', 40);
  const hdr = `<rect x="16" y="94" width="361" height="0" fill="none"/>`;
  const sheet = list + sheetShell('Gửi thông báo', t(24, 330, 'Người nhận (chọn tay)', { size: 12, w: 600 }) + rect(24, 338, 345, 54, { r: 10, fill: '#fff', stroke: D }) + chip(34, 350, 'Nguyễn Văn A', true) + chip(150, 350, 'Trần Thị B', true) + chip(244, 350, 'Phạm Thị D', true) + t(24, 416, 'PERSON × 3 (tối đa 50) — cho phép bỏ từng người', { size: 11.5, fill: T2 }) + t(24, 442, 'Đối tượng nhận', { size: 12, w: 600 }) + chip(24, 450, 'Học viên', true) + chip(104, 450, 'Phụ huynh', true) + field(24, 496, 345, 'Tiêu đề', 'Nhắc nộp hồ sơ thi đai') + btn(24, 570, 150, 'Xem trước', 'outline') + btn(184, 570, 185, 'Tiếp tục', 'primary'), 520);
  out['07-student-list-bulk-composer.svg'] = wrap('Danh sách học viên — chọn nhiều và gửi thông báo (Bulk Action)', 'Màn hiện CHƯA có chế độ chọn nhiều; đây là đề xuất. Phạm vi cho phép đổi (chọn/bỏ người). Không dùng "chọn theo bộ lọc" vì BE chưa có target đó', phone(30, 80, 'Chế độ chọn nhiều → thanh hành động dưới', list, { title: 'Học viên' }) + phone(450, 80, 'Composer — phạm vi PERSON, cho chỉnh', sheet, { title: 'Học viên' }), 880, 940);
}
// 8) Notification tab global composer
{
  const inbox = rect(16, 130, 361, 70, { fill: S, stroke: '#ECECEF' }) + t(32, 160, 'Thông báo hệ thống', { w: 600 }) + t(32, 182, 'Nội dung rút gọn…', { size: 12, fill: T2 }) + rect(16, 210, 361, 70, { fill: S, stroke: '#ECECEF' }) + t(32, 240, 'Điểm danh', { w: 600 });
  const hdrActions = `<g><rect x="300" y="62" width="30" height="30" rx="8" fill="#ffffff22"/><path d="M308 80 h14" stroke="#fff" stroke-width="2"/>${bullhorn(334, 56, true).replace(new RegExp(P, 'g'), '#fff')}</g>`;
  const sheet = inbox + sheetShell('Soạn thông báo', t(24, 322, 'Gửi tới', { size: 12, w: 600 }) + chip(24, 330, 'Toàn trung tâm', true) + chip(150, 330, 'Cơ sở', false) + chip(214, 330, 'Khóa học', false) + chip(292, 330, 'Buổi', false) + chip(24, 368, 'Học viên', false) + chip(104, 368, 'Vai trò', false) + t(24, 424, 'Chỉ liệt kê loại target trong capabilities.allowedTargetTypes', { size: 11, fill: T2 }) + field(24, 440, 345, 'Tiêu đề', 'Nghỉ lễ 2/9') + field(24, 498, 345, 'Nội dung', 'Trung tâm nghỉ …') + btn(24, 580, 150, 'Xem trước', 'outline') + btn(184, 580, 185, 'Tiếp tục', 'primary'), 540);
  out['08-notification-tab-global-composer.svg'] = wrap('Tab Thông báo — Composer toàn cục (scope CHỌN ĐƯỢC)', 'Entry: Header Action cạnh nút Lọc (NotificationScreen.tsx:167). Phạm vi mở: người dùng chọn loại target từ /targets; BE giới hạn theo capabilities', phone(30, 80, 'Header Action "Soạn thông báo" (chỉ khi canSend)', inbox + '', { title: 'Thông báo', noBack: true, header: hdrActions }) + phone(450, 80, 'Composer — scope mở, chọn loại target', sheet, { title: 'Thông báo', noBack: true }), 880, 940);
}
exports.MOCKUPS = out;
