// A page without a browser for the tests of what src/ui/ builds with `el` (T782): elements with their children, classes, attributes, listeners
// and text, and nothing else. A text put on it is a text: whoever hands it HTML to read (`innerHTML` and the like) fails the test.

type Listener = (e: any) => void;

class Classes {
  constructor(private of: PageElement) {}
  private list(): string[] {
    return this.of.className.split(/\s+/).filter(Boolean);
  }
  contains(c: string): boolean {
    return this.list().includes(c);
  }
  add(c: string): void {
    this.toggle(c, true);
  }
  toggle(c: string, on = !this.contains(c)): void {
    this.of.className = [...this.list().filter((x) => x !== c), ...(on ? [c] : [])].join(' ');
  }
}

export class PageElement {
  className = '';
  readonly classList = new Classes(this);
  readonly attributes: Record<string, string> = {};
  readonly children: PageElement[] = [];
  parent?: PageElement;
  value = '';
  tabIndex = 0;
  clientWidth = 0;
  selectionStart = 0;
  selectionEnd = 0;
  readonly style: Record<string, any> = { setProperty: (k: string, v: string) => void (this.style[k] = v) };
  private own = '';
  private listeners = new Map<string, Listener[]>();

  constructor(readonly tagName: string) {}

  set innerHTML(html: string) {
    throw new Error(`HTML on the page: ${html}`);
  }
  set outerHTML(html: string) {
    throw new Error(`HTML on the page: ${html}`);
  }
  insertAdjacentHTML(_where: string, html: string): void {
    throw new Error(`HTML on the page: ${html}`);
  }

  get textContent(): string {
    return this.children.length ? this.children.map((c) => c.textContent).join('') : this.own;
  }
  set textContent(s: string) {
    for (const c of this.children.splice(0)) c.parent = undefined;
    this.own = s;
  }

  get dataset(): Record<string, string> {
    return Object.fromEntries(Object.entries(this.attributes).flatMap(([k, v]) => (k.startsWith('data-') ? [[k.slice(5), v]] : [])));
  }

  setAttribute(k: string, v: string): void {
    this.attributes[k] = v;
  }

  append(...nodes: Array<PageElement | string>): void {
    for (const n of nodes) {
      if (typeof n === 'string') {
        if (!n) continue;
        const text = new PageElement('#text');
        text.textContent = n;
        this.children.push(text);
        text.parent = this;
        continue;
      }
      n.remove();
      n.parent = this;
      this.children.push(n);
    }
  }

  replaceChildren(...nodes: Array<PageElement | string>): void {
    for (const c of this.children.splice(0)) c.parent = undefined;
    this.own = '';
    this.append(...nodes);
  }

  remove(): void {
    if (!this.parent) return;
    this.parent.children.splice(this.parent.children.indexOf(this), 1);
    this.parent = undefined;
  }

  contains(e: PageElement): boolean {
    return e === this || this.children.some((c) => c.contains(e));
  }

  addEventListener(type: string, fn: Listener): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn]);
  }

  /** Something happens on it: its listeners, then those of what it is in, as on a page; whether someone kept the default from happening. */
  fire(type: string, init: Record<string, unknown> = {}): boolean {
    let prevented = false, stopped = false;
    const e = { type, target: this, preventDefault: () => (prevented = true), stopPropagation: () => (stopped = true), ...init };
    for (let at: PageElement | undefined = this; at && !stopped; at = at.parent) {
      const on = (at as unknown as Record<string, unknown>)[`on${type}`];
      if (typeof on === 'function') (on as Listener)(e);
      for (const fn of at.listeners.get(type) ?? []) fn(e);
    }
    return prevented;
  }

  click(): void {
    this.fire('click');
  }

  focus(): void {
    page.activeElement = this;
  }
  setSelectionRange(from: number, to: number): void {
    this.selectionStart = from;
    this.selectionEnd = to;
  }

  /** Every element under it with a class. */
  all(cls: string): PageElement[] {
    return this.children.flatMap((c) => [...(c.classList.contains(cls) ? [c] : []), ...c.all(cls)]);
  }
}

class PageInput extends PageElement {}
class PageTextArea extends PageElement {}

const page = {
  activeElement: undefined as PageElement | undefined,
  documentElement: new PageElement('html'),
  createElement: (tag: string) => (tag === 'input' ? new PageInput(tag) : tag === 'textarea' ? new PageTextArea(tag) : new PageElement(tag)),
};

/** Puts the page where src/ui/ looks for it, and gives back what takes it away. */
export function openPage(innerHeight = 900): { document: typeof page; close: () => void } {
  const was = Object.fromEntries(['document', 'window', 'HTMLInputElement', 'HTMLTextAreaElement'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  const put = (k: string, value: unknown) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  page.activeElement = undefined;
  page.documentElement.className = '';
  put('document', page);
  put('window', { innerHeight });
  put('HTMLInputElement', PageInput);
  put('HTMLTextAreaElement', PageTextArea);
  return {
    document: page,
    close: () => {
      for (const [k, d] of Object.entries(was)) {
        if (d) Object.defineProperty(globalThis, k, d);
        else delete (globalThis as Record<string, unknown>)[k];
      }
    },
  };
}
