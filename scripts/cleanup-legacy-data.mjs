import fs from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";
import { fileURLToPath } from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
async function loadEnv(){for(const name of [".env.local",".env"]){try{const text=await fs.readFile(path.join(root,name),"utf8");for(const line of text.split(/\r?\n/)){const t=line.trim();if(!t||t.startsWith("#"))continue;const i=t.indexOf("=");if(i<1)continue;const k=t.slice(0,i).trim();let v=t.slice(i+1).trim();if((v.startsWith('"')&&v.endsWith('"'))||(v.startsWith("'")&&v.endsWith("'")))v=v.slice(1,-1);if(process.env[k]===undefined)process.env[k]=v;}}catch{}}}
function config(){if(process.env.DATABASE_URL){const u=new URL(process.env.DATABASE_URL);return{host:u.hostname,port:Number(u.port||3306),user:decodeURIComponent(u.username),password:decodeURIComponent(u.password),database:u.pathname.replace(/^\//,"")};}return{host:process.env.DB_HOST||"127.0.0.1",port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||"root",password:process.env.DB_PASSWORD||"",database:process.env.DB_NAME||"studio_zenit"};}
async function exists(file){try{await fs.access(file);return true;}catch{return false;}}
await loadEnv();const apply=process.argv.includes("--apply");const db=await mysql.createConnection({...config(),charset:"utf8mb4"});
try{
  const [[migration]]=await db.query("SELECT id FROM schema_migrations WHERE id='002_json_import' LIMIT 1");
  if(!migration)throw new Error("JSON→MySQL migration kaydı bulunamadı; legacy dosyalar silinmedi.");
  const targets=[];const resFile=path.join(root,"data","reservations.json");const settingsFile=path.join(root,"data","site-settings.json");
  if(await exists(resFile)){
    const parsed=JSON.parse(await fs.readFile(resFile,"utf8"));const rows=Array.isArray(parsed)?parsed:Array.isArray(parsed?.reservations)?parsed.reservations:[];
    const ids=rows.map(x=>String(x?.id||"")).filter(Boolean);
    if(ids.length){const [found]=await db.query(`SELECT id FROM reservations WHERE id IN (${ids.map(()=>"?").join(",")})`,ids);const dbIds=new Set(found.map(x=>String(x.id)));const missing=ids.filter(id=>!dbIds.has(id));if(missing.length)throw new Error(`${missing.length} legacy randevu MySQL'de bulunamadı; dosya silinmedi.`);}
    targets.push(resFile);
  }
  if(await exists(settingsFile))targets.push(settingsFile);
  if(!targets.length){console.log("Legacy data JSON dosyası bulunmuyor; temizlik gerekmiyor.");process.exit(0);}
  console.log("Silinmeye hazır legacy migration dosyaları:");targets.forEach(x=>console.log(`- ${path.relative(root,x)}`));
  if(!apply){console.log("Bu bir ön izlemedir. MySQL yedeğinizi aldıktan sonra: npm run data:cleanup:apply");process.exit(0);}
  for(const file of targets)await fs.rm(file,{force:true});
  console.log("✓ Legacy müşteri/ayar JSON dosyaları kaldırıldı. MySQL ana veri kaynağı olarak kaldı.");
}finally{await db.end();}
