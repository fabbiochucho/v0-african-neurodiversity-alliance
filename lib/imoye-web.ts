// The IMOYE app also runs in a browser (for iPhone), at this one address.
// It is the only other site allowed to show ANDA's security-check page in a
// frame (lib/csp.ts, next.config.mjs), to be handed the check's result
// (app/imoye/captcha) and to call /api/imoye/notify from a browser.
export const IMOYE_WEB_ORIGIN = "https://imoye-app.expo.app"
export const IMOYE_CAPTCHA_PATH = "/imoye/captcha"
