import argparse, csv, datetime, json, math, time, urllib.request
p=argparse.ArgumentParser();p.add_argument('--url',default='http://127.0.0.1:8088/api/pedidos');p.add_argument('--samples',type=int,default=120);p.add_argument('--interval',type=float,default=1);p.add_argument('--output',default='prueba.csv');a=p.parse_args()
if a.samples<1 or a.interval<0: p.error('samples >= 1; interval >= 0')
rows=[]
with open(a.output,'x',newline='',encoding='utf-8') as f:
 w=csv.writer(f);w.writerow(['utc','success','latency_ms','node','detail'])
 for _ in range(a.samples):
  utc=datetime.datetime.now(datetime.timezone.utc).isoformat();t=time.perf_counter();ok=0;node='';detail=''
  try:
   with urllib.request.urlopen(a.url,timeout=6) as r:
    d=json.load(r);node=d.get('node','');ok=int(r.status==200 and d.get('ok') is True and isinstance(d.get('pedidos'),list) and bool(node));detail='' if ok else 'Respuesta no funcional'
  except Exception as e:detail=str(e)
  ms=round((time.perf_counter()-t)*1000,2);row=[utc,ok,ms,node,detail];rows.append(row);w.writerow(row);f.flush();print(*row,sep=' | ',flush=True);time.sleep(max(0,a.interval-(time.perf_counter()-t)))
values=sorted(r[2] for r in rows);n=len(rows);good=sum(r[1] for r in rows)
print(f'SLI observado: {good}/{n} = {100*good/n:.2f}% | p95: {values[math.ceil(.95*n)-1]:.2f} ms')
