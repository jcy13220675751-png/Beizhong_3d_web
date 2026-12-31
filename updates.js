(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const {releases,events} = JSON.parse($('archive').textContent)
  const list = releases.flatMap(sec => sec.items.map((item,i) => ({sec,item,i,id:sec.v+'/'+item.key})))
  const choices = new Map(list.map(entry => [entry.id,entry]))
  const urlFor = entry => '#'+entry.id+(entry.section?'/cut':'')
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
  const version = v => releases.find(s => s.v===v)
  const normalize = s => s.toLowerCase().replace(/[\s·.。]/g,'').replace(/栋/g,'楼').replace(/层/g,'楼').replace(/二/g,'2')
  const board=$('canvas'), screen=$('focus'), slider=$('range'), finder=$('searchPlace'), directory=$('items')
  let current, prevList='', method='wipe', generation=0, drag=null, expanded=false
  let lastY=0, lastFocus, entryBefore=''
  const first = releases[0]
  const hashEntry = () => {
    const id=location.hash.slice(1)
    if(sections.has(id))return sections.get(id)
    if(choices.has(id))return choices.get(id)
    const sec=version(id)
    if(sec)return choices.get(sec.v+'/'+sec.items[0].key)
    const key=new URLSearchParams(location.search).get('view')
    return list.find(x=>x.item.key===key) || list[0]
  }
  const deepLink = e => location.origin+location.pathname+urlFor(e)
  function keepIn(container,element,axis){
    const box=container.getBoundingClientRect(),rect=element.getBoundingClientRect()
    if(axis==='x'){
      if(rect.left<box.left)container.scrollLeft-=box.left-rect.left+9
      if(rect.right>box.right)container.scrollLeft+=rect.right-box.right+9
    }else {
      if(rect.top<box.top)container.scrollTop-=box.top-rect.top+5
      if(rect.bottom>box.bottom)container.scrollTop+=rect.bottom-box.bottom+5
    }
  }
  function jump(e,{goTo=false,push=true}={}){
    if(!e)return
    if(push && location.hash!==urlFor(e)){
      history.pushState(null,'',urlFor(e))
    }
    const {sec,item,i}=e
    const change=sec!==current?.sec
    current=e
    document.title=item.title+' · '+sec.v+' 更新日志 · 回到北中'
    if(change){
      $('editionTitle').replaceChildren(make('em',sec.v),document.createTextNode(sec.title))
      $('releaseBody').textContent=sec.body
      $('total').replaceChildren(make('b',sec.n+' 个常规机位'),document.createTextNode(sec.prev?'前版 '+sec.prev+'　→　本版 '+sec.v:'最早可比存档'))
      $('edition').value=sec.v
      for(const a of $('versions').children){
        if(a.dataset.v===sec.v){
          a.setAttribute('aria-current','page')
          keepIn($('versions'),a,'x')
        }else a.removeAttribute('aria-current')
      }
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
    $('description').textContent=split?item.cut.body:item.body
    $('detail').textContent=split?'两版模型按同一范围、同一角度剖切。统一的底座和灯光只用于展示，剖切边界不代表房间的实际边界。':[
      !item.old?'起点存档，仅有本版画面。':item.different?'旧版没有这个取景位置，修改前以「'+item.different+'」作相关参照，机位不同。':
      (item.old.extra||item.new.extra)?(item.old.extra&&item.new.extra?'前后两张均为对应模型的同机位补渲。':'修改前为旧模型的同机位补渲。'):'两图取自同一机位的分版存档。',
      item.quality?'修改前为'+item.quality+'，周边或精度可能与当时的漫游不同。':'',
      sec!==first?'下方入口均通往现版校园。':''
    ].filter(Boolean).join(' ')
    $('number').textContent=(i+1)+' / '+sec.items.length
    const k=encodeURIComponent(item.key)
    $('walkLink').href='walk.html#'+k
    $('albumLink').hidden=item.key.startsWith('lane')
    $('albumLink').href=$('albumLink').hidden?'gallery.html':'gallery.html#'+k
    $('checkLink').href='check.html'+(item.check?'#'+item.check:'?view='+k)
    $('afterLabel').textContent=(item.old?'修改后 ':'起点 ')+sec.v+(split?' · 剖切':item.new.extra?' · 补渲':'')
    $('beforeLabel').textContent=item.old?'修改前 '+sec.prev+(split?' · 剖切':item.different?' · 参照':item.old.extra?' · 补渲':''):''
    syncMode()
    setSlider(e.item.key==='lobby'?39:50)
    if(entryBefore!==urlFor(e)){load();entryBefore=urlFor(e)}
    refill(true)
    if(goTo&&!expanded){
      const rect=screen.getBoundingClientRect()
      if(rect.top<0||rect.top>window.innerHeight*.42)screen.scrollIntoView({block:'start',behavior:'instant'})
    }
  }
  function load(){
    const {sec,item}=current
    const seq=++generation
    const both=[['after',item.new,sec.v],['before',item.old,sec.prev]].filter(([,a])=>a)
    board.style.setProperty('--ratio',item.new.w/item.new.h)
    board.setAttribute('aria-busy','true')
    $('loading').hidden=false
    $('failed').hidden=true
    // Attach both sides together. A delayed image from the previous selection must not leak into the comparison.
    const wait=both.map(async([id,im,v])=>{
      const img=new Image()
      img.alt=v+' 版 · '+(current.section?item.cut.title+' · 结构剖切':id==='before'&&item.different?item.different+' · 参照图':item.title)
      img.id=id
      img.draggable=false
      img.width=im.w;img.height=im.h
      img.src=im.file
      await img.decode()
      if(!img.naturalWidth)throw new Error('empty frame')
      return img
    })
    Promise.all(wait).then(images=>{
      if(seq!==generation)return
      for(const im of images)$(im.id).replaceWith(im)
      if(!item.old)$('before').removeAttribute('src')
      board.setAttribute('aria-busy','false')
      $('loading').hidden=true
    }).catch(()=>{
      if(seq!==generation)return
      board.setAttribute('aria-busy','false')
      $('loading').hidden=true
      $('failed').hidden=false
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
    const can=!!item.old&&!item.different
    const pair=!!item.old&&(!can||method==='parallel')
    $('modes').hidden=!can
    $('presets').hidden=pair||!can
    $('hint').hidden=!$('presets').hidden
    $('hint').textContent=item.old?(item.different?'不同视角 · 并排参照':'同一机位 · 并排对照'):'起点存档'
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
  $('expand').onclick=()=>toggleZoom(!expanded)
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
  const opt=sec=>choices.get(sec.v+'/'+sec.items[0].key)
  function release(sec){
    finder.value=''
    jump(opt(sec))
  }
  function anchor(a,f){
    a.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
      e.preventDefault()
      f()
    })
  }
  for(const sec of releases){
    const a=make('a',sec.v)
    a.href=urlFor(opt(sec));a.dataset.v=sec.v
    a.title=sec.title
    a.setAttribute('aria-label',sec.v+' 版，'+sec.title)
    anchor(a,()=>release(sec))
    $('versions').append(a)
    $('edition').add(new Option(sec.v,sec.v))
  }
  $('edition').onchange=e=>release(version(e.target.value))
  $('selectPlace').onchange=e=>{finder.value='';jump(choices.get(e.target.value))}
  function refill(follow=false){
    const term=normalize(finder.value.trim())
    const code=term?'*'+term:current.sec.v
    if(prevList!==code){
      const matches=list.filter(({sec,item})=>term?normalize([sec.v,item.title,item.key,item.check,item.other?'':item.body].join(' ')).includes(term):sec.v===current.sec.v)
      const extra=make('details')
      extra.append(make('summary','同批重渲的其他机位 · '+matches.filter(x=>x.item.other).length))
      const frag=document.createDocumentFragment()
      let group,done=false
      for(const entry of matches){
        const {sec,item,i,id}=entry
        const a=make('a')
        a.href=urlFor(entry)
        a.dataset.id=id
        if(term&&group!==sec.v){
          group=sec.v
          frag.append(make('div',sec.v+'　'+sec.title,'listtag'))
        }
        const main=!item.other
        if(main){
          const im=new Image()
          im.className='mini';im.alt='';im.loading='lazy';im.decoding='async'
          im.src=sec===first?'img/thumb/'+item.key+'.webp':item.new.file
          a.append(im)
        }else a.append(make('span',String(i+1).padStart(2,'0'),'idx'))
        const name=make('span',item.title)
        name.append(make('small',item.other?'联动重渲':item.cut?'含同位置剖切':!item.old?'起点存档':sec.prev+'　→　'+sec.v))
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
          keepIn(directory,link,'y')
        }
      }else link.removeAttribute('aria-current')
    }
  }
  finder.addEventListener('input',()=>refill())
  $('reset').onclick=()=>{finder.value='';refill(true);finder.focus()}
  for(const [date,title,what]of events){
    const el=make('li')
    el.append(make('span',date),make('strong',title),make('p',what))
    $('eventList').append(el)
  }
  function fromURL(){
    if(['#events','#directory','#focus'].includes(location.hash))return
    const e=hashEntry()
    if(current!==e){finder.value='';jump(e,{push:false})}
  }
  window.addEventListener('hashchange',fromURL)
  window.addEventListener('popstate',fromURL)
  new ResizeObserver(()=>setSlider(slider.value)).observe(board)
  jump(hashEntry(),{push:false})
})()
