(() => {
  'use strict'
  const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s))
  const {keys,views,groups,areas,quality,featured}=window.campusPlaces
  const grid=$('#grid'), box=$('#lightbox'), frame=$('#picture'), shot=$('#fullImage')
  const input=$('#query'), menu=$('#area'), more=$('#more')
  const groupOf=Object.fromEntries(groups.map(g=>[g.id,g.area]))
  const sortOrder=[...new Set([...featured,...keys])]
  const number=c=>String(c.num).padStart(3,'0')
  const stamp=k=>quality[k]==='上版'?'早期版':quality[k]==='试渲'?'试渲':''
  const nameOf=k=>'img/hd/'+k+'.webp?v=220'
  const thumbnail=k=>'img/thumb/'+k+'.webp?v=220'
  const header=document.title
  const edition21=keys.filter(k=>views[k].num>=639 && views[k].num<=659)
  const edition22=keys.filter(k=>views[k].num>=660 && views[k].num<=694)
  const selectedEdition=new URLSearchParams(location.search).get('edition')
  const initial=['21','22'].includes(selectedEdition)?'edition'+selectedEdition:'all'
  const previousFilter=document.querySelector('[data-filter=edition21]')
  previousFilter.hidden=initial!=='edition21'
  let active='',filter=initial,matches=[],displayed=0,lastFocus,loadId=0
  let scale=1,x=0,y=0,lastTap=0,start=null,baseZoom=null
  const points=new Map()
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
  const el=(tag,css,text)=>{
    const node=document.createElement(tag)
    if(css)node.className=css
    if(text)node.textContent=text
    return node
  }
  for(const label of areas)menu.add(new Option(label,label))
  const normalize=s=>s.toLowerCase().replace(/\s+/g,'')
  const findText=Object.fromEntries(keys.map(k=>{
    const c=views[k]
    return [k,normalize([number(c),c.title,c.section,groupOf[c.category],k,c.zone?'室内':'室外',c.level].join(' '))]
  }))
  function renderMore(){
    const frag=document.createDocumentFragment()
    const to=Math.min(matches.length,displayed+24)
    for(let i=displayed;i<to;i++){
      const k=matches[i],c=views[k],a=el('a','frame'),fig=el('figure')
      a.href='#'+k
      a.dataset.key=k
      const im=el('img')
      im.alt=''
      im.loading=i<4?'eager':'lazy'
      im.decoding='async'
      im.src=thumbnail(k)
      im.onerror=()=>{im.onerror=null;im.src=nameOf(k)}
      fig.append(im)
      if(stamp(k))fig.append(el('span','stamp',stamp(k)))
      const label=el('small')
      label.append(el('b','',number(c)),document.createTextNode('　'+groupOf[c.category]))
      a.append(fig,el('strong','',c.title),label)
      frag.append(a)
    }
    grid.append(frag)
    displayed=to
    more.hidden=displayed>=matches.length
    more.textContent='再看 '+Math.min(24,matches.length-displayed)+' 幅'
  }
  function refresh(){
    const words=input.value.toLowerCase().trim().replace(/^(\d{1,3})$/,m=>m.padStart(3,'0')).split(/[\s,，]+/).filter(Boolean)
    if(words.length>1&&/^[a-g]$/.test(words[0])&&words[1].startsWith('楼')){
      words[1]=words[0]+words[1]
      words.shift()
    }
    matches=(filter==='edition22'?edition22:filter==='edition21'?edition21:sortOrder).filter(k=>{
      const c=views[k]
      if(menu.value&&groupOf[c.category]!==menu.value)return false
      if(filter==='picks'&&!featured.includes(k)||filter==='in'&&!c.zone||filter==='out'&&c.zone||filter==='hd'&&c.w<1920)return false
      return words.every(w=>findText[k].includes(w))
    })
    for(const b of all('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===filter))
    $('#count').textContent='共 '+matches.length+' 幅'
    $('.empty').hidden=!!matches.length
    grid.replaceChildren()
    displayed=0
    if(!Object.hasOwn(views,location.hash.slice(1))||active||displayed)renderMore()
  }
  more.onclick=renderMore
  input.oninput=refresh
  menu.onchange=refresh
  function setFilter(value){
    filter=value
    const here=new URL(location.href)
    if(value==='edition21'||value==='edition22')here.searchParams.set('edition',value.slice(7))
    else here.searchParams.delete('edition')
    previousFilter.hidden=value!=='edition21'
    history.replaceState(history.state,'',here.href)
    refresh()
  }
  $('#clear').onclick=()=>{input.value='';menu.value='';setFilter('all')}
  for(const b of all('[data-filter]'))b.onclick=()=>setFilter(b.dataset.filter)
  const home=$('#top')
  window.addEventListener('scroll',()=>{home.hidden=scrollY<innerHeight},{passive:true})
  home.onclick=e=>{e.preventDefault();window.scrollTo({top:0,behavior:'instant'})}
  grid.addEventListener('click',event=>{
    const a=event.target.closest('[data-key]')
    if(!a||event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||event.button!==0)return
    event.preventDefault()
    history.pushState({overlay:true},'',a.getAttribute('href'))
    display(a.dataset.key)
  })
  function align(){
    if(!active)return
    const c=views[active],w=frame.clientWidth,h=frame.clientHeight
    const fit=Math.min(w/c.w,h/c.h)*scale
    const dx=Math.max(0,(c.w*fit-w)/2),dy=Math.max(0,(c.h*fit-h)/2)
    x=clamp(x,-dx,dx);y=clamp(y,-dy,dy)
    shot.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')'
    frame.classList.toggle('enlarged',scale>1)
    $('#zoom use').setAttribute('href',scale>1?'#shrink':'#icon-zoom')
    $('#zoom').setAttribute('aria-label',scale>1?'还原图片':'放大图片')
  }
  function zoomTo(z,cx,cy){
    const rect=frame.getBoundingClientRect()
    z=clamp(z,1,8)
    const factor=z/scale
    x=x*factor+(cx-rect.left-rect.width/2)*(1-factor)
    y=y*factor+(cy-rect.top-rect.height/2)*(1-factor)
    scale=z;align()
  }
  function toggleZoom(point){
    const rect=frame.getBoundingClientRect()
    zoomTo(scale>1?1:(rect.width<650?3:2),point?.clientX??rect.left+rect.width/2,point?.clientY??rect.top+rect.height/2)
  }
  $('#zoom').onclick=()=>toggleZoom()
  frame.addEventListener('wheel',e=>{
    e.preventDefault()
    zoomTo(scale*Math.exp(-e.deltaY*.0017),e.clientX,e.clientY)
  },{passive:false})
  function pair(){
    const [a,b]=Array.from(points.values())
    return {cx:(a.clientX+b.clientX)/2,cy:(a.clientY+b.clientY)/2,dist:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
  }
  frame.onpointerdown=e=>{
    if(e.button!==0)return
    frame.setPointerCapture(e.pointerId)
    points.set(e.pointerId,e)
    if(points.size===1)start={x:e.clientX,y:e.clientY,when:Date.now(),dragged:false}
    else{start=null;lastTap=0;baseZoom=pair()}
  }
  frame.onpointermove=e=>{
    const old=points.get(e.pointerId)
    if(!old)return
    points.set(e.pointerId,e)
    if(points.size===2&&baseZoom){
      const now=pair()
      zoomTo(scale*now.dist/baseZoom.dist,now.cx,now.cy)
      x+=now.cx-baseZoom.cx;y+=now.cy-baseZoom.cy;align();baseZoom=now
    }else if(points.size===1){
      if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>8)start.dragged=true
      if(scale>1){x+=e.clientX-old.clientX;y+=e.clientY-old.clientY;align()}
    }
  }
  function end(e){
    if(!points.delete(e.pointerId))return
    if(points.size<2)baseZoom=null
    if(!points.size&&start&&e.type==='pointerup'){
      const dx=e.clientX-start.x,dy=e.clientY-start.y
      if(scale===1&&Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)change(dx<0?1:-1)
      else if(!start.dragged&&Date.now()-start.when<400){
        if(e.pointerType==='mouse'||Date.now()-lastTap<340){toggleZoom(e);lastTap=0}
        else lastTap=Date.now()
      }
    }
    start=null
  }
  for(const k of ['pointerup','pointercancel','lostpointercapture'])frame.addEventListener(k,end)
  function loadFull(k){
    const ticket=++loadId
    const picture=new Image(),status=$('#imageState')
    status.hidden=false;status.textContent='正在加载大图'
    $('#retry').hidden=true
    picture.onload=()=>{
      if(ticket!==loadId)return
      shot.src=picture.src
      status.hidden=true
      $('#resolution').textContent=picture.naturalWidth+' × '+picture.naturalHeight+(stamp(k)?' · '+stamp(k):' · 高清')
    }
    picture.onerror=()=>{
      if(ticket!==loadId)return
      status.textContent='大图未能加载，请检查网络'
      $('#retry').hidden=false
    }
    picture.src=nameOf(k)
  }
  function display(k){
    if(!Object.hasOwn(views,k))return dismiss()
    if(!active){
      lastFocus=document.activeElement
      box.hidden=false
      document.body.classList.add('open')
      for(const n of all('body>main,body>header,body>footer'))n.inert=true
      $('#close').focus({preventScroll:true})
    }
    active=k
    const c=views[k]
    scale=1;x=0;y=0;points.clear();lastTap=0;start=null
    shot.alt=c.title
    shot.src=thumbnail(k)
    const order=matches.includes(k)?matches:sortOrder
    $('#ordinal').textContent='机位 '+number(c)+' · '+(order.indexOf(k)+1)+' / '+order.length
    $('#imageTitle').textContent=c.title
    $('#resolution').textContent=c.w+' × '+c.h+(stamp(k)?' · '+stamp(k):' · 高清')
    $('#walkHere').href='walk.html#'+k
    if($('#checkHere'))$('#checkHere').href='check.html?view='+encodeURIComponent(k)
    document.title=c.title+' · 北中高清图册'
    $('#aboutImage').setAttribute('aria-expanded','false')
    $('#evidence').hidden=true
    $('#evidence').textContent=c.level+'　'+c.body+(quality[k]==='上版'?' 这幅图沿用早期模型，局部细节可能与当前漫游不同。':quality[k]==='试渲'?' 这幅为低分辨率试渲，可进入漫游查看三维细节。':'')
    $('#prev').hidden=$('#next').hidden=matches.length===1&&matches[0]===active
    align();loadFull(k)
  }
  function dismiss(){
    if(!active)return
    ++loadId
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
    box.hidden=true
    active=''
    document.body.classList.remove('open')
    for(const n of all('body>main,body>header,body>footer'))n.inert=false
    document.title=header
    shot.removeAttribute('src')
    if(!displayed&&matches.length)renderMore()
    if(lastFocus)lastFocus.focus({preventScroll:true})
  }
  function close(){
    if(history.state?.overlay)history.back()
    else {history.replaceState(null,'',location.pathname+location.search);dismiss()}
  }
  function change(n){
    const list=matches.includes(active)?matches:sortOrder
    const k=list[(list.indexOf(active)+n+list.length)%list.length]
    if(k&&k!==active){history.replaceState(history.state,'','#'+k);display(k)}
  }
  $('#aboutImage').onclick=()=>{
    const show=$('#evidence').hidden
    $('#evidence').hidden=!show
    $('#aboutImage').setAttribute('aria-expanded',String(show))
    align()
  }
  $('#close').onclick=close
  $('#retry').onclick=()=>loadFull(active)
  $('#prev').onclick=()=>change(-1)
  $('#next').onclick=()=>change(1)
  $('#shareView').onclick=()=>shareCampus(document.title,location.href)
  if(!document.fullscreenEnabled)$('#full').hidden=true
  $('#full').onclick=()=>{
    const attempt=document.fullscreenElement?document.exitFullscreen():box.requestFullscreen()
    attempt.catch(()=>$('#full').hidden=true)
  }
  window.addEventListener('keydown',e=>{
    if(!active)return
    if(e.key==='Escape')close()
    if(e.key==='ArrowLeft')change(-1)
    if(e.key==='ArrowRight')change(1)
    if(e.key==='+'||e.key==='-'||e.key==='0'){
      const r=frame.getBoundingClientRect()
      zoomTo(e.key==='0'?1:scale*(e.key==='+'?1.5:1/1.5),r.left+r.width/2,r.top+r.height/2)
    }
    if(e.key==='Tab'){
      const f=all('#lightbox button:not([hidden]),#picture,#walkHere')
      const i=f.indexOf(document.activeElement)
      if(e.shiftKey&&i===0){e.preventDefault();f[f.length-1].focus()}
      else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}
    }
  })
  window.addEventListener('resize',align)
  window.addEventListener('hashchange',()=>display(location.hash.slice(1)))
  refresh()
  if(location.hash)display(location.hash.slice(1))
})()
