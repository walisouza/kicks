import {z} from 'zod';
import {noStore, sameOrigin} from '@/lib/crm-server';
import {readJson, RequestBodyError} from '@/lib/request-json';
import {AccessError, createTesterAccess, listAccessUsers, resetAccessPassword, setAccessDisabled} from '@/lib/admin-users';
import type {CrmUser} from '@/lib/session-user';

const json = (value: unknown, status = 200) => Response.json(value, {status, headers: noStore});
const input = z.discriminatedUnion('action', [
  z.object({action: z.literal('create'), email: z.string().trim().min(3).max(254), name: z.string().trim().max(80).default('')}),
  z.object({action: z.literal('disable'), id: z.string().uuid()}),
  z.object({action: z.literal('enable'), id: z.string().uuid()}),
  z.object({action: z.literal('reset'), id: z.string().uuid()}),
]);

const onlyAdmin = (user: CrmUser | null) => (!user ? json({error: 'Entre na sua conta para continuar.'}, 401) : user.role !== 'admin' ? json({error: 'Só o acesso principal pode cadastrar e-mails.'}, 403) : null);

export async function handleAccessGet(user: CrmUser | null): Promise<Response> {
  const denied = onlyAdmin(user);
  if (denied) return denied;
  return json({users: await listAccessUsers(user!.userId)});
}

export async function handleAccessPost(user: CrmUser | null, request: Request): Promise<Response> {
  const denied = onlyAdmin(user);
  if (denied) return denied;
  if (!sameOrigin(request)) return json({error: 'Origem da solicitação inválida.'}, 403);
  try {
    const body = input.parse(await readJson(request, 5000));
    const self = user!.userId;
    if (body.action === 'create') return json(await createTesterAccess(body), 201);
    if (body.action === 'reset') return json(await resetAccessPassword(body.id, self));
    await setAccessDisabled(body.id, body.action === 'disable', self);
    return json({ok: true});
  } catch (error) {
    if (error instanceof AccessError || error instanceof RequestBodyError) return json({error: error.message}, error.status);
    if (error instanceof z.ZodError) return json({error: 'Confira o e-mail digitado.'}, 400);
    console.error('Access management failed', error);
    return json({error: 'Não foi possível salvar. Tente de novo.'}, 500);
  }
}
