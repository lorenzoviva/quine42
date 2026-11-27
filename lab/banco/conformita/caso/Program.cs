// What System.Random of .NET draws from a seed (T500): the numbers the TypeScript copy (lab/banco/conformita/riferimento.ts, DotnetRandom)
// must draw. For every seed of the list it prints, interleaved as MarkovJunior asks them, Next(), Next(n) for some n and NextDouble()
// written as the 64 bits of the double, so no rounding of the text hides a difference.
//   dotnet caso.dll <seed,seed,...> <draws>
// And what PriorityQueue<int, double> of .NET dequeues (T530: the frontier of MarkovJunior's Search), with many equal priorities: for every
// seed, `ops` operations drawn from System.Random (an enqueue of the operation's number with a priority of few values, or now and then a
// NextDouble, two times in three; else a dequeue), then the rest dequeued; it prints the numbers in the order they come out.
//   dotnet caso.dll coda <seed,seed,...> <ops>
using System;
using System.Collections.Generic;
using System.Linq;

static class Program
{
    static void Main(string[] args)
    {
        if (args[0] == "coda")
        {
            Queue(args[1].Split(',').Select(int.Parse).ToArray(), int.Parse(args[2]));
            return;
        }
        int[] seeds = args[0].Split(',').Select(int.Parse).ToArray();
        int draws = int.Parse(args[1]);
        int[] maxima = { 1, 2, 3, 7, 10, 100, 1000, 65536, 1 << 30, int.MaxValue };
        foreach (int seed in seeds)
        {
            Random r = new Random(seed);
            Console.Write($"SEED {seed}");
            for (int k = 0; k < draws; k++)
            {
                switch (k % 3)
                {
                    case 0: Console.Write($" N{r.Next()}"); break;
                    case 1: Console.Write($" M{r.Next(maxima[k % maxima.Length])}"); break;
                    default: Console.Write($" D{BitConverter.DoubleToInt64Bits(r.NextDouble())}"); break;
                }
            }
            Console.WriteLine();
        }
    }

    static void Queue(int[] seeds, int ops)
    {
        foreach (int seed in seeds)
        {
            Random r = new Random(seed);
            PriorityQueue<int, double> queue = new();
            Console.Write($"CODA {seed}");
            for (int k = 0; k < ops; k++)
            {
                if (queue.Count == 0 || r.Next(3) != 0)
                {
                    double priority = k % 7 == 0 ? r.NextDouble() : r.Next(4);
                    queue.Enqueue(k, priority);
                }
                else Console.Write($" {queue.Dequeue()}");
            }
            while (queue.Count > 0) Console.Write($" {queue.Dequeue()}");
            Console.WriteLine();
        }
    }
}
