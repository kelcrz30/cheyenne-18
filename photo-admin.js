import {MAX_PHOTOS,MAX_TOTAL_CHARS,readPhotoSection,photoSectionVisible,originalPhotos,inlineChars,photoSrc,changePhotoSection,compressPhoto} from './photo-section.js?v=photo-e96817b9959c';
const make=(tag,txt,attrs={})=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
export function mountPhotoEditor({getBase,getDraft,onChange}){
 const root=make('fieldset',undefined,{class:'event-photo-section wide'});
 const check=make('input',undefined,{type:'checkbox',id:'event-photo-visible'});
 const toggle=make('label',undefined,{class:'event-photo-toggle',for:'event-photo-visible'});toggle.append(check,make('span','Show this section on the invitation'));
 const title=make('input',undefined,{type:'text',id:'event-photo-title',maxlength:'120'});
 const caption=make('textarea',undefined,{id:'event-photo-caption',maxlength:'500',rows:'3'});
 const titleLabel=make('label','Section title',{for:'event-photo-title'});titleLabel.append(title);
 const captionLabel=make('label','Description / caption (optional)',{for:'event-photo-caption'});captionLabel.append(caption);
 const picker=make('input',undefined,{type:'file',id:'event-photo-add',accept:'image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,image/gif,image/bmp',multiple:''});
 const pickerLabel=make('label','Add photos from your device',{for:'event-photo-add'});pickerLabel.append(picker);
 const restore=make('button','Restore original photos',{type:'button',class:'secondary'});
 const list=make('div',undefined,{class:'event-photo-grid'});
 const info=make('p','',{class:'subtle'}),message=make('p','',{class:'event-photo-status',role:'status','aria-live':'polite'});
 root.append(make('legend','Photo / custom section'),toggle,titleLabel,captionLabel,make('p','Use a photo gallery, a text-only message, or hide the entire section. Changes appear after saving.',{class:'subtle'}),list,pickerLabel,restore,info,message,make('p','Only add photos intended for public viewing. Hiding the section does not make its saved photos private. Removing an original photo from this section does not delete its original public file.',{class:'subtle'}));
 let busyFor=null;
 const isBusy=()=>busyFor!==null&&busyFor===getDraft();
 function state(){return getDraft()?readPhotoSection(getDraft()):null;}
 function change(patch){const base=getBase(),draft=getDraft();if(!base||!draft)return;changePhotoSection(base,draft,patch);onChange();}
 function syncInfo(){
  const s=state(),busy=isBusy();picker.disabled=!s||busy||s.photos.length>=MAX_PHOTOS;restore.disabled=!s||busy||!originalPhotos(getDraft()).length;
  info.textContent=s?s.photos.length+' photo(s) · Up to '+MAX_PHOTOS+' photos; new images are automatically compressed. '+(photoSectionVisible(s)?'Visible when saved.':'Hidden when saved.'):'';
 }
 function renderPhotos(){
  list.replaceChildren();const s=state();if(!s)return;
  for(const [i,p] of s.photos.entries()){
   const tile=make('div',undefined,{class:'event-photo-card'}),img=make('img',undefined,{alt:'Photo '+(i+1),loading:'lazy'});img.src=photoSrc(p);
   const remove=make('button','Remove',{type:'button',class:'secondary','aria-label':'Remove photo '+(i+1)});remove.disabled=isBusy();remove.onclick=()=>{const current=state();if(!current||isBusy())return;change({photos:current.photos.filter((_,j)=>j!==i)});message.textContent='Photo removed from draft.';renderPhotos();syncInfo();};
   tile.append(img,remove);list.append(tile);
  }
  if(!s.photos.length)list.append(make('p','No photos selected.',{class:'subtle'}));
 }
 function sync(){
  const s=state();check.disabled=title.disabled=caption.disabled=!s;check.checked=!!s?.enabled;title.value=s?.title??'';caption.value=s?.description??'';picker.value='';message.textContent='';renderPhotos();syncInfo();
 }
 check.addEventListener('change',()=>{change({enabled:check.checked});syncInfo();});
 title.addEventListener('input',()=>{change({title:title.value});syncInfo();});
 caption.addEventListener('input',()=>{change({description:caption.value});syncInfo();});
 restore.onclick=()=>{if(!getDraft()||isBusy())return;if(!confirm('Replace your selected photos with the original invitation photos?'))return;change({photos:originalPhotos(getDraft())});message.textContent='Original photos restored in draft.';renderPhotos();syncInfo();};
 picker.addEventListener('change',async()=>{
  const draft=getDraft();if(!draft||isBusy())return;const files=Array.from(picker.files||[]);picker.value='';if(!files.length)return;
  busyFor=draft;renderPhotos();syncInfo();onChange();message.textContent='Preparing photos…';
  let added=0,errors=[];
  try{
   for(const file of files){
    if(getDraft()!==draft)return;
    const before=state();if(before.photos.length>=MAX_PHOTOS){errors.push('Photo limit reached. Remove a photo first.');break;}
    try{
     const image=await compressPhoto(file);
     if(getDraft()!==draft)return;
     const s=state();
     if(inlineChars(s)+image.length>MAX_TOTAL_CHARS){errors.push('Photo storage limit reached. Remove a photo first.');break;}
     if(s.photos.includes(image)){errors.push('Duplicate photo skipped.');continue;}
     change({photos:[...s.photos,image]});added++;
    }catch(e){errors.push(e.message);}
   }
  }finally{
   if(busyFor===draft)busyFor=null;
   if(getDraft()===draft){renderPhotos();syncInfo();onChange();message.textContent=[added?added+' photo(s) added to draft. Save invitation changes to publish.':'',...new Set(errors)].filter(Boolean).join(' ');}
  }
 });
 return {root,sync,isBusy};
}
