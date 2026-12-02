/**
 * Network Tycoon - deterministic five-second decision reveal.
 * Visual-only: the caller commits the final outcome to its game state BEFORE
 * calling showDecisionReveal. No game state is changed by this module.
 *
 * Usage:
 * const result = submitOfferExactlyOnce(); // also saves game / charges fee
 * await showDecisionReveal({mount: document.getElementById('decision-reveal'),
 *   outcome: result.approved ? 'approved' : 'denied',
 *   heading: 'Loan application', message: result.message,
 *   transactionId: result.id });
 * // display existing final offer detail; do not re-submit transaction.
 */
export function showDecisionReveal({mount, outcome, heading='Decision pending', message='', transactionId='', durationMs=5000, signal, reducedMotion=false}={}) {
  if (!(mount instanceof HTMLElement)) throw new TypeError('mount must be an HTMLElement');
  if (!['approved','denied','counteroffer'].includes(outcome)) throw new TypeError('Invalid outcome');
  if (!Number.isFinite(durationMs) || durationMs < 0) throw new TypeError('Invalid duration');
  const old = mount.querySelector('[data-decision-reveal]');
  if (old) old.remove();
  const panel = document.createElement('section');
  panel.className = 'nt-decision-reveal';
  panel.dataset.decisionReveal = String(transactionId || 'current');
  panel.setAttribute('aria-label', heading);
  const ring = document.createElement('div');
  ring.className = 'nt-reveal-ring';
  ring.setAttribute('aria-hidden','true');
  const state = document.createElement('p');
  state.className = 'nt-reveal-status';
  state.setAttribute('role','status');
  state.textContent = 'Reviewing offer…';
  const title = document.createElement('h3');
  title.textContent = heading;
  const note = document.createElement('p');
  note.className = 'nt-reveal-note';
  note.textContent = 'Decision submitted. Please wait for the result.';
  panel.append(title, ring, state, note);
  mount.append(panel);
  // Reduced motion: no spin, but preserve exactly the same outcome/reveal deadline.
  const reduced = Boolean(reducedMotion);
  if (reduced) panel.classList.add('nt-reduced-motion');
  const outcomeLabel = {approved:'Approved!', denied:'Not approved', counteroffer:'Counteroffer received'};
  return new Promise(resolve => {
    let done = false;
    let timer;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancelled);
      panel.classList.add('nt-reveal-complete', `nt-${outcome}`);
      ring.textContent = outcome === 'approved' ? '✓' : outcome === 'denied' ? '×' : '↔';
      state.textContent = outcomeLabel[outcome];
      note.textContent = message;
      resolve({outcome, transactionId, displayed: true});
    };
    const cancelled = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancelled);
      panel.remove();
      resolve({outcome, transactionId, displayed: false});
    };
    if (signal?.aborted) { cancelled(); return; }
    signal?.addEventListener('abort', cancelled, {once:true});
    timer = setTimeout(finish, durationMs);
  });
}
