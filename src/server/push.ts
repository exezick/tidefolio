import * as push from "web-push"
import {createHash} from "node:crypto"
import {records,save,scan} from "./feed"
import {db} from "./db"

export async function keys(){
 let [pair]=await records("vapid")
 if(!pair){
   await save("vapid","vapid","ALL",push.generateVAPIDKeys())
   ;[pair]=await records("vapid")
 }
 return pair
}
export const deviceId=(url:string)=>"device-"+createHash("sha256").update(url).digest("hex")
export async function deliver(feed:Awaited<ReturnType<typeof scan>>){
 const signals=feed.rows.flatMap(r=>r.signal?[r.signal]:[])
 if(!signals.length)return
 const devices=await records("device")
 if(!devices.length)return
 const {privateKey,publicKey}=await keys()
 const events=await records("alert")
 for(const signal of signals){
 const event=events.find(e=>e.id===signal.id)
 if(!event||event.read||Date.now()-Date.parse(event.created)>120000)continue
 for(const device of devices){
 if(Date.now()>=signal.expires||Date.now()-feed.at>20000)return
 const id=signal.id+"-"+device.id
 if(!await save(id,"delivery",event.symbol,{status:"pending"}))continue
 let status="sent"
 try{
 await push.sendNotification(device.subscription,JSON.stringify({id:signal.id,expires:signal.expires}),{
 TTL:Math.min(30,Math.floor((signal.expires-Date.now())/1000)),timeout:7000,
 vapidDetails:{subject:process.env.VAPID_SUBJECT||"https://localhost:3002",publicKey,privateKey}})
 }catch(e:any){
 status="failed"
 if([404,410].includes(e.statusCode))await db.$executeRaw`DELETE FROM Monitor WHERE kind='device' AND id=${device.id}`
 }
 await db.$executeRaw`UPDATE Monitor SET payload=${JSON.stringify({status})} WHERE id=${id}`
 }
 }
}
