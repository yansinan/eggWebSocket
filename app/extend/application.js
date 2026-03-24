//const MjpegProxy = Symbol('Application#MjpegProxy');

'use strict';
const url = require("url");
const WebSocket = require('ws')
const shortid = require('shortid');
const fs=require("fs");
const path=require("path");
const moment = require("moment");
// import WebSocket, { WebSocketServer } from 'ws';

    // 标准化buffer
    function normalizeBuffer(buf){
      let data=buf.toJSON();
      // JSON.stringify()
      if(data.type=="Buffer"){ //传的不是单一JSON对象
        const strSplit="::JSON::";//二进制和JSON分隔标志
        const idxOfSplit=buf.indexOf(strSplit);
        const str=buf.toString();

        if(idxOfSplit!=-1){//二进制JSON混合
          let bufBinary=buf.slice(0,idxOfSplit+1);//listDataSplit[0] && Buffer.from(listDataSplit[0]);//json.data是array可以直接写文件
          let bufJSON=buf.slice(idxOfSplit+strSplit.length);
          let objData=normalizeBuffer(bufJSON);
          objData.data=bufBinary;
          data=objData;
        }else{
          const str=buf.toString();
          try{
            data=JSON.parse(str);//尝试用字符串解析JSON
          }catch(e){ //纯buffer，或buffer非json的字符串
            //data.data={
            //  msg:str,
            //}
            //data.type="string";
            //data.event="MESSAGE";
            data.msg=str;
            debugger;
            console.info("normalizeBuffer(buf),Buffer是字符串，但非JSON字符串,buf.length=",buf.length);

            return data;
          }
        }
      }
      return data;
    }
class WSClientWrapper{
  static app=null;
  static wss=null;
  static getServer(app,server){
    if (WSClientWrapper.wss)return wss;

    WSClientWrapper.app=app;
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
    WSClientWrapper.wss=wss;
    //如果有WebSocket请求接入，wss对象可以响应connection事件来处理这个WebSocket：
    wss.on('connection',function(ws,req){  //在connection事件中，回调函数会传入一个WebSocket的实例，表示这个WebSocket连接。
        // const ip = req.connection.remoteAddress;
        let wsWrappe=new WSClientWrapper(ws,req);
    })
    //wss.on('headers',function(headers,req){  
    //  console.log(`[SERVER] headers()`,headers,req.headers);//,req.rawHeaders
    //  
    //})
    wss.on('error',function(error){  
      console.log(`[SERVER] error()`,error);
    })

  }
  ws=null;
  id=null;
  role="";
  __isAlive=false;
  constructor(inWebsocketClient,initRequest){
    let that=this;
    this.ws=inWebsocketClient;
    const ws=this.ws;
    ws.wrapper=this;
    // 标识区分客户端
    const query = url.parse(initRequest.url, true).query;
    console.log(`[SERVER] connection()`,query);
    this.id=query.id || shortid.generate;
    this.role=query.role || "view";
    
    Object.assign(inWebsocketClient,this);
    this.isAlive=true;
    // 注册监听
    ws.on("close",(code,reason)=>(that.eClientClose(code,reason)))
    // ws.on('pong', ePong);
    if(this.role=="view"){
      // ws.on('ping', ePingFromView);
      ws.on('message',(message,isBinary)=>(that.eViewMessage(message,isBinary)));
    }else if(this.role=="camera"){
      // initAliveCheck(ws);
      ws.on('ping', (buf)=>(that.ePingFromCamera(buf)));
      ws.on('message',(message,isBinary)=>(that.eDeviceMessage(message,isBinary)));
      ws.on('pong', (buf)=>(that.ePongFromCamera(buf)));
    }else debugger;
  }
  get wss(){WSClientWrapper.wss}
  get app(){return WSClientWrapper.app}
  get isAlive(){return this.__isAlive}
  set isAlive(v){
    const ws=this.ws;
    if(this.timerPongTimeout)clearTimeout(this.timerPongTimeout);
    if(!v){ //之前是活跃的，设置为false为了检查是否活跃 
      if(this.role=="view")debugger
      this.timerPongTimeout= setTimeout(()=>{
        if(this.isAlive === false){
            console.log("[Server] checkAlive timeout kill",this.role,this.id);
            return ws.terminate();
        }
      },6000)
    }
    this.__isAlive = v;
  }
    // 检索非某个角色的所有成员
    getlistNotRoleMember(inRole){
      return this.getlistRoleMember(inRole,false)
    }
    // 检索某个角色的所有成员
    getlistRoleMember(inRole,isSame=true){
      if(!inRole)return [];
      let wss=WSClientWrapper.wss;
      return [...wss.clients].filter(s=>((s.role==inRole) == isSame));
    }
    // 广播到view
    broadcastToViews(inData,strType,strEvent){
      // const {wss,app}=WSClientWrapper;
      let ws=this.ws;
      let wsWrapper=this;
      const isBuff=inData instanceof Buffer
      let data=inData;
      if(!isBuff){
      }else{
        data=normalizeBuffer(inData);
      }
      data.type=strType || data.type || "event";
      data.event=strEvent || data.event || "miss";
      data.target=data.target || "*";
      data.time=data.time || (data.data && data.data.misc && data.data.misc.time) || new Date().getTime();
      data=JSON.stringify(data);
      const listViewsSent=[]
      wsWrapper.getlistNotRoleMember("camera").forEach(wsV=>{        
        if (wsV.readyState === WebSocket.OPEN) {
          wsV.send(data, { binary: false ,fin:true});
          listViewsSent.push(wsV);
        }
      })
      return {dataSent:data,listViewsSent};
    }
    eViewMessage(message,isBinary){
      const {wss,app,ws}=this;
      let wsWrapper=this;

      let data=JSON.parse(message);
      wsWrapper.isAlive=true;

      // //客户端ping过来，服务器自动pong回去原数据，所以循环了
      //const isPing=data.type && data.data[data.type] && data.data[data.type]=="updateStatus";
      //const idTarget=data.target && data.target!="*" && data.target!="*camera" && data.target;
      //if(isPing && idTarget){
      //  // view ping 过来就根据listIdCamera列表触发ping设备
      //  const listIdCamera=[idTarget];
      //  getlistRoleMember("camera").forEach(wsCamera=>{
      //    if(listIdCamera.find(v=>(v==wsCamera.id))){
      //      wsCamera.timerPong = setInterval(() => {              
      //            if (wsCamera.isAlive === false) {
      //              clearInterval(wsCamera.timerPong);
      //              return wsCamera.terminate();  
      //            }          
      //            wsCamera.isAlive = false;
      //            wsCamera.pong("serverInterval");
      //      }, 10000);
      //    }
      //  })   
      //}
      
      // 应该是对应到idTarget
      // let listWsCamera=[...wss.clients].filter(s=>(s.role=="camera"));
      wsWrapper.getlistRoleMember("camera").forEach((wsCamera,idx,list)=>{
        // 直接转发
        const isOnline=(wsCamera.readyState === WebSocket.OPEN);
        const isTarget=data.target && (data.target=="*" || data.target=="camera" || data.target==wsCamera.id)
        if (isOnline && isTarget){
          wsCamera.wrapper && wsCamera.wrapper.checkAlive();//查是否在线，无pong的，6秒后销毁
          wsCamera.send(message, { binary: isBinary ,fin:true},(e)=>{
            // 通知发送源收到信息
            let dataReply=Object.assign({},data,{
              id:wsCamera.id,
              type:"event",
              event:"WEBSOCKET_SERVER_SENT",
              target:ws.wrapper.id,
            })
            dataReply.data.msg=((dataReply.data.msg!=""?dataReply.data.msg:false) || dataReply.data.command.split("camera")[1] || dataReply.data.command)+"指令收到";
            ws.send(JSON.stringify(dataReply));
            console.log("sent to view",wsCamera.id,data.data,idx,list.length)                  
          });
          console.log("sent to camera",wsCamera.id,data.data,idx,list.length)
          const test=app.wss
          if(list.length>2)debugger
        }
      })            
      console.log(`[SERVER] Received from view:${message}`)           
      
    }
    eDeviceMessage(message,isBinary){
      const {wss,app,ws}=this;
      let wsWrapper=this;
      wsWrapper.isAlive=true;
      try{
        if(isBinary){
          //let json=message.toJSON();
          //let str=message.toString();
          //const strSplit="::BINARY::";
          //const listDataSplit=str.split(strSplit);
          //let bufImage=message.slice(0,message.indexOf(strSplit)+1);//listDataSplit[0] && Buffer.from(listDataSplit[0]);//json.data是array可以直接写文件
          //let strJSON=message.slice(message.indexOf(strSplit)+strSplit.length).toJSON();
          //let t=message.slice(message.indexOf(strSplit)+strSplit.length).toString();
          //debugger

          let dataBuffer=normalizeBuffer(message);
          const dataBufferToBase64=Object.assign({},dataBuffer,{data:dataBuffer.data.toString("base64")});
          wsWrapper.getlistNotRoleMember("camera").forEach(ws=>{
            // 转Base64后可以做合并在json里发送
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify(dataBufferToBase64), { binary: false,fin:true });
            }
          })
          // 同时保存本地分类文件夹里一份，软连接imgLatest.jpg
          const dirUpload=path.join(process.cwd(),'/app/public/upload');
          let strDateTime=dataBuffer.time || moment(new Date()).format("YYYY-MM-DD_hh:mm:ss");
          const id=ws.wrapper.id;
          const date=strDateTime.split("_")[0];
          // const time=strDateTime.split("_")[1];
          const pathClassifyFile=path.join(dirUpload,"/images/",id,date,strDateTime+".jpg");
          // 检查文件夹
          let folder=path.dirname(pathClassifyFile);
          if (!fs.existsSync(folder)) {
              fs.mkdirSync(folder,{recursive: true});
          }
          fs.writeFileSync(pathClassifyFile,dataBuffer.data);
          //fs.writeFileSync(path.join(dirUpload,"/images/",id,date,strDateTime+"_str.jpg"),strImage);
          //fs.writeFileSync(path.join(dirUpload,"/images/",id,date,strDateTime+"_buf.jpg"),bufImage);
          console.log("classifyPhoto.eClientMessage.app:分类文件夹:",folder,pathClassifyFile);
          let pathLatestFile=path.join(dirUpload,"/images/",ws.wrapper.id,"/imgLatest.jpg")
          if (fs.existsSync(pathLatestFile)) fs.unlinkSync(pathLatestFile);
          fs.symlinkSync(pathClassifyFile,pathLatestFile);
          console.log("classifyPhoto.eClientMessage.app:写入id文件夹:软链接",pathLatestFile);

        }else{
          message.isBinary=isBinary;
          if(ws.wrapper.role=="camera"){
            // 调整数据,message is Buff
            let inData=JSON.parse(message);
            inData.data=inData.data || {};
            if(inData.urlImgLatest)inData.data.urlImgLatest="/static/mjpeg?url="+inData.urlImgLatest;
            else inData.data.urlImgLatest="/static/upload/images/" + wsWrapper.id + "/imgLatest.jpg"
            let {dataSent,listViewsSent}=wsWrapper.broadcastToViews(inData);
            console.log(`[SERVER] Received from Camera:${dataSent},to Views:[${listViewsSent.map(v=>(v.id)).join(",")}]`)
          }else{debugger;}
        }
      }catch(e){
        // 不是JSON
        debugger
      }
    }
    //单次确认是否存活;
    checkAlive(){
      this.isAlive = false;
    }
    //// 自循环保活
    //initAliveCheck(ws){
    //  ws.wrapper.timerCheckAlive = setInterval(()=>{
    //    if (ws.wrapper.isAlive === false) {
    //      if(ws.wrapper.timerCheckAlive)clearInterval(ws.wrapper.timerCheckAlive);
    //      return ws.wrapper.terminate();
    //    }
    //    ws.wrapper.isAlive = false;
    //    ws.wrapper.ping();
    //  }, 10000);
    //}
    ePingFromCamera(buf){ 
      const {wss,app,ws}=this;
      let wsWrapper=this;
      ws.wrapper.isAlive = true;
      let {dataSent,listViewsSent}=wsWrapper.broadcastToViews(buf,"ping","PING");
      console.log(`[SERVER] ePing:`,dataSent,listViewsSent.length)
    }    
    ePongFromCamera(buf){       
      const {wss,app,ws}=this;
      let wsWrapper=this;
      ws.wrapper.isAlive = true;
      let {dataSent,listViewsSent}=wsWrapper.broadcastToViews(buf,"pong","PONG");
      console.log(`[SERVER] ePong:`,dataSent,listViewsSent.length)
    }
    //webAPI 没有ping pong方法
    //function pongView(wsClient){
    //  wsClient.timerPong = setInterval(() => {
    //        if (wsClient.isAlive === false) {
    //          clearInterval(wsClient.timerPong);
    //          return wsClient.terminate();
    //        }          
    //        wsClient.isAlive = false;
    //        wsClient.pong();
    //        wsClient.ping();
    //        console.log("[SERVER] pong=>",wsClient.id)
    //  }, 30000);
    //}
    //function ePingFromView(buf){
    //  const wss=app.wss;
    //  const ws=this;
    //  debugger;   
    //}
    eClientClose(code,reason){
      const {wss,app,ws}=this;
      let wsWrapper=this;
      let isDevice=ws.wrapper.role && (ws.wrapper.role=="camera" || ws.wrapper.role=="device")
      if(isDevice){
        const dataToSend={
          id:"server",
          event:"DEVICE_DISCONNECT",
          data:{
            code,
            target:{
              id:ws.wrapper.id,
              role:ws.wrapper.role,
            },
            msg:reason,
          }
        }
        // 通知所有浏览者
        wsWrapper.broadcastToViews(dataToSend);
      }
      //停止测活计时器
      if(ws.wrapper.timerCheckAlive)clearInterval(ws.wrapper.timerCheckAlive);
    }
}

module.exports = {
  getMjpegProxy(inURL) {
    // this 就是 app 对象，在其中可以调用 app 上的其他方法，或访问属性

  },
  initWebSocket(server){
    const app=this;
    app.wss=WSClientWrapper.getServer(app,server);
    return WSClientWrapper.wss;
  }
};

