// The words of a world in the kernel (T771, ADR-0417; the author's answer 8 A of T768): the regular expressions of src/kernel/ that
// recognise the things of a world by their name (`/\b(lett[oi]|bed|branda)/`). They are domain, and a world in another language misses them
// all: the kernel should read a declared field (`role`, `tags`, `spot`) instead. Their number is a ratchet tests/contratto.test.ts holds:
// it never grows, and whoever moves some of them to the data lowers it. The same count as the census of the study
// (lab/scripts/confine-censimento.mjs): an expression with three or more branches of four letters or more.

import ts from 'typescript';
import { read, walk } from './codice';

export interface WordList {
  file: string;
  line: number;
  /** The branches with a word. */
  words: number;
  src: string;
}

/** How many branches with a word make an expression a list of words. */
export const WORD_BRANCHES = 3;

/** The regular expressions of a source that list words of a world. */
export function wordLists(text: string, file: string): WordList[] {
  const out: WordList[] = [];
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard, text);
  const after = [ts.SyntaxKind.Identifier, ts.SyntaxKind.NumericLiteral, ts.SyntaxKind.CloseParenToken, ts.SyntaxKind.CloseBracketToken, ts.SyntaxKind.CloseBraceToken, ts.SyntaxKind.StringLiteral];
  let prev: ts.SyntaxKind = ts.SyntaxKind.Unknown;
  for (let t = scanner.scan(); t !== ts.SyntaxKind.EndOfFileToken; t = scanner.scan()) {
    // A slash after a value divides; anywhere else it opens a regular expression.
    if ((t === ts.SyntaxKind.SlashToken || t === ts.SyntaxKind.SlashEqualsToken) && !after.includes(prev)) {
      t = scanner.reScanSlashToken();
      const src = scanner.getTokenText();
      const body = src.slice(1, src.lastIndexOf('/'));
      const words = body.split('|').filter((b) => /[a-zà-ù]{4,}/i.test(b.replace(/\\[a-zA-Z]/g, ''))).length;
      if (words >= WORD_BRANCHES) out.push({ file, line: text.slice(0, scanner.getTokenPos()).split('\n').length, words, src: src.length > 90 ? `${src.slice(0, 90)}…` : src });
    }
    if (t !== ts.SyntaxKind.NewLineTrivia && t !== ts.SyntaxKind.WhitespaceTrivia) prev = t;
  }
  return out;
}

/** Every such expression of src/kernel/, file by file. */
export function kernelWordLists(): WordList[] {
  return walk('src/kernel', (n) => n.endsWith('.ts')).flatMap((f) => wordLists(read(f), f.replace('src/kernel/', '')));
}
