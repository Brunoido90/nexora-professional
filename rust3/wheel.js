(() => {
 let active=false,delta=0,time=0
 const post=window.ipc.postMessage.bind(window.ipc)
 window.addEventListener('nexora-lens',e=>{active=!!e.detail;delta=0})
 window.addEventListener('DOMContentLoaded',()=>post('lens-ready'),{once:true})
 window.addEventListener('wheel',e=>{
  if(!active||!e.isTrusted||e.ctrlKey||e.shiftKey||!e.deltaY)return
  e.preventDefault()
  e.stopImmediatePropagation()
  if(e.timeStamp-time>250||delta*e.deltaY<0)delta=0
  time=e.timeStamp
  delta+=e.deltaMode?Math.sign(e.deltaY)*100:e.deltaY
  if(Math.abs(delta)>=50){post(delta<0?'larger':'smaller');delta=0}
 },{capture:true,passive:false})
})()
