const byId=id=>document.getElementById(id);
function fillBatches(select,caption){
  const prev=select.value;
  select.replaceChildren(new Option(caption,''));
  for(const key of new Set(logs.map(row=>Bridge.batch(row)).filter(Boolean))){
    select.add(new Option(JSON.parse(key).join(' · '),key));
  }
  if([...select.options].some(o=>o.value===prev))select.value=prev;
}
function prepareQr(){
  fillBatches(byId('traceSelect'),'全農場');
  byId('qrCodeDisplay').style.display='none';
  byId('pubStatus').textContent='發布會更新全農場及各批次的公開履歷。';
  openQrModal();
}
async function thumb(src){
  const image=new Image(); image.src=src; await image.decode();
  const canvas=document.createElement('canvas'),ratio=Math.min(1,480/Math.max(image.width,image.height));
  canvas.width=image.width*ratio;canvas.height=image.height*ratio;
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/jpeg',0.68);
}
async function publishQr(){
  const status=byId('pubStatus'),btn=byId('publishBtn');
  btn.disabled=true;byId('qrCodeDisplay').style.display='none';
  try{
    const uid=_fbAuth.currentUser?.uid;
    if(!uid||uid!==_activeUid)throw Error('請重新登入');
    const ref=_fbDb.collection('farmTraces').doc(uid);
    const rows=logs.filter(l=>!l.previewOnly).map(l=>Object.fromEntries(['date','fullDate','type','name','temp','hum','ph','note'].map(k=>[k,l[k]??''])));
    const source=JSON.parse(localStorage.getItem('puli_daily_photos')||'[]');
    if(!confirm('將公開農夫名稱、地點、全部 '+rows.length+' 筆農事紀錄（含備註）與最新 8 張以內的照片，取代原公開履歷。確定發布？'))return;
    status.textContent='正在發布…';
    const photos=await Promise.all(source.slice(0,8).map(async p=>({date:p.date||'',time:p.time||'',batch:p.batch||'',img:await thumb(p.img)})));
    const body={publicQR:true,farmer:farmProfile.farmer||'在地小農',location:farmProfile.location||'',logs:rows,photos};
    if(new Blob([JSON.stringify(body)]).size>900000)throw Error('資料量過大，未覆蓋原履歷。');
    await ref.set({...body,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
    generateConsumerQR();status.textContent='已發布。切換選單即可取得不同 QR Code。';
  }catch(e){status.textContent='無法完成發布或產生 QR Code，請檢查連線、權限及資料。'+e.message}
  finally{btn.disabled=false}
}
