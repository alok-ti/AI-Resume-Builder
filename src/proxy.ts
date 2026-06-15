import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh session if expired
  const { data: { user } } = await supabase.auth.getUser();

  const url = request.nextUrl.clone();

  // Route redirects & mapping before auth checks
  if (url.pathname === '/signin') {
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }
  if (url.pathname === '/register') {
    url.pathname = '/signup';
    return NextResponse.redirect(url);
  }
  if (url.pathname === '/settings') {
    url.pathname = '/dashboard';
    url.searchParams.set('tab', 'settings');
    return NextResponse.redirect(url);
  }
  if (url.pathname === '/profile') {
    url.pathname = '/dashboard';
    url.searchParams.set('tab', 'settings');
    return NextResponse.redirect(url);
  }
  if (url.pathname === '/cover-letter') {
    url.pathname = '/dashboard';
    url.searchParams.set('tab', 'cover-letters');
    return NextResponse.redirect(url);
  }
  if (url.pathname === '/career-coach') {
    url.pathname = '/dashboard';
    url.searchParams.set('tab', 'ai-review');
    return NextResponse.redirect(url);
  }
  if (url.pathname === '/templates') {
    if (user) {
      url.pathname = '/dashboard';
      return NextResponse.redirect(url);
    } else {
      url.pathname = '/';
      url.hash = 'templates-section';
      return NextResponse.redirect(url);
    }
  }

  // Route protection logic
  const isAuthRoute = url.pathname === '/login' || url.pathname === '/signup';
  const isProtectedRoute = url.pathname.startsWith('/dashboard') || url.pathname.startsWith('/builder');

  if (isProtectedRoute && !user) {
    // Redirect to login if trying to access a protected route without being authenticated
    url.pathname = '/login';
    // Clear searchParams to avoid landing on dashboard with query tab if not logged in
    url.searchParams.delete('tab');
    return NextResponse.redirect(url);
  }

  if (isAuthRoute && user) {
    // Redirect to dashboard if logged in and trying to access login/signup pages
    url.pathname = '/dashboard';
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - api/stripe (stripe webhooks shouldn't trigger proxy auth)
     */
    '/((?!_next/static|_next/image|favicon.ico|api/stripe|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
