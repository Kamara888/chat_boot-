import { NextResponse } from 'next/server';
import { hash } from 'bcryptjs';

export async function POST(req: Request) {
  try {
    const { name, email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }

    const { prisma } = await import('@/lib/prisma');
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'Email already in use' }, { status: 409 });
    }

    const hashedPassword = await hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name: name || email.split('@')[0],
        email,
        password: hashedPassword,
        provider: 'credentials',
      },
    });

    return NextResponse.json({ success: true, userId: user.id });
  } catch (error: any) {
    const detail = error?.message || String(error);
    console.error('Register error:', detail);
    if (/prisma|database|DATABASE_URL|environment variable|connect|client/i.test(detail)) {
      return NextResponse.json(
        { error: 'Account storage is not configured. Use demo sign-in or continue as guest.' },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: 'Registration failed' }, { status: 500 });
  }
}
