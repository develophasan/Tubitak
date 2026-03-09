const express = require('express');
const cors = require('cors');

const app = express();
const port = 3000;

// CORS izni ekleyelim ki dashboard farklı portlardan bile erişebilsin
app.use(cors());

// Sahte verileri simüle etmek için state
let fakeMoisture = 45;
let fakeTemperature = 25.0;

// Verileri her saniye otomatik güncelle (Gerçek sensör simülasyonu)
setInterval(() => {
  fakeMoisture += (Math.random() * 4) - 2; // -2 ile +2 arası değişim
  if (fakeMoisture > 100) fakeMoisture = 100;
  if (fakeMoisture < 0) fakeMoisture = 0;

  fakeTemperature += (Math.random() * 1) - 0.5; // -0.5 ile +0.5 arası değişim
}, 1000);

app.get('/data', (req, res) => {
  const data = {
    moisture: Math.round(fakeMoisture),
    temperature: parseFloat(fakeTemperature.toFixed(1)),
    waterLevel: fakeMoisture > 30 ? "Yeterli" : "Kritik",
    pump: fakeMoisture < 30 ? true : false,
    light: Math.floor(Math.random() * (100 - 20 + 1)) + 20 // Random light % between 20-100
  };
  
  console.log(`[${new Date().toLocaleTimeString()}] Veri gönderildi -> Nem: %${data.moisture}, Sıcaklık: ${data.temperature}°C, Pompa: ${data.pump ? 'AÇIK' : 'KAPALI'}`);
  res.json(data);
});

// Bilgisayarın her IP'sinden dinlemesi için 0.0.0.0
app.listen(port, '0.0.0.0', () => {
  console.log("----------------------------------------------------------");
  console.log(`🌿 Mock ESP32 Sunucusu Çalışıyor 🌿`);
  console.log(`Port: ${port}`);
  console.log(`Dashboard'dan erişilecek adres: http://192.168.1.249:${port}/data`);
  console.log("----------------------------------------------------------");
});
