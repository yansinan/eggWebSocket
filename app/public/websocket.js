function initWebSocket(){
    let ws=new WebSocket("ws://wx.z-core.cn:4000?role=view&id="+(new Date().getTime()));
    ws.retry=function(){
        ws.timerRetry=setTimeout(()=>{
            if(ws.timerRetry)clearTimeout(ws.timerRetry);
            window.ws=initWebSocket();
        },5000)
    }
    // Connection opened
    ws.addEventListener('open', function (e) {
        // 连接成功不再重试
        if(ws.timerRetry)clearTimeout(ws.timerRetry);
        window.dispatchEvent(new CustomEvent("WEBSOCKET_CONNECTED"));
        ws.send('Hello Server! I m web');
        console.log("ws opened");
    });
    ws.addEventListener('close', function (e) {
        window.dispatchEvent(new CustomEvent("WEBSOCKET_CLOSED"));
        if(!ws.timerRetry)ws.retry();
    });
    ws.addEventListener('error', function (e) {
        window.dispatchEvent(new CustomEvent("WEBSOCKET_ERROR"));
        console.log("ws error",e);
        if(!ws.timerRetry)ws.retry();
    });
    // Listen for messages
    ws.addEventListener('message', function (e) {
        let isBinary=e.data instanceof Blob;
        let data=isBinary ? e.data : JSON.parse(e.data);
        if(isBinary){
            window.dispatchEvent(new CustomEvent("CAMERA_IMAGE",{detail:data}));
        }else{
            console.log("ws msg:",e.data);
            if(data.type=="reply" || data.type=="event"){
                window.dispatchEvent(new CustomEvent(data.event || "CAMER_UPLOADED",{detail:data}));
            }
            if(data.type=="status" || data.type=="event"){
                window.dispatchEvent(new CustomEvent(data.event || "UPDATE_STATUS",{detail:data}));
            }            
        }

    });    
    return ws;
}

window.ws=initWebSocket();
