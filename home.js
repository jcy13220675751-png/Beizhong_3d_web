(() => {
  const $ = s => document.querySelector(s)
  const slides = [
    ['cityAir','南门上空 · 校园中轴'],['door','黄河八路 · 南校门'],['axis','中轴广场 · 图书楼'],
    ['class','课桌之间 · 望向黑板'],['river','从桥上看 · 河岸']
  ]
  let current=0, request=0
  async function step(n) {
    const token=++request
    current=(current+n+slides.length)%slides.length
    const [key,name]=slides[current]
    const img=new Image()
    img.id='heroImage'
    img.alt=name
    img.sizes='100vw'
    img.srcset='covers/'+key+'-1080.webp?v=220 1080w, covers/'+key+'-1920.webp?v=220 1920w'
    img.src='covers/'+key+'-1920.webp?v=220'
    try { await img.decode() }
    catch {
      img.removeAttribute('srcset')
      img.src='img/thumb/'+key+'.webp?v=220'
      try { await img.decode() } catch { return }
    }
    if(token!==request)return
    const old=$('#heroImage')
    old.removeAttribute('id')
    old.after(img)
    if(img.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
      img.animate([{opacity:0},{opacity:1}],{duration:360,easing:'ease-out'}).finished.then(()=>old.remove())
    }else old.remove()
    $('#index').textContent='0'+(current+1)
    $('#spot').href='gallery.html#'+key
    $('#place').textContent=name
    $('#go').href='walk.html#'+key
  }
  document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>step(Number(b.dataset.step)))
  $('.share-button').onclick=()=>shareCampus(document.title,new URL('./',location.href).href)
  let finger
  const cover=$('.cover')
  cover.addEventListener('touchstart',e=>finger=e.touches.length===1?e.touches[0]:null,{passive:true})
  cover.addEventListener('touchend',e=>{
    if(!finger)return
    const p=e.changedTouches[0],dx=p.clientX-finger.clientX,dy=p.clientY-finger.clientY
    finger=null
    if(Math.abs(dx)>55&&Math.abs(dy)<Math.abs(dx)*0.5) step(dx>0?-1:1)
  },{passive:true})
})()
