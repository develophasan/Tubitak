import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import './index.css';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

// Data fetching URL
const API_URL = 'http://192.168.1.249:3000/data';

// --- Sub Components ---

// Circular Progress Component (Memoized)
const CircularProgress = React.memo(({ value, size = 180, strokeWidth = 15, color = '#00f0ff' }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="card circular-container" style={{ width: size, height: size }}>
      <svg className="circular-svg" width={size} height={size}>
        <circle
          className="circle-bg"
          stroke="#2a2a35"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <circle
          className="circle-progress"
          stroke={color}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.5s ease-in-out' }}
        />
      </svg>
      <div className="circular-text">
        <span className="value">{Math.round(value)}%</span>
        <span className="label">Toprak Nemi</span>
      </div>
    </div>
  );
});

// Info Card Component (Memoized)
const InfoCard = React.memo(({ title, value, unit, icon, color }) => (
  <div className="card info-card" style={{ borderBottom: `4px solid ${color}` }}>
    <div className="card-icon" style={{ color }}>{icon}</div>
    <div className="card-content">
      <div className="card-value">{value}<span className="unit">{unit}</span></div>
      <div className="card-title">{title}</div>
    </div>
  </div>
));

// Pump Status Component (Memoized)
const PumpStatus = React.memo(({ isOn }) => (
  <div className={`card pump-card ${isOn ? 'pump-on' : 'pump-off'}`}>
    <div className="pump-icon">
      <div className={`indicator-light ${isOn ? 'glow' : ''}`}></div>
    </div>
    <div className="pump-text">
      <div className="pump-title">Su Pompası</div>
      <div className="pump-state">{isOn ? 'AÇIK' : 'KAPALI'}</div>
    </div>
  </div>
));

// --- Main App Component ---

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dataHistory, setDataHistory] = useState([]);
  const [currentData, setCurrentData] = useState({
    moisture: 0,
    temperature: 0,
    waterLevel: 'Bilinmiyor',
    light: 0,
    pump: false
  });
  const [error, setError] = useState(null);
  
  // Use a ref to hold the latest data array to avoid closure stale state in interval if we didn't use functional updates
  // We'll just use functional state updates to be safe.

  const fetchData = useCallback(async () => {
    try {
      const fetchPromise = fetch(API_URL, {
        headers: { 'Cache-Control': 'no-cache' }
      });
      
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Timeout')), 2500);
      });

      const response = await Promise.race([fetchPromise, timeoutPromise]);

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      const json = await response.json();
      
      // Expected JSON format: { moisture: 45, temperature: 24, waterLevel: "Yeterli", pump: true }
      // If ESP sends different keys, adapt here. Fallbacks provided.
      const newDataPoint = {
        time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second:'2-digit' }),
        moisture: typeof json.moisture === 'number' ? json.moisture : 0,
        temperature: typeof json.temperature === 'number' ? json.temperature : 0,
        waterLevel: json.waterLevel || 'Bilinmiyor',
        light: typeof json.light === 'number' ? json.light : 0,
        pump: !!json.pump
      };

      setCurrentData(newDataPoint);
      setError(null);

      // Keep only last 10 data points to prevent memory leak
      setDataHistory(prev => {
        const updated = [...prev, newDataPoint];
        if (updated.length > 10) {
          return updated.slice(updated.length - 10);
        }
        return updated;
      });

    } catch (err) {
      if (err.message === 'Timeout') {
        setError('ESP32 BAĞLANTISI ZAMAN AŞIMINA UĞRADI');
      } else {
        setError('ESP32 BAĞLANTISI KOPTU VEYA ULAŞILAMIYOR');
      }
    }
  }, []);

  useEffect(() => {
    // Initial fetch
    fetchData();

    // Setup interval for every 3 seconds
    const intervalId = setInterval(fetchData, 3000);

    // Cleanup interval on unmount for memory leak prevention
    return () => clearInterval(intervalId);
  }, [fetchData]);

  // Memoize chart data to avoid unnecessary chart re-renders
  const chartData = useMemo(() => dataHistory, [dataHistory]);

  return (
    <div className="dashboard-container">
      {/* Header & Navigation */}
      <header className="dashboard-header">
        <div>
          <h1>Akıllı Sulama Sistemi</h1>
          <div className="nav-tabs" style={{ marginTop: '0.5rem' }}>
            <button 
              className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              Dashboard
            </button>
            <button 
              className={`nav-tab ${activeTab === 'control' ? 'active' : ''}`}
              onClick={() => setActiveTab('control')}
            >
              Kontrol Paneli
            </button>
          </div>
        </div>
        
        <div className="status-indicator">
          {error ? (
            <span className="error-badge">{error}</span>
          ) : (
            <span className="success-badge">Bağlı ve Güncel</span>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      {activeTab === 'dashboard' ? (
        <div className="dashboard-grid">
          
          {/* Left Column: Moisture & Pump */}
          <div className="left-panel">
            <CircularProgress 
              value={currentData.moisture} 
              color={currentData.moisture < 30 ? '#ff4757' : '#00f0ff'} 
            />
            <PumpStatus isOn={currentData.pump} />
          </div>

          {/* Center/Right Column: Cards & Chart */}
          <div className="right-panel">
            
            {/* Top Cards Row */}
            <div className="cards-row">
              <InfoCard 
                title="Ortam Sıcaklığı" 
                value={currentData.temperature} 
                unit="°C" 
                icon="🌡️" 
                color="#ff6b81" 
              />
              <InfoCard 
                title="Su Seviyesi" 
                value={currentData.waterLevel} 
                unit="" 
                icon="💧" 
                color="#1e90ff" 
              />
              <InfoCard 
                title="Ortam Işığı" 
                value={currentData.light} 
                unit="%" 
                icon="☀️" 
                color="#eccc68" 
              />
            </div>

            {/* Bottom Chart Row */}
            <div className="chart-container card">
              <h3 className="chart-title">Nem ve Sıcaklık Geçmişi (Son 10 Veri)</h3>
              <div className="chart-wrapper">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2a2a35" />
                    <XAxis dataKey="time" stroke="#747d8c" fontSize={12} />
                    <YAxis yAxisId="left" stroke="#00f0ff" fontSize={12} />
                    <YAxis yAxisId="right" orientation="right" stroke="#ff6b81" fontSize={12} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1e1e2d', border: 'none', borderRadius: '8px' }} 
                      itemStyle={{ color: '#eccc68' }}
                    />
                    <Line yAxisId="left" type="monotone" dataKey="moisture" name="Nem (%)" stroke="#00f0ff" strokeWidth={3} isAnimationActive={false} dot={{ r: 4 }} />
                    <Line yAxisId="right" type="monotone" dataKey="temperature" name="Sıcaklık (°C)" stroke="#ff6b81" strokeWidth={3} isAnimationActive={false} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Control Panel View */
        <div className="control-grid">
          <div className="card control-card">
            <h3>Manuel Sulama</h3>
            <p>Pompaya anlık enerji gönderin.</p>
            <button className="btn primary" onClick={() => alert('Su verme sinyali gönderildi!')}>
              SU VER (10 Sn)
            </button>
          </div>

          <div className="card control-card">
            <h3>Süreli Zamanlayıcı</h3>
            <p>Sulama süresini dakika olarak belirleyin.</p>
            <div className="input-group">
              <input type="number" placeholder="Dakika" min="1" max="60" />
              <button className="btn" onClick={() => alert('Zamanlayıcı başlatıldı!')}>Başlat</button>
            </div>
          </div>

          <div className="card control-card" style={{ gridColumn: '1 / -1' }}>
            <h3>Otomatik Nem Sınırı</h3>
            <p>Toprak nemi bu değerin altına düştüğünde sistem otomatik olarak sulamaya başlasın.</p>
            <div className="input-group" style={{ margin: '0 auto' }}>
              <input type="number" defaultValue="30" min="10" max="90" />
              <span style={{ display: 'flex', alignItems: 'center', fontSize: '1.2rem', padding: '0 10px' }}>%</span>
              <button className="btn primary" onClick={() => alert('Sınır kaydedildi!')}>Kaydet</button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="app-footer">
        <span>
          <span style={{ fontWeight: 'bold', color: '#1e90ff' }}>TÜBİTAK</span> 
           | Hasan Özdemir tarafından sevgiyle <span style={{ color: '#ff4757', fontSize: '1.2rem' }}>♥</span> geliştirildi
        </span>
      </footer>


    </div>
  );
}

export default App;
