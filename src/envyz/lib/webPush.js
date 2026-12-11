// Sandbox webPush shim for Present-Envyz.me (never initializes Firebase/FCM)
export const webPushConfigured = () => false;
export async function webPushSupported() {
  return false;
}
export const webPushPermission = () => "default";
export const webPushEnabledHere = () => false;
export async function enableWebPush() {
  return "unsupported";
}
export async function disableWebPush() {}
export async function refreshWebPush() {}
