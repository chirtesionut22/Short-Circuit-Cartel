const db = require('../config/db');

const getHistory = async (req, res) => {
    try {
        const [rows] = await db.query("SELECT * FROM ph_data ORDER BY created_at DESC LIMIT 50");
        res.json(rows.reverse());
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const getLatest = async (req, res) => {
    try {
        const [rows] = await db.query("SELECT * FROM ph_data ORDER BY created_at DESC LIMIT 1");
        res.json(rows[0] || null);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = {
    getHistory,
    getLatest
};
