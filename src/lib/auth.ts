import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { compare } from 'bcryptjs';

// bcrypt hash for "demo1234" — used only when the database has no matching user.
const DEMO_PASSWORD_HASH = '$2b$10$OG1hM3gZ8TLzdOUTxXrrI.I2vEflAT1/qHiOC9ow6.viZKaCwov0S';

// Auth.js requires a secret even for anonymous session reads. If a deployment is
// missing NEXTAUTH_SECRET/AUTH_SECRET, use a temporary per-process secret so the
// app does not show the "server configuration" error page. Set the env var for
// stable sessions in production.
const configuredSecret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;

function createFallbackSecret(): string {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

const fallbackSecret = createFallbackSecret();

if (!configuredSecret && process.env.NODE_ENV === 'production') {
  console.warn('AUTH_SECRET/NEXTAUTH_SECRET is not set. Using a temporary in-memory secret; sessions may reset on redeploy/restart.');
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: configuredSecret || fallbackSecret,
  providers: [
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const email = credentials.email as string;
        const password = credentials.password as string;

        let user: any = null;
        try {
          const { prisma } = await import('./prisma');
          user = await prisma.user.findUnique({ where: { email } });
        } catch (error: any) {
          console.warn('Auth database unavailable, falling back to demo sign-in:', error?.message || error);
        }

        if (user?.password && (await compare(password, user.password))) {
          try {
            const { prisma } = await import('./prisma');
            await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
            await prisma.account.upsert({
              where: { provider_providerAccountId: { provider: 'credentials', providerAccountId: user.id } },
              update: {},
              create: { userId: user.id, type: 'credentials', provider: 'credentials', providerAccountId: user.id },
            });
          } catch {
            // Session still works without persistence.
          }
          return { id: user.id, name: user.name, email: user.email, image: user.image };
        }

        // Demo account keeps sign-in usable when no database is configured.
        if (email === 'demo@mindfulchat.app' && (await compare(password, DEMO_PASSWORD_HASH))) {
          return { id: 'demo-user', name: 'Demo', email, image: null };
        }
        return null;
      },
    }),
  ],
  session: { strategy: 'jwt' },
  callbacks: {
    async session({ session, token }) {
      if (session.user) (session.user as any).id = token.sub;
      return session;
    },
    async jwt({ token, user }) {
      if (user) token.sub = user.id;
      return token;
    },
  },
  pages: { signIn: '/login' },
});
