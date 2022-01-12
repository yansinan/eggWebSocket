let camera={
    timerStatus:false,
    resetTimer:function(){
        // 计时，超时则认为离线
        if(camera.timerStatus)clearTimeout(camera.timerStatus);
        window.dispatchEvent(new CustomEvent("CAMERA_REFRESH_STATUS",{detail:camera.status}));
        camera.timerStatus=setTimeout(()=>{
            camera.status=false;
            window.dispatchEvent(new CustomEvent("CAMERA_REFRESH_STATUS",{detail:camera.status}));
        },15000)
    },
    __status:{
        net:{},
        pm:{},
        sim:{},
        misc:{},
    }
}
Object.defineProperties(camera,{
    status:{
        get:()=>(camera.__status),
        set:(v)=>{
            if(!v){
                v={
                    net:false,
                    // pm:false,
                    // sim:false,
                    // misc:false,
                }
            }else{
                camera.resetTimer();
            }
            Object.assign(camera.__status,v);
        }
    },
    net:{
        get:()=>{
            return camera.status.net
        },
        set:(v)=>{
            if(!v)v={
                state:"LOST",
                mode:0,
                rssi:"0",
            }
            Objet.assign(camera.status.net,data);
        }
    },
    pm:{
        get:()=>{
            return camera.status.pm
        },
        set:(v)=>{
            if(v)camera.status.pm=v;
            else Objet.assign(camera.status.pm,{
                isSleep:false
            });
        }
    },
    sim:{
        get:()=>{
            return camera.status.sim
        },
        set:(v)=>{
            camera.status.sim=v;
        }
    },
    misc:{
        get:()=>{
            return camera.status.misc
        },
        set:(v)=>{
            camera.status.misc=v;
        }
    },
})


window.addEventListener("UPDATE_STATUS",(e)=>{
    camera.status=e.detail.data;
})