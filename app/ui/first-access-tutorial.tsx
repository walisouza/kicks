'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  KeyRound,
  Link2,
  MousePointer2,
  Palette,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { View } from '../crm';

export type TutorialStep = {
  id: string;
  eyebrow: string;
  title: string;
  summary: string;
  where: string;
  tips: string[];
  actionLabel?: string;
  targetView?: View;
};

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    eyebrow: 'PASSO 1 DE 5 · BOAS-VINDAS',
    title: 'Bem-vindo(a) ao seu espaço no Kicks',
    summary:
      'Sua conta é totalmente separada: só você vê suas ofertas, grupos, links e credenciais. Em menos de 2 minutos você já deixa tudo pronto para divulgar.',
    where: 'Navegação rápida: abas principais no topo e ferramentas no menu à esquerda.',
    tips: [
      '1. Conecte suas contas de afiliado (Mercado Livre, Amazon ou Shopee).',
      '2. Cadastre seus grupos de WhatsApp.',
      '3. Gere seu link de afiliado e salve a oferta.',
      '4. Divulgue com mensagem pronta, crie Stories e acompanhe cliques.',
    ],
  },
  {
    id: 'credentials',
    eyebrow: 'PASSO 2 DE 5 · CONEXÕES',
    title: 'Conecte suas credenciais de afiliado',
    summary:
      'Antes de gerar links automáticos, salve os dados da sua conta de afiliado. Tudo é guardado com criptografia no servidor.',
    where: 'Menu lateral esquerdo → Configurar credenciais',
    tips: [
      'Escolha a loja que você usa (Shopee, Mercado Livre ou Amazon).',
      'Preencha seus dados de afiliado e clique no botão de testar conexão.',
      'Você pode começar com apenas uma loja e adicionar as outras depois.',
    ],
    actionLabel: 'Ir para Configurar credenciais',
    targetView: 'connections',
  },
  {
    id: 'groups',
    eyebrow: 'PASSO 3 DE 5 · GRUPOS',
    title: 'Cadastre os grupos onde você divulga',
    summary:
      'Organize seus grupos de WhatsApp para saber exatamente onde cada oferta foi enviada e qual grupo traz mais cliques.',
    where: 'Menu superior → Grupos → Criar grupo',
    tips: [
      'Dê um nome fácil de reconhecer (ex.: “Achadinhos da Casa”).',
      'O link de convite e a quantidade de membros são opcionais.',
      'Deixe o status como Ativo para conseguir preparar publicações nele.',
    ],
    actionLabel: 'Ir para Grupos',
    targetView: 'groups',
  },
  {
    id: 'links-and-offers',
    eyebrow: 'PASSO 4 DE 5 · LINKS E OFERTAS',
    title: 'Gere seu link e crie sua primeira oferta',
    summary:
      'Cole o endereço de qualquer produto para gerar seu link de afiliado sem rastreio de terceiros, ou cadastre uma oferta direto.',
    where: 'Menu lateral → Gerar link de afiliado · ou topo → Minhas ofertas',
    tips: [
      'Depois de gerar o link, clique em “Criar oferta com este link”.',
      'Ao marcar a etapa como “Pronta para publicar”, o produto aparece no Catálogo.',
      'No Catálogo, clique em “Divulgar este produto” para copiar a mensagem formatada para o WhatsApp.',
    ],
    actionLabel: 'Ir para Gerar link de afiliado',
    targetView: 'generator',
  },
  {
    id: 'studio-and-results',
    eyebrow: 'PASSO 5 DE 5 · ARTES E RESULTADOS',
    title: 'Crie Stories e acompanhe os cliques',
    summary:
      'Você também pode montar artes e vídeos para Feed, Stories e Reels sem sair do Kicks e ver quais ofertas mais chamam atenção.',
    where: 'Menu lateral → Criar Story de oferta · Topo → Resultados',
    tips: [
      'Em Criar Story de oferta, escolha uma oferta cadastrada para gerar arte ou vídeo pronto.',
      'Em Resultados, acompanhe o ranking de grupos e ofertas com mais cliques.',
      'Sempre que quiser rever este guia, clique em “Tutorial inicial” no menu lateral.',
    ],
    actionLabel: 'Ir para o Catálogo',
    targetView: 'catalog',
  },
];

export function tutorialStorageKey(userKey?: string) {
  return `kicks.tutorial.seen.v1:${userKey || 'default'}`;
}

export function hasSeenTutorial(userKey?: string): boolean {
  try {
    return window.localStorage.getItem(tutorialStorageKey(userKey)) === '1';
  } catch {
    return false;
  }
}

export function markTutorialSeen(userKey?: string) {
  try {
    window.localStorage.setItem(tutorialStorageKey(userKey), '1');
  } catch {
    // Ignora caso o navegador bloqueie storage.
  }
}

const STEP_ICONS = [Sparkles, KeyRound, Users, Link2, Palette];

export default function FirstAccessTutorial({
  displayName,
  initialStep = 0,
  onClose,
  onNavigate,
}: {
  displayName?: string;
  initialStep?: number;
  onClose: () => void;
  onNavigate: (view: View) => void;
}) {
  const [stepIndex, setStepIndex] = useState(
    Math.min(Math.max(0, initialStep), TUTORIAL_STEPS.length - 1),
  );
  const dialogRef = useRef<HTMLDivElement>(null);
  const step = TUTORIAL_STEPS[stepIndex];
  const Icon = STEP_ICONS[stepIndex] ?? Compass;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TUTORIAL_STEPS.length - 1;
  const firstName = (displayName || '').trim().split(/\s+/)[0];

  useEffect(() => {
    const bodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = bodyOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const title =
    step.id === 'welcome' && firstName && firstName.toLowerCase() !== 'minha'
      ? `Bem-vindo(a), ${firstName}!`
      : step.title;

  function goToTarget() {
    if (step.targetView) onNavigate(step.targetView);
    onClose();
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="modal kx-tutorial-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-title"
        aria-describedby="tutorial-summary"
      >
        <div className="kx-tutorial-top">
          <div className="kx-tutorial-progress" aria-label={`Passo ${stepIndex + 1} de ${TUTORIAL_STEPS.length}`}>
            {TUTORIAL_STEPS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`kx-tutorial-dot ${idx === stepIndex ? 'active' : idx < stepIndex ? 'done' : ''}`}
                aria-label={`Ir para o passo ${idx + 1}: ${item.title}`}
                aria-current={idx === stepIndex ? 'step' : undefined}
                onClick={() => setStepIndex(idx)}
              />
            ))}
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Fechar tutorial"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <div className="kx-tutorial-body">
          <div className="kx-tutorial-hero">
            <span className="kx-tutorial-icon" aria-hidden="true">
              <Icon size={24} strokeWidth={1.8} />
            </span>
            <div>
              <span className="eyebrow">{step.eyebrow}</span>
              <h2 id="tutorial-title">{title}</h2>
            </div>
          </div>

          <p id="tutorial-summary" className="kx-tutorial-summary">
            {step.summary}
          </p>

          <div className="kx-tutorial-where">
            <MousePointer2 size={14} aria-hidden="true" />
            <span>{step.where}</span>
          </div>

          <ul className="kx-tutorial-tips">
            {step.tips.map(tip => (
              <li key={tip}>
                <span className="kx-tutorial-bullet" aria-hidden="true">
                  <Check size={12} strokeWidth={2.5} />
                </span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>

          {step.actionLabel && step.targetView && (
            <div className="kx-tutorial-shortcut">
              <button type="button" className="button" onClick={goToTarget}>
                {step.actionLabel}
                <ArrowRight size={15} />
              </button>
            </div>
          )}
        </div>

        <div className="modal-footer kx-tutorial-footer">
          <button type="button" className="text-button" onClick={onClose}>
            Pular tutorial
          </button>
          <div className="kx-tutorial-nav">
            {!isFirst && (
              <button
                type="button"
                className="button"
                onClick={() => setStepIndex(index => Math.max(0, index - 1))}
              >
                <ArrowLeft size={15} />
                Anterior
              </button>
            )}
            {isLast ? (
              <button type="button" className="button primary" onClick={onClose}>
                <Check size={16} />
                Começar a usar
              </button>
            ) : (
              <button
                type="button"
                className="button primary"
                onClick={() =>
                  setStepIndex(index => Math.min(TUTORIAL_STEPS.length - 1, index + 1))
                }
              >
                Próximo
                <ArrowRight size={15} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
