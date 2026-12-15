import NextAuth from "next-auth";
import Resend from "next-auth/providers/resend";
import LinkedIn from "next-auth/providers/linkedin";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "./db";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  session: { strategy: "database", maxAge: 60 * 60 * 24 * 30 },
  providers: [
    Resend({ from: "HireFlow <login@hireflow.eu>" }),
    LinkedIn({ clientId: process.env.LINKEDIN_ID, clientSecret: process.env.LINKEDIN_SECRET }),
  ],
  callbacks: {
    async session({ session, user }) {
      const dbUser = await db.user.findUnique({ where: { id: user.id }, select: { role: true, locale: true } });
      return { ...session, user: { ...session.user, id: user.id, role: dbUser?.role, locale: dbUser?.locale } };
    },
  },
  pages: { signIn: "/signup", verifyRequest: "/signup?check-email=1" },
});

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) throw new Response("Unauthorized", { status: 401 });
  return session.user as { id: string; email: string; role?: string };
}

export async function requireRecruiter(companyId: string) {
  const user = await requireUser();
  const member = await db.companyMember.findUnique({
    where: { companyId_userId: { companyId, userId: user.id } },
  });
  if (!member) throw new Response("Forbidden", { status: 403 });
  return { user, member };
}
