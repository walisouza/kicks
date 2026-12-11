import {getCrmUser} from '@/lib/auth';
import {handleAccessGet, handleAccessPost} from '@/lib/handlers/admin-users';
export const dynamic = 'force-dynamic';
export async function GET() {return handleAccessGet(await getCrmUser());}
export async function POST(request: Request) {return handleAccessPost(await getCrmUser(), request);}
