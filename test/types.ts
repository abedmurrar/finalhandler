// The hand-written index.d.ts and the implementation's types must describe
// the same module: each is assignable to the other, and the implementation
// is assignable to its public type.
import type { IncomingMessage, ServerResponse } from 'node:http'
import finalhandler = require('..')
import implementation = require('../src/index')
import type { FinalHandler } from '../src/index'

const declared: FinalHandler = finalhandler
const implemented: typeof finalhandler = null as unknown as FinalHandler
const checked: FinalHandler = implementation
void [declared, implemented, checked]

// what @types/finalhandler users write
declare const req: IncomingMessage
declare const res: ServerResponse
const done: (err?: unknown) => void = finalhandler(req, res)
done()
done(new Error('boom'))
finalhandler(req, res, { env: 'production' })
finalhandler(req, res, {
  onerror: (err: Error, request: IncomingMessage, response: ServerResponse) => {
    void [err, request, response]
  }
})
const options: finalhandler.Options = { env: undefined, onerror: undefined }
finalhandler(req, res, options)

// @ts-expect-error a request first
finalhandler(res)
// @ts-expect-error env is a string
finalhandler(req, res, { env: 1 })
// @ts-expect-error onerror is a function
finalhandler(req, res, { onerror: 'log' })
// @ts-expect-error it returns a function
const notString: string = finalhandler(req, res)
void notString
