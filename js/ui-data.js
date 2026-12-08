const COLS=['Date','Type','Category','Subcategory','Vendor','Payment','Currency','Amount','Note','ID'];
const pause=()=>new Promise(r=>setTimeout(r,0));
$('#fi').onchange=async e=>{const f=e.target.files[0];if(!f)return;const msg=t=>$('#iMsg').textContent=t,btn=$('#fi').closest('label');
 try{msg('⏳ กำลังอ่านไฟล์...');await pause();
 const rows=parseCSV((await f.text()).replace(/^\uFEFF/,''));const h=rows.shift().map(x=>x.trim()),ix=Object.fromEntries(COLS.map(c=>[c,h.indexOf(c)]));
 if(ix.Date<0||ix.Amount<0){msg('');await ixAlert('header ของไฟล์ไม่ถูกต้อง (ต้องมี Date และ Amount)');return}
 const bad=rows.map((r,i)=>[i+2,r]).filter(([,r])=>r.length>1&&r.length!=h.length);
 const recs0=rows.filter(r=>r.length>1),seen=new Map();recs0.forEach(r=>{const id=ix.ID>=0?r[ix.ID]:'';if(id)seen.set(id,(seen.get(id)||0)+1)});
 const dupN=[...seen.values()].reduce((s,v)=>s+(v>1?v-1:0),0);
 if(bad.length){msg('');if(!await ixConfirm(`พบ ${bad.length} แถวที่จำนวนคอลัมน์ไม่ตรง (อาจมีเครื่องหมาย " ใน Note)\nแถวแรก ๆ: ${bad.slice(0,5).map(b=>b[0]).join(', ')}\n\nimport ต่อ?`,{title:'ไฟล์มีปัญหา',danger:true}))return}
 const recs=recs0.map(r=>{const o={};COLS.forEach(c=>o[c]=ix[c]>=0?(r[ix[c]]??'').trim():'');o.Date=toISO(o.Date);return o});
 const mode=$('#iMode').value,ex=mode=='replace'?new Map():new Map(T.map(x=>[x.ID,x]));let nw=0,up=0,sk=0;
 const go_=recs.filter(r=>{const o=ex.get(r.ID);if(!o){nw++;return true}if(mode=='skip'||(mode=='unedited'&&o.edited)){sk++;return false}up++;return true});
 msg('');
 const info=`อ่านได้ ${recs.length.toLocaleString()} แถว`+(dupN?` · ID ซ้ำในไฟล์ ${dupN.toLocaleString()}`:'')+'\n';const q=info+(mode=='replace'?`⚠️ จะล้างข้อมูลเดิมทั้งหมด (${T.length.toLocaleString()} รายการ)\nแล้ว import ใหม่ ${recs.length.toLocaleString()} รายการ\n\nดำเนินการต่อ?`:`ใหม่ ${nw.toLocaleString()} · ทับ ${up.toLocaleString()} · ข้าม ${sk.toLocaleString()}\n\nดำเนินการต่อ?`);
 if(!await ixConfirm(q,{title:'ยืนยันการ import',danger:mode=='replace'||up>0})){msg('ยกเลิก');return}
 btn.style.pointerEvents='none';btn.style.opacity=.5;
 if(mode=='replace'){msg('⏳ กำลังล้างข้อมูลเดิม...');await DB.clear('trx');await DB.clear('master');await loadAll()}
 const N=2000;for(let k=0;k<go_.length;k+=N){msg(`⏳ กำลังบันทึก ${Math.min(k+N,go_.length).toLocaleString()} / ${go_.length.toLocaleString()}...`);await pause();await saveNamed(go_.slice(k,k+N))}
 msg('⏳ กำลังสร้างรายงาน...');await pause();await reload();msg(`✅ ใหม่ ${nw.toLocaleString()}, ทับ ${up.toLocaleString()}, ข้าม ${sk.toLocaleString()}`)}
 catch(err){console.error(err);msg('❌ import ไม่สำเร็จ');await ixAlert('import ไม่สำเร็จ: '+(err?.message||err))}
 finally{e.target.value='';btn.style.pointerEvents='';btn.style.opacity=''}};
function expCSV(rows){dl(`ix_export_${new Date().toISOString().slice(0,10)}.csv`,'\uFEFF'+[COLS.map(csvQ).join(',')].concat([...rows].sort((a,b)=>a.Date<b.Date?-1:1).map(r=>COLS.map(c=>csvQ(c=='Date'?fromISO(r.Date):c=='Amount'?r.Amount.toFixed(2):r[c])).join(','))).join('\n'),'text/csv')}
const expJSON=()=>dl(`ixman_backup_${new Date().toISOString().slice(0,10)}.json`,JSON.stringify({version:2,master:[...M.values()],trx:T}),'application/json');
$('#fj').onchange=async e=>{const a=JSON.parse(await e.target.files[0].text());if(!a.master){await ixAlert('ไฟล์ backup ไม่ใช่รูปแบบ iXMan v2');return}
 if(!await ixConfirm(`Restore ${a.trx.length} trx / ${a.master.length} master (แทนที่ทั้งหมด)?`))return;await DB.clear('trx');await DB.clear('master');await DB.put('master',a.master);await DB.put('trx',a.trx);reload()};
async function wipe(){if(await ixConfirm('ลบข้อมูลทั้งหมด?')){await DB.clear('trx');await DB.clear('master');reload()}}
function qa(){const zero=T.filter(t=>!t.amount).length,noCat=T.filter(t=>!t.catId).length,today=new Date().toISOString().slice(0,10),fut=T.filter(t=>t.date>today).length,orphan=T.filter(t=>Object.values(FK).some(f=>t[f]&&!M.has(t[f]))).length;
 const dk={};T.forEach(t=>{const k=t.date+t.amount+t.vendorId+t.subId;dk[k]=(dk[k]||0)+1});const dup=Object.values(dk).filter(v=>v>1).length;
 const ds=T.map(t=>t.date).sort();
 $('#qa').innerHTML=`ช่วงข้อมูล: ${ds.length?fromISO(ds[0])+' – '+fromISO(ds.at(-1)):'-'} · Master: ${M.size} รายการ<br>Amount = 0: ${zero} · ไม่มี Category: ${noCat} · ID ลิงก์ไม่เจอ: ${orphan} · วันที่ในอนาคต: <a href="#" onclick="go('trx');$('#f1').value='${today}';filt();return false" style="color:var(--ac)">${fut}</a> · อาจซ้ำ: ${dup}
 <br><span id="pst" class="mu"></span>`;DB.persistent.then(p=>$('#pst').textContent=p?'💾 เก็บใน IndexedDB ของเบราว์เซอร์เครื่องนี้':'⚠️ เบราว์เซอร์นี้เก็บถาวรไม่ได้ ข้อมูลหายเมื่อปิดหน้า')}