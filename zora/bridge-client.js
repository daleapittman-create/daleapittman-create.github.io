/* Existing Zora interface. The private BRIDGE window owns authentication. */
(()=>{
  const $=id=>document.getElementById(id),panel=document.createElement('section');
  panel.className='surface';panel.setAttribute('aria-label','BRIDGE connection');
  const status=document.createElement('p'),check=document.createElement('button'),proposal=document.createElement('div'),speakLabel=document.createElement('label'),speak=document.createElement('input');
  speak.type='checkbox';speak.style.width='auto';speak.style.minHeight='auto';speak.checked=true;speakLabel.append(speak,document.createTextNode(' Speak Zora’s replies'));
  status.textContent='Checking your private BRIDGE connection…';status.setAttribute('role','status');
  check.textContent='Connect BRIDGE';check.type='button';panel.append(status,check,speakLabel,proposal);
  $('answer').after(panel);let connected=false,busy=false,operation=null,recognition=null,bridgeWindow=null,ready=false,activeReceipt=null;
  const bridgeOrigin='https://motionos-command.daleapittman.chatgpt.site',nonce=crypto.randomUUID(),pending=new Map();
  try{operation=JSON.parse(sessionStorage.getItem('zora.bridge.pending.v1')||'null');}catch{}
  const remember=()=>{if(operation)sessionStorage.setItem('zora.bridge.pending.v1',JSON.stringify(operation));else sessionStorage.removeItem('zora.bridge.pending.v1');};
  window.addEventListener('message',e=>{const m=e.data;if(e.origin!==bridgeOrigin||e.source!==bridgeWindow||!m||m.channel!=='zora.bridge.v1'||m.nonce!==nonce)return;if(m.ready){ready=true;connect();return;}const item=pending.get(m.id);if(item){clearTimeout(item.timer);pending.delete(m.id);m.ok?item.resolve(m.data):item.reject(Error(m.data?.error||'BRIDGE request failed.'));}});
  const say=text=>{if(!speak.checked||!window.speechSynthesis)return;window.speechSynthesis.cancel();const voice=new SpeechSynthesisUtterance(text);voice.lang='en-US';window.speechSynthesis.speak(voice);};
  async function api(path,body){
    if(location.origin!==bridgeOrigin){if(!ready||!bridgeWindow||bridgeWindow.closed)throw Error('Tap Connect BRIDGE and sign in, then return here. Keep the connection window open.');return new Promise((resolve,reject)=>{const id=crypto.randomUUID(),timer=setTimeout(()=>{pending.delete(id);reject(Error('BRIDGE did not respond. Reconnect and check your saved request.'));},20000);pending.set(id,{resolve,reject,timer});bridgeWindow.postMessage({channel:'zora.bridge.v1',nonce,id,path,body},bridgeOrigin);});}
    const res=await fetch('/api/zora/'+path,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},...(body?{body:JSON.stringify(body)}:{})});
    const data=await res.json().catch(()=>({error:'This copy of Zora has no verified backend connection.'}));
    if(!res.ok)throw new Error(data.error?.message||data.error||'The connection is unavailable.');return data;
  }
  async function connect(){try{const d=await api('status');const fresh=d.runner&&Date.now()-Date.parse(d.runner.checked_at)<90000;connected=d.ai_configured===true&&fresh;status.textContent=connected?'BRIDGE and your Mac are connected. Review task changes before applying them.':'BRIDGE reached · your Mac runner is offline or has not checked in recently.';status.textContent+=d.notion.status==='connected'?' Daily Notion connected.':' Daily Notion connection pending.';if(connected&&operation)poll();}catch(e){connected=false;status.textContent=e.message;}return connected;}
  check.onclick=()=>{if(location.origin===bridgeOrigin)return connect();ready=false;bridgeWindow=window.open(bridgeOrigin+'/zora/connect#'+nonce,'zora-bridge-'+nonce,'popup,width=550,height=600');if(!bridgeWindow)status.textContent='Allow Zora to open its private BRIDGE connection window, then tap Connect BRIDGE again.';else status.textContent='Sign in in the BRIDGE window, then return here. If sign-in finishes without connecting, tap Connect BRIDGE again.';};
  async function poll(){if(!operation||busy)return;busy=true;$('interpret').disabled=true;try{for(let attempt=0;attempt<90&&operation;attempt++){const d=await api('request?id='+operation.operation_id);if(!['queued','processing'].includes(d.status)){show(d);operation=null;remember();return;}status.textContent=d.status==='queued'?'Saved in BRIDGE. Waiting for your Mac…':'Zora is working on your Mac…';await new Promise(resolve=>setTimeout(resolve,2000));}status.textContent='The request is still saved. Tap Connect BRIDGE to check it again.';}catch(e){status.textContent=e.message;}finally{busy=false;$('interpret').disabled=false;}}
  async function delivery(saved){activeReceipt=saved.operation_id;for(let n=0;n<36&&activeReceipt===saved.operation_id;n++){try{const d=await api('request?id='+saved.operation_id);if(activeReceipt!==saved.operation_id)return;if(d.notion.status==='synced'){status.textContent='Saved in BRIDGE · receipt '+d.receipt.revision+' · synced to Daily Notion.';return;}if(d.notion.status==='unverified'){status.textContent='Saved in BRIDGE · receipt '+d.receipt.revision+'. Daily Notion needs a connection check; the delivery record is retained.';return;}}catch{return;}await new Promise(r=>setTimeout(r,5000));}}
  function show(data){
    proposal.replaceChildren();$('answer').textContent=data.reply||data.error?.message||'No completed response yet.';
    if(data.status==='failed'){status.textContent='Request stopped. Saved task data was retained.';return;}
    if(data.reply)say(data.reply);
    status.textContent=data.status==='answered'?'Response received from your Mac.':data.status==='awaiting_approval'?'Review the proposed action.':data.status==='applied'?'Saved in BRIDGE.':status.textContent;
    if(data.proposal&&data.status==='awaiting_approval'){
      const p=data.proposal,title=document.createElement('h3'),details=document.createElement('p'),approve=document.createElement('button'),dismiss=document.createElement('button');
      title.textContent=p.title;details.textContent=p.next+'\nOwner: '+p.owner+' · Status: '+p.status+'\n'+p.reason;
      details.style.whiteSpace='pre-wrap';approve.textContent='Approve this task change';dismiss.textContent='Leave unchanged';
      approve.onclick=async()=>{approve.disabled=true;try{const saved=await api('approve',{operation_id:data.operation_id,approve:true});$('answer').textContent='Approved: '+data.proposal.title+' — '+data.proposal.next;status.textContent='Saved in BRIDGE · receipt '+saved.receipt.revision+'. '+(saved.notion.status==='pending_connection'?'Daily Notion is not synced yet.':'');proposal.replaceChildren();delivery(saved);}catch(e){status.textContent=e.message;approve.disabled=false;}};
      dismiss.onclick=()=>{proposal.replaceChildren();status.textContent='Task left unchanged.';};proposal.append(title,details,approve,dismiss);
    }
  }
  async function ask(message){
    if(busy||!message.trim())return;if(operation){status.textContent='Checking your previous saved request first…';return poll();}if(!connected&&!await connect())return;
    busy=true;activeReceipt=null;status.textContent='Zora is reading BRIDGE…';$('interpret').disabled=true;
    if(!operation||operation.message!==message)operation={operation_id:crypto.randomUUID(),message};remember();
    try{const result=await api('ask',operation);if(['queued','processing'].includes(result.status)){busy=false;return await poll();}show(result);operation=null;remember();status.textContent=result.status==='awaiting_approval'?'Review the proposed action.':result.status==='answered'?'Response received.':status.textContent;}catch(e){status.textContent=e.message+' The request id is retained so retrying cannot apply it twice.';}
    finally{busy=false;$('interpret').disabled=false;}
  }
  $('interpret').onclick=()=>ask($('composer').value.trim());
  $('startVoice').onclick=async()=>{
    if(recognition){recognition.stop();recognition=null;return;}
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Recognition){$('voiceStatus').textContent='Use your keyboard’s microphone to dictate, then send.';return;}
    if(!connected&&!await connect())return;
    if(!confirm('Use browser speech recognition for this request? Your browser provider may process the audio. The transcript will go to your private BRIDGE backend.'))return;
    window.speechSynthesis?.cancel();recognition=new Recognition();recognition.lang='en-US';recognition.continuous=false;recognition.interimResults=false;
    recognition.onresult=e=>{const text=e.results[0][0].transcript;$('composer').value=text;$('voiceStatus').textContent='Heard: '+text;ask(text);};
    recognition.onerror=e=>$('voiceStatus').textContent='Voice stopped: '+e.error;
    recognition.onend=()=>{recognition=null;};recognition.start();$('voiceStatus').textContent='Listening… tap again to stop.';
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden){recognition?.stop();window.speechSynthesis?.cancel();}});
  $('interpret').textContent='Ask Zora';
  $('answer').textContent='Connect BRIDGE, then ask “What is the next useful thing?” or share an idea.';
  if(location.origin===bridgeOrigin)connect();else status.textContent='Tap Connect BRIDGE to use your existing task queue. Your local interview and vault stay on this device.';
})();
