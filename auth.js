/* Fase 2A: autenticação; orçamentos exclusivamente locais. */
(function () {
  const el = id => document.getElementById(id);
  const status=el('auth-status'), form=el('auth-form'), sair=el('auth-sair');
  const email=el('auth-email'), senha=el('auth-senha'), cadastro=el('auth-cadastro');
  const reset=el('auth-reset'), recovery=el('auth-recovery'), nova=el('auth-new'), repetir=el('auth-repeat');
  const redirectTo='https://leqndro.github.io/help-orcamentos-beta/';
  const vis=(node,show)=>{node.hidden=!show;node.style.display=show?'':'none';};
  if (!window.supabase) {
    status.textContent='Autenticação indisponível. Verifique a internet.';
    vis(form,false); return;
  }
  const client=window.supabase.createClient('https://lgfakenndkqzxvsgwarh.supabase.co','sb_publishable_yow82eZiDm2UCDR8SdUNZA_A4A9lPAN');
  let recuperando=false, ocupado=false;
  function mostrar(session) {
    const antes=acessoAutenticado;
    acessoAutenticado=!!session&&!recuperando;
    if(!acessoAutenticado)irPara("tela-login");
    if(typeof osSession==='function')osSession(client,session&&!recuperando?session.user.id:null);
    if(typeof clientesSession==='function')clientesSession(client,session&&!recuperando?session.user.id:null);
    if (typeof trocarContaPro === 'function') trocarContaPro(session && !recuperando ? session.user.id : null);
    if(typeof perfilSession==='function')perfilSession(client,session&&!recuperando?session.user.id:null);
    if(typeof cloudSession==='function')cloudSession(client,session&&!recuperando?session.user.id:null);
    if(acessoAutenticado&&!antes)irPara('tela-splash');
    el('auth-conta').textContent=acessoAutenticado?'Conta conectada: '+session.user.email:'';
    vis(form,!session&&!recuperando);vis(sair,!!session&&!recuperando);vis(recovery,recuperando);
    status.textContent=recuperando?'Crie uma nova senha com pelo menos 8 caracteres.':session?'Conta conectada: '+session.user.email+'. ':'Entre ou crie uma conta.';
  }
  client.auth.onAuthStateChange((event,session)=>{
    if(event==='PASSWORD_RECOVERY') recuperando=true;
    if(event==='SIGNED_OUT') recuperando=false;
    mostrar(session);
  });
  function mensagem(e) {
    if(e.code==='invalid_credentials'||/invalid login credentials/i.test(e.message||'')) return 'E-mail ou senha incorretos. Verifique seus dados e tente novamente.';
    if(e.code==='email_not_confirmed') return 'Confirme seu e-mail antes de entrar.';
    if(e.status===429||/rate limit/i.test(e.message||'')) return 'Muitas tentativas. Aguarde alguns minutos e tente novamente.';
    if(e.code==='same_password') return 'Escolha uma senha diferente da anterior.';
    if(e.code==='weak_password') return 'Escolha uma senha mais forte.';
    if(e.code==='over_email_send_rate_limit') return 'Aguarde antes de solicitar outro e-mail.';
    return 'Não foi possível concluir a operação. Verifique a conexão ou solicite um novo link de recuperação.';
  }
  const feedbackOriginal=new WeakMap();
  function feedback(b,estado,rotulo){
    if(!b)return;
    if(!feedbackOriginal.has(b))feedbackOriginal.set(b,{texto:b.textContent,estilo:b.getAttribute('style')});
    const original=feedbackOriginal.get(b);
    if(estado==='normal'){b.textContent=original.texto;if(original.estilo===null)b.removeAttribute('style');else b.setAttribute('style',original.estilo);return;}
    b.textContent=rotulo;b.style.setProperty('background',estado==='ok'?'#15803d':estado==='erro'?'#b91c1c':'#dfa534','important');b.style.setProperty('color',estado==='processando'?'#111f35':'#fff','important');
  }
  email.addEventListener('input',()=>{if(!ocupado)feedback(reset,'normal');});
  async function executar(acao,botao=null,ok='Concluído') {
    if(ocupado)return;
    ocupado=true;
    const botoes=[...form.querySelectorAll('button'),...recovery.querySelectorAll('button'),sair];
    botoes.forEach(b=>b.disabled=true);feedback(botao,'processando','Aguarde...');
    try{await acao();feedback(botao,'ok',ok);}catch(e){status.textContent=mensagem(e);feedback(botao,'erro','Tentar novamente');}
    finally{senha.value='';nova.value='';repetir.value='';ocupado=false;botoes.forEach(b=>b.disabled=false);}
  }
  form.addEventListener('submit',e=>{
    e.preventDefault();
    executar(async()=>{
      const {data,error}=await client.auth.signInWithPassword({email:email.value.trim(),password:senha.value});
      if(error)throw error;mostrar(data.session);
    });
  });
  cadastro.addEventListener('click',()=>{
    if(!form.reportValidity())return;
    if(senha.value.length<8){status.textContent='Use uma senha com pelo menos 8 caracteres.';return;}
    executar(async()=>{
      const {data,error}=await client.auth.signUp({email:email.value.trim(),password:senha.value,options:{emailRedirectTo:redirectTo}});
      if(error)throw error;
      if(data.session)mostrar(data.session);
      else status.textContent='Confira seu e-mail para confirmar o cadastro, depois entre com sua senha.';
    });
  });
  reset.addEventListener('click',()=>{
    if(!email.reportValidity()){feedback(reset,'erro','Informe o e-mail');return;}
    executar(async()=>{
      const {error}=await client.auth.resetPasswordForEmail(email.value.trim(),{redirectTo});
      if(error)throw error;
      status.textContent='Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha. Confira também o spam.';
    },reset,'Solicitação enviada ✓');
  });
  recovery.addEventListener('submit',e=>{
    e.preventDefault();
    if(!recuperando)return;
    const botao=recovery.querySelector('button[type=submit]');
    if(nova.value!==repetir.value){status.textContent='As senhas não coincidem.';feedback(botao,'erro','Senhas diferentes — tentar novamente');return;}
    executar(async()=>{
      const {error}=await client.auth.updateUser({password:nova.value});
      if(error)throw error;
      const {error:logoutError}=await client.auth.signOut({scope:'local'});
      recuperando=false;
      if(logoutError){const {data}=await client.auth.getSession();mostrar(data.session);status.textContent='Senha alterada. Saia da conta e entre novamente.';return;}
      mostrar(null);status.textContent='Senha alterada com sucesso. Entre com sua nova senha.';
    },botao,'Senha alterada ✓');
  });
  sair.addEventListener('click',()=>executar(async()=>{
    const {error}=await client.auth.signOut();if(error)throw error;mostrar(null);
  }));
})();
