(() => {
  'use strict'
  let hide
  function notice(text) {
    let msg = document.getElementById('share-notice')
    if (!msg) {
      msg = document.createElement('div')
      msg.id = 'share-notice'
      msg.setAttribute('role','status')
      msg.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:max(15vh,90px);background:#102e2ff2;color:white;padding:13px 22px;font:14px/1.5 system-ui,sans-serif;border:1px solid #fff2;box-shadow:0 6px 26px #0002;border-radius:40px;z-index:9999;text-align:center;pointer-events:none;max-width:90vw;width:max-content'
      document.body.append(msg)
    }
    msg.textContent=text
    msg.hidden=false
    clearTimeout(hide)
    hide=setTimeout(()=>msg.hidden=true,2300)
  }
  window.shareCampus = async (title, url) => {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) {
      try { await navigator.share({title,url}); return }
      catch (e) { if (e.name==='AbortError') return }
    }
    try {
      await navigator.clipboard.writeText(url)
      notice('链接已复制，可以发给同学了')
    } catch {
      window.prompt('复制此链接分享给同学',url)
    }
  }
})()
