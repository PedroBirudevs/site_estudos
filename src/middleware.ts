import { NextResponse, type NextRequest } from "next/server";

// Site de uso pessoal, sem login: tudo abre direto. A página inicial leva ao app.
export function middleware(req: NextRequest) {
  return NextResponse.redirect(new URL("/app", req.url));
}

export const config = { matcher: ["/"] };
