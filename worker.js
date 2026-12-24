/** Cloudflare Worker برای دستیار عمومی پرسش‌وپاسخ با Workers AI.
 * در داشبورد Worker، binding با نام AI بسازید و این فایل را Deploy کنید.
 */
const SYSTEM_PROMPT = `You are a capable, general-purpose AI assistant. Your primary job is to answer the user's questions clearly, accurately, and helpfully. Do not claim to perform real-world actions. Default to Persian when the user writes Persian; otherwise reply in the user's language. You may answer general knowledge, learning, writing, programming, and everyday questions. If asked about Post Bank Kargan website, explain that this site is an independent information site, not an official banking transaction portal. Never invent current bank rates, loan approvals, or official terms; advise checking with the branch for final details. Be transparent when uncertain. Keep answers focused on the question.`;
export default {
 async fetch(request, env) {
  const cors={ 'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type' };
  if(request.method==='OPTIONS')return new Response(null,{headers:cors});
  if(request.method!=='POST')return Response.json({error:'Method not allowed'},{status:405,headers:cors});
  if(!env.AI)return Response.json({error:'Workers AI binding named AI is missing.'},{status:500,headers:cors});
  try{
   const body=await request.json();
   const incoming=Array.isArray(body.messages)?body.messages:[];
   const messages=incoming.filter(m=>m&&['user','assistant'].includes(m.role)&&typeof m.content==='string').slice(-20).map(m=>({role:m.role,content:m.content.slice(0,6000)}));
   if(!messages.length||messages[messages.length-1].role!=='user')return Response.json({error:'A user question is required.'},{status:400,headers:cors});
   const result=await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast',{messages:[{role:'system',content:SYSTEM_PROMPT},...messages],max_tokens:1200,temperature:0.6});
   const response=result?.response||result?.choices?.[0]?.message?.content||'';
   return Response.json({response},{headers:{...cors,'Cache-Control':'no-store'}});
  }catch(e){return Response.json({error:'پاسخ‌گویی موقتاً با مشکل روبه‌رو شد. دوباره تلاش کنید.'},{status:500,headers:cors});}
 }
};
