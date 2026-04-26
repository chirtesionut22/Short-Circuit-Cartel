# pH Monitor Pro 🧬

Real-time pH monitoring system designed for urine quality analysis. This project was developed for a hackathon and provides a full-stack solution including hardware integration, a robust backend, and a modern, high-performance dashboard.

## 🚀 Features

- **Real-time Monitoring**: Instant data visualization via WebSockets.
- **Trend Analysis**: Interactive charts showing pH levels over time using Recharts.
- **Hardware Integration**: Direct serial communication with Arduino-based pH sensors.
- **Glassmorphism UI**: Premium dark-mode aesthetic with modern web design principles.
- **Status Indicators**: Visual feedback for system connectivity and pH levels (Acidic/Neutral/Alkaline).

## 🛠️ Tech Stack

- **Hardware**: Arduino (C++)
- **Backend**: Node.js, Express, Socket.io, SerialPort, MySQL
- **Frontend**: React, TypeScript, Vite, Recharts, Lucide React
- **Styling**: Vanilla CSS (Custom Glassmorphism Design)

## 📁 Project Structure

```text
├── arduino/           # Arduino firmware (arduino.ino)
├── client/            # React + Vite frontend
│   └── src/           # Component logic and styling
├── server/            # Node.js backend
│   └── src/           # API and Serial logic
└── .gitignore         # Repository exclusions
```

## ⚙️ Setup Instructions

### 1. Arduino Setup
1. Open `arduino/arduino.ino` in the Arduino IDE.
2. Connect your pH sensor to the designated analog pin.
3. Upload the code to your Arduino board.

### 2. Backend Setup
1. Navigate to the `server` directory:
   ```bash
   cd server
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables:
   - Copy `.env.example` to `.env`.
   - Update `SERIAL_PORT` (e.g., `COM7` on Windows or `/dev/ttyUSB0` on Linux).
   - Update MySQL credentials.
4. Start the server:
   ```bash
   npm run dev
   ```

### 3. Frontend Setup
1. Navigate to the `client` directory:
   ```bash
   cd client
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:5173](http://localhost:5173) in your browser.

## 📊 Database Schema

The system expects a `ph_project` database with a `history` table:

```sql
CREATE DATABASE ph_project;
USE ph_project;

CREATE TABLE history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ph_value DECIMAL(4,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 📝 License

This project is licensed under the ISC License.
# Short-Circuit-Cartel
