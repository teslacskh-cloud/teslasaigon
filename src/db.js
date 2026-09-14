const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

const isVercel = Boolean(process.env.VERCEL);
const dbPath = isVercel 
  ? path.join('/tmp', 'tesla.db') 
  : path.join(__dirname, '..', 'data', 'tesla.db');

const db = new DatabaseSync(dbPath);

// Khởi tạo bảng dữ liệu
db.exec(`
  CREATE TABLE IF NOT EXISTS cars (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    model TEXT NOT NULL,
    variant TEXT NOT NULL,
    price_vnd REAL NOT NULL,
    range_wltp INTEGER NOT NULL,
    acceleration TEXT NOT NULL,
    top_speed INTEGER NOT NULL,
    battery_capacity REAL NOT NULL,
    drive_type TEXT NOT NULL,
    charging_standard TEXT NOT NULL,
    stock_status TEXT NOT NULL,
    image_url TEXT NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    car_model TEXT NOT NULL,
    district_hcm TEXT NOT NULL,
    request_type TEXT NOT NULL,
    status TEXT DEFAULT 'new',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

// Seed dữ liệu mặc định nếu chưa có
const carCount = db.prepare('SELECT COUNT(*) as count FROM cars').get().count;
if (carCount === 0) {
  const insertCar = db.prepare(`
    INSERT INTO cars (slug, name, model, variant, price_vnd, range_wltp, acceleration, top_speed, battery_capacity, drive_type, charging_standard, stock_status, image_url, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertCar.run(
    'model-3-standard-rwd',
    'Tesla Model 3 Standard RWD',
    'Model 3',
    'Standard RWD',
    1999000000,
    513,
    '6.1s',
    201,
    60.0,
    'rwd',
    'ccs2',
    'in_stock_hcm',
    'https://digitalassets.tesla.com/tesla-contents/image/upload/f_auto,q_auto/Model-3-Main-Hero-Desktop-LHD.jpg',
    'Sedan điện thuần khiết thế hệ mới, tối ưu di chuyển đô thị tại TP.HCM.'
  );

  insertCar.run(
    'model-y-long-range-awd',
    'Tesla Model Y Long Range AWD',
    'Model Y',
    'Long Range AWD',
    2399000000,
    533,
    '5.0s',
    217,
    78.1,
    'awd',
    'ccs2',
    'in_stock_hcm',
    'https://digitalassets.tesla.com/tesla-contents/image/upload/f_auto,q_auto/Model-Y-Main-Hero-Desktop-Global.jpg',
    'Mẫu SUV điện bán chạy nhất toàn cầu, khoang hành lý 2.158L, dẫn động 4 bánh toàn thời gian.'
  );

  insertCar.run(
    'model-y-performance',
    'Tesla Model Y Performance',
    'Model Y',
    'Performance',
    2899000000,
    514,
    '3.7s',
    250,
    78.1,
    'awd',
    'ccs2',
    'incoming_port',
    'https://digitalassets.tesla.com/tesla-contents/image/upload/f_auto,q_auto/Model-Y-Main-Hero-Desktop-Global.jpg',
    'Phiên bản hiệu năng cao với mâm Überturbine 21 inch, phanh hiệu năng cao và chế độ Track Mode.'
  );

  insertCar.run(
    'model-x-plaid',
    'Tesla Model X Plaid (Tri-Motor)',
    'Model X',
    'Plaid',
    4599000000,
    543,
    '2.6s',
    262,
    100.0,
    'tri_motor',
    'ccs2',
    'pre_order',
    'https://digitalassets.tesla.com/tesla-contents/image/upload/f_auto,q_auto/Model-X-Main-Hero-Desktop-LHD.jpg',
    'SUV 7 chỗ mạnh mẽ nhất với công suất 1.020 mã lực, cửa cánh chim Falcon Wing độc bản.'
  );
}

const settingCount = db.prepare('SELECT COUNT(*) as count FROM settings').get().count;
if (settingCount === 0) {
  const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
  insertSetting.run('showroom_address', 'Khu đô thị Sala, TP. Thủ Đức, TP. Hồ Chí Minh');
  insertSetting.run('phone_hotline', '0908795453');
  insertSetting.run('email_cskh', 'tesla.cskh@gmail.com');
  insertSetting.run('webhook_url', 'https://n8n.yourdomain.com/webhook/tesla-leads');
  insertSetting.run('site_title', 'Tesla Auto Sài Gòn - Hệ Thống Phân Phối & Kỹ Thuật Tesla Việt Nam');
}

module.exports = db;
