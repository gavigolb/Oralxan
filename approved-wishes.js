const {db,json}=require("./_shared");
// Соңғы 100 бекітілген тілекті қайтарады (ескіден жаңаға қарай) және фото сілтемелерін бір сұраумен жасайды.
exports.handler=async event=>{
  if(event.httpMethod!=="GET")return json(405,{error:"GET қажет"});
  try{
    const c=db();
    const q=await c.from("wishes").select("id,name,wish,image_path,created_at").eq("approved",true).order("created_at",{ascending:false}).limit(100);
    if(q.error)throw q.error;
    const rows=q.data.reverse();
    const s=await c.storage.from("wish-photos").createSignedUrls(rows.map(w=>w.image_path),60*60*24*7);
    const urls={};(s.data||[]).forEach(x=>{if(x&&x.signedUrl)urls[x.path]=x.signedUrl});
    return json(200,{wishes:rows.map(w=>({...w,image_url:urls[w.image_path]||""}))});
  }catch(e){return json(500,{error:e.message});}
};
