// A headless MarkovJunior for T498 (github.com/mxgmn/MarkovJunior, MIT, (c) 2022 Maxim Gumin): it runs one model, from an empty grid or
// from a grid written in text, for one seed or a range of seeds, and prints the steps and the grid in text. It replaces the original's
// Program.cs (with GUI.cs and Graphics.cs, which want ImageSharp: its LoadBitmap is below, without it, T530); Interpreter.Run is copied
// below, with the start grid written in.
//   dotnet mj.dll <model.xml> <MX> <MY> <MZ> <seed | first-last> <steps> [<start.txt>]
// start.txt: the letters of the cells, x fastest, then y, then z upwards (whitespace ignored).
// Output for each seed: SEED <n>, STEPS <n>, FINISHED true|false, GRID <X> <Y> <Z>, one line per row (y from the back), the layers from
// the bottom with a blank line between them.
using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Xml.Linq;

// The original reads its .png resources (rule files, samples) with ImageSharp as Bgra32 pixels (Graphics.LoadBitmap); this reads them
// without it (T530: the 2D models of the repository, the search models with their levels, the overlap samples): a PNG that is not
// interlaced, its colour types 0, 2, 3, 4 and 6, every pixel as the int ImageSharp's Bgra32 is in memory, A·2²⁴ + R·2¹⁶ + G·2⁸ + B.
static class Graphics
{
    public static (int[], int, int, int) LoadBitmap(string filename)
    {
        try
        {
            byte[] b = File.ReadAllBytes(filename);
            int at = 8, W = 0, H = 0, depth = 0, type = 0;
            byte[] palette = null, alphas = null;
            using var idat = new MemoryStream();
            while (at + 8 <= b.Length)
            {
                int length = (b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3];
                string kind = System.Text.Encoding.ASCII.GetString(b, at + 4, 4);
                int data = at + 8;
                if (kind == "IHDR")
                {
                    W = (b[data] << 24) | (b[data + 1] << 16) | (b[data + 2] << 8) | b[data + 3];
                    H = (b[data + 4] << 24) | (b[data + 5] << 16) | (b[data + 6] << 8) | b[data + 7];
                    depth = b[data + 8];
                    type = b[data + 9];
                    if (b[data + 12] != 0) return (null, -1, -1, -1);
                }
                else if (kind == "PLTE") palette = b[data..(data + length)];
                else if (kind == "tRNS") alphas = b[data..(data + length)];
                else if (kind == "IDAT") idat.Write(b, data, length);
                else if (kind == "IEND") break;
                at = data + length + 4;
            }
            int channels = type switch { 0 => 1, 2 => 3, 3 => 1, 4 => 2, 6 => 4, _ => 0 };
            if (channels == 0) return (null, -1, -1, -1);
            int bits = channels * depth, bpp = Math.Max(1, bits / 8), stride = (W * bits + 7) / 8;
            idat.Position = 0;
            using var z = new ZLibStream(idat, CompressionMode.Decompress);
            using var raw = new MemoryStream();
            z.CopyTo(raw);
            byte[] r = raw.ToArray();
            byte[] rows = new byte[H * stride];
            for (int y = 0; y < H; y++)
            {
                int filter = r[y * (stride + 1)];
                for (int x = 0; x < stride; x++)
                {
                    int v = r[y * (stride + 1) + 1 + x];
                    int left = x >= bpp ? rows[y * stride + x - bpp] : 0, up = y > 0 ? rows[(y - 1) * stride + x] : 0;
                    int corner = x >= bpp && y > 0 ? rows[(y - 1) * stride + x - bpp] : 0;
                    int p = left + up - corner, pa = Math.Abs(p - left), pb = Math.Abs(p - up), pc = Math.Abs(p - corner);
                    int predictor = filter switch { 1 => left, 2 => up, 3 => (left + up) / 2, 4 => pa <= pb && pa <= pc ? left : pb <= pc ? up : corner, _ => 0 };
                    rows[y * stride + x] = (byte)(v + predictor);
                }
            }
            int sample(int y, int x, int c)
            {
                if (depth == 8) return rows[y * stride + x * channels + c];
                if (depth == 16) return rows[y * stride + 2 * (x * channels + c)];
                int bit = (x * channels + c) * depth;
                return (rows[y * stride + bit / 8] >> (8 - depth - bit % 8)) & ((1 << depth) - 1);
            }
            int[] result = new int[W * H];
            for (int y = 0; y < H; y++)
                for (int x = 0; x < W; x++)
                {
                    int R, G, B, A = 255;
                    if (type == 3)
                    {
                        int k = sample(y, x, 0);
                        R = palette[3 * k]; G = palette[3 * k + 1]; B = palette[3 * k + 2];
                        if (alphas != null && k < alphas.Length) A = alphas[k];
                    }
                    else if (type == 0 || type == 4)
                    {
                        int s = sample(y, x, 0), v = depth < 8 ? s * 255 / ((1 << depth) - 1) : s;
                        R = G = B = v;
                        if (type == 4) A = sample(y, x, 1);
                        else if (alphas != null && alphas.Length >= 2 && depth <= 8 && s == alphas[1]) A = 0;
                    }
                    else
                    {
                        R = sample(y, x, 0); G = sample(y, x, 1); B = sample(y, x, 2);
                        if (type == 6) A = sample(y, x, 3);
                        else if (alphas != null && alphas.Length >= 6 && depth == 8 && R == alphas[1] && G == alphas[3] && B == alphas[5]) A = 0;
                    }
                    result[x + y * W] = (A << 24) | (R << 16) | (G << 8) | B;
                }
            return (result, W, H, 1);
        }
        catch (Exception) { return (null, -1, -1, -1); }
    }
}

static class Program
{
    static void Main(string[] args)
    {
        XDocument modeldoc = XDocument.Load(args[0], LoadOptions.SetLineInfo);
        int MX = int.Parse(args[1]), MY = int.Parse(args[2]), MZ = int.Parse(args[3]);
        string[] range = args[4].Split('-');
        int first = int.Parse(range[0]), last = range.Length > 1 ? int.Parse(range[1]) : first;
        int steps = int.Parse(args[5]);
        string start = args.Length > 6 ? new string(File.ReadAllText(args[6]).Where(c => !char.IsWhiteSpace(c)).ToArray()) : null;
        Interpreter ip = Interpreter.Load(modeldoc.Root, MX, MY, MZ);
        if (ip == null) { Console.WriteLine("ERROR"); return; }
        Grid startgrid = ip.grid;
        for (int seed = first; seed <= last; seed++)
        {
            ip.random = new Random(seed);
            ip.grid = startgrid;
            Grid grid = ip.grid;
            grid.Clear();
            if (start != null) for (int i = 0; i < grid.state.Length; i++) grid.state[i] = grid.values[start[i]];
            else if (modeldoc.Root.Get("origin", false)) grid.state[grid.MX / 2 + (grid.MY / 2) * grid.MX + (grid.MZ / 2) * grid.MX * grid.MY] = 1;
            ip.changes.Clear();
            ip.first.Clear();
            ip.first.Add(0);
            ip.root.Reset();
            ip.current = ip.root;
            ip.counter = 0;
            while (ip.current != null && (steps <= 0 || ip.counter < steps))
            {
                ip.current.Go();
                ip.counter++;
                ip.first.Add(ip.changes.Count);
            }
            Grid g = ip.grid;
            Console.WriteLine($"SEED {seed}");
            Console.WriteLine($"STEPS {ip.counter}");
            Console.WriteLine($"FINISHED {(ip.current == null ? "true" : "false")}");
            Console.WriteLine($"GRID {g.MX} {g.MY} {g.MZ}");
            for (int z = 0; z < g.MZ; z++)
            {
                for (int y = 0; y < g.MY; y++)
                    Console.WriteLine(new string(Enumerable.Range(0, g.MX).Select(x => g.characters[g.state[x + y * g.MX + z * g.MX * g.MY]]).ToArray()));
                if (z < g.MZ - 1) Console.WriteLine();
            }
        }
    }
}
