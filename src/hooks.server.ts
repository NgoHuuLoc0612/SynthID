import type { Handle } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';

// Session cookie name
const SESSION_COOKIE = 'fake-info-session';

const sessionHandler: Handle = async ({ event, resolve }) => {
  // Read or create session ID
  let sessionId = event.cookies.get(SESSION_COOKIE);
  
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    event.cookies.set(SESSION_COOKIE, sessionId, {
      path: '/',
      maxAge: 60 * 60 * 24 * 30, // 30 days
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env['NODE_ENV'] === 'production'
    });
  }
  
  event.locals.sessionId = sessionId;
  
  const response = await resolve(event);
  return response;
};

const corsHandler: Handle = async ({ event, resolve }) => {
  if (event.url.pathname.startsWith('/api/')) {
    const response = await resolve(event);
    response.headers.set('Access-Control-Allow-Origin', '*');
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    return response;
  }
  return resolve(event);
};

export const handle = sequence(sessionHandler, corsHandler);

// App locals type
declare global {
  namespace App {
    interface Locals {
      sessionId: string;
    }
  }
}
