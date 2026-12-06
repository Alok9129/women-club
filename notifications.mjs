// In-app notifications are persisted by Marketplace.notify. External channels
// are explicit adapters and must never report success without provider receipt.
export class UnconfiguredNotificationProvider{
 get capabilities(){return {email:false,sms:false,whatsapp:false}}
 async send(){throw Object.assign(new Error('External booking notifications are not configured'),{status:503})}
}
export function notificationProvider(){return new UnconfiguredNotificationProvider()}
export function integrationStatus(env=process.env){return {accountEmail:!!(env.ACCOUNT_EMAIL_API_KEY&&env.ACCOUNT_EMAIL_FROM&&env.PUBLIC_BASE_URL),bookingEmail:false,sms:false,whatsapp:false,onlinePayments:false,roadEta:false,liveMap:false,privateUploads:false,inApp:true}}
