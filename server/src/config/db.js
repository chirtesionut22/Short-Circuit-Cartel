const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'arduino',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'ph_project',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function ensureTableExists() {
    const query = `
        CREATE TABLE IF NOT EXISTS ph_data (
            id         INT AUTO_INCREMENT PRIMARY KEY,
            ph_value   FLOAT     NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `;
    try {
        await pool.query(query);
        console.log("✅ Database table \`ph_data\` is ready");
    } catch (err) {
        console.error("❌ Failed to create table:", err.message);
    }
}

ensureTableExists();

module.exports = pool;
