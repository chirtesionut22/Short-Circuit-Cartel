const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const phRoutes = require('./routes/phRoutes');
const { initSerial } = require('./services/serial');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/ph', phRoutes);

// Initialize Serial Communication
initSerial(io);

// Socket.io connection
io.on('connection', (socket) => {
    console.log('🔌 Client connected to Socket.io');
    socket.on('disconnect', () => {
        console.log('🔌 Client disconnected');
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
