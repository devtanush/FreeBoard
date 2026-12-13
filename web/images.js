export const imageFileTypes={
 'image/png':['.png'], 'image/jpeg':['.jpg','.jpeg'],
 'image/webp':['.webp'], 'image/bmp':['.bmp']
}
export const embeddedImagePattern=/^data:image\/(?:png|jpeg|webp|bmp);base64,[A-Za-z0-9+/]+=*$/
const pictures=new WeakMap()

// Asset identity stays constant when marks move or resize.
export function picture(asset){
 let state=pictures.get(asset)
 if(!state){
  const bitmap=new Image()
  bitmap.src=asset.src
  state={bitmap,ready:bitmap.decode().then(()=>bitmap,()=>null)}
  pictures.set(asset,state)
 }
 return state
}

export function clipboardPicture(clipboard){
 const files=Array.from(clipboard?.files??[])
 return files.find(file=>Object.hasOwn(imageFileTypes,file.type))??
  Array.from(clipboard?.items??[])
   .find(item=>item.kind==='file'&&Object.hasOwn(imageFileTypes,item.type))?.getAsFile()
}

export async function imageAsset(file){
 if(!Object.hasOwn(imageFileTypes,file.type))throw Error('Choose a PNG, JPEG, WebP, or BMP image.')
 const src=await new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(reader.result)
  reader.onerror=()=>reject(Error('Could not read the image.'))
  reader.readAsDataURL(file)
 })
 const image={src}
 const bitmap=await picture(image).ready
 if(!bitmap||!bitmap.naturalWidth||!bitmap.naturalHeight)throw Error('Could not open the image.')
 return {image,width:bitmap.naturalWidth,height:bitmap.naturalHeight}
}
