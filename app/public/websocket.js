export function initWebSocket(dispatcher){
    let ws=new WebSocket("ws://wx.z-core.cn:4000?role=view&id="+(new Date().getTime()));
    ws.retry=function(){
        ws.timerRetry=setTimeout(()=>{
            if(ws.timerRetry)clearTimeout(ws.timerRetry);
            ws.close();
            ws=initWebSocket(dispatcher);
        },5000)
    }
    // Connection opened
    ws.addEventListener('open', function (e) {
        // 连接成功不再重试
        if(ws.timerRetry)clearTimeout(ws.timerRetry);
        dispatcher && dispatcher.dispatchEvent(new CustomEvent("WEBSOCKET_CONNECTED"));
        ws.send('Hello Server! I m web');
        console.log("ws opened");
    });
    ws.addEventListener('close', function (e) {
        dispatcher && dispatcher.dispatchEvent(new CustomEvent("WEBSOCKET_CLOSED"));
        console.log("ws close",e);
        if(!ws.timerRetry)ws.retry();
    });
    ws.addEventListener('error', function (e) {
        dispatcher && dispatcher.dispatchEvent(new CustomEvent("WEBSOCKET_ERROR"));
        console.log("ws error",e);
        if(!ws.timerRetry)ws.retry();
    });
    // Listen for messages
    ws.addEventListener('message', function (e) {
        let isBinary=e.data instanceof Blob;
        let data=isBinary ? e.data : JSON.parse(e.data);
        if(isBinary){
            dispatcher && dispatcher.dispatchEvent(new CustomEvent("CAMERA_IMAGE",{detail:data}));
        }else{
            console.log("ws msg:",e.data);
            dispatcher && dispatcher.dispatchEvent(new CustomEvent(data.event || "UPDATE_STATUS",{detail:data}));
        }

    });    
    return ws;
}


