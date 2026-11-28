// «Per MarkovJunior» in the editor (T538, ADR-0282): the program on screen as a program of MarkovJunior of mxgmn (src/mj/export.ts), or
// why it does not export. The dialog shows the XML and the line of models.xml and downloads the files the original reads: the model,
// models.xml, the samples, and the grid it starts from (start.txt for the bench's Program.cs, start.vox).

import { exportMjx, isRefusal, startText, startVox } from '../../src/mj/export';
import { Mj3Error, type Vec3 } from '../../src/mj/engine';
import type { MjxFiles } from '../../src/mj/model';

export interface ExportSource {
  code: () => string;
  box: (xml: string) => Vec3 | undefined;
  files: (xml: string) => MjxFiles;
  name: () => string;
}

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

function download(name: string, data: BlobPart, type: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = 'btn-secondary';
  b.textContent = name;
  b.title = `Scarica ${name}`;
  b.addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  });
  return b;
}

const item = (text: string): HTMLLIElement => Object.assign(document.createElement('li'), { textContent: text });

export function bindExportMj(src: ExportSource): void {
  const backdrop = $('modal-exportmj-backdrop');
  const summary = $('exportmj-summary');
  const texts = $('exportmj-texts');
  const filesBar = $('exportmj-files');
  const close = () => {
    backdrop.classList.add('hidden');
    backdrop.setAttribute('aria-hidden', 'true');
  };
  $('btn-exportmj-close').addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !backdrop.classList.contains('hidden')) close();
  });
  $('btn-export-mj').addEventListener('click', () => {
    const xml = src.code();
    summary.replaceChildren();
    filesBar.replaceChildren();
    texts.classList.add('hidden');
    let result;
    try {
      const size = src.box(xml);
      result = exportMjx(xml, { ...(size ? { size } : {}), files: src.files(xml), name: src.name() || undefined });
    } catch (e) {
      summary.textContent = `Non si compila: ${e instanceof Mj3Error || e instanceof Error ? e.message : String(e)}`;
      result = undefined;
    }
    if (result && isRefusal(result)) {
      summary.append('Non si esporta nell’originale:', Object.assign(document.createElement('ul'), {}));
      summary.querySelector('ul')!.append(...result.refused.map(item));
    } else if (result) {
      const e = result;
      const lines = [
        `${e.name}: ${e.size.join(' × ')}${e.start !== undefined ? ', parte da una griglia (ground, soil, origin o le forme in testa): start.txt e start.vox, per un Program.cs come quello del banco' : ''}.`,
        e.inexact.length ? `Non esatto: ${e.inexact.join('; ')}.` : 'La stessa corsa nell’originale, voxel per voxel.',
        ...(e.dropped.length ? [`Tolto (è del gioco, la griglia non cambia): ${e.dropped.join('; ')}.`] : []),
        `Simboli: ${Object.entries(e.symbols).filter(([a, b]) => a !== b).map(([a, b]) => `${a} → ${b}`).join(', ') || 'gli stessi'}.`,
      ];
      const ul = document.createElement('ul');
      ul.append(...lines.map(item));
      summary.append(ul);
      $('exportmj-name').textContent = e.name;
      $('exportmj-xml').textContent = e.xml;
      $('exportmj-model').textContent = e.model;
      texts.classList.remove('hidden');
      filesBar.append(download(`${e.name}.xml`, e.xml, 'application/xml'), download('models.xml', `<models>\n${e.model.replace(/^/gm, '  ')}\n</models>\n`, 'application/xml'));
      const start = startText(e);
      if (start) filesBar.append(download('start.txt', start, 'text/plain'));
      const vox = startVox(e);
      if (vox) filesBar.append(download('start.vox', vox.slice().buffer, 'application/octet-stream'));
      for (const [k, png] of Object.entries(e.pictures)) filesBar.append(download(`${k}.png`, png.slice().buffer, 'image/png'));
    }
    backdrop.classList.remove('hidden');
    backdrop.setAttribute('aria-hidden', 'false');
  });
}
