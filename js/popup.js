// Styled in-app popup (replaces native alert/confirm/prompt). Enter=OK, Esc=Cancel; drag-release outside does not close.
(function(){
function open({title='iXMan',msg='',input=null,ok='ตกลง',cancel='ยกเลิก',danger=false}){return new Promise(res=>{
 const bg=document.createElement('div');bg.className='pp-bg';
 bg.innerHTML=`<div class="pp"><h3>${title}</h3><div class="pp-msg"></div>${input!==null?'<input class="pp-in">':''}<div class="pp-ft">${cancel?`<button class="btn g pp-c">${cancel}</button>`:''}<button class="btn pp-o ${danger?'r':''}">${ok}</button></div></div>`;
 bg.querySelector('.pp-msg').textContent=msg;document.body.appendChild(bg);
 const inp=bg.querySelector('.pp-in');if(inp){inp.value=input;setTimeout(()=>{inp.focus();inp.select()},30)}else setTimeout(()=>bg.querySelector('.pp-o').focus(),30);
 const done=v=>{document.removeEventListener('keydown',kd,true);bg.classList.add('out');setTimeout(()=>bg.remove(),150);res(v)};
 const kd=e=>{if(e.key=='Escape'){e.preventDefault();done(inp?null:false)}else if(e.key=='Enter'){e.preventDefault();done(inp?inp.value:true)}};
 document.addEventListener('keydown',kd,true);
 bg.querySelector('.pp-o').onclick=()=>done(inp?inp.value:true);const c=bg.querySelector('.pp-c');if(c)c.onclick=()=>done(inp?null:false);
 let downOut=false;bg.onmousedown=e=>downOut=e.target==bg;bg.onclick=e=>{if(e.target==bg&&downOut&&cancel&&!inp)done(false)}})}
const DANGER=/ลบ|ล้าง|Restore|Merge|แทนที่/;
window.ixConfirm=(msg,o={})=>open({title:o.title||'ยืนยัน',msg,danger:o.danger??DANGER.test(msg),ok:o.ok||'ตกลง'});
window.ixPrompt=(msg,val='',o={})=>open({title:o.title||'แก้ไข',msg,input:val,ok:'บันทึก'});
window.ixAlert=(msg,o={})=>open({title:o.title||'แจ้งเตือน',msg,cancel:null}).then(()=>{});
window.alert=m=>ixAlert(String(m));
})();