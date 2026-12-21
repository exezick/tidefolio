const {spawn}=require('node:child_process')
const path=require('node:path')
const net=require('node:net')
process.chdir(path.resolve(__dirname,'..'))
const children=new Set()
function supervise(args){
 const child=spawn(process.execPath,args,{windowsHide:true,stdio:'ignore'})
 children.add(child)
 child.once('exit',()=>{
   children.delete(child)
   setTimeout(()=>supervise(args),15000)
 })
}
function ready(port){
 return new Promise(resolve=>{
  const s=net.connect(port,'127.0.0.1')
  s.once('connect',()=>{s.destroy();resolve(true)})
  s.once('error',()=>resolve(false))
 })
}
async function launch(){
 if(!await ready(3306))return setTimeout(launch,5000)
 if(!await ready(3002))supervise([require.resolve('next/dist/bin/next'),'start','-H','127.0.0.1','-p','3002'])
 supervise(['--import','tsx','src/workers/index.ts'])
 async function open(){
  try{
   const res=await fetch('http://127.0.0.1:3002/api/positions',{signal:AbortSignal.timeout(5000)})
   if(res.ok&&Array.isArray(await res.json())){
    spawn('explorer.exe',['http://localhost:3002/dashboard'],{windowsHide:true,stdio:'ignore'})
    return
   }
  }catch{}
  setTimeout(open,3000)
 }
 open()
}
// Only one sign-in launcher can own this local socket.
net.createServer(s=>s.destroy()).once('error',()=>process.exit(1)).listen(43002,'127.0.0.1',launch)
