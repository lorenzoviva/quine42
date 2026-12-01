# Quanto un grafo vecchio differisce da uno nuovo: nodi e archi (sorgente, destinazione, relazione) aggiunti e tolti,
# e i file sorgente toccati. Uso: python invecchia.py <vecchio/graph.json> <nuovo/graph.json>
import json, sys

def load(p):
    g = json.load(open(p, encoding='utf-8'))
    nodes = {n['id']: n for n in g['nodes']}
    edges = set((l['source'], l['target'], l.get('relation')) for l in g['links'])
    return nodes, edges

old_n, old_e = load(sys.argv[1])
new_n, new_e = load(sys.argv[2])
add_n = set(new_n) - set(old_n)
del_n = set(old_n) - set(new_n)
add_e = new_e - old_e
del_e = old_e - new_e
files_touched = set()
for i in add_n:
    files_touched.add(new_n[i].get('source_file'))
for i in del_n:
    files_touched.add(old_n[i].get('source_file'))
print(f"nodi: {len(old_n)} -> {len(new_n)}; aggiunti {len(add_n)} ({100*len(add_n)/len(new_n):.1f} %), tolti {len(del_n)} ({100*len(del_n)/len(old_n):.1f} %)")
print(f"archi: {len(old_e)} -> {len(new_e)}; aggiunti {len(add_e)} ({100*len(add_e)/len(new_e):.1f} %), tolti {len(del_e)} ({100*len(del_e)/len(old_e):.1f} %)")
print(f"file con nodi cambiati: {len(files_touched)}")
kernel = [f for f in files_touched if f and f.startswith('src/kernel/')]
print(f"di cui nel kernel: {len(kernel)}")
