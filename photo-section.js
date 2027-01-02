// Optional public photo section. Legacy photo references remain intact.
export const MAX_PHOTOS=6;
export const MAX_PHOTO_CHARS=110000;
export const MAX_TOTAL_CHARS=500000;
export const DEFAULT_TITLE='A Glimpse of Cheyenne';
export const DEFAULT_DESCRIPTION='Eighteen years of grace, beauty, and dreams.';
const isInline=v=>typeof v==='string'&&v.length<=MAX_PHOTO_CHARS&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
export function photoSrc(v){
 if(typeof v==='string'&&/^\/(assets|media)\/[a-z0-9.-]+$/i.test(v))return v.slice(1);
 return isInline(v)?v:'';
}
const validPhotos=values=>[...new Set((Array.isArray(values)?values:[]).filter(photoSrc))];
export function originalPhotos(d){
 return validPhotos([...(Array.isArray(d.storyChapters)?d.storyChapters:[]).flatMap(c=>Array.isArray(c?.lifePhotos)?c.lifePhotos:[]),...(Array.isArray(d.gallery)?d.gallery:[])]);
}
export function readPhotoSection(d){
 const raw=d.photoSection;
 if(raw&&typeof raw==='object'&&!Array.isArray(raw)){
  return {enabled:raw.enabled!==false,title:typeof raw.title==='string'?raw.title.slice(0,120):DEFAULT_TITLE,description:typeof raw.description==='string'?raw.description.slice(0,500):DEFAULT_DESCRIPTION,photos:validPhotos(raw.photos)};
 }
 const photos=originalPhotos(d);
 return {enabled:photos.length>0,title:DEFAULT_TITLE,description:DEFAULT_DESCRIPTION,photos};
}
export const photoSectionVisible=s=>s.enabled&&!!(s.title.trim()||s.description.trim()||s.photos.length);
export const inlineChars=s=>s.photos.reduce((n,p)=>n+(isInline(p)?p.length:0),0);
export function changePhotoSection(base,draft,patch){
 const next=readPhotoSection({...draft,photoSection:{...readPhotoSection(draft),...patch}});
 if(JSON.stringify(next)===JSON.stringify(readPhotoSection(base))){
  if(Object.hasOwn(base,'photoSection'))draft.photoSection=JSON.parse(JSON.stringify(base.photoSection));else delete draft.photoSection;
 }else draft.photoSection=next;
 return next;
}

export async function compressPhoto(file){
 if(!file||file.size>25*1024*1024)throw Error('Please choose a photo smaller than 25 MB.');
 if(file.type&&!/^image\/(jpeg|png|webp|gif|avif|heic|heif|bmp)$/i.test(file.type))throw Error('Please choose an image, preferably JPG, PNG or WebP.');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('This image could not be opened. Try a JPG, PNG or WebP photo.'));img.src=url;});
  if(!img.naturalWidth||!img.naturalHeight)throw Error('This photo has no valid dimensions.');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)throw Error('Your browser cannot resize photos. Try Chrome or Safari.');
  for(const size of [960,800,640,480,320]){
   const scale=Math.min(1,size/Math.max(img.naturalWidth,img.naturalHeight));
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   ctx.fillStyle='#fffaf3';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   for(const quality of [.83,.72,.60,.48]){
    const data=canvas.toDataURL('image/jpeg',quality);
    if(isInline(data))return data;
   }
  }
  throw Error('Photo is too detailed to fit. Try a smaller photo.');
 }finally{URL.revokeObjectURL(url);}
}
