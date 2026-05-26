import { NextResponse } from 'next/server';

export async function POST() {
  try {
    // Forward command to WS server to notify ESP8266
    const ws = new WebSocket('ws://localhost:3003/?role=api');
    ws.onopen = () => {
      ws.send(JSON.stringify({ cmd: 'calibrate' }));
      ws.close();
    };
    
    return NextResponse.json({ success: true, message: 'Calibration triggered' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to trigger calibration' }, { status: 500 });
  }
}
