3.0.0-fork.0 / unreleased
=========================

  * The 3.x line, for abedmurrar/express 6.x: `2.x` with one breaking change
  * When the whole request has arrived (no body, or `req.complete`), write the
    page while the returned function runs, not in the request's `'end'` event;
    a `req.on('end')` listener now runs after the page is sent
  * A request whose body is still arriving waits for it, as before
  * A request that claims HTTP/2 in its request line, on an HTTP/1 server, is
    answered as one of HTTP/1.1, as in 2.x

2.1.2-fork.0 / unreleased
=========================

  * Fork of finalhandler 2.1.1 at abedmurrar/finalhandler, with the same behaviour
    (pillarjs/finalhandler, by Douglas Christopher Wilson and contributors, MIT License)
  * Strict TypeScript in `src/`, compiled to CommonJS, with hand-written `index.d.ts`
    in the shape of `@types/finalhandler`
  * `import` sees the same names as in 2.1.1 (no `__esModule`)
  * Requires Node.js 22 or newer
  * No `var`: `const` and `let` (Biome's `noVar` rule)
  * Tests on `node:test` (2.1.1's suite, against HTTP/1.1 and HTTP/2), plus a
    differential test against finalhandler 2.1.1 on random requests to a real server
  * fix: the error page shows the status code where it has no message and the
    status has no name (such as 499), where 2.1.1 showed `undefined`
    (upstream's unreleased commit 55e9f2c9, by Johnny J. Huirilef Millán,
    upstream PR 170, with its test)
  * fix: the error page is sent when the error's `headers` have one that Node
    refuses (no value, a line break, a name with a space), without that header.
    2.1.1 threw while it wrote the page, where no handler catches it: the client
    got no answer and the process ended
  * fix: the error page leaves out `Trailer` and `Transfer-Encoding`, which a
    handler that fails before it streams may have set. The page has a
    `Content-Length`: Node throws for a `Trailer` with it, which also ended the
    process, and clients refuse it with a `Transfer-Encoding`
  * fix: the page isn't written when something else answered while the request's
    body was arriving, such as a timeout. 2.1.1 threw there too, which ended the
    process (upstream's open PR 163, by hata6502, with its test)
  * fix: an error after the response was ended no longer closes the connection,
    which cut what was still being sent of a large response, or the next request
    on that connection. A response that has started but isn't ended is still cut,
    so the client can tell that it failed
  * fix: the 404 and error pages are sent on a server with Node's
    `optimizeEmptyRequests` option (24.12). A request without a body starts out
    ended there and never emits `end`, which 2.1.1 waited for: no answer at all
  * perf: a header is removed only when it is set: Node deletes the property of
    one that isn't too, about 1,500 instructions each
  * fix: a response made by hand without `hasHeader`, as in a test without a
    server, gets its page again: only Node's own `removeHeader` is asked first
    whether the header is set
  * fix: a `res.statusCode` of `NaN` (`Number()` of something that isn't a number)
    gives a 500. 2.1.1 passed it to Node, which throws for it where no handler
    catches it: the client got no answer and the process ended
  * CI: Node.js 22, 24 and 26 on Linux and Windows, 100% coverage
  * On HTTP/2, the error page leaves out `Keep-Alive`, `Proxy-Connection`,
    `Transfer-Encoding`, `Upgrade`, `HTTP2-Settings` and `TE` (RFC 9113
    section 8.2.2) when the app or the error set them. Node throws
    ERR_HTTP2_INVALID_CONNECTION_HEADERS for them when the page is sent,
    where no handler catches it, which ended the process (test/http2.js)
  * The error page skips `replaceAll()` for a line break or a double space the
    message doesn't have (a 404 message has neither): `replaceAll()` with a
    string scans as slowly when nothing matches, about 140 ns for both on
    Node 24, against about 20 ns for two `includes()`. The page is the same

v2.1.1. / 2025-12-01
==================

* update engines field in the package.json to reflect the current compatibility (Node <18). See: 2.0.0
* Minor changes (package metadata)

v2.1.0 / 2025-03-05
==================

  * deps: 
    * use caret notation for dependency versions
    * encodeurl@^2.0.0
    * debug@^4.4.0
  * remove `ServerResponse.headersSent` support check
  * remove setImmediate support check
  * update test dependencies
  * remove unnecessary devDependency `safe-buffer`
  * remove `unpipe` package and use native `unpipe()` method
  * remove unnecessary devDependency `readable-stream`
  * refactor: use object spread to copy error headers
  * refactor: use replaceAll instead of replace with a regex
  * refactor: replace setHeaders function with optimized inline header setting

v2.0.0 / 2024-09-02
==================

  * drop support for node <18
  * ignore status message for HTTP/2 (#53) 

v1.3.1 / 2024-09-11
==================

  * deps: encodeurl@~2.0.0

v1.3.0 / 2024-09-03
==================

  * ignore status message for HTTP/2 (#53)

v1.2.1 / 2024-09-02
==================

  * Gracefully handle when handling an error and socket is null

1.2.0 / 2022-03-22
==================

  * Remove set content headers that break response
  * deps: on-finished@2.4.1
  * deps: statuses@2.0.1
    - Rename `425 Unordered Collection` to standard `425 Too Early`

1.1.2 / 2019-05-09
==================

  * Set stricter `Content-Security-Policy` header
  * deps: parseurl@~1.3.3
  * deps: statuses@~1.5.0

1.1.1 / 2018-03-06
==================

  * Fix 404 output for bad / missing pathnames
  * deps: encodeurl@~1.0.2
    - Fix encoding `%` as last character
  * deps: statuses@~1.4.0

1.1.0 / 2017-09-24
==================

  * Use `res.headersSent` when available

1.0.6 / 2017-09-22
==================

  * deps: debug@2.6.9

1.0.5 / 2017-09-15
==================

  * deps: parseurl@~1.3.2
    - perf: reduce overhead for full URLs
    - perf: unroll the "fast-path" `RegExp`

1.0.4 / 2017-08-03
==================

  * deps: debug@2.6.8

1.0.3 / 2017-05-16
==================

  * deps: debug@2.6.7
    - deps: ms@2.0.0

1.0.2 / 2017-04-22
==================

  * deps: debug@2.6.4
    - deps: ms@0.7.3

1.0.1 / 2017-03-21
==================

  * Fix missing `</html>` in HTML document
  * deps: debug@2.6.3
    - Fix: `DEBUG_MAX_ARRAY_LENGTH`

1.0.0 / 2017-02-15
==================

  * Fix exception when `err` cannot be converted to a string
  * Fully URL-encode the pathname in the 404 message
  * Only include the pathname in the 404 message
  * Send complete HTML document
  * Set `Content-Security-Policy: default-src 'self'` header
  * deps: debug@2.6.1
    - Allow colors in workers
    - Deprecated `DEBUG_FD` environment variable set to `3` or higher
    - Fix error when running under React Native
    - Use same color for same namespace
    - deps: ms@0.7.2

0.5.1 / 2016-11-12
==================

  * Fix exception when `err.headers` is not an object
  * deps: statuses@~1.3.1
  * perf: hoist regular expressions
  * perf: remove duplicate validation path

0.5.0 / 2016-06-15
==================

  * Change invalid or non-numeric status code to 500
  * Overwrite status message to match set status code
  * Prefer `err.statusCode` if `err.status` is invalid
  * Set response headers from `err.headers` object
  * Use `statuses` instead of `http` module for status messages
    - Includes all defined status messages

0.4.1 / 2015-12-02
==================

  * deps: escape-html@~1.0.3
    - perf: enable strict mode
    - perf: optimize string replacement
    - perf: use faster string coercion

0.4.0 / 2015-06-14
==================

  * Fix a false-positive when unpiping in Node.js 0.8
  * Support `statusCode` property on `Error` objects
  * Use `unpipe` module for unpiping requests
  * deps: escape-html@1.0.2
  * deps: on-finished@~2.3.0
    - Add defined behavior for HTTP `CONNECT` requests
    - Add defined behavior for HTTP `Upgrade` requests
    - deps: ee-first@1.1.1
  * perf: enable strict mode
  * perf: remove argument reassignment

0.3.6 / 2015-05-11
==================

  * deps: debug@~2.2.0
    - deps: ms@0.7.1

0.3.5 / 2015-04-22
==================

  * deps: on-finished@~2.2.1
    - Fix `isFinished(req)` when data buffered

0.3.4 / 2015-03-15
==================

  * deps: debug@~2.1.3
    - Fix high intensity foreground color for bold
    - deps: ms@0.7.0

0.3.3 / 2015-01-01
==================

  * deps: debug@~2.1.1
  * deps: on-finished@~2.2.0

0.3.2 / 2014-10-22
==================

  * deps: on-finished@~2.1.1
    - Fix handling of pipelined requests

0.3.1 / 2014-10-16
==================

  * deps: debug@~2.1.0
    - Implement `DEBUG_FD` env variable support

0.3.0 / 2014-09-17
==================

  * Terminate in progress response only on error
  * Use `on-finished` to determine request status

0.2.0 / 2014-09-03
==================

  * Set `X-Content-Type-Options: nosniff` header
  * deps: debug@~2.0.0

0.1.0 / 2014-07-16
==================

  * Respond after request fully read
    - prevents hung responses and socket hang ups
  * deps: debug@1.0.4

0.0.3 / 2014-07-11
==================

  * deps: debug@1.0.3
    - Add support for multiple wildcards in namespaces

0.0.2 / 2014-06-19
==================

  * Handle invalid status codes

0.0.1 / 2014-06-05
==================

  * deps: debug@1.0.2

0.0.0 / 2014-06-05
==================

  * Extracted from connect/express
