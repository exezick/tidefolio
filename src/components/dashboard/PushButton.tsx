import {useState,useEffect} from "react"
export default function PushButton(){
 const [enabled,set]=useState(false),[message,status]=useState(""),[busy,wait]=useState(false)
 useEffect(()=>{
 if("serviceWorker" in navigator&&"PushManager" in window)
 navigator.serviceWorker.getRegistration().then(r=>r?.pushManager.getSubscription()).then(s=>set(!!s))
 },[])
 async function toggle(){
 wait(true)
 try{
 if(!("PushManager" in window)||!("serviceWorker" in navigator))throw Error("Use a supported browser on localhost or HTTPS.")
 if(!enabled&&await Notification.requestPermission()!=="granted")throw Error("Allow notifications in your browser’s site settings.")
 await navigator.serviceWorker.register("/alerts.js")
 const reg=await navigator.serviceWorker.ready
 let subscription=await reg.pushManager.getSubscription()
 if(!subscription&&!enabled){
 const {key}=await (await fetch("/api/push")).json()
 subscription=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
 }
 if(subscription){
 const r=await fetch("/api/push",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({subscription,remove:enabled})})
 if(!r.ok){if(!enabled)await subscription.unsubscribe();throw Error("Device registration failed. Check the local server.")}
 if(enabled)await subscription.unsubscribe()
 }
 set(!enabled);status(enabled?"In-app alerts only.":"Browser alerts enabled on this device.")
 }catch(e:any){status(e.message)}finally{wait(false)}
 }
 return <div className="tools"><button disabled={busy} className="on" onClick={toggle}>{enabled?"Disable browser alerts":"Enable browser alerts"}</button><small role="status">{message}</small></div>
}
