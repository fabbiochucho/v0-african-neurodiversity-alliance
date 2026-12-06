// The IMOYE app also runs in a browser (for iPhone), at this one address.
// It is the only other site allowed to call /api/imoye/notify from a browser.
// Its sign-in screen runs ANDA's Cloudflare security check itself, so the
// address is also on that check's allowed hostnames in Cloudflare.
export const IMOYE_WEB_ORIGIN = "https://imoye-app.expo.app"
