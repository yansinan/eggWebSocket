//export function initWebSocket(inURL){
//    const url=inURL;
//    let ws=new WebSocket(url+"?role=view&id="+(new Date().getTime()));
//    ws.cntId=1;
//    let dispatcher=ws;
//    ws.retry=function(){
//        ws.timerRetry=setTimeout(()=>{
//            if(ws.timerRetry)clearTimeout(ws.timerRetry);
//            ws.close && ws.close();
//            const tmpId=ws.cntId;
//            ws=null;
//            ws=initWebSocket(url);
//            ws.cntId=tmpId+1;
//        },5000)
//    }
//    // Connection opened
//    ws.addEventListener('open', function (e) {
//        // 连接成功不再重试
//        if(ws.timerRetry)clearTimeout(ws.timerRetry);
//        dispatcher && dispatcher.dispatchEvent(new CustomEvent("WEBSOCKET_CONNECTED",{detail:e.currentTarget}));
//        // ws.send('Hello Server! I m web');
//        console.log("ws opened");
//    });
//    ws.addEventListener('close', function (e) {
//        ws.close();
//        dispatcher && dispatcher.dispatchEvent(new CustomEvent("WEBSOCKET_CLOSED"));
//        console.log("ws close，5秒重连",e);
//        if(!ws.timerRetry)ws.retry();
//    });
//    ws.addEventListener('error', function (e) {
//        dispatcher && dispatcher.dispatchEvent(new CustomEvent("WEBSOCKET_ERROR"));
//        console.log("ws error",e);
//        if(!ws.timerRetry)ws.retry();
//    });
//    // Listen for messages
//    ws.addEventListener('message', function (e) {
//        dispatcher && dispatcher.dispatchEvent(new CustomEvent("WEBSOCKET_MESSAGE",{detail:e.data}));
//    });    
//    return ws;
//}
export class WebSocketKeepAlive extends EventTarget{
    ws=false;
    timerRetry=false;
    url=false;
    constructor(inURL){
        super();
        this.url=inURL;
        this.ws=this.#initWebSocket();
    }
    retry(){
        const that=this;
        that.resestTimer();
        that.timerRetry=setTimeout(()=>{
            that.resestTimer();
            that.ws && that.ws.close && that.ws.close();
            // const tmpId=that.ws.cntId;
            that.ws=null;
            that.ws=that.#initWebSocket();
            // that.ws.cntId=tmpId+1;
        },5000)
    }
    resestTimer(){
        if(this.timerRetry)clearTimeout(this.timerRetry);
        this.timerRetry=false;
    }
    #initWebSocket(){
        let dispatcher=this;
        const url=this.url;
        let ws=new WebSocket(url+"?role=view&id="+(new Date().getTime()));
        // ws.cntId=1;
        // Connection opened
        ws.addEventListener('open', function (e) {
            // 连接成功不再重试
            dispatcher.resestTimer();
            dispatcher && dispatcher.dispatchEvent(new CustomEvent("WEBSOCKET_CONNECTED",{detail:e.currentTarget}));
            // ws.send('Hello Server! I m web');
            console.log("ws opened",dispatcher.timerRetry);
        });
        ws.addEventListener('close', function (e) {
            ws.close();
            dispatcher && dispatcher.dispatchEvent(new CustomEvent("WEBSOCKET_CLOSED"));
            console.log("ws close，5秒重连",e);
            dispatcher.retry();
        });
        ws.addEventListener('error', function (e) {
            dispatcher && dispatcher.dispatchEvent(new CustomEvent("WEBSOCKET_ERROR"));
            console.log("ws error",e);
            dispatcher.retry();
        });
        // Listen for messages
        ws.addEventListener('message', function (e) {
            dispatcher && dispatcher.dispatchEvent(new CustomEvent("WEBSOCKET_MESSAGE",{detail:e.data}));
        });
        return ws;
    }
}
//export class WebSocketKeepAlive extends WebSocket{
//    static #ws
//    static get ws(){return #ws;}
//    static dispatcher = new EventTarget();
//    //将ws的事件映射出去
//    static addEventListener(type, listener, options){
//        WebSocketKeepAlive.dispatcher.addEventListener(type, listener, options)
//    }
//    static dispatchEvent(params){
//        WebSocketKeepAlive.dispatcher.dispatchEvent(params);     
//    };
//    static initWebSocket(inURL){
//        const url=inURL;
//        WebSocketKeepAlive.#ws=new WebSocketKeepAlive(url+"?role=view&id="+(new Date().getTime()));
//        WebSocketKeepAlive.#ws.cntId=1;
//        return ws;
//    }
//    constructor(inURL){
//        super(inURL);
//        let dispatcher=WebSocketKeepAlive.dispatcher;
//        let ws=this;
//        // Connection opened
//        ws.addEventListener('open', function (e) {
//            // 连接成功不再重试
//            if(ws.timerRetry)clearTimeout(ws.timerRetry);
//            dispatcher && dispatcher.dispatchEvent(new CustomEvent("WEBSOCKET_CONNECTED",{detail:e.currentTarget}));
//            // ws.send('Hello Server! I m web');
//            console.log("ws opened");
//        });
//        ws.addEventListener('close', function (e) {
//            ws.close();
//            dispatcher && dispatcher.dispatchEvent(new CustomEvent("WEBSOCKET_CLOSED"));
//            console.log("ws close，5秒重连",e);
//            if(!ws.timerRetry)ws.retry();
//        });
//        ws.addEventListener('error', function (e) {
//            dispatcher && dispatcher.dispatchEvent(new CustomEvent("WEBSOCKET_ERROR"));
//            console.log("ws error",e);
//            if(!ws.timerRetry)ws.retry();
//        });
//        // Listen for messages
//        ws.addEventListener('message', function (e) {
//            dispatcher && dispatcher.dispatchEvent(new CustomEvent("WEBSOCKET_MESSAGE",{detail:e.data}));
//        });    
//    }
//    timerRetry=false;
//    retry(){
//        const ws=this;
//        ws.timerRetry=setTimeout(()=>{
//            if(ws.timerRetry)clearTimeout(ws.timerRetry);
//            ws.close && ws.close();
//            const tmpId=ws.cntId;
//            ws=null;
//            ws=WebSocketKeepAlive.initWebSocket(ws.url);
//            ws.cntId=tmpId+1;
//        },5000)
//    }
//}
//