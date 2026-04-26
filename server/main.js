const mysql = require("mysql2");
const { SerialPort } = require("serialport");
const { ReadlineParser } = require("@serialport/parser-readline");

// ─────────────────────────────────────────
// 🔧 CONFIGURARE
// ─────────────────────────────────────────
const DB_CONFIG = {
  host: "localhost",
  user: "arduino",
  password: "",
  database: "ph_project",
};

const SERIAL_CONFIG = {
  path: "COM8",
  baudRate: 9600,
};

// ─────────────────────────────────────────
// 🗄️ CONEXIUNE MYSQL
// ─────────────────────────────────────────
const db = mysql.createConnection(DB_CONFIG);

db.connect((err) => {
  if (err) {
    console.error("❌ Eroare MySQL:", err.message);
    process.exit(1);
  }
  console.log("✅ Conectat la MySQL");
  ensureTableExists();
});

function ensureTableExists() {
  const query = `
    CREATE TABLE IF NOT EXISTS ph_data (
      id         INT AUTO_INCREMENT PRIMARY KEY,
      ph_value   FLOAT     NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;
  db.query(query, (err) => {
    if (err) {
      console.error("❌ Nu am putut crea tabelul:", err.message);
    } else {
      console.log("✅ Tabelul `ph_data` este pregătit");
    }
  });
}

// ─────────────────────────────────────────
// 📡 CONEXIUNE ARDUINO (Serial)
// ─────────────────────────────────────────
const port = new SerialPort(SERIAL_CONFIG, (err) => {
  if (err) {
    console.error("❌ Nu pot deschide portul serial:", err.message);
    console.error("   Verifică dacă Arduino e conectat și portul e corect.");
    process.exit(1);
  }
});

const parser = port.pipe(new ReadlineParser({ delimiter: "\n" }));

console.log(`📡 Ascult pe ${SERIAL_CONFIG.path} la ${SERIAL_CONFIG.baudRate} baud...`);

// ─────────────────────────────────────────
// 📥 PROCESARE DATE DE LA ARDUINO
// ─────────────────────────────────────────
parser.on("data", (line) => {
  const raw = line.trim();
  if (!raw) return;

  console.log(`[Arduino] ${raw}`);

  if (raw.startsWith("Senzor uscat") || raw.startsWith("Sistem pornit")) {
    return;
  }

  if (!raw.includes("Apa detectata!")) {
    console.log("   ⚠️  Mesaj necunoscut, ignorat.");
    return;
  }

  const phMatch = raw.match(/pH Calculat:\s*([\d.]+)/i);

  if (!phMatch) {
    console.log("   ⚠️  pH necunoscut (culoare în afara gamei). Nu salvăm.");
    return;
  }

  const phValue = parseFloat(phMatch[1]);

  if (isNaN(phValue) || phValue < 0 || phValue > 14) {
    console.log(`   ⚠️  Valoare pH invalidă: "${phMatch[1]}". Nu salvăm.`);
    return;
  }

  saveToDB(phValue);
});

// ─────────────────────────────────────────
// 💾 INSERT ÎN BAZA DE DATE
// ─────────────────────────────────────────
function saveToDB(phValue) {
  db.query(
    "INSERT INTO ph_data (ph_value) VALUES (?)",
    [phValue],
    (err, result) => {
      if (err) {
        console.error("   ❌ Eroare la INSERT:", err.message);
      } else {
        console.log(`   💾 Salvat! | ID: ${result.insertId} | pH: ${phValue}`);
      }
    }
  );
}

// ─────────────────────────────────────────
// 🛡️ GESTIONARE ERORI & ÎNCHIDERE CURATĂ
// ─────────────────────────────────────────
port.on("error", (err) => {
  console.error("❌ Eroare port serial:", err.message);
});

port.on("close", () => {
  console.warn("⚠️  Portul serial s-a închis. Opresc procesul...");
  db.end();
  process.exit(0);
});

process.on("SIGINT", () => {
  console.log("\n🔴 Oprire manuală...");
  port.close(() => {
    db.end(() => {
      console.log("✅ Conexiuni închise. Pa!");
      process.exit(0);
    });
  });
});