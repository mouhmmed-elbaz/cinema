/* سينما الباز، منطق المكتبة */
(function(){
  var CATS = ['الكل','فيلم','مسلسل','أنيمي','وثائقي','عربي','أجنبي'];
  var DATA = null;

  function norm(s){
    return (s||'').toString().toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g,'')   // تشكيل وتطويل
      .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
      .replace(/[^\w\u0600-\u06FF ]/g,' ').replace(/\s+/g,' ').trim();
  }
  function el(tag,cls,html){var e=document.createElement(tag); if(cls)e.className=cls; if(html!=null)e.innerHTML=html; return e;}
  function fmtDur(m){ if(!m) return ''; var h=Math.floor(m/60), r=m%60; return h? (h+' س '+(r?r+' د':'')).trim() : (r+' دقيقة'); }
  function esc(s){ return (s==null?'':String(s)).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }

  function get(qs){ var p=new URLSearchParams(location.search); return p.get(qs); }

  /* ---------- الصفحة الرئيسية ---------- */
  function renderIndex(){
    var grid=document.getElementById('grid'), tabs=document.getElementById('tabs'),
        q=document.getElementById('q'), sort=document.getElementById('sort'),
        count=document.getElementById('count'), empty=document.getElementById('empty');
    var state={cat:get('cat')||'الكل', q:get('q')||'', sort:get('sort')||'new'};
    q.value=state.q; sort.value=state.sort;

    // إحصاءات
    var st=document.getElementById('stats');
    var years=DATA.works.map(function(w){return w.y;}).filter(Boolean);
    var mins=DATA.works.reduce(function(a,w){return a+(w.m||0);},0);
    st.innerHTML='';
    [[DATA.works.length,'عمل',0],[years.length?Math.min.apply(null,years)+'–'+Math.max.apply(null,years):'، ','سنوات الإنتاج',1],
     [Math.round(mins/60)+' ساعة','مدة المشاهدة',0],[DATA.verified,'تاريخ التحقق',0]]
      .forEach(function(p){ var d=el('div','stat','<b'+(p[2]?' dir="ltr"':'')+'>'+esc(p[0])+'</b>'+esc(p[1])); st.appendChild(d); });

    function counts(){
      var c={}; CATS.forEach(function(k){c[k]=0;});
      DATA.works.forEach(function(w){ c['الكل']++; c[w.type]++; c[w.lang]++; });
      return c;
    }
    function drawTabs(){
      var c=counts(); tabs.innerHTML='';
      CATS.forEach(function(k){
        if(c[k]===0) return;
        var b=el('button','chip',esc(k)+' <b>'+c[k]+'</b>');
        b.type='button'; b.setAttribute('aria-pressed', k===state.cat ? 'true':'false');
        b.onclick=function(){ state.cat=k; sync(); drawTabs(); draw(); };
        tabs.appendChild(b);
      });
    }
    function filtered(){
      var nq=norm(state.q);
      var list=DATA.works.filter(function(w){
        if(state.cat!=='الكل' && w.type!==state.cat && w.lang!==state.cat) return false;
        if(!nq) return true;
        var hay=norm([w.t,w.te,w.y,w.type,w.d,w.col].join(' '));
        return nq.split(' ').every(function(t){ return hay.indexOf(t)>=0; });
      });
      var s=state.sort;
      list.sort(function(a,b){
        if(s==='new') return (b.y||0)-(a.y||0);
        if(s==='old') return (a.y||9999)-(b.y||9999);
        if(s==='long') return (b.m||0)-(a.m||0);
        if(s==='short') return (a.m||0)-(b.m||0);
        return a.t.localeCompare(b.t,'ar');
      });
      return list;
    }
    function card(w){
      var a=el('a','card');
      a.href='watch.html?id='+encodeURIComponent(w.id);
      var poster=el('div','poster',
        '<div class="ph">🎬</div>'+
        '<img loading="lazy" alt="غلاف '+esc(w.t)+'" src="'+esc(w.p)+'" onerror="this.style.display=\'none\'">'+
        '<span class="badge">'+esc(w.type)+'</span>'+
        '<div class="play"><span>▶</span></div>');
      var body=el('div','body','<h3>'+esc(w.t)+'</h3><div class="meta"><span dir="ltr">'+(w.y||'، ')+'</span>'+(w.m?'<span>·</span><span>'+fmtDur(w.m)+'</span>':'')+'<span>·</span><span>'+esc(w.lang)+'</span></div>');
      a.appendChild(poster); a.appendChild(body);
      return a;
    }
    function draw(){
      var list=filtered();
      grid.innerHTML='';
      list.slice(0,240).forEach(function(w){ grid.appendChild(card(w)); });
      count.textContent=list.length+' عمل'+(state.cat!=='الكل'?' في «'+state.cat+'»':'')+(state.q?' عن «'+state.q+'»':'');
      empty.hidden=list.length>0;
    }
    function sync(){
      var p=new URLSearchParams();
      if(state.cat!=='الكل')p.set('cat',state.cat);
      if(state.q)p.set('q',state.q);
      if(state.sort!=='new')p.set('sort',state.sort);
      var qs=p.toString();
      history.replaceState(null,'',location.pathname+(qs?'?'+qs:''));
    }
    var t; q.addEventListener('input',function(){ clearTimeout(t); t=setTimeout(function(){ state.q=q.value; sync(); draw(); },160); });
    sort.addEventListener('change',function(){ state.sort=sort.value; sync(); draw(); });
    drawTabs(); draw();
  }

  /* ---------- صفحة العمل ---------- */
  function renderWatch(){
    var id=get('id'), box=document.getElementById('content');
    var w=DATA.works.filter(function(x){return x.id===id;})[0];
    if(!w){
      box.innerHTML='<h1 class="wtitle">العمل غير موجود</h1><p class="cnt">الرابط قد يكون قديمًا أو العمل أُزيل. <a href="index.html" style="color:var(--gold2)">ارجع إلى المكتبة</a>.</p>';
      return;
    }
    document.title=w.t+(w.y?' ('+w.y+')':'')+': مشاهدة أونلاين | سينما الباز';
    var md=document.querySelector('meta[name=description]');
    if(md) md.setAttribute('content', (w.d||'').slice(0,160));
    var ld=document.createElement('script'); ld.type='application/ld+json';
    ld.textContent=JSON.stringify({"@context":"https://schema.org","@type":"Movie","name":w.t,"alternateName":w.te,
      "datePublished":w.y?String(w.y):undefined,"description":w.d,"inLanguage":w.lang==='عربي'?'ar':'en',
      "duration":w.m?('PT'+w.m+'M'):undefined,
      "license":w.lic.u,"isAccessibleForFree":true,
      "publisher":{"@type":"Organization","name":"Internet Archive","url":w.src.item}});
    document.head.appendChild(ld);

    var html='';
    html+='<div class="player"><iframe src="'+esc(w.src.embed)+'" title="'+esc(w.t)+'" allow="autoplay; fullscreen" allowfullscreen loading="lazy"></iframe></div>';
    html+='<h1 class="wtitle">'+esc(w.t)+'</h1>';
    html+='<div class="wsub"><span>'+esc(w.te)+'</span>'+(w.y?'<span class="dot">•</span><span>'+w.y+'</span>':'')+
          (w.m?'<span class="dot">•</span><span>'+fmtDur(w.m)+'</span>':'')+
          '<span class="dot">•</span><span class="tag">'+esc(w.type)+'</span><span class="tag">'+esc(w.lang)+'</span></div>';
    if(w.adv) html+='<div class="adv">تنبيه: '+esc(w.adv)+'</div>';
    html+='<p class="wdesc">'+esc(w.d)+'</p>';
    html+='<div class="rights"><h2>الرخصة والمصدر</h2><dl>';
    if(w.lic.legacy){
      html+='<dt>الرخصة</dt><dd><span class="tag ok">'+esc(w.lic.n)+'</span><br><span class="licnote">قيمة الرخصة المسجّلة في بيانات الأرشيف: <code dir="ltr">'+esc(w.lic.raw)+'</code> (رابط قديم لم يعد صفحة رخصة على موقع Creative Commons، لذلك نعتمد سجل الأرشيف نفسه كإثبات)</span></dd>';
    } else {
      html+='<dt>الرخصة</dt><dd><span class="tag ok">'+esc(w.lic.n)+'</span><br><a dir="ltr" href="'+esc(w.lic.u)+'" target="_blank" rel="noopener">'+esc(w.lic.u)+'</a></dd>';
    }
    html+='<dt>المصدر</dt><dd><a href="'+esc(w.src.item)+'" target="_blank" rel="noopener">صفحة العمل على أرشيف الإنترنت</a>، يُبَثّ من عندهم</dd>';
    html+='<dt>سجل الرخصة في الأرشيف</dt><dd><a href="'+esc(w.src.meta)+'" target="_blank" rel="noopener">بيانات العمل (metadata) وفيه حقل الترخيص</a></dd>';
    html+='<dt>أساس الترخيص</dt><dd>'+(w.basis?esc(w.basis.t):'—')+'</dd>';
    html+='<dt>المجموعة في الأرشيف</dt><dd>'+esc(w.col)+'</dd>';
    html+='<dt>تاريخ التحقق</dt><dd>'+esc(w.v)+'</dd>';
    html+='</dl></div>';
    html+='<p class="note">التشغيل يتم من مشغّل أرشيف الإنترنت. لو لم يعمل المشغّل، افتح <a href="'+esc(w.src.item)+'" target="_blank" rel="noopener" style="color:var(--gold2)">صفحة العمل</a> مباشرة.</p>';
    box.innerHTML=html;
  }

  /* ---------- تشغيل ---------- */
  fetch('works.json',{cache:'no-cache'}).then(function(r){return r.json();}).then(function(d){
    DATA=d;
    var qs=document.getElementById('q');
    if(qs) qs.addEventListener('keydown',function(e){ if(e.key==='Enter' && !document.getElementById('grid')){ location.href='index.html?q='+encodeURIComponent(qs.value); } });
    if(document.getElementById('grid')) renderIndex(); else renderWatch();
  }).catch(function(e){
    var b=document.getElementById('content')||document.getElementById('grid');
    if(b) b.innerHTML='<p class="cnt">تعذّر تحميل قائمة الأعمال. أعد تحميل الصفحة.</p>';
  });
})();
