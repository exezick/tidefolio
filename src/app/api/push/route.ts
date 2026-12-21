import {deviceId,keys} from "@/server/push"
import {db} from "@/server/db"
import {z} from "zod"
export async function GET(){
 return Response.json({key:(await keys()).publicKey})
}
export async function POST(req:Request){
 if(req.headers.get("origin")!==new URL(req.url).origin || req.headers.get("content-type")!=="application/json")return new Response(null,{status:403})
 const data=z.object({remove:z.boolean(),subscription:z.object({
 endpoint:z.string().max(4096).regex(/^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\/[a-zA-Z0-9_:\-/.=]+$/),
 keys:z.object({auth:z.string().max(128),p256dh:z.string().max(256)})
 })}).safeParse(await req.json())
 if(!data.success)return new Response(null,{status:400})
 const {subscription,remove}=data.data,id=deviceId(subscription.endpoint)
 if(remove)await db.$executeRaw`DELETE FROM Monitor WHERE kind='device' AND id=${id}`
 else{
 const payload=JSON.stringify({subscription})
 await db.$executeRaw`INSERT INTO Monitor(id,kind,symbol,payload) VALUES(${id},'device','ALL',${payload}) ON DUPLICATE KEY UPDATE payload=${payload}`
 }
 return Response.json({ok:true})
}
