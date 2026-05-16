import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "./config/supabase-server-config";

export async function middleware(request: NextRequest) {
    try {
        const route = request.nextUrl.pathname;
        const db = await createClient();
        const { data } = await db.auth.getUser();
        const user = data.user;
        
        const isPublicRoute = ["/registration", "/authorization", "/ideas", "/works", "/"].includes(route);
        const isPrivateRoute = !isPublicRoute;
        const isAdminRoute = route.startsWith('/admin');

        if (!user && isPrivateRoute) {
            return NextResponse.redirect(new URL("/authorization", request.url));
        }

        if (user && isAdminRoute) {
            const { data: userProfile, error } = await db
                .from('Users')
                .select('RolesID')
                .eq('UsersID', user.id)
                .single();

            if (error || userProfile?.RolesID !== 2) {
                return NextResponse.redirect(new URL("/works", request.url));
            }
        }

        return NextResponse.next();
    } catch (error) {
        console.log(error);
        return NextResponse.next();
    }
}

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
}