import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { auth } from "./lib/auth";

const intl = createMiddleware(routing);

const EMPLOYER_PREFIX = /^\/(?:(?:en|nl|bg)\/)?employer(?!\/signup)/;
const CANDIDATE_PRIVATE = /^\/(?:(?:en|nl|bg)\/)?(profile|account|premium\/checkout|interview)/;

export default auth(async (req: NextRequest & { auth?: { user?: { role?: string } } | null }) => {
  const { pathname } = req.nextUrl;
  const role = req.auth?.user?.role;

  if (EMPLOYER_PREFIX.test(pathname) && role !== "EMPLOYER_ADMIN" && role !== "RECRUITER") {
    return NextResponse.redirect(new URL("/employer/signup", req.url));
  }
  if (CANDIDATE_PRIVATE.test(pathname) && !req.auth?.user) {
    return NextResponse.redirect(new URL(`/signup?next=${encodeURIComponent(pathname)}`, req.url));
  }
  return intl(req);
});

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
