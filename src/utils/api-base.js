const configuredApiBase = (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
const localApiBase = /^https?:\/\/(?:localhost|127(?:\.\d{1,3}){3}|\[::1\])(?::\d+)?(?:\/.*)?$/i;

export const API_BASE = process.env.NODE_ENV === 'production' && localApiBase.test(configuredApiBase)
  ? '' : configuredApiBase;
