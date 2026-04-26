const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const db = require('../config/db');
require('dotenv').config();

let io;

function initSerial(socketIo) {
    io = socketIo;

    const port = new SerialPort({
        path: process.env.SERIAL_PORT || 'COM8',
        baudRate: parseInt(process.env.SERIAL_BAUD) || 9600,
    }, (err) => {
        if (err) {
            console.error("❌ Serial Port Error:", err.message);
            console.warn("⚠️ Continuing without Serial Port (Simulated data mode enabled)");
            startSimulation(); // Start simulation if hardware is not connected
            return;
        }
        console.log(`📡 Listening on ${process.env.SERIAL_PORT}`);
    });

    const parser = port.pipe(new ReadlineParser({ delimiter: '\n' }));

    parser.on('data', async (line) => {
        const raw = line.trim();
        if (!raw) return;

        console.log(`[Arduino] ${raw}`);

        // Parsing logic based on arduino.ino output
        const phMatch = raw.match(/pH Calculat:\s*([\d.]+)/i);
        if (phMatch) {
            const phValue = parseFloat(phMatch[1]);
            if (!isNaN(phValue)) {
                await saveAndBroadcast(phValue);
            }
        }
    });

    port.on('error', (err) => {
        console.error("❌ Serial error:", err.message);
    });
}

async function saveAndBroadcast(phValue) {
    try {
        await db.query("INSERT INTO ph_data (ph_value) VALUES (?)", [phValue]);
        console.log(`💾 Saved & Broadcasted: pH ${phValue}`);
        if (io) {
            io.emit('ph_update', { ph: phValue, timestamp: new Date() });
        }
    } catch (err) {
        console.error("❌ DB Insert Error:", err.message);
    }
}

// Optional: Simulation for testing without hardware
function startSimulation() {
    setInterval(async () => {
        const simulatedPH = (Math.random() * (8.5 - 5.5) + 5.5).toFixed(1);
        console.log(`[Simulated] pH: ${simulatedPH}`);
        if (io) {
            io.emit('ph_update', { ph: parseFloat(simulatedPH), timestamp: new Date() });
        }
    }, 5000);
}

module.exports = { initSerial };
