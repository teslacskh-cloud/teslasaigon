const express = require('express');
const path = require('node:path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// Clean SEO Page Routing
app.get(['/gioi-thieu', '/gioi-thieu/'], (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'gioi-thieu.html'));
});

// Clean SEO Vehicle Routes — Từng trang sản phẩm độc lập
app.get(['/model-y', '/model-y/'], (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'model-y.html'));
});
app.get(['/model-3', '/model-3/'], (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'model-3.html'));
});
app.get(['/cybertruck', '/cybertruck/'], (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'cybertruck.html'));
});
app.get(['/model-x', '/model-x/'], (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'model-x.html'));
});
app.get(['/lai-thu', '/lai-thu/'], (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'model-y.html'));
});

// Tạm thời vô hiệu hóa toàn bộ router /admin và /api/admin để bảo mật tuyệt đối khi online
app.use(['/admin', '/api/admin'], (req, res) => {
  res.status(404).sendFile(path.join(__dirname, '..', 'public', '404.html'));
});

// ==========================================
// 1. CARS API (CPT QUẢN LÝ XE)
// ==========================================

// Lấy danh sách xe (kèm bộ lọc)
app.get('/api/cars', (req, res) => {
  const { model, stock } = req.query;
  let query = 'SELECT * FROM cars WHERE 1=1';
  const params = [];

  if (model) {
    query += ' AND model = ?';
    params.push(model);
  }
  if (stock) {
    query += ' AND stock_status = ?';
    params.push(stock);
  }
  query += ' ORDER BY price_vnd ASC';

  const cars = db.prepare(query).all(...params);
  res.json({ success: true, data: cars });
});

// Chi tiết xe theo slug
app.get('/api/cars/:slug', (req, res) => {
  const car = db.prepare('SELECT * FROM cars WHERE slug = ?').get(req.params.slug);
  if (!car) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy xe' });
  }
  res.json({ success: true, data: car });
});

// Admin: Thêm xe mới
app.post('/api/admin/cars', (req, res) => {
  const {
    slug, name, model, variant, price_vnd, range_wltp, acceleration,
    top_speed, battery_capacity, drive_type, charging_standard, stock_status,
    image_url, description
  } = req.body;

  if (!slug || !name || !price_vnd) {
    return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc (slug, name, price)' });
  }

  try {
    const stmt = db.prepare(`
      INSERT INTO cars (slug, name, model, variant, price_vnd, range_wltp, acceleration, top_speed, battery_capacity, drive_type, charging_standard, stock_status, image_url, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      slug, name, model || 'Model Y', variant || 'Standard', Number(price_vnd),
      Number(range_wltp) || 500, acceleration || '5.0s', Number(top_speed) || 200,
      Number(battery_capacity) || 75, drive_type || 'awd', charging_standard || 'ccs2',
      stock_status || 'in_stock_hcm', image_url || '', description || ''
    );
    res.json({ success: true, id: result.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Admin: Cập nhật xe
app.put('/api/admin/cars/:id', (req, res) => {
  const {
    name, model, variant, price_vnd, range_wltp, acceleration,
    top_speed, battery_capacity, drive_type, charging_standard, stock_status,
    image_url, description
  } = req.body;

  try {
    const stmt = db.prepare(`
      UPDATE cars SET
        name = ?, model = ?, variant = ?, price_vnd = ?, range_wltp = ?,
        acceleration = ?, top_speed = ?, battery_capacity = ?, drive_type = ?,
        charging_standard = ?, stock_status = ?, image_url = ?, description = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    stmt.run(
      name, model, variant, Number(price_vnd), Number(range_wltp),
      acceleration, Number(top_speed), Number(battery_capacity), drive_type,
      charging_standard, stock_status, image_url, description, req.params.id
    );
    res.json({ success: true, message: 'Cập nhật thành công' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Admin: Xoá xe
app.delete('/api/admin/cars/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM cars WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Đã xoá xe' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==========================================
// 2. LEAD CAPTURE & CRM API
// ==========================================

// Client gửi lead (Lái thử / Báo giá)
app.post('/api/leads', (req, res) => {
  const { full_name, phone, car_model, district_hcm, request_type } = req.body;

  if (!full_name || !phone) {
    return res.status(400).json({ success: false, message: 'Vui lòng điền họ tên và số điện thoại.' });
  }

  const cleanPhone = phone.replace(/[^0-9]/g, '');
  if (!/^(0[3|5|7|8|9])[0-9]{8}$/.test(cleanPhone)) {
    return res.status(422).json({ success: false, message: 'Số điện thoại không đúng chuẩn Việt Nam.' });
  }

  const stmt = db.prepare(`
    INSERT INTO leads (full_name, phone, car_model, district_hcm, request_type)
    VALUES (?, ?, ?, ?, ?)
  `);
  const result = stmt.run(
    full_name, cleanPhone, car_model || 'Chưa xác định',
    district_hcm || 'TP. Hồ Chí Minh', request_type || 'Lái thử'
  );

  // Dispatch Webhook bất đồng bộ (non-blocking) sang n8n / Telegram
  const webhookSetting = db.prepare("SELECT value FROM settings WHERE key = 'webhook_url'").get();
  if (webhookSetting && webhookSetting.value && webhookSetting.value.startsWith('http')) {
    fetch(webhookSetting.value, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: 'teslaauto.vn',
        timestamp: new Date().toISOString(),
        customer: { name: full_name, phone: cleanPhone, district: district_hcm },
        lead_details: { car_model, request_type }
      })
    }).catch(err => console.error('Webhook dispatch error:', err.message));
  }

  res.json({ success: true, lead_id: result.lastInsertRowid, message: 'Tiếp nhận thông tin thành công!' });
});

// Admin: Lấy toàn bộ Lead
app.get('/api/leads', (req, res) => {
  const leads = db.prepare('SELECT * FROM leads ORDER BY id DESC').all();
  res.json({ success: true, data: leads });
});

// Admin: Đổi trạng thái Lead
app.patch('/api/leads/:id', (req, res) => {
  const { status } = req.body;
  db.prepare('UPDATE leads SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ success: true, message: 'Cập nhật trạng thái thành công' });
});

// ==========================================
// 3. SETTINGS & STATS
// ==========================================

app.get('/api/settings', (req, res) => {
  const rows = db.prepare('SELECT * FROM settings').all();
  const settings = {};
  rows.forEach(r => settings[r.key] = r.value);
  res.json({ success: true, data: settings });
});

app.put('/api/settings', (req, res) => {
  const updateStmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  Object.entries(req.body).forEach(([k, v]) => updateStmt.run(k, String(v)));
  res.json({ success: true, message: 'Đã lưu cấu hình' });
});

app.get('/api/admin/stats', (req, res) => {
  const totalCars = db.prepare('SELECT COUNT(*) as count FROM cars').get().count;
  const totalLeads = db.prepare('SELECT COUNT(*) as count FROM leads').get().count;
  const newLeads = db.prepare("SELECT COUNT(*) as count FROM leads WHERE status = 'new'").get().count;
  res.json({ success: true, data: { totalCars, totalLeads, newLeads } });
});

// ==========================================
// 4. BẢNG TÍNH LĂN BÁNH TP.HCM (BACKEND ENGINE)
// ==========================================

app.post('/api/calculate-rollout', (req, res) => {
  const basePrice = Number(req.body.base_price) || 0;
  const seats = Number(req.body.seats) || 5;
  const includeInsurance = Boolean(req.body.include_insurance);

  const regFee = 0; // Ưu đãi thuế trước bạ xe điện 0%
  const plateFee = 20000000; // Biển số TP.HCM
  const roadFee = 1560000; // 12 tháng đường bộ
  const inspectionFee = 90000; // Đăng kiểm & cấp giấy
  const tndsFee = seats > 5 ? 873400 : 480700; // Bảo hiểm TNDS
  const insuranceFee = includeInsurance ? Math.round(basePrice * 0.013) : 0;

  const total = basePrice + regFee + plateFee + roadFee + inspectionFee + tndsFee + insuranceFee;

  res.json({
    success: true,
    breakdown: {
      basePrice,
      regFee,
      plateFee,
      roadFee,
      inspectionFee,
      tndsFee,
      insuranceFee,
      total
    }
  });
});

// 404 Fallback Handler
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, '..', 'public', '404.html'));
});

// Khởi chạy Server khi chạy trực tiếp
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`TeslaAuto Engine chạy tại: http://localhost:${PORT}`);
    console.log(`CMS Quản trị Admin:        http://localhost:${PORT}/admin/`);
  });
}

module.exports = app;
