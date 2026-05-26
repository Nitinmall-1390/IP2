const { WebSocketServer } = require('ws');
const { PrismaClient } = require('@prisma/client');
const url = require('url');

const prisma = new PrismaClient();
const PORT = 3003;
const wss = new WebSocketServer({ port: PORT });

let deviceConnected = false;
let mockInterval = null;

// Mock Data State
let mockScore = 85;
let mockBpm = 18;
let mockUptime = 0;

console.log(`[WS Server] Started on port ${PORT}`);

// Start mock simulation when no device is connected
function startMockData() {
  if (mockInterval) return;
  console.log('[Mock Simulator] Started generating data...');
  mockInterval = setInterval(() => {
    if (deviceConnected) {
      stopMockData();
      return;
    }

    mockUptime += 0.5;
    
    // Simulate distraction event every ~60s lasting ~15s
    const isDistracted = mockUptime % 60 > 45;
    
    if (isDistracted) {
      mockBpm = Math.max(2, mockBpm - 2);
      mockScore = Math.max(0, mockScore - 5);
    } else {
      mockBpm = Math.min(22, mockBpm + Math.random() * 2 - 0.5);
      mockScore = Math.min(100, mockScore + 2);
    }

    const alertLevel = mockScore < 25 ? 'CRITICAL' : mockScore < 50 ? 'WARNING' : 'NONE';

    const payload = {
      type: 'telemetry',
      attention: Math.round(mockScore),
      blinkRate: Math.round(mockBpm),
      alertLevel,
      sensorRaw: isDistracted ? 1 : Math.random() > 0.8 ? 0 : 1,
      wifiRSSI: Math.floor(Math.random() * 30) - 65,
      uptime: Math.floor(mockUptime),
      freeHeap: 32000 + Math.floor(Math.random() * 1000),
      isMock: true
    };

    broadcastToDashboards(payload);
  }, 500);
}

function stopMockData() {
  if (mockInterval) {
    clearInterval(mockInterval);
    mockInterval = null;
    console.log('[Mock Simulator] Stopped.');
  }
}

startMockData(); // Start by default

wss.on('connection', (ws, req) => {
  const { query } = url.parse(req.url, true);
  const role = query.role || 'dashboard';
  ws.role = role;

  if (role === 'device') {
    deviceConnected = true;
    stopMockData();
    console.log('[Device] ESP8266 Connected');
    broadcastToDashboards({ type: 'device_status', online: true });

    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message);
        
        // Broadcast telemetry to all dashboards
        if (data.attention !== undefined) {
          data.type = 'telemetry';
          data.isMock = false;
          broadcastToDashboards(data);

          // Save to DB asynchronously every 10th reading (every 5 seconds) to save I/O
          if (data.uptime % 5 === 0) {
            await prisma.sensorReading.create({
              data: {
                attention: data.attention,
                blinkRate: data.blinkRate,
                alertLevel: data.alertLevel || 'NONE',
                sensorRaw: data.sensorRaw || 0,
                wifiRSSI: data.wifiRSSI || -50,
                uptime: data.uptime || 0,
                freeHeap: data.freeHeap || 0
              }
            });
          }

          // Log newly triggered alerts
          if ((data.alertLevel === 'WARNING' || data.alertLevel === 'CRITICAL') && Math.random() > 0.9) {
             // simplified logic to prevent db spam; realistically we'd track previous alert state
          }
        }
      } catch (err) {
        console.error('[Device] Parse error:', err);
      }
    });

    ws.on('close', () => {
      console.log('[Device] ESP8266 Disconnected');
      deviceConnected = false;
      broadcastToDashboards({ type: 'device_status', online: false });
      startMockData();
    });
  } 
  
  else if (role === 'dashboard') {
    console.log('[Dashboard] Client Connected');
    // Immediately tell dashboard if physical device is online
    ws.send(JSON.stringify({ type: 'device_status', online: deviceConnected }));

    ws.on('message', (message) => {
      // Forward commands from Dashboard to Device
      try {
        const cmd = JSON.parse(message);
        if (cmd.cmd) {
          console.log(`[Dashboard] Command received: ${cmd.cmd}`);
          forwardToDevice(cmd);
        }
      } catch (e) {}
    });

    ws.on('close', () => {
      console.log('[Dashboard] Client Disconnected');
    });
  }
});

function broadcastToDashboards(data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === 1 && client.role === 'dashboard') {
      client.send(msg);
    }
  });
}

function forwardToDevice(data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === 1 && client.role === 'device') {
      client.send(msg);
    }
  });
}
