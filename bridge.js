'use strict';
const Bridge = {
  pending:null,
  roleRef(uid){return _fbDb.collection('formoyaRoles').doc(uid)},
  async register(email,password,role){
    if(!['consumer','farmer'].includes(role))throw Error('role');
    const result=await _fbAuth.createUserWithEmailAndPassword(email,password);
    await this.roleRef(result.user.uid).set({role});
    return result;
  },
  async role(uid){
    if(this.pending) await this.pending;
    const snap=await this.roleRef(uid).get({source:'server'});
    if(!snap.exists)return null;
    return snap.data().role;
  },
  go(role){
    localStorage.setItem('formoya.entryRole',role);
    location.replace(role==='farmer'?'farmer.html':'index.html');
  },
  batch(row){
    const name=String(row.name||'').trim();
    if(!name||['今日批次','當季批次','批次'].includes(name))return '';
    return JSON.stringify([String(row.type||'').trim(),name]);
  },
  url(uid,batch=''){
    const url=new URL('index.html',location.href);
    url.searchParams.set('view','trace');url.searchParams.set('uid',uid);
    if(batch)url.searchParams.set('batch',batch);
    return url.href;
  },
  filter(data,key){
    const logs=Array.isArray(data.logs)?data.logs:[];
    const photos=Array.isArray(data.photos)?data.photos:[];
    return {...data,logs:key?logs.filter(r=>this.batch(r)===key):logs,photos:key?photos.filter(p=>p.batch===key):photos};
  },
  safe(data){
    const text=v=>String(v??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c]));
    const image=v=>/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(v||'')?v:'';
    return {...data,logs:data.logs.map(r=>Object.fromEntries(['date','fullDate','name','type','temp','hum','ph','note'].map(k=>[k,text(r[k])]))),photos:data.photos.map(p=>({date:text(p.date),time:text(p.time),img:image(p.img)})).filter(p=>p.img)};
  }
};
