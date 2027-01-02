import {mountPhotoEditor} from './photo-admin.js?v=photo-97da18daed21';
// Cheyenne online invitation editor v1. Edits only selected invitation JSON fields.
const specs=[
 ['name','Celebrant / Host name','text',80,true],['occasion','Occasion','text',80,true],
 ['title','Invitation headline','text',120,true],['inviteLine','Intro line','text',140],
 ['tagline','Short message','textarea',240],['date','Event date','date',0,true],
 ['time','Event time','time',0,true],['durationMinutes','Duration (minutes)','number',0,true],
 ['timezone','Time zone (UTC offset)','text',6,true],['venue','Venue','text',180],
 ['address','Venue address','textarea',250],['dress','Dress code','text',100],
 ['dressNote','Dress code note','text',150],['introTitle','Story / introduction title','text',120],
 ['intro','Story / introduction','textarea',1800]
];
const clone=x=>JSON.parse(JSON.stringify(x));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const make=(tag,txt,attrs={})=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
const keys=[...specs.map(s=>s[0]),'program','dressColors','photoSection'];

// Dress code palette v2: mirror the four colors rendered by the live invitation.
const hexColor=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
export function visibleDressColors(d){
 const colors=Array.isArray(d.dressColors)&&d.dressColors.length===4?d.dressColors:[d.accent,d.gold,d.background,'#a38bbe'];
 return colors.map(v=>hexColor(v)?v.toLowerCase():'#e7ded7');
}
export function changeDressColor(base,draft,index,color){
 if(!Number.isInteger(index)||index<0||index>3||!hexColor(color))throw Error('Select a valid dress code color.');
 const colors=visibleDressColors(draft);
 colors[index]=color.toLowerCase();
 if(same(colors,visibleDressColors(base))){
  if(Object.hasOwn(base,'dressColors'))draft.dressColors=clone(base.dressColors);else delete draft.dressColors;
 }else draft.dressColors=colors;
 return colors;
}

export function changedFields(base,draft){return Object.fromEntries(keys.filter(k=>!same(base[k],draft[k])).map(k=>[k,clone(draft[k])]));}
export function mergeDetails(base,draft,fresh){
 const edits=changedFields(base,draft);
 for(const k of Object.keys(edits))if(!same(base[k],fresh[k])&&!same(edits[k],fresh[k]))throw Error('Another admin changed '+k+'. Reload details and try again.');
 return {...fresh,...edits};
}
export function validateDetails(d){
 if(!String(d.name||'').trim()||!String(d.title||'').trim()||!String(d.occasion||'').trim())throw Error('Enter the name, occasion and headline.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||!/^\d{2}:\d{2}$/.test(d.time)||!/^([+-])(?:0\d|1[0-4]):[0-5]\d$/.test(d.timezone)||!Number.isFinite(new Date(d.date+'T'+d.time+':00'+d.timezone).getTime()))throw Error('Enter a valid event date, time and UTC offset (e.g. +08:00).');
 if(!Number.isInteger(d.durationMinutes)||d.durationMinutes<30||d.durationMinutes>720)throw Error('Duration must be 30–720 minutes.');
 if((d.program||[]).some(p=>!String(p.title||'').trim()))throw Error('Please enter a title for every program item or remove the blank item.');
}
export function mountEventEditor({api,getSession,run,status,refresh}){
 const root=document.getElementById('eventAdmin'),nav=make('nav',undefined,{class:'edit-tabs','aria-label':'Admin sections'});
 const guests=make('div'),editor=make('section',undefined,{class:'panel online-event-editor',hidden:''});
 for(const child of Array.from(root.children))guests.append(child);
 const tabGuests=make('button','Guests & RSVPs',{type:'button','aria-pressed':'true'}),tabDetails=make('button','Edit invitation',{type:'button',class:'secondary','aria-pressed':'false'});
 nav.append(tabGuests,tabDetails);root.append(nav,guests,editor);
 function switchTab(edit){guests.hidden=edit;editor.hidden=!edit;tabGuests.classList.toggle('secondary',edit);tabDetails.classList.toggle('secondary',!edit);tabGuests.setAttribute('aria-pressed',String(!edit));tabDetails.setAttribute('aria-pressed',String(edit));}
 tabGuests.onclick=()=>switchTab(false);tabDetails.onclick=()=>switchTab(true);
 const header=make('div',undefined,{class:'toolbar'}),heading=make('h2','Invitation details'),view=make('a','Open live invitation ↗',{href:'index.html',target:'_blank',rel:'noopener'});header.append(heading,view);
 const notice=make('p','Edit the existing online invitation. Saving updates the same published invitation and all existing guest links. Only fields you edit are updated. Design, music, guest list and RSVPs are not changed.',{class:'subtle'});
 const form=make('form',undefined,{class:'event-detail-form'}),grid=make('div',undefined,{class:'event-fields'}),inputs=new Map();
 for(const [key,label,type,max,required] of specs){const wrap=make('label',label,{for:'event-'+key});const input=make(type==='textarea'?'textarea':'input',undefined,{id:'event-'+key});if(type!=='textarea')input.type=type;else{input.rows=key==='intro'?5:2;wrap.className='wide';}if(max)input.maxLength=max;if(required)input.required=true;if(key==='durationMinutes'){input.min=30;input.max=720;input.step=1;}input.addEventListener('input',()=>{if(!draft)return;draft[key]=type==='number'?Number(input.value):input.value;dirtyStatus();});inputs.set(key,input);wrap.append(input);grid.append(wrap);}

 const palette=make('fieldset',undefined,{class:'event-dress-palette wide'});
 palette.append(make('legend','Dress code palette'));
 const paletteHint=make('p','Select the four suggested attire colors shown on the live invitation.',{class:'subtle'});
 const paletteGrid=make('div',undefined,{class:'event-palette-grid'});
 const paletteInputs=[],paletteValues=[];
 for(let i=0;i<4;i++){
  const label=make('label','Color '+(i+1),{class:'event-palette-option',for:'event-dress-color-'+i});
  const picker=make('input',undefined,{type:'color',id:'event-dress-color-'+i,value:'#e7ded7'});
  picker.disabled=true;
  const value=make('span','#e7ded7',{class:'event-palette-value'});
  picker.addEventListener('input',()=>{
   if(!base||!draft)return;
   changeDressColor(base,draft,i,picker.value);
   renderPalette();dirtyStatus();
  });
  label.append(picker,value);paletteGrid.append(label);
  paletteInputs.push(picker);paletteValues.push(value);
 }
 palette.append(paletteHint,paletteGrid);
 // Keep the palette near the dress-code fields, before the introduction.
 const introLabel=inputs.get('introTitle').parentElement;
 grid.insertBefore(palette,introLabel);
 function renderPalette(){
  const colors=draft?visibleDressColors(draft):Array(4).fill('#e7ded7');
  paletteInputs.forEach((picker,i)=>{
   picker.disabled=!draft;picker.value=colors[i];paletteValues[i].textContent=colors[i].toUpperCase();
  });
 }

 const programTitle=make('h2','Program'),programList=make('div',undefined,{class:'event-program'}),add=make('button','+ Add program item',{type:'button',class:'secondary'});
 const footer=make('div',undefined,{class:'event-save'}),message=make('p','',{role:'status','aria-live':'polite'}),reload=make('button','Reload saved details',{type:'button',class:'secondary'}),save=make('button','Save invitation changes',{type:'submit'});footer.append(message,reload,save);form.append(grid,programTitle,programList,add,footer);editor.append(header,notice,form);
 let base=null,draft=null,inviteId=null;
 const photoEditor=mountPhotoEditor({getBase:()=>base,getDraft:()=>draft,onChange:()=>dirtyStatus()});
 grid.append(photoEditor.root);
 const dirty=()=>!!base&&Object.keys(changedFields(base,draft)).length>0;
 function dirtyStatus(){save.disabled=!dirty()||photoEditor.isBusy();message.textContent=dirty()?'Unsaved changes':'No unsaved changes';}
 function renderProgram(){programList.replaceChildren();for(const [i,p] of (draft.program||[]).entries()){const row=make('div',undefined,{class:'event-program-row'});for(const [key,label,max] of [['time','Time',40],['title','Title',120],['detail','Description',240]]){const wrap=make('label',label),input=make(key==='detail'?'textarea':'input');input.value=p[key]||'';input.maxLength=max;if(key==='title')input.required=true;input.addEventListener('input',()=>{p[key]=input.value;dirtyStatus();});wrap.append(input);row.append(wrap);}
 const actions=make('div',undefined,{class:'event-program-actions'});for(const [label,delta] of [['Move up',-1],['Move down',1],['Remove',0]]){const b=make('button',label,{type:'button',class:'secondary'});b.disabled=delta===-1&&i===0||delta===1&&i===draft.program.length-1;b.onclick=()=>{if(delta===0)draft.program.splice(i,1);else [draft.program[i],draft.program[i+delta]]=[draft.program[i+delta],draft.program[i]];renderProgram();dirtyStatus();};actions.append(b);}row.append(actions);programList.append(row);}
 if(!programList.childElementCount)programList.append(make('p','No program items yet.',{class:'subtle'}));}
 function load(i){inviteId=i.id;base=clone(i.data);draft=clone(i.data);for(const [key,input] of inputs)input.value=draft[key]??'';renderPalette();photoEditor.sync();renderProgram();dirtyStatus();}
 add.onclick=()=>{if(!draft)return;if((draft.program||[]).length>=30){message.textContent='Maximum 30 program items.';return;}draft.program??=[];draft.program.push({time:'',title:'',detail:''});renderProgram();dirtyStatus();};
 reload.onclick=()=>run(async()=>{if(photoEditor.isBusy())throw Error('Wait for your photos to finish preparing.');if(dirty()&&!confirm('Discard your unsaved invitation changes?'))return;const {token,inv}=getSession();if(!inv||!token)throw Error('Please sign in again.');const rows=await api('/rest/v1/invitations?id=eq.'+encodeURIComponent(inv.id)+'&select=id,data',{token});if(!rows.length)throw Error('Invitation not found.');load(rows[0]);status('Current online details loaded.');});
 form.addEventListener('submit',e=>{e.preventDefault();return run(async()=>{
  if(photoEditor.isBusy())throw Error('Wait for your photos to finish preparing.');if(!dirty())return;validateDetails(draft);
  const {token,inv}=getSession();if(!token||!inv||inv.id!==inviteId)throw Error('Please sign in again.');
  if(!confirm('Save these changes to the existing online invitation? Guests will see them the next time they open or refresh their link.'))return;
  const endpoint='/rest/v1/invitations?id=eq.'+encodeURIComponent(inviteId);
  const rows=await api(endpoint+'&select=id,data,updated',{token});if(rows.length!==1||!rows[0].updated)throw Error('Cannot verify the latest invitation. No changes saved.');
  const fresh=rows[0],data=mergeDetails(base,draft,fresh.data);
  const saved=await api(endpoint+'&updated=eq.'+encodeURIComponent(fresh.updated)+'&select=id,data',{method:'PATCH',data:{data,updated:new Date().toISOString()},token,prefer:'return=representation'});
  if(!Array.isArray(saved)||saved.length!==1)throw Error('Invitation changed while saving. Nothing was overwritten. Reload details and try again.');
  load(saved[0]);await refresh();message.textContent='Saved online. Open the live invitation to verify.';status('Invitation details saved. Guest links and RSVP records unchanged.');
 });});
 window.addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue='';}});
 return {sync(i){if(!i){this.clear();return;}if(inviteId!==i.id||(!dirty()&&!photoEditor.isBusy()))load(i);},clear(){base=null;draft=null;inviteId=null;for(const input of inputs.values())input.value='';renderPalette();photoEditor.sync();programList.replaceChildren();switchTab(false);dirtyStatus();}};
}
