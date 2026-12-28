import fs from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";
import { fileURLToPath } from "node:url";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
async function loadEnv(){for(const name of [".env.local",".env"]){try{const text=await fs.readFile(path.join(root,name),"utf8");for(const line of text.split(/\r?\n/)){const trimmed=line.trim();if(!trimmed||trimmed.startsWith("#"))continue;const i=trimmed.indexOf("=");if(i<1)continue;const key=trimmed.slice(0,i).trim();let value=trimmed.slice(i+1).trim();if((value.startsWith('"')&&value.endsWith('"'))||(value.startsWith("'")&&value.endsWith("'")))value=value.slice(1,-1);if(process.env[key]===undefined)process.env[key]=value;}}catch{}}}
function config(){if(process.env.DATABASE_URL){const u=new URL(process.env.DATABASE_URL);return{host:u.hostname,port:Number(u.port||3306),user:decodeURIComponent(u.username),password:decodeURIComponent(u.password),database:u.pathname.replace(/^\//,"")};}return{host:process.env.DB_HOST||"127.0.0.1",port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||"root",password:process.env.DB_PASSWORD||"",database:process.env.DB_NAME||"studio_zenit"};}
await loadEnv();
const retention=Number(process.env.RESERVATION_RETENTION_DAYS||0);
if(!Number.isInteger(retention)||retention<30||retention>3650){console.error("RESERVATION_RETENTION_DAYS tanımlayın (30–3650 gün). Saklama süresi işletmenin hukuki/operasyonel ihtiyacına göre belirlenmelidir.");process.exit(1);}
function istanbulDate(){const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Istanbul",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const v=Object.fromEntries(parts.map(x=>[x.type,x.value]));return `${v.year}-${v.month}-${v.day}`;}
function minusDays(dateText,days){const d=new Date(`${dateText}T12:00:00Z`);d.setUTCDate(d.getUTCDate()-days);return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,"0")}-${String(d.getUTCDate()).padStart(2,"0")}`;}
const apply=process.argv.includes("--apply");
const cutoff=minusDays(istanbulDate(),retention);
const db=await mysql.createConnection({...config(),charset:"utf8mb4"});
try{
  const [[row]]=await db.query("SELECT COUNT(*) AS count FROM reservations WHERE appointment_date < ? AND (customer_name<>'' OR phone<>'' OR customer_email<>'' OR note<>'' OR tracking_token_hash IS NOT NULL)",[cutoff]);
  const count=Number(row.count||0);
  console.log(`Saklama süresi: ${retention} gün. Kesim tarihi: ${cutoff}. Anonimleştirilecek eski kayıt: ${count}.`);
  if(!apply){console.log("Bu bir ön izlemedir. Uygulamak için: npm run privacy:cleanup:apply");process.exit(0);}
  const [result]=await db.query(`UPDATE reservations SET
    customer_name='Anonim', phone='', phone_normalized='', customer_email='', note='', tracking_token_hash=NULL,
    notification_email_error=NULL, customer_request_email_error=NULL, customer_status_email_error=NULL
    WHERE appointment_date < ?`,[cutoff]);
  console.log(`✓ ${result.affectedRows||0} eski randevu kişisel verileri anonimleştirildi; operasyonel randevu kaydı korundu.`);
}finally{await db.end();}
