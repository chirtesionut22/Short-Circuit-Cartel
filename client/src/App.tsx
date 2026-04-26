import { useState, useEffect } from 'react';
import {
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import { Activity, Droplets, Clock } from 'lucide-react';
import { io } from 'socket.io-client';
import axios from 'axios';
import { format } from 'date-fns';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const socket = io(API_URL);

interface PHData {
  id?: number;
  ph_value: number;
  created_at: string;
}

function App() {
  const [history, setHistory] = useState<PHData[]>([]);
  const [latest, setLatest] = useState<PHData | null>(null);
  const [isConnected, setIsConnected] = useState(socket.connected);

  useEffect(() => {
    // Initial data fetch
    const fetchHistory = async () => {
      try {
        const response = await axios.get(`${API_URL}/api/ph/history`);
        setHistory(response.data);
        if (response.data.length > 0) {
          setLatest(response.data[response.data.length - 1]);
        }
      } catch (err) {
        console.error("Error fetching history:", err);
      }
    };

    fetchHistory();

    // Socket listeners
    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));
    socket.on('ph_update', (data) => {
      const newData: PHData = {
        ph_value: data.ph,
        created_at: data.timestamp
      };
      setLatest(newData);
      setHistory(prev => [...prev.slice(-49), newData]);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('ph_update');
    };
  }, []);

  const getPHStatus = (ph: number) => {
    if (ph < 6.5) return { label: 'Acidic', class: 'ph-acidic' };
    if (ph > 7.5) return { label: 'Alkaline', class: 'ph-alkaline' };
    return { label: 'Neutral', class: 'ph-neutral' };
  };

  const chartData = history.length === 1
    ? [
      { time: 'Start', ph: history[0].ph_value },
      { time: 'Prezent', ph: history[0].ph_value }
    ]
    : history.map(d => ({
      time: format(new Date(d.created_at), 'HH:mm:ss'),
      ph: d.ph_value
    }));

  return (
    <div className="dashboard-container">
      <header className="header">
        <div>
          <h1 style={{ margin: 0, fontSize: '2.5rem' }}>pH Monitor <span style={{ color: 'var(--primary)' }}>Pro</span></h1>
          <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0' }}>Real-time urine quality monitoring system</p>
        </div>
        <div className={`ph-badge ${isConnected ? 'ph-neutral' : 'ph-acidic'}`} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: isConnected ? '#10b981' : '#ef4444' }}></div>
          {isConnected ? 'System Online' : 'System Offline'}
        </div>
      </header>

      <div className="stats-grid">
        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-muted)' }}>
            <Droplets size={20} />
            <span>Current pH Level</span>
          </div>
          <div className="stat-value">
            {latest ? latest.ph_value.toFixed(1) : '--.-'}
          </div>
          {latest && (
            <span className={`ph-badge ${getPHStatus(latest.ph_value).class}`}>
              {getPHStatus(latest.ph_value).label}
            </span>
          )}
        </div>

        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-muted)' }}>
            <Activity size={20} />
            <span>Data Points (Last 50)</span>
          </div>
          <div className="stat-value">{history.length}</div>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Live updates active</span>
        </div>

        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-muted)' }}>
            <Clock size={20} />
            <span>Last Update</span>
          </div>
          <div className="stat-value" style={{ fontSize: '1.5rem', margin: '1.25rem 0' }}>
            {latest ? format(new Date(latest.created_at), 'HH:mm:ss') : 'Waiting...'}
          </div>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Auto-refresh enabled</span>
        </div>
      </div>

      <div className="glass-card">
        <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>pH Trend Analysis</h2>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Live Chart</div>
        </div>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorPh" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis
                dataKey="time"
                stroke="#94a3b8"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                domain={[0, 14]}
                stroke="#94a3b8"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                ticks={[0, 2, 4, 6, 7, 8, 10, 12, 14]}
              />
              <Tooltip
                contentStyle={{
                  background: '#1e293b',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '0.5rem',
                  color: '#f8fafc'
                }}
              />
              <Area
                type="monotone"
                dataKey="ph"
                stroke="#3b82f6"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorPh)"
                animationDuration={500}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <footer style={{ marginTop: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
        <p>&copy; 2026 pH Monitor Pro - Hackathon Edition</p>
      </footer>
    </div>
  );
}

export default App;
