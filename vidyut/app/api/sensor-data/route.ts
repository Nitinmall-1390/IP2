import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const data = await prisma.sensorReading.findMany({
      orderBy: { createdAt: 'desc' },
      take: 600, // Last 5 minutes assuming 1 reading per 500ms
    });
    // Reverse to get chronological order for charts
    return NextResponse.json(data.reverse());
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch sensor data' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const newReading = await prisma.sensorReading.create({
      data: {
        attention: body.attention,
        blinkRate: body.blinkRate,
        alertLevel: body.alertLevel || 'NONE',
        sensorRaw: body.sensorRaw || 0,
        wifiRSSI: body.wifiRSSI || -50,
        uptime: body.uptime || 0,
        freeHeap: body.freeHeap || 0,
      }
    });
    return NextResponse.json(newReading);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create sensor data' }, { status: 500 });
  }
}
