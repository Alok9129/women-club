// Account recovery email is separate from booking notifications.
export function integrationStatus(env = process.env) {
  return {
    accountEmail: !!(env.ACCOUNT_EMAIL_API_KEY && env.ACCOUNT_EMAIL_FROM && env.PUBLIC_BASE_URL),
    bookingEmail: false,
    sms: false,
    whatsapp: false,
    onlinePayments: false,
    roadEta: false,
    liveMap: false,
    privateUploads: false,
    inApp: true,
  };
}
