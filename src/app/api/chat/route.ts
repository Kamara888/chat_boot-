import { NextResponse } from 'next/server';
import { getSarahResponse } from '@/lib/nvidia';
import { detectCrisis } from '@/lib/crisis-detection';

// Vercel's default function duration can cut off a slow model call and show
// "Offline mode" even when the API key is valid.
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const { messages, conversationId } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'Messages array required' }, { status: 400 });
    }

    const lastUserMessage = messages.filter((m: any) => m.role === 'user').pop()?.content || '';
    const crisisCheck = detectCrisis(lastUserMessage);

    // Best-effort persistence only. Chat responses must still work if auth/DB are unavailable.
    let sessionUserId: string | null = null;
    try {
      const { auth } = await import('@/lib/auth');
      const session = await auth();
      sessionUserId = session?.user?.id ?? null;
      if (sessionUserId && conversationId) {
        const { prisma } = await import('@/lib/prisma');
        const existing = await prisma.conversation.findUnique({ where: { id: conversationId } });
        if (!existing) {
          const firstMsg = messages.find((m: any) => m.role === 'user')?.content || 'Chat';
          await prisma.conversation.create({
            data: { id: conversationId, userId: sessionUserId, title: firstMsg.substring(0, 80) },
          });
        }
        const lastUserMsg = messages.filter((m: any) => m.role === 'user').pop();
        if (lastUserMsg) {
          await prisma.message.create({
            data: { conversationId, role: 'user', content: lastUserMsg.content },
          });
        }
      }
    } catch (dbErr) {
      console.error('Chat persistence (pre) skipped:', (dbErr as any)?.message || dbErr);
    }

    const { content, sentiment, degraded } = await getSarahResponse(messages);

    try {
      if (sessionUserId && conversationId) {
        const { prisma } = await import('@/lib/prisma');
        await prisma.message.create({
          data: { conversationId, role: 'assistant', content, sentiment },
        });
      }
    } catch (dbErr) {
      console.error('Chat persistence (post) skipped:', (dbErr as any)?.message || dbErr);
    }

    return NextResponse.json({
      content,
      sentiment,
      isCrisis: crisisCheck.isCrisis,
      crisisSeverity: crisisCheck.severity,
      degraded: degraded || false,
    });
  } catch (error: any) {
    console.error('Chat API error:', error?.message || error);
    return NextResponse.json(
      { error: 'Failed to get response', detail: error?.message },
      { status: 500 }
    );
  }
}
