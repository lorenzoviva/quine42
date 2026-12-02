// The wanderer's profile (T44a): the name the world calls them by, the seed of the program `viandante` and the colour
// of its cloak, a few lines they say of themselves. The preview is a photograph of the model, as the icons are. What is
// chosen goes to whoever keeps it (the server in a multiplayer game, the kernel alone), which repairs it and says what.

import type { Kernel } from '../kernel/kernel';
import { PROFILE_LIMITS, type Profile } from '../kernel/wanderers';
import { icons } from './hud';
import { $, el } from './dom';
import { closeButton } from './panels';
import { openRouterBox, type OpenRouterLink } from './openrouter';
import { spendLines } from './spend';
import { hourlyEstimate } from '../kernel/coefficients';
import { keepsNothing } from '../kernel/ai/decisions';

/** Keeps a profile: the answer is the profile as it was repaired, and what was repaired (in words). */
export type ProfileKeeper = (p: Partial<Profile>) => Promise<{ ok: boolean; profile?: Profile; text?: string; reason?: string }>;

const PREVIEW = 96;

/** The account behind the wanderer (T44b): anonymous ones may link to Google and keep the wanderer. */
export interface AccountView {
  anonimo: boolean;
  linkGoogle(): Promise<void>;
  signOut(): Promise<void>;
  /** Wanderer's current credit balance (T45e). */
  crediti?: () => number;
  /** Initiates Stripe Checkout to buy credits (T45e). */
  recharge?: (amount: number) => Promise<{ ok: boolean; url?: string; motivo?: string }>;
}

export class ProfilePanel {
  private root = $('#profile');
  private nome = el('input', { type: 'text', maxlength: String(PROFILE_LIMITS.nome[1]), placeholder: 'Come ti chiamano' });
  private tinta = el('input', { type: 'color', value: '#c06030' });
  private presentazione = el('textarea', { rows: String(PROFILE_LIMITS.righe), maxlength: String(PROFILE_LIMITS.presentazione), placeholder: 'Poche righe: chi sei, da dove vieni' });
  private seeds = el('div', { class: 'seeds' });
  private status = el('div', { class: 'status' });
  private seme = 1;
  /** «Collega OpenRouter» (T364): made again at every opening, so that it reads the key as it is now. */
  private keySlot = el('div', { class: 'account-section openrouter-section' });
  /** What the models cost in this session and at what pace (T496): always said, out of the world. */
  private spend = el('div', { class: 'account-section spend-section' });
  onClose?: () => void;

  constructor(
    private k: Kernel,
    private keep: ProfileKeeper,
    private current: () => Profile | undefined,
    account?: AccountView,
    private openrouter?: { link: OpenRouterLink; alone?: boolean },
  ) {
    const close = closeButton(() => this.close());
    const save = el('button', { class: 'primary' }, 'Salva');
    save.onclick = () => void this.save();
    this.tinta.addEventListener('input', () => this.paint());
    this.root.append(
      el('div', { class: 'head' }, el('div', { class: 'title' }, 'Il tuo viandante'), close),
      el('label', {}, 'Nome', this.nome),
      el('div', { class: 'label' }, 'Aspetto'),
      this.seeds,
      el('label', { class: 'row' }, 'Mantello', this.tinta),
      el('label', {}, 'Presentazione', this.presentazione),
      el('div', { class: 'row' }, save),
      this.status,
      this.spend,
    );
    if (account) this.root.append(this.accountRow(account));
    const again = () => {
      if (this.isOpen) this.showSpend();
    };
    k.bus.on('usage', again);
    k.bus.on('spend', again);
    if (openrouter) this.root.append(this.keySlot);
    this.root.addEventListener('keydown', (e) => {
      // Typing is not playing.
      e.stopPropagation();
      if (e.key === 'Escape') this.close();
    });
  }

  private accountRow(a: AccountView): HTMLElement {
    const container = el('div', { class: 'account-section' });
    const out = el('button', {}, 'Esci');
    out.onclick = () => void a.signOut();
    const row = el(
      'div',
      { class: 'row account' },
      a.anonimo ? 'Account anonimo: giochi con i modelli locali e non puoi recuperarlo.' : 'Account Google.',
    );
    if (a.anonimo) {
      const link = el('button', { class: 'primary' }, 'Lega a Google');
      link.onclick = () => a.linkGoogle().catch((e: Error) => (this.status.textContent = e.message));
      row.append(link);
    }
    row.append(out);
    container.append(row);

    // If not anonymous, the credit balance; with the top-ups of this server, also Stripe's presets (T45e). Without payments (the open beta,
    // ADR-0189) the balance stays and no button leads to a top-up that is not there.
    if (!a.anonimo && a.crediti && !a.recharge) {
      const balanceEl = el('div', { class: 'saldo comic-badge yellow' }, `Saldo crediti: $${a.crediti().toFixed(2)}`);
      container.append(el('div', { class: 'row ricarica' }, balanceEl, el('div', { class: 'label' }, 'Su questo server non si ricarica: a crediti esauriti, i modelli locali.')));
    }
    if (!a.anonimo && a.crediti && a.recharge) {
      const creditsRow = el('div', { class: 'row ricarica' });
      const balanceEl = el('div', { class: 'saldo comic-badge yellow' }, `Saldo crediti: $${a.crediti().toFixed(2)}`);
      const ricaricaTitle = el('div', { class: 'label' }, 'Ricarica crediti (Stripe / Google Pay):');
      const buttons = el('div', { class: 'presets' });

      const amounts = [5, 10, 20];
      for (const amount of amounts) {
        const b = el('button', { class: 'preset-btn primary' }, `+${amount} $`);
        b.onclick = async () => {
          this.status.textContent = `Apertura Stripe Checkout (+${amount} $)...`;
          try {
            const res = await a.recharge!(amount);
            if (res.ok && res.url) {
              window.location.href = res.url;
            } else {
              this.status.textContent = res.motivo ?? 'Ricarica non riuscita.';
            }
          } catch (e) {
            this.status.textContent = (e as Error).message;
          }
        };
        buttons.append(b);
      }
      creditsRow.append(balanceEl, ricaricaTitle, buttons);
      container.append(creditsRow);
    }
    return container;
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  toggle(): void {
    if (this.isOpen) this.close();
    else this.open();
  }

  open(): void {
    const p = this.current();
    const form = this.k.ecs.get(this.k.wandererEntity, 'form');
    this.nome.value = p?.name && p.name !== 'Viandante' ? p.name : '';
    this.seme = p?.seed ?? (Number(form?.seed) || 1);
    this.tinta.value = p?.tint ?? form?.tint ?? '#c06030';
    this.presentazione.value = p?.introduction ?? '';
    this.status.textContent = '';
    this.root.hidden = false;
    if (this.openrouter) this.keySlot.replaceChildren(openRouterBox(this.openrouter.link, { alone: this.openrouter.alone }));
    this.showSpend();
    this.paint();
    this.nome.focus();
  }

  close(): void {
    this.root.hidden = true;
    this.onClose?.();
  }

  /** The spending of the session (T496): the usage log's alone, what the server says in a multiplayer game; the lobby's estimate where this kernel has the council. */
  private showSpend(): void {
    const k = this.k;
    let estimate: number | undefined;
    if (!k.mirror) {
      try {
        estimate = hourlyEstimate(k.config.ai, undefined, { decisions: k.council.decisions !== k.council.localAiModels, guards: keepsNothing(k.council.decisions), route: k.aiRoute() }).dollari;
      } catch {
        estimate = undefined;
      }
    }
    const lines = spendLines(k.spendView(), { estimate, local: !k.mirror && k.ai.name === 'offline' });
    this.spend.replaceChildren(el('div', { class: 'label' }, el('strong', {}, 'Consumo dei modelli')), ...lines.map((t) => el('div', { class: 'label spend-line' }, t)));
  }

  /** One photograph per seed of the program, in the cloak's colour: the chosen one framed. */
  private paint(): void {
    const model = String(this.k.ecs.get(this.k.wandererEntity, 'form')?.model ?? 'viandante');
    const n = this.k.forms.seedsOf(model);
    const tint = this.tinta.value;
    this.seeds.replaceChildren(
      ...Array.from({ length: n }, (_, i) => {
        const seed = i + 1;
        const b = el('button', { class: seed === this.seme ? 'seed on' : 'seed', title: `seme ${seed}` }, String(seed));
        b.onclick = () => {
          this.seme = seed;
          this.paint();
        };
        void icons.model?.(model, tint, seed).then((src) => {
          if (src && this.tinta.value === tint) b.replaceChildren(el('img', { src, alt: `seme ${seed}`, width: String(PREVIEW), height: String(PREVIEW) }));
        });
        return b;
      }),
    );
  }

  private async save(): Promise<void> {
    this.status.textContent = '…';
    const r = await this.keep({ name: this.nome.value, seed: this.seme, tint: this.tinta.value, introduction: this.presentazione.value });
    if (!r.ok || !r.profile) {
      this.status.textContent = r.reason ?? 'Non è stato possibile.';
      return;
    }
    this.nome.value = r.profile.name === 'Viandante' ? '' : r.profile.name;
    if (r.profile.tint) this.tinta.value = r.profile.tint;
    if (r.profile.seed) this.seme = r.profile.seed;
    this.presentazione.value = r.profile.introduction ?? '';
    this.status.textContent = r.text ? `Fatto, ma: ${r.text}.` : 'Fatto.';
    this.paint();
  }
}
