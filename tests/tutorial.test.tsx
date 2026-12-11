import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import FirstAccessTutorial, { TUTORIAL_STEPS, tutorialStorageKey } from '../app/ui/first-access-tutorial';

test('tutorial inicial tem 5 passos com guias claros e chave por usuário', () => {
  assert.equal(TUTORIAL_STEPS.length, 5);
  assert.equal(tutorialStorageKey('u-123'), 'kicks.tutorial.seen.v1:u-123');
  assert.equal(tutorialStorageKey(), 'kicks.tutorial.seen.v1:default');
});

test('tutorial renderiza boas-vindas personalizadas e passo final com botão Começar a usar', () => {
  const first = renderToStaticMarkup(
    <FirstAccessTutorial displayName="Ana Paula" initialStep={0} onClose={() => {}} onNavigate={() => {}} />,
  );
  assert.match(first, /Bem-vindo\(a\), Ana!/);
  assert.match(first, /PASSO 1 DE 5/);
  assert.match(first, /Próximo/);
  assert.match(first, /Pular tutorial/);

  const last = renderToStaticMarkup(
    <FirstAccessTutorial displayName="Minha operação" initialStep={4} onClose={() => {}} onNavigate={() => {}} />,
  );
  assert.match(last, /PASSO 5 DE 5/);
  assert.match(last, /Começar a usar/);
  assert.match(last, /Tutorial inicial/);
});
