const assert = require('node:assert/strict');
const test = require('node:test');
const { evaluateCondition, evaluateExpression, evaluateRules, pipeText, validateSchemaV2, selectEnding, resolveCalculatedAnswers, scoreQuiz } = require('../.test-build/logic.js');
const { validateBlockValue } = require('../.test-build/blocks.js');

test('evaluates comparisons and rejects dynamic code execution', () => {
  assert.equal(evaluateCondition({ source: 'answer', key: 'plan', operator: 'equals', value: 'pro' }, { answers: { plan: 'pro' }, variables: {}, url: {}, meta: {} }), true);
  assert.equal(evaluateCondition({ source: 'answer', key: 'tags', operator: 'includes_any', value: ['vip'] }, { answers: { tags: ['vip', 'customer'] }, variables: {}, url: {}, meta: {} }), true);
  assert.equal(evaluateExpression('quantity * price + 2', { quantity: 3, price: 4 }), 14);
  assert.equal(evaluateExpression("constructor.constructor('return 1')()", {}), undefined);
});

test('applies actions and answer piping', () => {
  const state = evaluateRules([{ id: 'r1', match: 'all', conditions: [{ source: 'answer', key: 'kind', operator: 'equals', value: 'business' }], actions: [{ type: 'show', target: 'company' }, { type: 'require', target: 'company' }] }], { answers: { kind: 'business' }, variables: { total: 42 }, url: {}, meta: {} });
  assert.equal(state.visible.company, true);
  assert.equal(state.required.company, true);
  assert.equal(pipeText('Hello {{var:total}} / {{kind}}', { answers: { kind: 'business' }, variables: { total: 42 }, url: {}, meta: {} }), 'Hello 42 / business');
});

test('recomputes calculated answers server-side and validates premium fields', () => {
  const schema = { version: 2, blocks: [
    { id: 'qty', type: 'number', label: 'Quantity' },
    { id: 'price', type: 'number', label: 'Price' },
    { id: 'total', type: 'number', label: 'Total', calculation: 'qty * price' },
    { id: 'signed', type: 'signature', label: 'Signature', required: true },
  ], variables: [], settings: { submitText: 'Send', successMessage: '', redirectUrl: '' }, pages: [{ id: 'page_1', title: 'Page 1' }], logic: [], endings: [] };
  const answers = resolveCalculatedAnswers(schema, { qty: '3', price: '12', total: '999' });
  assert.equal(answers.total, 36);
  assert.equal(validateBlockValue({ id: 'name', type: 'short_text', label: 'Name', minLength: 3, maxLength: 5 }, 'ab'), 'Must be at least 3 characters.');
  assert.equal(validateBlockValue({ id: 'signed', type: 'signature', label: 'Signature', required: true }, 'not-a-signature'), 'Draw your signature before continuing.');
});

test('selects conditional endings and supports disqualification', () => {
  const ctx = { answers: { score: '2' }, variables: {}, url: {}, meta: {} };
  const ending = selectEnding([{ id: 'reject', title: 'Not eligible', message: 'Thanks.', disqualified: true, conditions: [{ match: 'all', conditions: [{ source: 'answer', key: 'score', operator: 'lt', value: 5 }] }] }], ctx);
  assert.equal(ending.id, 'reject');
  assert.equal(evaluateRules([{ id: 'r', match: 'all', conditions: [{ source: 'answer', key: 'score', operator: 'lt', value: 5 }], actions: [{ type: 'disqualify', target: 'reject' }] }], ctx).disqualified, true);
});

test('grades published quizzes from the server-side answer key', () => {
  const schema = { version: 2, blocks: [
    { id: 'one', type: 'radio', label: 'One', points: 2, correctAnswer: 'A' },
    { id: 'many', type: 'checkbox_choice', label: 'Many', points: 3, correctAnswer: ['B', 'C'] },
  ], settings: { submitText: 'Submit', successMessage: '', redirectUrl: '', quizEnabled: true, quizPassThreshold: 60 }, pages: [{ id: 'page_1', title: 'Page 1' }], variables: [], logic: [], endings: [] };
  assert.deepEqual(scoreQuiz(schema, { one: 'A', many: ['C', 'B'] }), { score: 5, max: 5, percentage: 100, passed: true, answered: 2, graded: 2 });
  assert.equal(scoreQuiz(schema, { one: 'wrong', many: ['B'] }).passed, false);
});

test('finds invalid schema references at publish time', () => {
  const schema = { version: 2, blocks: [{ id: 'a', type: 'short_text', label: 'A' }], settings: { submitText: 'Submit', successMessage: '', redirectUrl: '' }, pages: [{ id: 'page_1', title: 'Page 1' }], variables: [], logic: [{ id: 'r', match: 'all', conditions: [{ source: 'answer', key: 'missing', operator: 'equals', value: 'x' }], actions: [{ type: 'show', target: 'a' }] }], endings: [] };
  assert.equal(validateSchemaV2(schema).errors.length, 1);
});
