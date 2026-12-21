self.addEventListener("push",event=>{
 const {id,expires}=event.data.json()
 if(Date.now()<expires)event.waitUntil(self.registration.showNotification("Tidefolio",{
 body:"A new market review is available. Open Tidefolio to check its status.",tag:id
 }))
})
self.addEventListener("notificationclick",event=>{
 event.notification.close()
 event.waitUntil(clients.openWindow("/alerts"))
})
