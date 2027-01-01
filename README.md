# finalhandler

[![NPM Version][npm-image]][npm-url]
[![NPM Downloads][downloads-image]][downloads-url]
[![Node.js Version][node-image]][node-url]
[![Build Status][github-actions-ci-image]][github-actions-ci-url]
[![Test Coverage][coveralls-image]][coveralls-url]
[![OpenSSF Scorecard Badge][ossf-scorecard-badge]][ossf-scorecard-visualizer]

Node.js function to invoke as the final step to respond to HTTP request.

## This fork

This is [abedmurrar/finalhandler](https://github.com/abedmurrar/finalhandler), a fork of
[pillarjs/finalhandler](https://github.com/pillarjs/finalhandler) used by
[abedmurrar/express](https://github.com/abedmurrar/express). It behaves
exactly as finalhandler 2.1.1 does (a differential test sends random
requests to a real HTTP server, with random errors, options, `NODE_ENV`,
request bodies, rewritten URLs and response state, and compares every byte
the client receives, every call made on the response and every `onerror`
call), but for pages that 2.1.1 can't send. It writes its page where nothing
catches a throw, so a header or status Node refuses there ends the process:

  * a header in the error's `headers` that Node refuses (no value, or a line
    break in it) is left out
  * `Trailer` and `Transfer-Encoding`, which the app may have set before it
    failed, are left out: the page is sent whole, with a `Content-Length`
  * on HTTP/2, the HTTP/1 connection headers (`Keep-Alive`,
    `Proxy-Connection`, `Upgrade`, `HTTP2-Settings`, `TE`) are left out
  * a `res.statusCode` of `NaN` gives a 500

For the same reason it checks again, before it writes the page, that nothing
else answered while the request's body was arriving, such as a timeout.

An error after the response was ended leaves the connection open, where 2.1.1
closed it: that cut the rest of a large response, or the next request on that
connection. A response that isn't ended is still cut.

For a status with no name, such as 499, the page says the status, where
2.1.1's said `undefined`.

It differs from 2.1.1 in how it is built too:

  * strict TypeScript in `src/`, compiled to CommonJS (never ESM-only), with
    a hand-written `index.d.ts` in the shape of `@types/finalhandler`
  * Node.js 22 or newer
  * tests on `node:test`, with 100% coverage

It is not published to npm: abedmurrar/express vendors it.

### The 3.x line

This branch, `3.x`, is for abedmurrar/express 6.x. It is `2.x` with one
breaking change: when the whole request has arrived, the page is written
while the function finalhandler returns runs, where 2.1.1 writes it in the
request's `'end'` event. A request has arrived when it has no body
(HTTP/1 without `Transfer-Encoding` or a non-zero `Content-Length`, or an
HTTP/2 stream the client ended with its headers) or the server has received
all of it (`req.complete`). The bytes sent and the calls made on the
response are the same as 2.1.1's, in the same order; they come before the
function returns. A request whose body is still arriving waits for it, as
in 2.1.1.

What changes for an app: a `req.on('end')` listener now runs after the page
is sent, so one that sets a header throws `ERR_HTTP_HEADERS_SENT`. In
exchange, a 404 skips waiting for an event: about 1.3 µs less per request
in abedmurrar/express. `test/early-write.js` checks when the page is
written, and the differential test compares everything else with 2.1.1.

## Installation

This is a [Node.js](https://nodejs.org/en/) module available through the
[npm registry](https://www.npmjs.com/). Installation is done using the
[`npm install` command](https://docs.npmjs.com/getting-started/installing-npm-packages-locally):

```sh
$ npm install finalhandler
```

(That installs upstream's package. This fork isn't on npm; see "This fork".)

## API

```js
const finalhandler = require('finalhandler')
```

### finalhandler(req, res, [options])

Returns function to be invoked as the final step for the given `req` and `res`.
This function is to be invoked as `fn(err)`. If `err` is falsy, the handler will
write out a 404 response to the `res`. If it is truthy, an error response will
be written out to the `res` or `res` will be terminated if a response has already
started.

When an error is written, the following information is added to the response:

  * The `res.statusCode` is set from `err.status` (or `err.statusCode`). If
    this value is outside the 4xx or 5xx range, it will be set to 500.
  * The `res.statusMessage` is set according to the status code.
  * The body will be the HTML of the status code message if `env` is
    `'production'`, otherwise will be `err.stack`.
  * Any headers specified in an `err.headers` object.

The final handler will also unpipe anything from `req` when it is invoked.

#### options.env

By default, the environment is determined by `NODE_ENV` variable, but it can be
overridden by this option.

#### options.onerror

Provide a function to be called with the `err` when it exists. Can be used for
writing errors to a central location without excessive function generation. Called
as `onerror(err, req, res)`.

## Examples

### always 404

```js
const finalhandler = require('finalhandler')
const http = require('http')

const server = http.createServer((req, res) => {
  const done = finalhandler(req, res)
  done()
})

server.listen(3000)
```

### perform simple action

```js
const finalhandler = require('finalhandler')
const fs = require('fs')
const http = require('http')

const server = http.createServer((req, res) => {
  const done = finalhandler(req, res)

  fs.readFile('index.html', (err, buf) => {
    if (err) return done(err)
    res.setHeader('Content-Type', 'text/html')
    res.end(buf)
  })
})

server.listen(3000)
```

### use with middleware-style functions

```js
const finalhandler = require('finalhandler')
const http = require('http')
const serveStatic = require('serve-static')

const serve = serveStatic('public')

const server = http.createServer((req, res) => {
  const done = finalhandler(req, res)
  serve(req, res, done)
})

server.listen(3000)
```

### keep log of all errors

```js
const finalhandler = require('finalhandler')
const fs = require('fs')
const http = require('http')

const server = http.createServer((req, res) => {
  const done = finalhandler(req, res, { onerror: logerror })

  fs.readFile('index.html', (err, buf) => {
    if (err) return done(err)
    res.setHeader('Content-Type', 'text/html')
    res.end(buf)
  })
})

server.listen(3000)

function logerror (err) {
  console.error(err.stack || err.toString())
}
```

## License

[MIT](LICENSE)

[npm-image]: https://img.shields.io/npm/v/finalhandler.svg
[npm-url]: https://npmjs.org/package/finalhandler
[node-image]: https://img.shields.io/node/v/finalhandler.svg
[node-url]: https://nodejs.org/en/download
[coveralls-image]: https://img.shields.io/coveralls/pillarjs/finalhandler.svg
[coveralls-url]: https://coveralls.io/r/pillarjs/finalhandler?branch=master
[downloads-image]: https://img.shields.io/npm/dm/finalhandler.svg
[downloads-url]: https://npmjs.org/package/finalhandler
[github-actions-ci-image]: https://github.com/pillarjs/finalhandler/actions/workflows/ci.yml/badge.svg
[github-actions-ci-url]: https://github.com/pillarjs/finalhandler/actions/workflows/ci.yml
[ossf-scorecard-badge]: https://api.scorecard.dev/projects/github.com/pillarjs/finalhandler/badge
[ossf-scorecard-visualizer]: https://ossf.github.io/scorecard-visualizer/#/projects/github.com/pillarjs/finalhandler