import {WebSocketKeepAlive} from './websocket.js';



export class Camera extends EventTarget{
    
    static dictCameras={};
    // 通过初始化的设备信息，实例一个camera
    static updateCamera(statusCamera){
        if(!statusCamera || (!statusCamera.id && (!statusCamera.misc || !statusCamera.misc.imei)) )return false
        const idCamera= (statusCamera.misc && statusCamera.misc.imei) || statusCamera.id ;
        // 检查是否新建
        
        if(!Camera.dictCameras[idCamera]){
            // 新实例，并触发事件
            Camera.dictCameras[idCamera] = Camera.dictCameras[idCamera] || new Camera(idCamera);
            Camera.dispatchEvent(new CustomEvent("CAMERA_CREATE",{detail:{camera:Camera.dictCameras[idCamera]}}))
        }
        Camera.dictCameras[idCamera].status=statusCamera;
        Camera[idCamera]=Camera.dictCameras[idCamera];
        return Camera[idCamera];
    }
    // websocket公用
    static #wsDispatcher={};
    static get wsDispatcher(){  return Camera.#wsDispatcher; }
    static get ws(){ return Camera.wsDispatcher.ws; }
    //将ws的事件映射出去
    static addEventListener(type, listener, options){
        Camera.wsDispatcher.addEventListener(type, listener, options)
    }
    static dispatchEvent(params){
        Camera.wsDispatcher.dispatchEvent(params);     
    };
    static initWebsocket(url){
        Camera.#wsDispatcher=new WebSocketKeepAlive(url);
        Camera.addEventListener("WEBSOCKET_CONNECTED",(e)=>{
            const dataFetchAll={
                id:"view",
                type:"command",
                target:"*",
                time:Date.now(),
                data:{
                    command:"updateStatus",
                    params:"",
                    msg:"",
                }
            }
            //0 (WebSocket.CONNECTING)正在链接中
            //1 (WebSocket.OPEN)已经链接并且可以通讯
            //2 (WebSocket.CLOSING)        连接正在关闭
            //3 (WebSocket.CLOSED)        连接已关闭或者没有链接成功
            const ws=Camera.ws;
            if(ws.readyState==1)ws.send(JSON.stringify(dataFetchAll));
            else Camera.dispatchEvent(new CustomEvent("WEBSOCKET_DISCONNECT",{detail:ws}));
        })
        Camera.addEventListener("UPDATE_STATUS",(e)=>{
            let resStatus=e.detail.data;
            const idCamera=e.detail.id;
            const camera=Camera.updateCamera(resStatus);
        })
        // 对消息分类后重新触发
        Camera.addEventListener("WEBSOCKET_MESSAGE",(e)=>{
            let data=e.detail;
            let isBinary=data instanceof Blob;
            try{
                data=isBinary ? data : JSON.parse(data);
            }catch(e){
                debugger;
                console.debug("JOSN.parase error",e);
            }
            if(isBinary){
                debugger
                Camera.dispatchEvent(new CustomEvent("CAMERA_IMAGE",{detail:data}));
            }else{
                // console.log("ws msg:",data);
                Camera.dispatchEvent(new CustomEvent(data.event || "UPDATE_STATUS",{detail:data}));
                // 分发到对应的camera实例
                data.id && Camera.dictCameras[data.id] && Camera.dictCameras[data.id].dispatchEvent(new CustomEvent("CAMERA_MESSAGE",{detail:data}));
                data.id && Camera.dictCameras[data.id] && Camera.dictCameras[data.id].dispatchEvent(new CustomEvent(data.event || "UPDATE_STATUS",{detail:data}));
            }
        })
        return Camera.ws;
    }

    id;
    isSyncStatus=false;//启用定时刷新状态
    #hasReplied=false; //请求是否返回结果
    timeCheck=10000;
    timerStatus=false;
    timerCheckConnection=false;
    __status={
        net:{},
        pm:{},
        sim:{},
        misc:{},
        pmd:{
            battStatus:false,//电池是否在位
            battVolt:0,//电池电压mv
            battLevel:0,//电池电压百分比,int
            chargerStatus:false,//chargerStatus
            chargeState:2,//充电状态1:正在充电 2:充电结束
        },
    };
    constructor(imei) {
        super();
        this.id=imei;
        // 监听websocket断开
        //Camera.addEventListener("WEBSOCKET_CONNECTED",(e)=>{
        //    // this.#camera.remoteStatus();
        //})
        function eClosed(e){
            this.status=false;
        }
        function eMessageSent(e){
            this.hasReplied=true;
        }
        Camera.addEventListener("WEBSOCKET_CLOSED",eClosed)
        Camera.addEventListener("WEBSOCKET_DISCONNECT",eClosed)

        this.addEventListener("CAMERA_MESSAGE",eMessageSent); //收到任何msg
        this.addEventListener("PING",(e)=>{
            this.status=e.detail.data;
        }); //收到任何msg
        //this.addEventListener("WEBSOCKET_SERVER_SENT",eMessageSent); //发送的命令有反馈

    }
    get ws(){return Camera.ws};
    get status(){return this.__status}
    set status(v){
        if(!v){
            v={
                net:false,
                // pm:false,
                // sim:false,
                // misc:false,
            }
            Object.assign(this.__status,v);
        }else{
            // Object.assign(this.__status,v);
            v.net && Object.assign(this.__status.net,v.net);
            v.pm && Object.assign(this.__status.pm,v.pm);
            v.sim && Object.assign(this.__status.sim,v.sim);
            v.misc && Object.assign(this.__status.misc,v.misc);
            v.pmd && Object.assign(this.__status.pmd,v.pmd);

            this.dispatchEvent(new CustomEvent("CAMERA_CONNECTED",{detail:this.status}));
        }
        if(this.timerCheckConnection)clearTimeout(this.timerCheckConnection);
        this.dispatchEvent(new CustomEvent("CAMERA_REFRESH_STATUS",{detail:this.status}));
    }
    get isServerConnected(){return (this.ws && this.ws.readyState==1)}
    get isDeviceConnected(){
        const isDeviceConnected=this.hasReplied && this.status.net?true:false;
        return this.isServerConnected && isDeviceConnected
    }
    //get isSyncStatus(){
    //    return this.#isSyncStatus;
    //    // return this.isDeviceConnected && this.#isSyncStatus;
    //}
    //set isSyncStatus(v){
    //    this.#isSyncStatus=v;
    //}
    get hasReplied(){return this.#hasReplied}
    set hasReplied(v){
        // 服务器发送成功
        if(!v){
            this.dispatchEvent(new CustomEvent("CAMERA_DISCONNECT"));
        }
        this.#hasReplied=v;
    }
    //通用发送
    send(data){
        //0 (WebSocket.CONNECTING)正在链接中
        //1 (WebSocket.OPEN)已经链接并且可以通讯
        //2 (WebSocket.CLOSING)        连接正在关闭
        //3 (WebSocket.CLOSED)        连接已关闭或者没有链接成功
        data.target=this.id;
        if(this.isServerConnected)this.ws.send(JSON.stringify(data));
        else this.dispatchEvent(new CustomEvent("WEBSOCKET_DISCONNECT",{detail:this.ws}));
    }
    //获取设备状态
    remoteStatus(){
        let that=this;
        if(this.isSyncStatus){
            const data={
                id:"web",
                type:"command",
                target:"camera",
                time:Date.now(),
                data:{
                    command:"updateStatus",
                    params:"",
                    msg:"",
                }
            }
            this.send(data);
            this.timerStatus=setTimeout(()=>{
                this.remoteStatus();
                // 计时，超时则认为离线
                if(this.timerCheckConnection)clearTimeout(this.timerCheckConnection);
                this.timerCheckConnection=setTimeout(()=>{
                    // that.status=false;
                    that.hasReplied=false;
                },Math.floor(this.timeCheck/2));
            },this.timeCheck);
        }else{
            if(this.timerStatus)clearTimeout(this.timerStatus)
            if(this.timerCheckConnection)clearTimeout(this.timerCheckConnection);
        }
    }
    //发送拍照命令
    remoteCapture(inStrCommand){
        const data={
            id:"web",
            type:"command",
            target:"camera",
            time:Date.now(),
            data:{
                command:inStrCommand || "cameraCapture",
                params:"",
                msg:"",//inStrCommand.split("camera")[1]+"拍照=>",
            }
        }
        this.send(data);
    }
}

export class $Camera extends EventTarget{
    static get $groupCard(){
        return document.getElementById("$groupCard")
    }
    static get $template(){
        // 通过检查来测试浏览器是否支持HTML模板元素
        // 用于保存模板元素的内容属性。
        if ('content' in document.createElement('template')) {
            // 使用现有的HTML tbody实例化表和该行与模板
            let $template = document.getElementById('templateCamera').content;
            $template.$card=$template.querySelector(".card");
            return $template
        }
    }
    #camera={};
    constructor(camera) {
        super();
        let that=this;
        // 克隆新行并将其插入表中
        this.#camera=(camera instanceof Camera) && camera;

        $Camera.$template.$card.dataset.idCamera=this.#camera.id;
        let $clone = document.importNode($Camera.$template, true);
        $Camera.$groupCard.appendChild($clone);

        // 图像&历史图像
        this.initImages();
        // 按钮控制相关
        this.initContrals();
        // 连接失效
        this.initConnection();
    }
    get id(){return this.#camera.id}
    #$=false;
    get $(){
        // this.#$=this.#$ || $Camera.$groupCard.querySelector('[data-id-camera="'+this.#camera.id+'"]') || false;
        if(!this.#$){
            try{
                this.#$=$Camera.$groupCard.querySelector('[data-id-camera="'+this.#camera.id+'"]') || false;
            }catch(e){
                debugger;
            }
            Object.defineProperties(this.#$,{
                $netState:{ get:()=>(this.#$.querySelector(".netState")) },
                $netRSSI:{ get:()=>(this.#$.querySelector(".netRSSI")) },
                $pmIsSleep:{ get:()=>(this.#$.querySelector(".pmIsSleep")) },
                $simStatus:{ get:()=>(this.#$.querySelector(".simStatus")) },
                $miscTime:{ get:()=>(this.#$.querySelector(".miscTime")) },
                $pmdBattery:{ get:()=>(this.#$.querySelector(".pmdBattery")) },
                $pmdBattLevel:{ get:()=>(this.#$.querySelector(".pmdBattLevel")) },
                $pmdChargerStatus:{ get:()=>(this.#$.querySelector(".pmdChargerStatus")) },
                $pmdChargeState:{ get:()=>(this.#$.querySelector(".pmdChargeState")) },
                $pmdBattVolt:{ get:()=>(this.#$.querySelector(".pmdBattVolt")) },

                $cardHeader:{ get:()=>(this.#$.querySelector(".card-header")) },
                $carouselInner:{ get:()=>(this.#$.querySelector(".carousel-inner")) },
                $imgLatest:{ get:()=>(this.#$.querySelector(".carousel-inner .imgLatest")) },
                $carouselControlPrev:{ get:()=>(this.#$.querySelector(".carousel-control-prev")) },
                $carouselControlNext:{ get:()=>(this.#$.querySelector(".carousel-control-next")) },

                $listBtn:{ get:()=>(this.$.querySelectorAll(".card-body .btn")) },
                $id:{ get:()=>(this.$.querySelector(".card-footer span")) },
            })
        }
        return this.#$;
    }
    renderStatus(inStatus){
        const $=this.$;
        const status= inStatus || (this.#camera && this.#camera.status);
        if(status.net){
            $.$netState.innerHTML= status.net.state == "REGISTERED" ? "REG" : "LOST";
            $.$netRSSI.innerHTML = status.net.rssi && (parseInt(status.net.rssi) || 0) + "%";
            $.$pmIsSleep.innerHTML=status.pm.isSleep ? "sleeping" : "working";
            $.$simStatus.innerHTML=status.sim.status ? "sim" : "noSim";
            $.$miscTime.innerHTML= status.misc.time;
            //电池
            $.$pmdBattery.visible=status.pmd.battStatus;
            //if(status.pmd.battStatus){
                $.$pmdBattLevel.innerHTML=parseInt((status.pmd.battLevel || 0))+"%";
                $.$pmdChargerStatus.innerHTML=status.pmd.chargerStatus?"Changing:on":"Changing:off";
                $.$pmdChargeState.innerHTML=status.pmd.chargeState==1?"Changing":"Over";
                $.$pmdBattVolt.innerHTML=(status.pmd.battVolt/1000) + "/" +  (status.misc.vBatt/1000);
            //}
        }
        // function play() {
            // if($.$cardHeader.hasClass('rotate-hor-center')){return;}
            $.$cardHeader.classList.remove("rotate-hor-center");
            window.requestAnimationFrame(function(time) {
                window.requestAnimationFrame(function(time) {
                    $.$cardHeader.classList.add("rotate-hor-center");
                });
            });
        // }
    }
    // 读取图片
    fetchListDomImages(){
        if(!this.id)return;
        fetch("/list/"+this.id).then(response => {
            return response.text();
        }).then(res => {
            let objData={}
            try{
                objData=JSON.parse(res);
            }catch(e){
                debugger
            }
            let listTreeImages=objData.data.listURLImages
            if(!listTreeImages)return
            let listObj=[];
            Array.from(listTreeImages).forEach(v=>{
                let listTime=v.split("/");
                listTime=listTime[listTime.length-1].split("_");
                //最后一张图缺少时间信息
                if(listTime.length==1)return false;
                let obj={
                    src:v,
                    strDate:listTime[0],
                    strTime:listTime[1].replace(/-/g,":").replace(".jpg",""),
                }
                obj.date=new Date(obj.strDate+" "+ obj.strTime);//convertDateFromString(obj.strDate+" "+ obj.strTime)
                listObj.push(obj);
                return obj;
            })
            listObj.sort((a,b)=>(b.date.getTime() - a.date.getTime()))
            listObj.forEach(v=>{
                if(!v)return;
                const str=`\
                    <div class="carousel-item bg-secondary" data-bs-interval="1000">\
                        <img src="${v.src}" class="lazy d-block w-100" alt="..." style="height:calc(240 * 100vw / 320 )">\
                        <div class="carousel-caption d-md-block">\
                            <h5>${v.strTime}</h5>\
                        </div>\
                    </div>`
                this.$.$carouselInner.appendChild(document.createRange().createContextualFragment(str));
            })
        })
    }
    // 显示toast
    showToast(msg){
        this.dispatchEvent(new CustomEvent("CAMERA_NOTICE",{detail:msg}))
    }
    initImages(){
        let that=this;

        // 添加图片浏览
        this.$.$carouselControlPrev.dataset.bsTarget='[data-id-camera="'+this.#camera.id+'"] .carousel';
        this.$.$carouselControlNext.dataset.bsTarget='[data-id-camera="'+this.#camera.id+'"] .carousel'
        this.bsCarouse=bootstrap.Carousel.getOrCreateInstance($Camera.$groupCard.querySelector('[data-id-camera="'+this.#camera.id+'"] .carousel'));
        this.bsCarouse._element.addEventListener('slide.bs.carousel',(e)=>{
            that.dispatchEvent(new CustomEvent("WEBSOCKET_MESSAGE",{detail:e}));
        })
        this.fetchListDomImages();
        // 默认图
        this.$.$imgLatest.src="/static/upload/images/" + this.#camera.id + "/imgLatest.jpg"
        this.$.$imgLatest.addEventListener("load",(e)=>{
            that.bsCarouse.to(0);
        })
    }
    initContrals(){
        let that=this;
        // 同步开关按钮
        this.$.querySelector(".switchSync").addEventListener("change",(e)=>{
            that.#camera.isSyncStatus=e.target.checked;
            e.target.checked=that.#camera.isSyncStatus;
            that.#camera.remoteStatus(e);
        });
        // 按钮动作
        this.$.$listBtn.forEach($bn=>{
            $bn.addEventListener("click",(e)=>{
                that.#camera.remoteCapture(e.currentTarget.dataset.commandRemote)
            })
        })
        // 显示id
        this.$.$id.innerHTML=this.id;
    }
    // 设备链接状态控制
    initConnection(){
        let that=this;
        this.#camera.addEventListener("CAMERA_REFRESH_STATUS",(e)=>{            
            that.renderStatus(e.detail);
        })
        // 命令结果
        this.#camera.addEventListener("CAMER_UPLOADED",(e)=>{
            that.showToast(e.detail.data.msg);
            that.$.$imgLatest.src="/static/upload/images/" + that.id + "/"+"imgLatest.jpg?"+Math.random();
        })
        this.#camera.addEventListener("CAMERA_IMAGE",(e)=>{
            that.showToast(e.detail.data.msg);
            that.$.$imgLatest.src="data:image/jpg;base64,"+e.detail.data;//URL.createObjectURL(e.detail.data);
        })
        // 发送结果反馈
        // this.#camera.addEventListener("WEBSOCKET_SERVER_SENT",(e)=>{
        this.#camera.addEventListener("CAMERA_MESSAGE",(e)=>{
            that.showToast(e.detail.data.msg || "收到消息"+e.detail.event);
        })
        this.#camera.addEventListener("CAMERA_CONNECTED",(e)=>{
            this.$.$listBtn.forEach($b=>($b.disabled=false));
            that.$.$cardHeader.classList.remove("text-secondary")
        })
        this.#camera.addEventListener("CAMERA_DISCONNECT",(e)=>{            
            that.$.$listBtn.forEach($b=>($b.disabled=true));
            that.$.$cardHeader.classList.add("text-secondary")
        })
    }
}
// module.exports = Camera;
//export let camera={
//    dispatchEvent:(params)=>(window.dispatchEvent(params)),
//    ws:false,
//    isSyncStatus:false,
//    timeCheck:10000,
//    timerStatus:false,
//    timerCheckConnection:false,
//    checkConnection:function(){
//
//    },
//    __status:{
//        net:{},
//        pm:{},
//        sim:{},
//        misc:{},
//        pmd:{
//            battStatus:false,//电池是否在位
//            battVolt:0,//电池电压mv
//            battLevel:0,//电池电压百分比,int
//            chargerStatus:false,//chargerStatus
//            chargeState:2,//充电状态1:正在充电 2:充电结束
//        },
//    },
//}
//Object.defineProperties(camera,{
//    status:{
//        get:()=>(camera.__status),
//        set:(v)=>{
//            if(!v){
//                v={
//                    net:false,
//                    // pm:false,
//                    // sim:false,
//                    // misc:false,
//                }
//                Object.assign(camera.__status,v);
//            }else{
//                Object.assign(camera.__status,v);                
//            }
//            if(camera.timerCheckConnection)clearTimeout(camera.timerCheckConnection);
//            camera.dispatchEvent(new CustomEvent("CAMERA_REFRESH_STATUS",{detail:camera.status}));
//        }
//    },
//    net:{
//        get:()=>{
//            return camera.status.net
//        },
//        set:(v)=>{
//            if(!v)v={
//                state:"LOST",
//                mode:0,
//                rssi:0,
//            }
//            Objet.assign(camera.status.net,data);
//        }
//    },
//    pm:{
//        get:()=>{
//            return camera.status.pm
//        },
//        set:(v)=>{
//            if(v)camera.status.pm=v;
//            else Objet.assign(camera.status.pm,{
//                isSleep:false
//            });
//        }
//    },
//    sim:{
//        get:()=>{
//            return camera.status.sim
//        },
//        set:(v)=>{
//            camera.status.sim=v;
//        }
//    },
//    misc:{
//        get:()=>{
//            return camera.status.misc
//        },
//        set:(v)=>{
//            camera.status.misc=v;
//        }
//    },
//    pmd:{
//        get:()=>{
//            return camera.status.pmd
//        },
//        set:(v)=>{
//            Object.assign(camera.status.pmd,v);
//        }
//    },
//})
