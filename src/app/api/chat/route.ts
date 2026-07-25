import { NextResponse } from 'next/server';
import { getSarahResponse } from '@/lib/nvidia';
import { detectCrisis } from '@/lib/crisis-detection';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const { messages, conversationId } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'Messages array required' }, { status: 400 });
    }

    const session = await auth();

    if (session?.user?.id && conversationId) {
      const existing = await prisma.conversation.findUnique({ where: { id: conversationId } });
      if (!existing) {
        const firstMsg = messages.find((m: any) => m.role === 'user')?.content || 'Chat';
        await prisma.conversation.create({
          data: { id: conversationId, userId: session.user.id, title: firstMsg.substring(0, 80) },
        });
      }
      const lastUserMsg = messages.filter((m: any) => m.role === 'user').pop();
      if (lastUserMsg) {
        await prisma.message.create({
          data: { conversationId, role: 'user', content: lastUserMsg.content },
        });
      }
    }

    const lastUserMessage = messages.filter((m: any) => m.role === 'user').pop()?.content || '';
    const crisisCheck = detectCrisis(lastUserMessage);

    const { content, sentiment, degraded } = await getSarahResponse(messages);

    if (session?.user?.id && conversationId) {
      await prisma.message.create({
        data: { conversationId, role: 'assistant', content, sentiment },
      });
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
