(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const pair=JSON.parse($('pair').textContent)
  // The page carries one comparison. Older releases live only in the offline archive.
  const imageAt=(v,row)=>({file:'history/v'+v.replaceAll('.','')+'/'+row[0]+'.webp',w:row[1],h:row[2],extra:row[3]===1,thumb:row[4]})
  const visuals=(old,next)=>({old:imageAt(pair.prev,old),new:imageAt(pair.v,next)})
  const cuts=pair.cuts.map(([title,body,o,n])=>({title,body,...visuals(o,n)}))
  const first={v:pair.v,prev:pair.prev,items:pair.items.map(([key,title,o,n,quality,part,category])=>{
    const info=part?{body:part[0],check:part[1],different:part[2],cut:cuts[part[3]]}:{other:true,body:pair.other[category][0],related:pair.other[category][1]}
    return {key,title,quality,...info,...visuals(o,n)}
  })}
  const list=first.items.map((item,i)=>({sec:first,item,i,id:first.v+'/'+item.key}))
  const major=list.filter(e=>!e.item.other).length
  const choices = new Map(list.map(entry => [entry.id,entry]))
  const imagePair=entry=>entry.id+(entry.section?'/cut':'')
  const urlFor = entry => '#'+imagePair(entry)+(entry.closeup?'/detail':'')
  const spots=new Map(list.filter(e=>pair.spots?.[e.item.key]).map(e=>[e.id+'/detail',{...e,closeup:true}]))
  const sections = new Map(list.filter(e=>e.item.cut).map(e=>{
    const {new:next,old}=e.item.cut
    const item={...e.item,old,new:next,quality:'',different:''}
    return [e.id+'/cut',{...e,section:true,item}]
  }))
  const make = (tag,text,cl) => {
    const el=document.createElement(tag)
    if(text) el.textContent=text
    if(cl) el.className=cl
    return el
  }
  const normalize = s => s.toLowerCase().replace(/[\s·.。]/g,'').replace(/栋/g,'楼').replace(/层/g,'楼').replace(/二/g,'2')
  const board=$('canvas'), screen=$('focus'), slider=$('range'), finder=$('searchPlace'), directory=$('items')
  let current, prevList='', method='wipe', generation=0, drag=null, expanded=false
  let lastY=0, lastFocus, entryBefore=''
  function hashEntry(){
    const id=location.hash.slice(1)
    if(sections.has(id))return sections.get(id)
    if(spots.has(id))return spots.get(id)
    if(choices.has(id))return choices.get(id)
    const k=id.includes('/')?id.split('/')[1]:new URLSearchParams(location.search).get('view')
    return choices.get(first.v+'/'+k)||list[0]
  }
  const deepLink = e => location.origin+location.pathname+urlFor(e)
  function keepIn(container,element) {
    const box=container.getBoundingClientRect(),rect=element.getBoundingClientRect()
    if(rect.top<box.top)container.scrollTop-=box.top-rect.top+5
    if(rect.bottom>box.bottom)container.scrollTop+=rect.bottom-box.bottom+5
  }
  function previousNotice(){
    const v=location.hash.slice(1).split('/')[0]
    $('previous').hidden=!(/^\d+(?:\.\d+)+$/.test(v)&&v!==first.v)
  }
  function jump(e,{goTo=false,push=true}={}){
    if(!e)return
    if(push && location.hash!==urlFor(e)){
      history.pushState(null,'',urlFor(e))
    }
    const {sec,item,i}=e
    const change=!current
    current=e
    previousNotice()
    document.title=item.title+' · '+sec.prev+' → '+sec.v+' · 更新日志 · 回到北中'
    if(change){
      const options=$('selectPlace')
      options.replaceChildren()
      let extra
      for(const it of sec.items){
        if(it.other&&!extra){
          extra=make('optgroup')
          extra.label='同批重渲的其他机位'
          options.append(extra)
        }
        const opt=new Option(it.title,sec.v+'/'+it.key)
        ;(it.other?extra:options).append(opt)
      }
    }
    $('selectPlace').value=e.id
    $('where').textContent=item.title
    const split=!!e.section
    $('kind').hidden=!item.cut
    $('plain').href='#'+e.id
    $('cut').href='#'+e.id+'/cut'
    $('kindLabel').textContent=split?item.cut.title+' · 两版取相同范围':item.different?'切换到剖切可对齐两版结构':''
    for(const id of ['plain','cut']){
      if((id==='cut')===split)$(id).setAttribute('aria-current','true')
      else $(id).removeAttribute('aria-current')
    }
    const spot=pair.spots?.[item.key]
    const zoom=!!e.closeup
    $('spotZoom').hidden=split||!spot
    $('spotZoom').setAttribute('aria-pressed',String(zoom))
    $('spotZoom').textContent=zoom?'看全图':'看局部'
    $('spotZoom').title=zoom?'还原完整取景':spot?'放大查看'+spot[3]:''
    board.classList.toggle('closeup',zoom)
    if(zoom){
      const [left,top,scale,subject]=spot
      const shift=v=>-100*Math.min(scale-1,Math.max(0,v/100*scale-.5))+'%'
      board.style.setProperty('--crop','translate('+shift(left)+','+shift(top)+') scale('+scale+')')
    }else board.style.removeProperty('--crop')
    const nearby=choices.get(first.v+'/'+item.related)
    $('related').hidden=!nearby
    if(nearby){
      $('related').href=urlFor(nearby)
      $('related').textContent='换个角度看 · '+nearby.item.title+' ↗'
    }
    $('description').textContent=split?item.cut.body:item.body
    $('detail').textContent=split?'两版模型按同一范围、同一角度剖切。统一的底座和灯光只用于展示，剖切边界不代表房间的实际边界。':[
      zoom?'局部放大 '+spot[2]+' 倍 · '+spot[3]+'。':'',
      item.different?'旧版没有这个取景位置，修改前以「'+item.different+'」作相关参照，机位不同。':
      (item.old.extra||item.new.extra)?(item.old.extra&&item.new.extra?'前后两张均为对应模型的同机位补渲。':'修改前为旧模型的同机位补渲。'):'两图取自同一机位的分版存档。',
      item.quality?'修改前为'+item.quality+'，周边或精度可能与当时的漫游不同。':'',

    ].filter(Boolean).join(' ')
    $('number').textContent=(i+1)+' / '+sec.items.length
    const k=encodeURIComponent(item.key)
    $('walkLink').href='walk.html#'+k
    $('albumLink').hidden=false
    $('albumLink').href=$('albumLink').hidden?'gallery.html':'gallery.html#'+k
    $('checkLink').href='check.html'+(item.check?'#'+item.check:'?view='+k)
    $('afterLabel').textContent='修改后 '+sec.v+(split?' · 剖切':item.new.extra?' · 补渲':'')
    $('beforeLabel').textContent=item.old?'修改前 '+sec.prev+(split?' · 剖切':item.different?' · 参照':item.old.extra?' · 补渲':''):''
    syncMode()
    let start=split?50:item.key==='blueDisc'?54:50
    let focalY=split||!spot?50:spot[1]
    if(zoom){
      const [x,y,z]=spot
      const projected=x*z-Math.min(100*(z-1),Math.max(0,x*z-50))
      focalY=y*z-Math.min(100*(z-1),Math.max(0,y*z-50))
      const added={laneLamp:33,leafLine:17,ringBank:35,boxPole:33,fieldGlow:37,planeDusk:30,darkGuide:29}
      start=added[item.key]??Math.max(20,Math.min(80,projected))
    }
    // Keep the round grip away from the subject even when the focus crop hits an edge.
    board.style.setProperty('--grip',focalY>58?'31%':'85%')
    setSlider(start)
    if(entryBefore!==imagePair(e)){load();entryBefore=imagePair(e)}
    else if(zoom)refine()
    refill(true)
    if(goTo&&!expanded){
      const rect=screen.getBoundingClientRect()
      if(rect.top<0||rect.top>window.innerHeight*.42)screen.scrollIntoView({block:'start',behavior:'instant'})
    }
  }
  const narrow=matchMedia('(max-width: 720px)')
  const canPreview=()=>location.protocol!=='file:'&&!expanded&&!current?.closeup&&narrow.matches
  function refine(){
    if(!current||canPreview()||board.dataset.detail!=='small')return
    load(true)
  }
  function load(upgrade=false){
    const {sec,item}=current
    const seq=++generation
    const both=[['after',item.new,sec.v],['before',item.old,sec.prev]].filter(([,a])=>a)
    const small=canPreview()&&both.every(([,im])=>!!im.thumb)
    board.dataset.detail=small?'small':'full'
    const keep=upgrade===true&&board.dataset.active===imagePair(current)
    board.style.setProperty('--ratio',item.new.w/item.new.h)
    board.setAttribute('aria-busy','true')
    $('loading').hidden=keep
    $('failed').hidden=true
    // Attach both sides together. A delayed image from the previous selection must not leak into the comparison.
    const wait=both.map(async([id,im,v])=>{
      const img=new Image()
      img.alt=v+' 版 · '+(current.section?item.cut.title+' · 结构剖切':id==='before'&&item.different?item.different+' · 参照图':item.title)
      img.id=id
      img.draggable=false
      img.width=im.w;img.height=im.h
      img.fetchPriority='high'
      const preview=im.thumb&&im.file.slice(0,-16)+'-sm-'+im.thumb+'.webp'
      img.src=small?preview:im.file
      try {await img.decode()}
      catch(error) {
        if(!small||seq!==generation)throw error
        img.src=im.file
        await img.decode()
      }
      if(!img.naturalWidth)throw new Error('empty frame')
      return img
    })
    Promise.all(wait).then(images=>{
      if(seq!==generation)return
      for(const im of images)$(im.id).replaceWith(im)
      board.dataset.active=imagePair(current)
      if(!item.old)$('before').removeAttribute('src')
      board.setAttribute('aria-busy','false')
      $('loading').hidden=true
    }).catch(()=>{
      if(seq!==generation)return
      board.setAttribute('aria-busy','false')
      $('loading').hidden=true
      if(keep)board.dataset.detail='small'
      else $('failed').hidden=false
    })
  }
  function setSlider(n){
    const pct=Math.round(Math.min(100,Math.max(0,n)))
    board.style.setProperty('--edge',pct+'%')
    slider.value=pct
    slider.setAttribute('aria-valuetext','修改前 '+pct+'%，修改后 '+(100-pct)+'%')
    board.classList.toggle('leftEdge',pct<Math.min(48,10900/(board.clientWidth||500)))
    board.classList.toggle('rightEdge',pct>100-Math.min(48,10900/(board.clientWidth||500)))
    board.classList.toggle('atEnd',pct===0||pct===100)
    for(const btn of $('presets').children)btn.setAttribute('aria-pressed',Number(btn.dataset.value)===pct)
  }
  function move(e){
    const box=board.getBoundingClientRect()
    setSlider((e.clientX-box.left)*100/box.width)
  }
  slider.addEventListener('pointerdown',e=>{
    if(e.isPrimary===false||e.button!==0)return
    drag=e.pointerId
    slider.setPointerCapture(e.pointerId)
    e.preventDefault()
    slider.focus({preventScroll:true})
    move(e)
  })
  slider.addEventListener('pointermove',e=>{if(drag===e.pointerId)move(e)})
  slider.addEventListener('pointerup',e=>{if(drag===e.pointerId){move(e);drag=null}})
  slider.addEventListener('lostpointercapture',()=>drag=null)
  slider.addEventListener('input',()=>setSlider(Number(slider.value)))
  $('presets').onclick=e=>{if(e.target.matches('button'))setSlider(Number(e.target.dataset.value))}
  function syncMode(){
    const {item}=current
    const can=!item.different
    const pair=!can||method==='parallel'
    $('modes').hidden=!can
    $('presets').hidden=pair||!can
    $('hint').hidden=!$('presets').hidden
    $('hint').textContent=item.different?'不同视角 · 并排参照':'同一机位 · 并排对照'
    board.classList.toggle('showBoth',pair)
    board.classList.toggle('single',!item.old)
    for(const id of ['wipe','parallel'])$(id).setAttribute('aria-pressed',method===id)
  }
  for(const id of ['wipe','parallel'])$(id).onclick=()=>{
    method=id;syncMode()
    if(id==='wipe')setSlider(50)
  }
  function toggleZoom(on){
    if(on===expanded)return
    expanded=on
    if(on)refine()
    const btn=$('expand')
    if(on){lastY=scrollY;lastFocus=document.activeElement}
    document.documentElement.classList.toggle('magnified',on)
    screen.classList.toggle('big',on)
    if(on){screen.setAttribute('role','dialog');screen.setAttribute('aria-modal','true')}
    else{screen.removeAttribute('role');screen.removeAttribute('aria-modal')}
    btn.title=on?'退出放大':'放大对比'
    btn.setAttribute('aria-label',btn.title)
    btn.setAttribute('aria-pressed',on)
    btn.querySelector('use').setAttribute('href',on?'#close':'#magnify')
    for(const el of document.querySelectorAll('body>header,body>footer,main>:not(.columns),#directory'))el.inert=on
    if(on)btn.focus({preventScroll:true})
    else{
      scrollTo({top:lastY,behavior:'instant'})
      ;(lastFocus||btn).focus({preventScroll:true})
    }
    setSlider(slider.value)
  }
  narrow.addEventListener('change',refine)
  $('expand').onclick=()=>toggleZoom(!expanded)
  $('spotZoom').onclick=()=>jump(current.closeup?choices.get(current.id):spots.get(current.id+'/detail'))
  anchor($('related'),()=>{
    finder.value=''
    jump(choices.get(first.v+'/'+current.item.related),{goTo:true})
  })
  anchor($('plain'),()=>jump(choices.get(current.id)))
  anchor($('cut'),()=>jump(sections.get(current.id+'/cut')))
  $('retry').onclick=load
  $('copy').onclick=()=>window.shareCampus(current.item.title+' · '+current.sec.v+' 版对比',deepLink(current))
  function step(by){
    const {sec,i}=current
    const rows=sec.items
    const j=(i+by+rows.length)%rows.length
    jump(choices.get(sec.v+'/'+rows[j].key),{goTo:false})
  }
  $('prev').onclick=()=>step(-1)
  $('next').onclick=()=>step(1)
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&expanded){e.preventDefault();toggleZoom(false);return}
    if(e.target.matches('select,input')||e.shiftKey||e.metaKey||e.ctrlKey||e.altKey)return
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
  })
  function anchor(a,f){
    a.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
      e.preventDefault()
      f()
    })
  }
  // Load a single small contact sheet when the actual directory becomes visible.
  const showSheet=()=>directory.style.setProperty('--sheet','url("'+pair.sheet+'")')
  if('IntersectionObserver' in window) {
    const visible=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)) {showSheet();visible.disconnect()}
    })
    visible.observe(directory)
  } else {showSheet()}
  $('selectPlace').onchange=e=>{finder.value='';jump(choices.get(e.target.value))}
  function refill(follow=false){
    const term=normalize(finder.value.trim())
    const code=term?'*'+term:current.sec.v
    if(prevList!==code){
      const matches=list.filter(({sec,item})=>term?normalize([sec.v,item.title,item.key,item.check,pair.spots?.[item.key]?.[3]||'',item.other?'':item.body].join(' ')).includes(term):sec.v===current.sec.v)
      const extra=make('details')
      extra.append(make('summary','同批重渲的其他机位 · '+matches.filter(x=>x.item.other).length))
      const frag=document.createDocumentFragment()
      let done=false
      for(const entry of matches){
        const {sec,item,i,id}=entry
        const a=make('a')
        a.href=urlFor(entry)
        a.dataset.id=id
        const main=!item.other
        if(main){
          const im=make('span','','mini')
          im.setAttribute('aria-hidden','true')
          im.style.backgroundPosition='0 '+(100*i/Math.max(1,major-1))+'%'
          a.append(im)
        }else a.append(make('span',String(i+1).padStart(2,'0'),'idx'))
        const name=make('span',item.title)
        name.append(make('small',item.other?'联动重渲':item.body.startsWith('本次新增取景')?'新增取景 · 主体沿用':item.cut?'含同位置剖切':item.old.extra?'同机位补渲':'同机位对比'))
        a.append(name)
        anchor(a,()=>jump(entry,{goTo:true}))
        if(main||term)frag.append(a)
        else {
          if(!done){frag.append(extra);done=true}
          extra.append(a)
        }
      }
      directory.replaceChildren(frag)
      directory.scrollTop=0
      $('empty').hidden=!!matches.length
      $('count').textContent=term?matches.length+' 个结果':matches.length+' 个视角'
      prevList=code
    }
    for(const link of directory.querySelectorAll('a')){
      if(link.dataset.id===current.id){
        link.setAttribute('aria-current','true')
        if(follow){
          if(link.parentNode.tagName==='DETAILS')link.parentNode.open=true
          keepIn(directory,link)
        }
      }else link.removeAttribute('aria-current')
    }
  }
  finder.addEventListener('input',()=>refill())
  $('reset').onclick=()=>{finder.value='';refill(true);finder.focus()}
  function fromURL(){
    if(['#directory','#focus'].includes(location.hash))return
    previousNotice()
    const e=hashEntry()
    if(current!==e){finder.value='';jump(e,{push:false})}
  }
  window.addEventListener('hashchange',fromURL)
  window.addEventListener('popstate',fromURL)
  new ResizeObserver(()=>setSlider(slider.value)).observe(board)
  jump(hashEntry(),{push:false})
})()
