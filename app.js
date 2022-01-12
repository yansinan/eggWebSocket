const url = require("url");
const shortid = require('shortid');

const WebSocket = require('ws')
// import WebSocket, { WebSocketServer } from 'ws';

module.exports = app => {
    app.once('server', server => {
      // websocket
      // 此时可以从 app.server 拿到 server 的实例
      const WebSocketServer = WebSocket.Server;

      //在4000端口上打开了一个WebSocket Server，该实例由变量wss引用。
      const wss =new WebSocketServer({
          // port:4000,
          server,
          clientTracking:true,
          perMessageDeflate: {
              zlibDeflateOptions: {
                // See zlib defaults.
                chunkSize: 1024,
                memLevel: 7,
                level: 3
              },
              zlibInflateOptions: {
                chunkSize: 10 * 1024
              },
              // Other options settable:
              clientNoContextTakeover: true, // Defaults to negotiated value.
              serverNoContextTakeover: true, // Defaults to negotiated value.
              serverMaxWindowBits: 10, // Defaults to negotiated value.
              // Below options specified as default values.
              concurrencyLimit: 10, // Limits zlib concurrency for perf.
              threshold: 1024 // Size (in bytes) below which messages
              // should not be compressed if context takeover is disabled.
          } 
      })
      console.info("webSocket inited")
      app.wss=wss;
      //如果有WebSocket请求接入，wss对象可以响应connection事件来处理这个WebSocket：
      wss.on('connection',function(ws,req){  //在connection事件中，回调函数会传入一个WebSocket的实例，表示这个WebSocket连接。
          // const ip = req.connection.remoteAddress;
          // 标识区分客户端
          const query = url.parse(req.url, true).query;
          console.log(`[SERVER] connection()`,query);
          ws.id=query.id || shortid.generate;
          ws.role=query.role || "view";          
          // 注册监听
          ws.on('message',function(message,isBinary){  //我们通过响应message事件，在收到消息后再返回一个ECHO: xxx的消息给客户端。
            try{
              if(isBinary){
                let listWsWeb=[...wss.clients].filter(s=>(s.role!="camera"));
                listWsWeb.forEach(ws=>{
                  // 直接转发
                  if (ws.readyState === WebSocket.OPEN) {
                    ws.send(message, { binary: isBinary,fin:true });
                  }
                })
              }else{
                let data=JSON.parse(message)
                message.isBinary=isBinary;
                if(ws.role!="camera"){
                  // 应该是对应到idTarget
                  let listWsCamera=[...wss.clients].filter(s=>(s.role=="camera"));
                  listWsCamera.forEach(wsCamera=>{
                    // 直接转发
                    if (wsCamera.readyState === WebSocket.OPEN) {
                      wsCamera.send(message, { binary: isBinary ,fin:true});
                    }
                  })
                  
                }else if(ws.role=="camera"){
                  // debugger;
                  // 应该是对应到idTarget
                  let listWsWeb=[...wss.clients].filter(s=>(s.role!="camera"));
                  listWsWeb.forEach(ws=>{
                    // 直接转发
                    if (ws.readyState === WebSocket.OPEN) {
                      ws.send(message, { binary: isBinary ,fin:true});
                    }
                  })
                }     
                console.log(`[SERVER] Received:${message}`)           
              }

            }catch(e){
              // 不是JSON

            }
            //ws.send(`ECHO:${message}` ,(err)=>{
            //    if(err){
            //        console.log(`[SERVER] error:${err}`);
            //    }
            //})
          })
          //const data={
          //  id:"web",
          //  type:"command",
          //  target:"camera",
          //  time:Date.now(),
          //  data:{
          //      command:"cameraCapture",
          //      params:"",
          //      msg:{},
          //  }
          //}
          //ws.send(JSON.stringify(data),(err)=>{
          //    if(err){
          //        console.log(`[SERVER] error:${err}`);
          //    }
          //});
      })
      //wss.on('headers',function(headers,req){  
      //  console.log(`[SERVER] headers()`,headers,req.headers);//,req.rawHeaders
      //  
      //})
      wss.on('error',function(error){  
        console.log(`[SERVER] error()`,error);
      })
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