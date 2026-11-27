// PriorityQueue<TElement, double> of .NET 6 (System.Collections.Generic, T530, docs/design/markov-allineamento.md § 3.4): the frontier of
// MarkovJunior's Search (`PriorityQueue<int, double> frontier`). A quaternary min-heap kept in an array, as .NET keeps it: Enqueue moves the
// new node up while it is less than its parent; Dequeue takes the root and moves the last node down from the root, under the least of its
// (up to four) children while that child is less than it. Equal priorities come out in the order the heap leaves them, which is not the
// order they went in: what lab/banco/conformita/caso/Program.cs prints of .NET's queue (`coda`) this copy must print too
// (tests/mj-conformita.test.ts). The reference's own: the engine has another (src/mj/infer.ts), so that the oracle does not lean on what it
// checks.

const LOG2_ARITY = 2;
const ARITY = 1 << LOG2_ARITY;

export class DotnetPriorityQueue<T> {
  private elements: T[] = [];
  private priorities: number[] = [];

  get count(): number {
    return this.elements.length;
  }

  /** Enqueue: MoveUpDefaultComparer from the new last node. */
  enqueue(element: T, priority: number): void {
    let nodeIndex = this.elements.length;
    this.elements.push(element);
    this.priorities.push(priority);
    while (nodeIndex > 0) {
      const parentIndex = (nodeIndex - 1) >> LOG2_ARITY;
      if (compare(priority, this.priorities[parentIndex]) < 0) {
        this.elements[nodeIndex] = this.elements[parentIndex];
        this.priorities[nodeIndex] = this.priorities[parentIndex];
        nodeIndex = parentIndex;
      } else break;
    }
    this.elements[nodeIndex] = element;
    this.priorities[nodeIndex] = priority;
  }

  /** Dequeue: the root, then RemoveRootNode (MoveDownDefaultComparer of the last node from the root). */
  dequeue(): T {
    if (!this.elements.length) throw new Error('Queue empty.');
    const element = this.elements[0];
    const lastNodeIndex = this.elements.length - 1;
    const lastElement = this.elements[lastNodeIndex];
    const lastPriority = this.priorities[lastNodeIndex];
    this.elements.pop();
    this.priorities.pop();
    if (lastNodeIndex > 0) {
      const size = lastNodeIndex;
      let nodeIndex = 0;
      let i: number;
      while ((i = (nodeIndex << LOG2_ARITY) + 1) < size) {
        let minChildIndex = i;
        let minChildPriority = this.priorities[i];
        const childIndexUpperBound = Math.min(i + ARITY, size);
        while (++i < childIndexUpperBound) {
          if (compare(this.priorities[i], minChildPriority) < 0) {
            minChildIndex = i;
            minChildPriority = this.priorities[i];
          }
        }
        if (compare(lastPriority, minChildPriority) <= 0) break;
        this.elements[nodeIndex] = this.elements[minChildIndex];
        this.priorities[nodeIndex] = minChildPriority;
        nodeIndex = minChildIndex;
      }
      this.elements[nodeIndex] = lastElement;
      this.priorities[nodeIndex] = lastPriority;
    }
    return element;
  }
}

/** Comparer<double>.Default: NaN below every number, as Double.CompareTo. */
function compare(a: number, b: number): number {
  if (a < b) return -1;
  if (a > b) return 1;
  if (a === b) return 0;
  return Number.isNaN(a) ? (Number.isNaN(b) ? 0 : -1) : 1;
}
