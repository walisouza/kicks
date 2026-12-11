'use client';

import {useCallback, useEffect, useState, type FormEvent} from 'react';
import {ArrowLeft, Copy, KeyRound, LoaderCircle, UserPlus} from 'lucide-react';

type AccessUser = {id: string; email: string; name: string; role: 'admin' | 'member'; createdAt: string; disabledAt: string | null; isSelf: boolean};
type Credential = {email: string; password: string};

const date = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit', year: 'numeric'});

async function call(body: unknown) {
  const response = await fetch('/api/acessos', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Não foi possível salvar.');
  return data;
}

export default function AccessManager() {
  const [users, setUsers] = useState<AccessUser[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [credential, setCredential] = useState<Credential | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch('/api/acessos', {cache: 'no-store'});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Não foi possível carregar os acessos.');
    setUsers(data.users);
  }, []);
  useEffect(() => { load().catch(e => setError(e instanceof Error ? e.message : String(e))); }, [load]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy('create'); setError(''); setCredential(null); setCopied(false);
    try {
      const result = await call({action: 'create', email: String(values.get('email') || ''), name: String(values.get('name') || '')});
      setCredential({email: result.user.email, password: result.password});
      form.reset();
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(''); }
  }

  async function act(user: AccessUser, action: 'disable' | 'enable' | 'reset') {
    if (action === 'reset' && !window.confirm(`Gerar uma senha nova para ${user.email}? A senha atual deixa de funcionar.`)) return;
    setBusy(user.id + action); setError(''); setCredential(null); setCopied(false);
    try {
      const result = await call({action, id: user.id});
      if (action === 'reset') setCredential({email: user.email, password: result.password});
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(''); }
  }

  async function copyCredential() {
    if (!credential) return;
    const text = `Acesso de teste do Kicks\n${window.location.origin}/login\nE-mail: ${credential.email}\nSenha provisória: ${credential.password}`;
    try { await navigator.clipboard.writeText(text); setCopied(true); } catch { setError('Não consegui copiar. Selecione o texto e copie à mão.'); }
  }

  return <main className="main-content" style={{maxWidth: 920}}>
    <a className="button" href="/" style={{marginBottom: 20}}><ArrowLeft size={16} />Voltar ao Kicks</a>
    <header className="page-heading">
      <div>
        <p className="heading-kicker">ACESSO PRINCIPAL</p>
        <h1>Acessos de teste<span className="title-dot">.</span></h1>
        <p>Cadastre o e-mail de quem vai testar o Kicks. Cada pessoa entra na própria conta, separada da sua: ela não vê suas ofertas, grupos nem envios.</p>
      </div>
    </header>

    {error && <p className="form-error" role="alert" style={{margin: '0 0 20px'}}>{error}</p>}

    {credential && <section className="notice" role="status">
      <span className="notice-icon"><KeyRound size={18} /></span>
      <div style={{flex: 1, minWidth: 0}}>
        <strong>Senha provisória de {credential.email}</strong>
        <p>Ela aparece só agora. Copie e mande para a pessoa entrar em {typeof window !== 'undefined' ? window.location.host : ''}/login.</p>
        <p style={{fontFamily: 'ui-monospace, monospace', fontSize: 15, color: '#223a4d', marginTop: 8, userSelect: 'all'}}>{credential.password}</p>
      </div>
      <button className="button" type="button" onClick={() => void copyCredential()}><Copy size={15} />{copied ? 'Copiado' : 'Copiar acesso'}</button>
    </section>}

    <section className="panel" style={{marginBottom: 24}}>
      <div className="panel-heading"><div><h2>Cadastrar e-mail</h2><p>O Kicks gera uma senha provisória para você repassar.</p></div></div>
      <form onSubmit={e => void create(e)}>
        <fieldset className="form-fields" style={{paddingTop: 0}} disabled={busy !== ''}>
          <div className="form-row">
            <label>E-mail<input name="email" type="email" required autoComplete="off" placeholder="pessoa@exemplo.com" /></label>
            <label>Nome <span>(opcional)</span><input name="name" type="text" maxLength={80} autoComplete="off" placeholder="Como chamar a pessoa" /></label>
          </div>
          <div><button className="button primary" type="submit">{busy === 'create' ? <LoaderCircle size={15} className="spin" /> : <UserPlus size={15} />}Cadastrar acesso</button></div>
        </fieldset>
      </form>
    </section>

    <section className="panel">
      <div className="panel-heading"><div><h2>Quem tem acesso</h2><p>Desativar bloqueia o login na hora. Os dados da conta continuam guardados.</p></div></div>
      {!users ? <div className="loading-state" style={{height: 160}}><LoaderCircle className="spin" /></div> :
        <div className="table-scroll"><table>
          <thead><tr><th>E-mail</th><th>Desde</th><th>Situação</th><th className="align-right">Ações</th></tr></thead>
          <tbody>{users.map(u => <tr key={u.id}>
            <td><strong style={{color: '#5a696f', fontWeight: 550}}>{u.email}</strong>{u.name && <span style={{display: 'block', fontSize: 9, marginTop: 3}}>{u.name}</span>}</td>
            <td className="table-number">{date(u.createdAt)}</td>
            <td>{u.role === 'admin' ? <span className="badge green">Acesso principal</span> : u.disabledAt ? <span className="badge neutral">Desativado</span> : <span className="badge green"><span className="badge-dot" />Ativo</span>}</td>
            <td><div className="table-actions">{u.role !== 'admin' && !u.isSelf && <>
              <button className="button tiny" type="button" disabled={busy !== ''} onClick={() => void act(u, 'reset')}>{busy === u.id + 'reset' ? <LoaderCircle size={13} className="spin" /> : <KeyRound size={13} />}Nova senha</button>
              <button className="button tiny" type="button" disabled={busy !== ''} onClick={() => void act(u, u.disabledAt ? 'enable' : 'disable')}>{u.disabledAt ? 'Reativar' : 'Desativar'}</button>
            </>}</div></td>
          </tr>)}</tbody>
        </table></div>}
    </section>
  </main>;
}
