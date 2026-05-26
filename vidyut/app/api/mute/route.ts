import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { muted } = body;

    const config = await prisma.deviceConfig.upsert({
      where: { id: 1 },
      update: { buzzerMuted: muted },
      create: { id: 1, buzzerMuted: muted }
    });

    const ws = new WebSocket('ws://localhost:3003/?role=api');
    ws.onopen = () => {
      ws.send(JSON.stringify({ cmd: 'mute_buzzer', value: muted }));
      ws.close();
    };

    return NextResponse.json(config);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to toggle mute' }, { status: 500 });
  }
}
