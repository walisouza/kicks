'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { automaticOfferIntervalMinutes, offerWindowStartHour, offerWindowEndHour } from '@/lib/automatic-offers.mjs';
import './schedule.css';

type Job = { id: string; title: string; scheduled_at: string; status: keyof typeof labels };
type State = { status: string; target: string; groupReady: boolean; targetReady: boolean; automatic: boolean; offers: { id: string; title: string }[]; jobs: Job[] };
const endpoint = '/api/whatsapp-schedule';
const labels = {
  pending: 'Agendado', sending: 'Enviando', sent: 'Aceito pelo WhatsApp',
  cancelled: 'Cancelado', failed: 'Não enviado', review: 'Confira no grupo',
};
const dateTime = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo',
});

export default function Schedule() {
  const [state, setState] = useState<State | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState(0);
  const load = useCallback(async () => {
    const response = await fetch(endpoint, { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    setState(result);
    setQr(Date.now());
    setError('');
  }, []);
  const refresh = useCallback(() => load().catch(problem => {
    setError(problem instanceof Error ? problem.message : 'Não foi possível atualizar a tela de agendamentos.');
  }), [load]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (!['STARTING', 'SCAN_QR_CODE'].includes(state?.status || '')) return;
    const timer = setInterval(() => { void refresh(); }, 5000);
    return () => clearInterval(timer);
  }, [state?.status, refresh]);

  async function submit(body: object, success: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setNotice(success);
      await refresh();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Não foi possível concluir. Atualize para conferir.');
    } finally {
      setBusy(false);
    }
  }

  function schedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void submit({ action: 'schedule', offerId: values.get('offerId'), localTime: values.get('localTime') }, 'Oferta agendada.');
  }

  const connected = state?.status === 'WORKING';
  const canConnect = state && ['MISSING', 'STOPPED', 'FAILED'].includes(state.status);
  const canSchedule = connected && state?.targetReady && state.groupReady;

  return <main className="schedule-page">
    <a className="button" href="/">Voltar ao Kicks</a>
    <header className="page-heading"><div><h1>Agendamentos do WhatsApp</h1><p>Publique seus links no grupo na data e hora que escolher.</p></div></header>
    {error && <p role="alert" className="schedule-error">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {!state && <button type="button" className="button" onClick={refresh}>Atualizar</button>}
    {state && <>
      <section className="panel schedule-panel">
        <h2>{state.target}</h2>
        {connected && <p>{state.targetReady ? 'WhatsApp conectado e grupo encontrado.' : 'O WhatsApp vinculado precisa participar do grupo. Confira o nome do grupo e atualize.'}</p>}
        {canConnect && <p>Vincule o WhatsApp do número que pode publicar no grupo.</p>}
        {state.status === 'STARTING' && <p role="status">Preparando o código para conectar…</p>}
        {state.status === 'UNAVAILABLE' && <p>WhatsApp indisponível no momento. Você ainda pode cancelar agendamentos pendentes.</p>}
        {state.status === 'SCAN_QR_CODE' && <>
          <p>No celular, abra <strong>Aparelhos conectados → Conectar um aparelho</strong> e escaneie o código.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="schedule-qr" src={endpoint + '?qr=1&v=' + qr} alt="Código QR para vincular o WhatsApp" width="260" height="260" />
        </>}
        {state.status === 'PASSKEY_REQUIRED' && <p>O WhatsApp pediu uma confirmação adicional. Confira a solicitação no aparelho.</p>}
        <div className="schedule-actions">
          {canConnect && <button type="button" className="button primary" disabled={busy} onClick={() => submit({ action: 'connect' }, 'Conexão iniciada.')}>Conectar WhatsApp</button>}
          <button type="button" className="button" disabled={busy} onClick={refresh}>Atualizar conexão</button>
        </div>
      </section>
      <section className="panel schedule-panel">
        {state.automatic && <>
          <h2>Envio automático</h2>
          <p>O Kicks publica uma oferta nova a cada {automaticOfferIntervalMinutes} minutos, das {offerWindowStartHour}h às {offerWindowEndHour}h, no horário de Brasília, enquanto houver ofertas prontas para este grupo.</p>
        </>}
        <h2>Agendar oferta</h2>
        {!state.groupReady && <p>Cadastre o grupo ativo <strong>{state.target}</strong> na aba Grupos do Kicks.</p>}
        {state.offers.length === 0 && <p>Marque uma oferta como pronta para publicar na aba Ofertas.</p>}
        <form onSubmit={schedule} className="schedule-form">
          <label>Oferta<select name="offerId" required disabled={!canSchedule || busy}>
            <option value="">Escolha uma oferta</option>
            {state.offers.map(offer => <option key={offer.id} value={offer.id}>{offer.title}</option>)}
          </select></label>
          <label>Data e hora de Brasília<input type="datetime-local" name="localTime" required disabled={!canSchedule || busy} /></label>
          <button type="submit" className="button primary" disabled={!canSchedule || busy || !state.offers.length}>Agendar no grupo</button>
        </form>
      </section>
      <section className="panel schedule-panel">
        <div className="schedule-actions"><h2>Envios</h2><button type="button" className="button" onClick={refresh}>Atualizar envios</button></div>
        {state.jobs.length === 0 && <p>Nenhuma oferta agendada.</p>}
        {state.jobs.length > 0 && <ul className="schedule-list">
          {state.jobs.map(job => <li key={job.id}>
            <div><strong>{job.title}</strong><span>{dateTime.format(new Date(job.scheduled_at))} · {labels[job.status]}</span></div>
            {job.status === 'pending' && <button type="button" className="button" disabled={busy} onClick={() => submit({ action: 'cancel', id: job.id }, 'Agendamento cancelado.')}>Cancelar envio</button>}
          </li>)}
        </ul>}
      </section>
    </>}
  </main>;
}
