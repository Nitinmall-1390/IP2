import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { distractionThreshold, criticalThreshold } = body;

    // Update Database
    const config = await prisma.deviceConfig.upsert({
      where: { id: 1 },
      update: {
        ...(distractionThreshold && { distractionThreshold }),
        ...(criticalThreshold && { criticalThreshold }),
      },
      create: {
        id: 1,
        distractionThreshold: distractionThreshold || 5000,
        criticalThreshold: criticalThreshold || 10000,
      }
    });

    // Forward command to WS server to notify ESP8266
    try {
      const ws = new WebSocket('ws://localhost:3003/?role=api');
      ws.onopen = () => {
        ws.send(JSON.stringify({
          cmd: 'set_threshold',
          distraction: config.distractionThreshold,
          critical: config.criticalThreshold
        }));
        ws.close();
      };
    } catch (wsErr) {
      console.error('Failed to forward to WS', wsErr);
    }

    return NextResponse.json(config);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update thresholds' }, { status: 500 });
  }
}
