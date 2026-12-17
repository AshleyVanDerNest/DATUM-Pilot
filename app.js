import {url,key,company} from './config.js';
import {disciplines,sheets} from './registry.js';
const $ = s=>document.querySelector(s);
const login=$('#login'), area=$('#workspace'), message=$('[role=alert]');
let session, timer;
async function request(path,token,body,method=body?'POST':'GET'){
  const headers={apikey:key,'Content-Type':'application/json'};
  if(token) headers.Authorization='Bearer '+token;
  const response=await fetch(url+path,{method,headers,body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!response.ok) throw Error('Access unavailable');
  return response.status===204 ? null : response.json();
}
function closeSession(reason=''){
  const old=session;
  session=null;
  clearInterval(timer);
  area.replaceChildren();
  $('#who').textContent='';
  $('#exit').hidden=true;
  login.hidden=false;
  message.textContent=reason;
  if(old) request('/auth/v1/logout?scope=local',old.token,undefined,'POST').catch(()=>{});
}
$('#exit').onclick=()=>closeSession();
async function verify(s){
  try{
    const [profile]=await request('/rest/v1/engineers?select=full_name',s.token);
    if(!profile || profile.full_name!==s.name) throw Error();
    return session===s;
  }catch{
    if(session===s) closeSession('Session ended. Check your connection and sign in again.');
    return false;
  }
}
login.onsubmit=async e=>{
  e.preventDefault();
  const button=$('#login button');
  if(button.disabled) return;
  message.textContent='';
  if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!key.startsWith('sb_publishable_')||key.includes('REPLACE')){
    message.textContent='Complete site/config.js before signing in.';return;
  }
  button.disabled=true;
  try{
    const {access_token:token,refresh_token}=await request('/auth/v1/token?grant_type=password',null,{email:$('#email').value.trim(),password:$('#password').value});
    session={token,refresh_token};
    const [profile]=await request('/rest/v1/engineers?select=full_name',token);
    if(!profile) throw Error();
    session.name=profile.full_name;
    $('#who').textContent=session.name;
    login.hidden=true;
    $('#exit').hidden=false;
    dashboard();
    const s=session;
    let busy=false;
    timer=setInterval(async()=>{
      if(busy || session!==s) return;
      busy=true;
      try{
        const exp=JSON.parse(atob(s.token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).exp;
        if(exp<Date.now()/1000+180){
          const next=await request('/auth/v1/token?grant_type=refresh_token',null,{refresh_token:s.refresh_token});
          s.token=next.access_token;
          s.refresh_token=next.refresh_token;
        }
        await verify(s);
      }catch{if(session===s) closeSession('Please sign in again.');}
      finally{busy=false;}
    },60000);
  }catch{closeSession('Sign-in failed. Check your credentials, active engineer profile and connection.');}
  finally{button.disabled=false;$('#password').value='';}
};
function dashboard(){
  area.innerHTML=`<section class="web"><small>ENGINEERING WORKSPACE</small><h1>Design calculators</h1>
  <p>Select a discipline to browse available sheets.</p><nav></nav><div class="cards"></div>
  <details><summary>Change password</summary><form id="change"><label>New password (12+ characters)<input type="password" autocomplete="new-password" minlength="12" required></label><button>Update password</button></form></details></section>`;
  $('#change').onsubmit=async e=>{
    e.preventDefault();
    const s=session, field=$('#change input');
    try{
      await request('/auth/v1/user',s.token,{password:field.value},'PUT');
      if(session===s) closeSession('Password updated. Sign in again.');
    }catch{if(session===s) message.textContent='Update failed. Sign in again and check password requirements.';}
    field.value='';
  };
  for(const d of ['All',...disciplines]){
    const tab=document.createElement('button');
    tab.textContent=d;
    $('nav').append(tab);
    tab.onclick=()=>{
      document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b===tab));
      const cards=$('.cards');
      cards.replaceChildren();
      for(const sheet of sheets.filter(x=>d==='All'||x.discipline===d)){
        const card=document.createElement('button');
        card.className='panel card';
        card.innerHTML=`<small>${sheet.discipline} / ${sheet.code}</small><h2>${sheet.title}</h2><p>${sheet.description}</p><strong>Open sheet ↗</strong>`;
        card.onclick=async()=>{if(await verify(session)) openSheet(sheet);};
        cards.append(card);
      }
      if(!cards.children.length) cards.textContent='No sheets released in this discipline yet.';
    };
  }
  $('nav button').click();
}
function openSheet(sheet){
  message.textContent='';
  area.innerHTML=`<div class="tools web"><button id="back">← Calculators</button><button class="primary" id="print">Print / Save as PDF</button></div>
  <article class="panel"><small>CIVIL ENGINEERING &nbsp; / &nbsp; ${sheet.code}</small><h1>${sheet.title}</h1>
  <form id="metadata"></form><section id="body"></section></article>
  <p class="web">This draft stays in this tab. Leaving the sheet clears it.</p>`;
  const now=new Date(), date=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
  for(const [name,value] of [['Company name',company],['Project name',''],['Project number',''],['Engineer',session.name],['Date',date],['Revision','00']]){
    const label=document.createElement('label'), input=document.createElement('input'), output=document.createElement('span');
    label.textContent=name;
    input.required=true;
    input.type=name==='Date'?'date':'text';
    input.readOnly=name==='Engineer';
    input.value=value;
    input.maxLength=100;
    output.className='paper';
    input.oninput=()=>{
      input.setCustomValidity(input.value.trim()?'':'Complete this field.');
      output.textContent=input.value.trim()||'—';
    };
    input.oninput();
    label.append(input,output);
    $('#metadata').append(label);
  }
  sheet.render($('#body'));
  $('#back').onclick=()=>{if(confirm('Discard this draft and return to calculators?'))dashboard();};
  $('#print').onclick=async()=>{
    const article=$('article');
    if($('#metadata').reportValidity() && await verify(session) && article.isConnected) window.print();
  };
}
