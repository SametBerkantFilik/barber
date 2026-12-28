import fs from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";

const root = process.cwd();
const warnings = [];
const failures = [];
const strict = process.argv.includes("--strict");

async function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    try {
      const raw = await fs.readFile(path.join(root, file), "utf8");
      for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const index = trimmed.indexOf("=");
        if (index < 1) continue;
        const key = trimmed.slice(0, index).trim();
        let value = trimmed.slice(index + 1).trim();
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        )
          value = value.slice(1, -1);
        if (process.env[key] === undefined) process.env[key] = value;
      }
    } catch {}
  }
}

function bool(value) {
  return ["1", "true", "yes", "on"].includes(String(value || "").toLowerCase());
}
function config() {
  if (process.env.DATABASE_URL) {
    const url = new URL(process.env.DATABASE_URL);
    return {
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: url.pathname.replace(/^\//, ""),
    };
  }
  return {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "studio_zenit",
  };
}
function istanbulToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}
function strongAdminPassword(value) {
  return (
    value.length >= 16 &&
    /[a-z]/.test(value) &&
    /[A-Z]/.test(value) &&
    /\d/.test(value)
  );
}
function isLocalDbHost(host) {
  const normalized = String(host || "").toLowerCase();
  return ["localhost", "127.0.0.1", "::1"].includes(normalized);
}

function checkEnvironment(dbConfig) {
  const admin = String(process.env.ADMIN_PASSWORD || "");
  if (!admin) failures.push("ADMIN_PASSWORD tanımlı değil.");
  else if (!strongAdminPassword(admin))
    warnings.push(
      "ADMIN_PASSWORD canlı kullanım için zayıf: en az 16 karakter + büyük/küçük harf + rakam kullanın.",
    );
  const sessionSecret = String(process.env.ADMIN_SESSION_SECRET || "");
  if (sessionSecret.length < 32)
    warnings.push(
      "ADMIN_SESSION_SECRET en az 32 karakterlik ayrı rastgele secret olarak tanımlanmalı.",
    );
  if (dbConfig.user.toLowerCase() === "root")
    warnings.push(
      "DB_USER=root yalnız yerel geliştirmede kullanılmalı; canlıda yalnız Studio Zenit DB'sine yetkili ayrı kullanıcı açın.",
    );
  if (!isLocalDbHost(dbConfig.host) && !bool(process.env.DB_SSL))
    warnings.push(
      "Uzak MySQL sunucusu kullanılıyor fakat DB_SSL açık değil. Hosting sağlayıcısı TLS destekliyorsa etkinleştirin.",
    );
  const siteUrl = String(process.env.NEXT_PUBLIC_SITE_URL || "").trim();
  if (!siteUrl)
    warnings.push(
      "NEXT_PUBLIC_SITE_URL tanımlı değil; canlıda müşteri takip e-postaları doğru domaine gitmez.",
    );
  else {
    try {
      const url = new URL(siteUrl);
      if (url.protocol !== "https:")
        warnings.push("NEXT_PUBLIC_SITE_URL canlıda HTTPS olmalı.");
    } catch {
      failures.push("NEXT_PUBLIC_SITE_URL geçerli bir URL değil.");
    }
  }
  if (
    (process.env.NODE_ENV === "production" || strict) &&
    !strongAdminPassword(admin)
  )
    failures.push("Canlı/strict kontrolde güçlü ADMIN_PASSWORD zorunludur.");
  const ipSource = String(process.env.CLIENT_IP_SOURCE || "none").toLowerCase();
  if (!["none", "cloudflare", "proxy"].includes(ipSource))
    failures.push(
      "CLIENT_IP_SOURCE yalnız none, cloudflare veya proxy olabilir.",
    );
  if (ipSource === "none")
    warnings.push(
      "CLIENT_IP_SOURCE=none: istemci IP rate-limit'i global/contact korumalarıyla sınırlıdır. Canlı proxy topolojinize göre cloudflare/proxy seçin.",
    );
  if (ipSource === "proxy")
    warnings.push(
      "CLIENT_IP_SOURCE=proxy yalnız reverse proxy x-real-ip/x-forwarded-for başlıklarını dış istemciden gelen değerlerin üzerine güvenilir biçimde yazıyorsa kullanılmalıdır.",
    );
  const turnstileRequired = bool(process.env.TURNSTILE_REQUIRED);
  const hasTurnstile = Boolean(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY &&
    process.env.TURNSTILE_SECRET_KEY,
  );
  if (turnstileRequired && !hasTurnstile)
    failures.push(
      "TURNSTILE_REQUIRED=true fakat Turnstile site/secret key eksik.",
    );
  else if (!hasTurnstile)
    warnings.push(
      "Cloudflare Turnstile yapılandırılmamış. Canlıda fake-booking direncini artırmak için önerilir.",
    );
  else if (!turnstileRequired)
    warnings.push(
      "Turnstile anahtarları var fakat TURNSTILE_REQUIRED=false; canlıda true yapın.",
    );
  const retention = Number(process.env.RESERVATION_RETENTION_DAYS || 0);
  if (!retention)
    warnings.push(
      "RESERVATION_RETENTION_DAYS belirlenmemiş; kişisel veri saklama/anonymization politikası henüz aktive edilmedi.",
    );
  else if (!Number.isInteger(retention) || retention < 30 || retention > 3650)
    failures.push(
      "RESERVATION_RETENTION_DAYS 30–3650 arasında tam sayı olmalı.",
    );
}

await loadEnv();
const dbConfig = config();
checkEnvironment(dbConfig);
const today = istanbulToday();

const db = await mysql.createConnection({
  ...dbConfig,
  charset: "utf8mb4",
  ssl: bool(process.env.DB_SSL)
    ? { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false" }
    : undefined,
});

try {
  const [[version]] = await db.query("SELECT VERSION() AS version");
  const [[counts]] = await db.query(`SELECT
    (SELECT COUNT(*) FROM services) AS services,
    (SELECT COUNT(*) FROM staff) AS staff,
    (SELECT COUNT(*) FROM reservations) AS reservations`);

  const versionText = String(version.version || "");
  if (/^10\.4\./.test(versionText) && /mariadb/i.test(versionText))
    warnings.push(
      "MariaDB 10.4 artık bakım almıyor. XAMPP yerelde çalışabilir; canlı hostingte güncel desteklenen MariaDB/MySQL sürümü seçin.",
    );

  const [[policy]] = await db.query(
    "SELECT min_lead_minutes,max_advance_days,max_active_reservations_per_contact FROM app_settings WHERE id=1",
  );
  if (
    !policy ||
    Number(policy.max_advance_days) < 1 ||
    Number(policy.max_advance_days) > 365
  )
    failures.push("Randevu maksimum ileri tarih politikası geçersiz.");
  if (
    !policy ||
    Number(policy.max_active_reservations_per_contact) < 1 ||
    Number(policy.max_active_reservations_per_contact) > 20
  )
    failures.push("Kişi başı aktif randevu limiti geçersiz.");
  if (
    !policy ||
    Number(policy.min_lead_minutes) < 0 ||
    Number(policy.min_lead_minutes) > 1440
  )
    failures.push("Minimum randevu ön süresi geçersiz.");

  const [[contact]] = await db.query(
    "SELECT email,address FROM site_contact WHERE id=1",
  );
  if (!contact?.email || !contact?.address)
    warnings.push(
      "KVKK aydınlatma sayfası hazır ancak canlı yayın öncesi gerçek işletme e-posta/adres bilgileri panelden tamamlanmalı.",
    );

  const [overlaps] =
    await db.query(`SELECT a.id AS first_id,b.id AS second_id,a.staff_id,DATE_FORMAT(a.appointment_date,'%Y-%m-%d') AS appointment_date,TIME_FORMAT(a.start_time,'%H:%i') AS first_start,TIME_FORMAT(a.end_time,'%H:%i') AS first_end,TIME_FORMAT(b.start_time,'%H:%i') AS second_start,TIME_FORMAT(b.end_time,'%H:%i') AS second_end
    FROM reservations a
    JOIN reservations b ON a.staff_id=b.staff_id AND a.appointment_date=b.appointment_date AND a.id<b.id
    WHERE a.status<>'cancelled' AND b.status<>'cancelled' AND a.start_time<b.end_time AND b.start_time<a.end_time
    LIMIT 20`);
  if (overlaps.length)
    failures.push(
      `Aktif randevular arasında ${overlaps.length} zaman çakışması bulundu.`,
    );

  const [badDurations] = await db.query(`SELECT id FROM reservations
    WHERE end_time<=start_time OR duration_minutes<5 OR ABS(TIMESTAMPDIFF(MINUTE,start_time,end_time)-duration_minutes)>0
    LIMIT 20`);
  if (badDurations.length)
    failures.push(
      `${badDurations.length} randevuda başlangıç/bitiş/süre tutarsızlığı bulundu.`,
    );

  const [badStatuses] = await db.query(
    "SELECT id,status FROM reservations WHERE status NOT IN ('pending','confirmed','cancelled') LIMIT 20",
  );
  if (badStatuses.length)
    failures.push(
      `${badStatuses.length} randevuda geçersiz durum değeri bulundu.`,
    );

  const [uncovered] = await db.query(`SELECT s.id,s.name FROM services s
    WHERE s.active=1 AND s.archived=0 AND s.bookable=1 AND s.status='active'
    AND NOT EXISTS (SELECT 1 FROM staff_services ss JOIN staff st ON st.id=ss.staff_id WHERE ss.service_id=s.id AND st.active=1 AND st.archived=0)`);
  if (uncovered.length)
    warnings.push(
      `Randevuya açık fakat aktif personeli olmayan hizmetler: ${uncovered.map((x) => x.name).join(", ")}`,
    );

  const [futureStaff] = await db.query(
    `SELECT r.id,r.staff_id,DATE_FORMAT(r.appointment_date,'%Y-%m-%d') AS appointment_date FROM reservations r JOIN staff st ON st.id=r.staff_id WHERE r.status<>'cancelled' AND r.appointment_date>=? AND (st.active=0 OR st.archived=1) LIMIT 20`,
    [today],
  );
  if (futureStaff.length)
    failures.push(
      `${futureStaff.length} ileri tarihli aktif randevu pasif/arşivlenmiş personele bağlı.`,
    );

  const [futureServices] = await db.query(
    `SELECT r.id,r.service_id,DATE_FORMAT(r.appointment_date,'%Y-%m-%d') AS appointment_date FROM reservations r JOIN services s ON s.id=r.service_id WHERE r.status<>'cancelled' AND r.appointment_date>=? AND (s.archived=1 OR s.active=0) LIMIT 20`,
    [today],
  );
  if (futureServices.length)
    warnings.push(
      `${futureServices.length} ileri tarihli aktif randevu pasif/arşivlenmiş hizmete bağlı; mevcut müşteriye hizmet verilecekse bu kabul edilebilir.`,
    );

  const [futureAssignments] = await db.query(
    `SELECT r.id,r.staff_id,r.service_id,DATE_FORMAT(r.appointment_date,'%Y-%m-%d') AS appointment_date
    FROM reservations r
    WHERE r.status<>'cancelled' AND r.appointment_date>=?
      AND NOT EXISTS (SELECT 1 FROM staff_services ss WHERE ss.staff_id=r.staff_id AND ss.service_id=r.service_id)
    LIMIT 20`,
    [today],
  );
  if (futureAssignments.length)
    failures.push(
      `${futureAssignments.length} ileri tarihli randevuda personel artık ilgili hizmete atanmış değil.`,
    );

  const dayKeySql = `CASE WEEKDAY(r.appointment_date)
      WHEN 0 THEN 'monday' WHEN 1 THEN 'tuesday' WHEN 2 THEN 'wednesday' WHEN 3 THEN 'thursday'
      WHEN 4 THEN 'friday' WHEN 5 THEN 'saturday' ELSE 'sunday' END`;

  const [businessScheduleConflicts] = await db.query(
    `SELECT r.id FROM reservations r
    JOIN business_working_hours bh ON bh.day_key=${dayKeySql}
    WHERE r.status<>'cancelled' AND r.appointment_date>=?
      AND (bh.enabled=0 OR r.start_time<bh.open_time OR r.end_time>bh.close_time)
    LIMIT 20`,
    [today],
  );
  if (businessScheduleConflicts.length)
    failures.push(
      `${businessScheduleConflicts.length} ileri tarihli aktif randevu salon çalışma saatlerinin dışında.`,
    );

  const [staffScheduleConflicts] = await db.query(
    `SELECT r.id FROM reservations r
    JOIN staff st ON st.id=r.staff_id AND st.schedule_mode='custom'
    LEFT JOIN staff_working_hours sh ON sh.staff_id=r.staff_id AND sh.day_key=${dayKeySql}
    WHERE r.status<>'cancelled' AND r.appointment_date>=?
      AND (sh.staff_id IS NULL OR sh.enabled=0 OR r.start_time<sh.open_time OR r.end_time>sh.close_time)
    LIMIT 20`,
    [today],
  );
  if (staffScheduleConflicts.length)
    failures.push(
      `${staffScheduleConflicts.length} ileri tarihli aktif randevu personelin özel çalışma saatlerinin dışında.`,
    );

  const [closureConflicts] = await db.query(
    `SELECT DISTINCT r.id FROM reservations r
    JOIN app_settings app ON app.id=1
    JOIN schedule_closures c ON c.closure_date=r.appointment_date
      AND (c.scope_type='business' OR (c.scope_type='barber' AND c.staff_id=r.staff_id))
    WHERE r.status<>'cancelled' AND r.appointment_date>=? AND (
      c.closure_type='day'
      OR (c.closure_type='range' AND r.start_time<c.end_time AND c.start_time<r.end_time)
      OR (c.closure_type='slots' AND EXISTS (
        SELECT 1 FROM schedule_closure_slots cs
        WHERE cs.closure_id=c.id
          AND r.start_time<ADDTIME(cs.slot_time,SEC_TO_TIME(app.slot_interval_minutes*60))
          AND cs.slot_time<r.end_time
      ))
    ) LIMIT 20`,
    [today],
  );
  if (closureConflicts.length)
    failures.push(
      `${closureConflicts.length} ileri tarihli aktif randevu mevcut kapalı gün/saat kaydıyla çakışıyor.`,
    );

  const [[notification]] = await db.query(
    "SELECT booking_email_enabled,booking_notification_email,customer_email_enabled FROM site_contact WHERE id=1",
  );
  if (
    (notification?.booking_email_enabled ||
      notification?.customer_email_enabled) &&
    !(process.env.SMTP_HOST && process.env.SMTP_FROM)
  )
    warnings.push(
      "Panelde e-posta bildirimi açık fakat SMTP_HOST/SMTP_FROM tamamlanmamış.",
    );
  if (
    notification?.booking_email_enabled &&
    !notification?.booking_notification_email
  )
    failures.push(
      "İşletme e-posta bildirimi açık fakat alıcı e-posta adresi boş.",
    );

  for (const legacy of ["data/reservations.json", "data/site-settings.json"]) {
    try {
      await fs.access(path.join(root, legacy));
      warnings.push(
        `${legacy} hâlâ proje dizininde. Migration doğrulandıysa npm run data:cleanup ile kontrol edip deploydan önce kaldırın.`,
      );
    } catch {}
  }

  try {
    const pkg = JSON.parse(
      await fs.readFile(path.join(root, "package.json"), "utf8"),
    );
    const lock = JSON.parse(
      await fs.readFile(path.join(root, "package-lock.json"), "utf8"),
    );
    const declared = String(pkg.dependencies?.nodemailer || "");
    const locked = String(
      lock.packages?.["node_modules/nodemailer"]?.version || "",
    );
    if (declared !== "9.0.3" || locked !== "9.0.3")
      failures.push(
        `Nodemailer package/lock beklenen 9.0.3 değil (package=${declared || "yok"}, lock=${locked || "yok"}).`,
      );
  } catch {
    failures.push(
      "package.json/package-lock.json bağımlılık doğrulaması yapılamadı.",
    );
  }

  if (
    strict &&
    warnings.some(
      (x) =>
        x.includes("KVKK") ||
        x.includes("Turnstile") ||
        x.includes("CLIENT_IP_SOURCE=none") ||
        x.includes("RESERVATION_RETENTION_DAYS") ||
        x.includes("data/reservations.json") ||
        x.includes("ADMIN_SESSION_SECRET"),
    )
  ) {
    failures.push(
      "Strict production preflight: canlı yayın kriterlerinden biri veya birkaçı henüz tamamlanmadı; yukarıdaki uyarıları giderin.",
    );
  }

  console.log("Studio Zenit production preflight");
  console.log({
    database: dbConfig.database,
    version: version.version,
    services: Number(counts.services),
    staff: Number(counts.staff),
    reservations: Number(counts.reservations),
    todayIstanbul: today,
  });
  if (warnings.length) {
    console.log("\nUYARILAR");
    warnings.forEach((item) => console.log(`- ${item}`));
  }
  if (failures.length) {
    console.error("\nKRİTİK");
    failures.forEach((item) => console.error(`- ${item}`));
    process.exitCode = 1;
  } else console.log("\n✓ Kritik veri bütünlüğü problemi bulunmadı.");
} finally {
  await db.end();
}
