// Intercambia el código de Google por un permiso de larga duración (refresh token) y lo renueva.
// No guarda nada: el refresh token se queda en el dispositivo del usuario.
// Variables de entorno en Netlify: GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET
const J=(s,o)=>({statusCode:s,headers:{"Content-Type":"application/json","Cache-Control":"no-store"},body:JSON.stringify(o)});
const post=async(url,params)=>{const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams(params)});let d={};try{d=await r.json()}catch(_){}return{ok:r.ok,d}};
exports.handler=async(ev)=>{
 const id=process.env.GOOGLE_CLIENT_ID,sec=process.env.GOOGLE_CLIENT_SECRET;
 if(ev.httpMethod==="GET")return J(200,{configured:!!(id&&sec)});
 if(ev.httpMethod!=="POST")return J(405,{error:"method"});
 if(!id||!sec)return J(501,{error:"not_configured"});
 let b={};try{b=JSON.parse(ev.body||"{}")}catch(_){return J(400,{error:"bad_json"})}
 try{
  if(b.action==="code"){
   if(!b.code||!b.redirect_uri)return J(400,{error:"missing"});
   const r=await post("https://oauth2.googleapis.com/token",{code:b.code,client_id:id,client_secret:sec,redirect_uri:b.redirect_uri,grant_type:"authorization_code"});
   if(!r.ok)return J(400,{error:r.d.error||"google_error"});
   return J(200,{access_token:r.d.access_token,expires_in:r.d.expires_in,refresh_token:r.d.refresh_token||""});
  }
  if(b.action==="refresh"){
   if(!b.refresh_token)return J(400,{error:"missing"});
   const r=await post("https://oauth2.googleapis.com/token",{refresh_token:b.refresh_token,client_id:id,client_secret:sec,grant_type:"refresh_token"});
   if(!r.ok)return J(400,{error:r.d.error||"google_error"});
   return J(200,{access_token:r.d.access_token,expires_in:r.d.expires_in});
  }
  if(b.action==="revoke"){
   if(b.token)await post("https://oauth2.googleapis.com/revoke",{token:b.token});
   return J(200,{ok:true});
  }
  return J(400,{error:"action"});
 }catch(e){return J(502,{error:"upstream"})}
};
