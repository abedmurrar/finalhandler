// Hand-written, because tsc emits no declarations for a CommonJS
// `module.exports =` file. test/types.ts checks it against src/index.ts.
// The shape is that of @types/finalhandler 1.2 (DefinitelyTyped, MIT), so
// code typed against @types/finalhandler compiles unchanged.

import type { IncomingMessage, ServerResponse } from 'node:http'

export = finalhandler

/**
 * Create a function to invoke as the final step to respond to `req`: with a
 * 404 when it is called with no error, and with an error page when it is
 * called with one.
 */
declare function finalhandler(
  req: IncomingMessage,
  res: ServerResponse,
  options?: finalhandler.Options
): (err?: any) => void

declare namespace finalhandler {
  interface Options {
    /** Used instead of `NODE_ENV`; in `production`, error pages show the status message only. */
    env?: string | undefined
    /** Called with the error, the request and the response, on the next turn of the event loop. */
    onerror?: ((err: any, req: IncomingMessage, res: ServerResponse) => void) | undefined
  }
}
