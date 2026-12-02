var http = require('http');
var parse = require('url').parse;
var next = require('next');

var port = parseInt(process.env.PORT, 10) || 3001;
var dev = process.env.NODE_ENV !== 'production';
var app = next({ dev: dev });
var handle = app.getRequestHandler();

app.prepare().then(function () {
  var server = http.createServer(function (req, res) {
    handle(req, res, parse(req.url, true));
  });
  server.on('error', function (err) {
    console.error(err);
    process.exit(1);
  });
  server.listen(port, '0.0.0.0', function () {
    console.log('> Ready on 0.0.0.0:' + port);
  });
}).catch(function (err) {
  console.error(err);
  process.exit(1);
});
