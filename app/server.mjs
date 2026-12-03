import http from 'node:http';
import os from 'node:os';
import mysql from 'mysql2/promise';
const role = process.env.ROLE || 'pedidos';
const node = os.hostname();
const pool = mysql.createPool({host:process.env.DB_HOST || 'db', user:'dragon_app', password:process.env.DB_PASSWORD, database:'dragon', connectionLimit:5, connectTimeout:2000});
let total=0, errors=0, sum=0;
const bounds=[.01,.05,.1,.25,.5,1,2,5]; const buckets=bounds.map(()=>0);
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data));};
async function body(req){let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>4096)throw new Error('body_too_large');}return JSON.parse(raw||'{}');}
const server=http.createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/metrics'){
  const cpu=process.cpuUsage();
  const lines=['# TYPE dragon_requests_total counter',`dragon_requests_total ${total}`,'# TYPE dragon_errors_total counter',`dragon_errors_total ${errors}`,'# TYPE dragon_request_duration_seconds histogram',...bounds.map((b,i)=>`dragon_request_duration_seconds_bucket{le="${b}"} ${buckets[i]}`),`dragon_request_duration_seconds_bucket{le="+Inf"} ${total}`,`dragon_request_duration_seconds_sum ${sum}`,`dragon_request_duration_seconds_count ${total}`,'# TYPE process_resident_memory_bytes gauge',`process_resident_memory_bytes ${process.memoryUsage().rss}`,'# TYPE process_cpu_seconds_total counter',`process_cpu_seconds_total ${(cpu.user+cpu.system)/1e6}`];
  res.writeHead(200,{'Content-Type':'text/plain; version=0.0.4'});return res.end(lines.join('\n')+'\n');
 }
 const start=performance.now();
 if(path!=='/health')res.on('finish',()=>{const d=(performance.now()-start)/1000;total++;if(res.statusCode>=400)errors++;sum+=d;bounds.forEach((b,i)=>{if(d<=b)buckets[i]++;});console.log(JSON.stringify({ts:new Date().toISOString(),node,role,method:req.method,path,status:res.statusCode,ms:Math.round(d*1000)}));});
 try{
  if(path==='/health'){await pool.query('SELECT 1');return json(res,200,{ok:true,node,role});}
  if(role==='pedidos' && path==='/api/pedidos/instancia' && req.method==='GET')return json(res,200,{ok:true,node,role});
  if(role==='pedidos' && path==='/api/pedidos' && req.method==='POST'){
   const {request_id,producto,cantidad}=await body(req);
   if(typeof request_id!=='string'||!request_id.trim()||request_id.length>100||typeof producto!=='string'||!producto.trim()||producto.length>120||!Number.isInteger(cantidad)||cantidad<1||cantidad>100)return json(res,400,{ok:false,error:'datos_invalidos'});
   await pool.execute('INSERT INTO pedidos(request_id,producto,cantidad) VALUES(?,?,?) ON DUPLICATE KEY UPDATE id=id',[request_id,producto,cantidad]);
   const [rows]=await pool.execute('SELECT * FROM pedidos WHERE request_id=?',[request_id]);
   const order=rows[0];if(order.producto!==producto||order.cantidad!==cantidad)return json(res,409,{ok:false,error:'request_id_reutilizado_con_datos_distintos'});
   return json(res,200,{ok:true,node,pedido:order});
  }
  if(role==='pedidos' && path==='/api/pedidos' && req.method==='GET'){
   const [rows]=await pool.query('SELECT * FROM pedidos ORDER BY id DESC LIMIT 100');return json(res,200,{ok:true,node,pedidos:rows});
  }
  if(role==='cocina' && path==='/api/cocina' && req.method==='GET'){
   const [rows]=await pool.query("SELECT * FROM pedidos WHERE estado <> 'listo' ORDER BY id LIMIT 100");return json(res,200,{ok:true,node,pedidos:rows});
  }
  if(role==='cocina' && /^\/api\/cocina\/[0-9]+$/.test(path) && req.method==='PATCH'){
   const {estado}=await body(req);if(!['pendiente','en_preparacion','listo'].includes(estado))return json(res,400,{ok:false,error:'estado_invalido'});
   const [r]=await pool.execute('UPDATE pedidos SET estado=? WHERE id=?',[estado,path.split('/').at(-1)]);return json(res,r.affectedRows?200:404,{ok:!!r.affectedRows,node});
  }
  return json(res,404,{ok:false,error:'ruta_no_encontrada'});
 }catch(e){console.error(e.message);return json(res, e instanceof SyntaxError || e.message==='body_too_large'?400:503,{ok:false,node,error:'solicitud_no_procesada'});}
});
server.listen(3000,'0.0.0.0');
process.on('SIGTERM',()=>{server.close(()=>pool.end().then(()=>process.exit(0)));setTimeout(()=>process.exit(1),8000).unref();});
