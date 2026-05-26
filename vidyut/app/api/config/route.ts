import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    let config = await prisma.deviceConfig.findUnique({ where: { id: 1 } });
    if (!config) {
      config = await prisma.deviceConfig.create({
        data: { id: 1 }
      });
    }
    return NextResponse.json(config);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch config' }, { status: 500 });
  }
}
