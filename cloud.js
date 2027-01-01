export const SUPABASE_URL='https://hyopuvdfqzgwvhylmrav.supabase.co';
export const PUBLISHABLE_KEY='sb_publishable_g5WDt0vI8KAOhq4zkISW-g_T4R_4jKr';
export const SLUG='aurelia-18';
export const ADMIN_UID='e7e9c472-c166-40d2-8441-0ac54e3f1420';
export async function api(path,{method='GET',data,token,prefer}={}){
 const headers={apikey:PUBLISHABLE_KEY};
 if(token)headers.Authorization='Bearer '+token;
 if(data!==undefined)headers['Content-Type']='application/json';
 if(prefer)headers.Prefer=prefer;
 const r=await globalThis.fetch(SUPABASE_URL+path,{method,headers,body:data===undefined?undefined:JSON.stringify(data),cache:'no-store'});
 const raw=await r.text();let body;try{body=raw?JSON.parse(raw):null;}catch{body=null;}
 if(!r.ok)throw new Error(body?.message||body?.msg||body?.error_description||'Request failed ('+r.status+').');
 return body;
}
export function rpc(fn,data,token){return api('/rest/v1/rpc/'+fn,{method:'POST',data,token});}
export async function guestFetch(path,options={}){
 try{
  const u=new URL(path,location.origin);const p=u.pathname;const token=u.searchParams.get('g')||'';const data=options.body?JSON.parse(options.body):{};
  const base={p_slug:SLUG,p_token:token};let result;
  if(p.endsWith('/rsvp'))result=await rpc('royal_rsvp',{...base,p_answer:data.answer,p_guests:Number(data.guests||0),p_message:data.message||''});
  else if(p.endsWith('/wishes')&&options.method==='POST')result=await rpc('royal_wish',{...base,p_message:data.message||'',p_consent:data.consent===true});
  else if(p.endsWith('/wishes'))result=await rpc('royal_wishes',{p_slug:SLUG});
  else result=await rpc('royal_invitation',base);
  return new Response(JSON.stringify(result),{status:200,headers:{'Content-Type':'application/json'}});
 }catch(e){return new Response(JSON.stringify({error:e.message}),{status:400,headers:{'Content-Type':'application/json'}});}
}
