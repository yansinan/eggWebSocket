module.exports = app => {
  // http服务初始化事件
    app.once('server', server => {
      // websocket
      app.initWebSocket && app.initWebSocket(server);
    });
    app.on('error', (err, ctx) => {
      // report error
    });
    //app.on('request', ctx => {
    //  // log receive request
    //});
    //app.on('response', ctx => {
    //  // ctx.starttime is set by framework
    //  const used = Date.now() - ctx.starttime;
    //  // log total cost
    //});
  };