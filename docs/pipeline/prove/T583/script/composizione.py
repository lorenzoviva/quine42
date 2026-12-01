import json, collections, sys, os

BS = chr(92)
g = json.load(open(sys.argv[1], encoding='utf-8'))
print(list(g.keys()))
nodes = g['nodes']; links = g.get('links') or g.get('edges')
print('nodes', len(nodes), 'links', len(links))
print('node sample', json.dumps(nodes[0])[:400])
print('link sample', json.dumps(links[0])[:400])
ext = collections.Counter(); top = collections.Counter()
for n in nodes:
    sf = (n.get('source_file') or '').replace(BS, '/')
    ext[os.path.splitext(sf)[1]] += 1
    parts = sf.split('/')
    top['/'.join(parts[:2]) if parts[0] in ('lab', 'src', 'docs', 'universe') else parts[0]] += 1
print(ext.most_common(15))
print(top.most_common(25))
print(collections.Counter(l.get('relation') for l in links).most_common(20))
print(collections.Counter(l.get('confidence') for l in links))
