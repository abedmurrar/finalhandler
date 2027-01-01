// finalhandler 2.1.1's test suite, on node:test instead of mocha (the
// tests are unchanged), against HTTP/1.1 and HTTP/2 servers. Not in strict
// mode, as upstream's: "should not throw when socket is null" assigns
// `req.socket`, which an HTTP/2 request has only a getter for.

const { describe, it } = require('node:test')
const { Buffer } = require('node:buffer')
const finalhandler = require('..')
const http = require('http')
const { Readable } = require('node:stream')

const utils = require('./support/utils')

const assert = utils.assert
const createError = utils.createError
const createHTTPServer = utils.createHTTPServer
const createHTTP2Server = utils.createHTTP2Server
const createSlowWriteStream = utils.createSlowWriteStream
const rawrequest = utils.rawrequest
const rawrequestHTTP2 = utils.rawrequestHTTP2
const request = utils.request
const shouldHaveStatusMessage = utils.shouldHaveStatusMessage
const shouldNotHaveBody = utils.shouldNotHaveBody
const shouldNotHaveHeader = utils.shouldNotHaveHeader

const topDescribe = function (type, createServer) {
  const wrapper = function wrapper(req) {
    if (type === 'http2') {
      return req.http2()
    }

    return req
  }

  describe('headers', function () {
    it('should ignore err.headers without status code', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('oops!', {
              headers: { 'X-Custom-Header': 'foo' }
            })
          )
        ).get('/')
      )
        .expect(shouldNotHaveHeader('X-Custom-Header'))
        .expect(500, done)
    })

    it('should ignore err.headers with invalid res.status', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('oops!', {
              headers: { 'X-Custom-Header': 'foo' },
              status: 601
            })
          )
        ).get('/')
      )
        .expect(shouldNotHaveHeader('X-Custom-Header'))
        .expect(500, done)
    })

    it('should ignore err.headers with invalid res.statusCode', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('oops!', {
              headers: { 'X-Custom-Header': 'foo' },
              statusCode: 601
            })
          )
        ).get('/')
      )
        .expect(shouldNotHaveHeader('X-Custom-Header'))
        .expect(500, done)
    })

    it('should include err.headers with err.status', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('oops!', {
              headers: { 'X-Custom-Header': 'foo=500', 'X-Custom-Header2': 'bar' },
              status: 500
            })
          )
        ).get('/')
      )
        .expect('X-Custom-Header', 'foo=500')
        .expect('X-Custom-Header2', 'bar')
        .expect(500, done)
    })

    it('should include err.headers with err.statusCode', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('too many requests', {
              headers: { 'Retry-After': '5' },
              statusCode: 429
            })
          )
        ).get('/')
      )
        .expect('Retry-After', '5')
        .expect(429, done)
    })

    it('should ignore err.headers when not an object', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('oops!', {
              headers: 'foobar',
              statusCode: 500
            })
          )
        ).get('/')
      ).expect(500, done)
    })

    // Not in finalhandler 2.1.1, which threw while it wrote the page
    it('should leave out a header that Node refuses', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('oops!', {
              headers: { 'X-Line-Break': 'a\nb', 'X-None': undefined, 'not a name': 'x', 'Retry-After': '5' },
              status: 503
            })
          )
        ).get('/')
      )
        .expect(shouldNotHaveHeader('X-Line-Break'))
        .expect(shouldNotHaveHeader('X-None'))
        .expect('Retry-After', '5')
        .expect(503, /oops!/, done)
    })

    // Not in finalhandler 2.1.1: Node throws for the first, and clients refuse
    // a response with the second and a Content-Length
    it('should leave out Trailer and Transfer-Encoding', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('oops!', {
              headers: { Trailer: 'X-Checksum', 'Transfer-Encoding': 'chunked' },
              status: 503
            })
          )
        ).get('/')
      )
        .expect(shouldNotHaveHeader('Trailer'))
        .expect(shouldNotHaveHeader('Transfer-Encoding'))
        .expect('Content-Length', /^\d+$/)
        .expect(503, /oops!/, done)
    })
  })

  describe('status code', function () {
    it('should 404 on no error', function (_t, done) {
      wrapper(request(createServer()).get('/')).expect(404, done)
    })

    it('should 500 on error', function (_t, done) {
      wrapper(request(createServer(createError())).get('/')).expect(500, done)
    })

    it('should use err.statusCode', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('nope', {
              statusCode: 400
            })
          )
        ).get('/')
      ).expect(400, done)
    })

    it('should ignore non-error err.statusCode code', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('created', {
              statusCode: 201
            })
          )
        ).get('/')
      ).expect(500, done)
    })

    it('should ignore non-numeric err.statusCode', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('oops', {
              statusCode: 'oh no'
            })
          )
        ).get('/')
      ).expect(500, done)
    })

    it('should use err.status', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('nope', {
              status: 400
            })
          )
        ).get('/')
      ).expect(400, done)
    })

    it('should use err.status over err.statusCode', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('nope', {
              status: 400,
              statusCode: 401
            })
          )
        ).get('/')
      ).expect(400, done)
    })

    it('should set status to 500 when err.status < 400', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('oops', {
              status: 202
            })
          )
        ).get('/')
      ).expect(500, done)
    })

    it('should set status to 500 when err.status > 599', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('oops', {
              status: 601
            })
          )
        ).get('/')
      ).expect(500, done)
    })

    it('should use err.statusCode over invalid err.status', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('nope', {
              status: 50,
              statusCode: 410
            })
          )
        ).get('/')
      ).expect(410, done)
    })

    it('should ignore non-error err.status code', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('created', {
              status: 201
            })
          )
        ).get('/')
      ).expect(500, done)
    })

    it('should ignore non-numeric err.status', function (_t, done) {
      wrapper(
        request(
          createServer(
            createError('oops', {
              status: 'oh no'
            })
          )
        ).get('/')
      ).expect(500, done)
    })
  })

  // http2 does not support status message
  const describeStatusMessage =
    !/statusMessage/.test(http.IncomingMessage.toString()) || type === 'http2' ? describe.skip : describe

  describeStatusMessage('status message', function () {
    it('should be "Not Found" on no error', function (_t, done) {
      request(createServer()).get('/').expect(shouldHaveStatusMessage('Not Found')).expect(404, done)
    })

    it('should be "Internal Server Error" on error', function (_t, done) {
      request(createServer(createError()))
        .get('/')
        .expect(shouldHaveStatusMessage('Internal Server Error'))
        .expect(500, done)
    })

    it('should be "Bad Request" when err.statusCode = 400', function (_t, done) {
      request(
        createServer(
          createError('oops', {
            status: 400
          })
        )
      )
        .get('/')
        .expect(shouldHaveStatusMessage('Bad Request'))
        .expect(400, done)
    })

    it('should reset existing res.statusMessage', function (_t, done) {
      function onRequest(req, res, next) {
        res.statusMessage = 'An Error Occurred'
        next(new Error())
      }

      request(createServer(onRequest))
        .get('/')
        .expect(shouldHaveStatusMessage('Internal Server Error'))
        .expect(500, done)
    })
  })

  describe('404 response', function () {
    it('should include method and pathname', function (_t, done) {
      wrapper(request(createServer()).get('/foo')).expect(404, /<pre>Cannot GET \/foo<\/pre>/, done)
    })

    it('should escape method and pathname characters', function (_t, done) {
      ;(type === 'http2' ? rawrequestHTTP2 : rawrequest)(createServer())
        .get("/<la'me>")
        .expect(404, /<pre>Cannot GET \/%3Cla&#39;me%3E<\/pre>/, done)
    })

    it('should fallback to generic pathname without URL', function (_t, done) {
      const server = createServer(function (req, res, next) {
        req.url = undefined
        next()
      })

      wrapper(request(server).get('/foo')).expect(404, /<pre>Cannot GET resource<\/pre>/, done)
    })

    it('should include original pathname', function (_t, done) {
      const server = createServer(function (req, res, next) {
        const parts = req.url.split('/')
        req.originalUrl = req.url
        req.url = '/' + parts.slice(2).join('/')
        next()
      })

      wrapper(request(server).get('/foo/bar')).expect(404, /<pre>Cannot GET \/foo\/bar<\/pre>/, done)
    })

    it('should include pathname only', function (_t, done) {
      ;(type === 'http2' ? rawrequestHTTP2 : rawrequest)(createServer())
        .get('http://localhost/foo?bar=1')
        .expect(404, /<pre>Cannot GET \/foo<\/pre>/, done)
    })

    it('should handle HEAD', function (_t, done) {
      wrapper(request(createServer()).head('/foo')).expect(404).expect(shouldNotHaveBody()).end(done)
    })

    it('should include X-Content-Type-Options header', function (_t, done) {
      wrapper(request(createServer()).get('/foo')).expect('X-Content-Type-Options', 'nosniff').expect(404, done)
    })

    it('should include Content-Security-Policy header', function (_t, done) {
      wrapper(request(createServer()).get('/foo'))
        .expect('Content-Security-Policy', "default-src 'none'")
        .expect(404, done)
    })

    it('should not hang/error if there is a request body', function (_t, done) {
      const buf = Buffer.alloc(1024 * 16, '.')
      const server = createServer()
      const test = wrapper(request(server).post('/foo'))
      test.write(buf)
      test.write(buf)
      test.write(buf)
      test.expect(404, done)
    })
  })

  describe('error response', function () {
    it('should include error stack', function (_t, done) {
      wrapper(request(createServer(createError('boom!'))).get('/foo')).expect(
        500,
        /<pre>Error: boom!<br> &nbsp; &nbsp;at/,
        done
      )
    })

    it('should handle HEAD', function (_t, done) {
      wrapper(request(createServer(createError('boom!'))).head('/foo'))
        .expect(500)
        .expect(shouldNotHaveBody())
        .end(done)
    })

    it('should include X-Content-Type-Options header', function (_t, done) {
      wrapper(request(createServer(createError('boom!'))).get('/foo'))
        .expect('X-Content-Type-Options', 'nosniff')
        .expect(500, done)
    })

    it('should includeContent-Security-Policy header', function (_t, done) {
      wrapper(request(createServer(createError('boom!'))).get('/foo'))
        .expect('Content-Security-Policy', "default-src 'none'")
        .expect(500, done)
    })

    it('should handle non-error-objects', function (_t, done) {
      wrapper(request(createServer('lame string')).get('/foo')).expect(500, /<pre>lame string<\/pre>/, done)
    })

    it('should handle null prototype objects', function (_t, done) {
      wrapper(request(createServer(Object.create(null))).get('/foo')).expect(
        500,
        /<pre>Internal Server Error<\/pre>/,
        done
      )
    })

    it('should send staus code name when production', function (_t, done) {
      const err = createError('boom!', {
        status: 501
      })
      wrapper(
        request(
          createServer(err, {
            env: 'production'
          })
        ).get('/foo')
      ).expect(501, /<pre>Not Implemented<\/pre>/, done)
    })

    // pillarjs/finalhandler 55e9f2c9 (#170)
    it('should send status code when production and no status code name', function (_t, done) {
      const err = createError('boom!', {
        status: 499
      })
      wrapper(
        request(
          createServer(err, {
            env: 'production'
          })
        ).get('/foo')
      ).expect(499, /<pre>499<\/pre>/, done)
    })

    describe('when there is a request body', function () {
      it('should not hang/error when unread', function (_t, done) {
        const buf = Buffer.alloc(1024 * 16, '.')
        const server = createServer(new Error('boom!'))
        const test = wrapper(request(server).post('/foo'))
        test.write(buf)
        test.write(buf)
        test.write(buf)
        test.expect(500, done)
      })

      it('should not hang/error when actively piped', function (_t, done) {
        const buf = Buffer.alloc(1024 * 16, '.')
        const server = createServer(function (req, res, next) {
          req.pipe(stream)
          process.nextTick(function () {
            next(new Error('boom!'))
          })
        })
        const stream = createSlowWriteStream()
        const test = wrapper(request(server).post('/foo'))
        test.write(buf)
        test.write(buf)
        test.write(buf)
        test.expect(500, done)
      })

      it('should not hang/error when read', function (_t, done) {
        const buf = Buffer.alloc(1024 * 16, '.')
        const server = createServer(function (req, res, next) {
          // read off the request
          req.once('end', function () {
            next(new Error('boom!'))
          })
          req.resume()
        })
        const test = wrapper(request(server).post('/foo'))
        test.write(buf)
        test.write(buf)
        test.write(buf)
        test.expect(500, done)
      })
    })

    describe('when res.statusCode set', function () {
      it('should keep when >= 400', function (_t, done) {
        const server = createServer(function (req, res) {
          const done = finalhandler(req, res)
          res.statusCode = 503
          done(new Error('oops'))
        })

        wrapper(request(server).get('/foo')).expect(503, done)
      })

      it('should convert to 500 is not a number', function (_t, done) {
        // http2 does not support non numeric status code
        if (type === 'http2') {
          done()
          return
        }

        const server = createServer(function (req, res) {
          const done = finalhandler(req, res)
          res.statusCode = 'oh no'
          done(new Error('oops'))
        })

        wrapper(request(server).get('/foo')).expect(500, done)
      })

      it('should convert to 500 when NaN', function (_t, done) {
        // http2 throws when it is set
        if (type === 'http2') {
          done()
          return
        }

        const server = createServer(function (req, res) {
          const done = finalhandler(req, res)
          res.statusCode = Number('x')
          done(new Error('oops'))
        })

        wrapper(request(server).get('/foo')).expect(500, /Error: oops/, done)
      })

      it('should override with err.status', function (_t, done) {
        const server = createServer(function (req, res) {
          const done = finalhandler(req, res)
          const err = createError('oops', {
            status: 414,
            statusCode: 503
          })
          done(err)
        })

        wrapper(request(server).get('/foo')).expect(414, done)
      })

      it('should default body to status message in production', function (_t, done) {
        const err = createError('boom!', {
          status: 509
        })
        wrapper(
          request(
            createServer(err, {
              env: 'production'
            })
          ).get('/foo')
        ).expect(509, /<pre>Bandwidth Limit Exceeded<\/pre>/, done)
      })
    })

    describe('when res.statusCode undefined', function () {
      it('should set to 500', function (_t, done) {
        // http2 does not support non numeric status code
        if (type === 'http2') {
          done()
          return
        }

        const server = createServer(function (req, res) {
          const done = finalhandler(req, res)
          res.statusCode = undefined
          done(new Error('oops'))
        })

        wrapper(request(server).get('/foo')).expect(500, done)
      })
    })
  })

  describe('headers set', function () {
    it('should persist set headers', function (_t, done) {
      const server = createServer(function (req, res) {
        const done = finalhandler(req, res)
        res.setHeader('Server', 'foobar')
        done()
      })

      wrapper(request(server).get('/foo')).expect(404).expect('Server', 'foobar').end(done)
    })

    it('should override content-type and length', function (_t, done) {
      const server = createServer(function (req, res) {
        const done = finalhandler(req, res)
        res.setHeader('Content-Type', 'image/png')
        res.setHeader('Content-Length', '50')
        done()
      })

      wrapper(request(server).get('/foo'))
        .expect(404)
        .expect('Content-Type', 'text/html; charset=utf-8')
        .expect('Content-Length', '142')
        .end(done)
    })

    it('should remove other content headers', function (_t, done) {
      const server = createServer(function (req, res) {
        const done = finalhandler(req, res)
        res.setHeader('Content-Encoding', 'gzip')
        res.setHeader('Content-Language', 'jp')
        res.setHeader('Content-Range', 'bytes 0-2/10')
        done()
      })

      wrapper(request(server).get('/foo'))
        .expect(404)
        .expect(shouldNotHaveHeader('Content-Encoding'))
        .expect(shouldNotHaveHeader('Content-Language'))
        .expect(shouldNotHaveHeader('Content-Range'))
        .end(done)
    })

    // Not in finalhandler 2.1.1: a handler that fails before it streams
    it('should remove Trailer and Transfer-Encoding', function (_t, done) {
      const server = createServer(function (req, res) {
        const done = finalhandler(req, res)
        res.setHeader('Trailer', 'X-Checksum')
        res.setHeader('Transfer-Encoding', 'chunked')
        done()
      })

      wrapper(request(server).get('/foo'))
        .expect(shouldNotHaveHeader('Trailer'))
        .expect(shouldNotHaveHeader('Transfer-Encoding'))
        .expect('Content-Length', '142')
        .expect(404, done)
    })
  })

  describe('answered while the request arrives', function () {
    it('should leave the answer alone', function (_t, done) {
      const server = createServer(function (req, res) {
        finalhandler(req, res)()
        res.end('answered by the app')
      })

      wrapper(request(server).post('/foo').send({ a: 1 })).expect(200, 'answered by the app', done)
    })

    it('should send one page when called twice', function (_t, done) {
      const server = createServer(function (req, res) {
        const done = finalhandler(req, res)
        done()
        done(createError('timed out', { status: 503 }))
      })

      wrapper(request(server).post('/foo').send({ a: 1 })).expect(404, /Cannot POST/, done)
    })
  })

  describe('request started', function () {
    it('should not respond', function (_t, done) {
      const server = createServer(function (req, res) {
        const done = finalhandler(req, res)
        res.statusCode = 301
        res.write('0')
        process.nextTick(function () {
          done()
          res.end('1')
        })
      })

      wrapper(request(server).get('/foo')).expect(301, '01', done)
    })

    it('should let a response that was ended finish', function (_t, done) {
      const body = 'a'.repeat(8 * 1024 * 1024)
      const server = createServer(function (req, res) {
        res.end(body)
        finalhandler(req, res)(createError('too late'))
      })

      wrapper(request(server).get('/foo'))
        .expect(200)
        .end(function (err, res) {
          if (err) return done(err)
          assert.strictEqual(res.text.length, body.length)
          done()
        })
    })

    it('should terminate on error', function (_t, done) {
      const server = createServer(function (req, res) {
        const done = finalhandler(req, res)
        res.statusCode = 301
        res.write('0')
        process.nextTick(function () {
          done(
            createError('too many requests', {
              status: 429,
              headers: { 'Retry-After': '5' }
            })
          )
          res.end('1')
        })
      })

      wrapper(request(server).get('/foo'))
        .on('request', function onrequest(test) {
          test.req.on('response', function onresponse(res) {
            if (res.listeners('error').length > 0) {
              // forward aborts as errors for supertest
              res.on('aborted', function onabort() {
                res.emit('error', new Error('aborted'))
              })
            }
          })
        })
        .end(function (err) {
          if (err && err.message !== 'aborted') return done(err)
          assert.strictEqual(this.res.statusCode, 301)
          assert.strictEqual(this.res.text, '0')
          done()
        })
    })
  })

  describe('onerror', function () {
    it('should be invoked when error', function (_t, done) {
      const err = new Error('boom!')
      let error

      function log(e) {
        error = e
      }

      wrapper(request(createServer(err, { onerror: log })).get('/')).end(function () {
        assert.equal(error, err)
        done()
      })
    })
  })

  if (parseInt(process.version.split('.')[0].replace(/^v/, ''), 10) > 11) {
    describe('req.socket', function () {
      it('should not throw when socket is null', function (_t, done) {
        wrapper(
          request(
            createServer(function (req, res, next) {
              res.statusCode = 200
              res.end('ok')
              process.nextTick(function () {
                req.socket = null
                next(new Error())
              })
            })
          ).get('/')
        )
          .expect(200)
          .end(function (err) {
            done(err)
          })
      })
    })
  }

  describe('no deprecation warnings', function () {
    it('should respond 404 on no error', function (_t, done) {
      const warned = false

      process.once('warning', function (warning) {
        if (/The http2 module is an experimental API/.test(warning)) return
        assert.fail(warning)
      })

      wrapper(request(createServer()).head('/foo'))
        .expect(404)
        .end(function (err) {
          assert.strictEqual(warned, false)
          done(err)
        })
    })

    it('should respond 500 on error', function (_t, done) {
      const warned = false

      process.once('warning', function (warning) {
        if (/The http2 module is an experimental API/.test(warning)) return
        assert.fail(warning)
      })

      const err = createError()

      wrapper(
        request(
          createServer(function (req, res) {
            const done = finalhandler(req, res)

            if (typeof err === 'function') {
              err(req, res, done)
              return
            }

            done(err)
          })
        ).head('/foo')
      )
        .expect(500)
        .end(function (err, res) {
          assert.strictEqual(warned, false)
          done(err)
        })
    })
  })
}

// Not from upstream. With this option of Node's (24.12; other versions ignore
// it), a request without a body starts out ended and never emits 'end'.
describe('a server with optimizeEmptyRequests', function () {
  for (const [name, err, status] of [
    ['404', undefined, 404],
    ['error', createError('no', { status: 418 }), 418]
  ]) {
    for (const method of ['GET', 'HEAD', 'DELETE', 'POST']) {
      it(`should send the ${name} page for a ${method}`, function (_t, done) {
        const server = http.createServer({ optimizeEmptyRequests: true }, function (req, res) {
          finalhandler(req, res, { env: 'test', onerror() {} })(err)
        })
        server.listen(0, function () {
          const { port } = server.address()
          const req = http.request({ port, method, agent: false }, function (res) {
            res.resume()
            res.on('end', function () {
              server.close()
              assert.strictEqual(res.statusCode, status)
              done()
            })
          })
          req.setTimeout(2000, function () {
            server.close()
            req.destroy(new Error('no answer'))
          })
          req.on('error', done)
          req.end(method === 'POST' ? 'a body' : undefined)
        })
      })
    }
  }
})

const servers = [
  ['http', createHTTPServer],
  ['http2', createHTTP2Server]
]

for (let i = 0; i < servers.length; i++) {
  const tests = topDescribe.bind(undefined, servers[i][0], servers[i][1])

  describe(servers[i][0], tests)
}

it('should send the page to a response made by hand, without hasHeader', function (_t, done) {
  // as in tests without a server: only the functions that finalhandler 2.1.1 calls
  const headers = {}
  const res = {
    statusCode: 200,
    headers,
    setHeader(name, value) {
      headers[name.toLowerCase()] = value
    },
    getHeader: (name) => headers[name.toLowerCase()],
    removeHeader(name) {
      delete headers[name.toLowerCase()]
    },
    end(body) {
      assert.strictEqual(res.statusCode, 503)
      assert.match(body, /<pre>Service Unavailable<\/pre>/)
      assert.strictEqual(headers['content-encoding'], undefined)
      done()
    }
  }
  res.setHeader('Content-Encoding', 'gzip')
  const req = Object.assign(Readable.from([]), { method: 'GET', url: '/', headers: {} })
  finalhandler(req, res, { env: 'production', onerror() {} })(createError('no', { status: 503 }))
})
