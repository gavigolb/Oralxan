const { createClient } = require("@supabase/supabase-js");
function db(){const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)throw new Error("Сервер баптауы толық емес");return createClient(url,key);}
function auth(event){const h=event.headers.authorization||event.headers.Authorization||"";const token=h.replace(/^Bearer\s+/i,"");if(!process.env.ADMIN_PASSWORD||token!==process.env.ADMIN_PASSWORD)throw new Error("Құпиясөз қате немесе сессия аяқталды");}
function json(statusCode,body){return {statusCode,headers:{"Content-Type":"application/json","Cache-Control":"no-store"},body:JSON.stringify(body)};}
function signedUrl(client,path){return client.storage.from("wish-photos").createSignedUrl(path,60*60*24*7);}
module.exports={db,auth,json,signedUrl};