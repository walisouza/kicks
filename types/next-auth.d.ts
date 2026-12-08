import 'next-auth';
import 'next-auth/jwt';
declare module 'next-auth' {
  interface User { ownerId?: string; role?: 'admin' | 'member' }
  interface Session { user?: { id?: string; name?: string | null; email?: string | null; image?: string | null; ownerId?: string; role?: 'admin' | 'member' } }
}
declare module 'next-auth/jwt' {
  interface JWT { userId?: string; ownerId?: string; role?: 'admin' | 'member' }
}
