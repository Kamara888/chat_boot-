import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { rating, emotions, note, source } = await req.json();
    const mood = await prisma.mood.create({
      data: {
        userId: session.user.id,
        rating,
        emotions: emotions || [],
        note: note || null,
        source: source || 'manual',
      },
    });
    return NextResponse.json({ success: true, mood });
  } catch (error: any) {
    console.error('Mood API error:', error?.message || error);
    return NextResponse.json({ error: error?.message || 'Failed to save mood' }, { status: 500 });
  }
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const moods = await prisma.mood.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return NextResponse.json(moods);
  } catch (error: any) {
    console.error('Mood GET error:', error?.message || error);
    return NextResponse.json({ error: error?.message || 'Failed to load moods' }, { status: 500 });
  }
}
