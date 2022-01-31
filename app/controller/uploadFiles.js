/*
 * @Author: dr 
 * @Date: 2021-1-23 
 * @Description local 本地
 * @Last Modified by: dr
 * @Last Modified time: 2022-01-30 21:44:58
 */
const Controller = require('egg').Controller;
const path = require('path')

const SERVICE_NAME=__filename.slice(__dirname.length + 1, -3);


class UserController extends Controller {

    /**
     * @api {post} /u 文件上传
     * @apiDescription 文件上传，上传用户头像等，支持多文件
     * @apiName /u
     * @apiGroup Normal
     * @apiParam {file} file 文件
     * @apiParam {string} action 文件类型 uploadimage:图片  uploadfile:文件
     * @apiParam {string} nameMod 控制器名称，用于创建文件路径
     * @apiParam {string} subPath 控制器目录下的子文件夹，用于创建文件路径，例如:$nameMod/$id/xxx.jpg
     * @apiParam {string} token 登录时返回的参数鉴权
     * @apiSuccess {json} result
     * @apiSuccessExample {json} Success-Response:
     *{
     *    "status": 200,
     *    "message": "get data success",
     *    "server_time": 1544167579835,
     *    "data": 
     *    {
     *       "path": "http://creatorchain.oss-cn-hongkong.aliyuncs.com/upload/images/img1544167579253.png" // 文件链接
     *       "listPath":[]
     *       "listInfoImage":{
     *          name,url,type
     *       }
     *    } 
     *}
     * @apiSampleRequest http://localhost:8080/manage/dr/uploadFiles
     * @apiVersion 1.0.0
     */
    async create() {
        const {
            ctx,
            app
        } = this;
        try {
            let service=ctx.service[SERVICE_NAME];
            let res = await service.create();
            debugger 
            // 设置响应内容和响应状态码
            ctx.body= {
                data: {
                    path: res.path,
                    listPath:res.listPath,
                    listInfoImage:res.listInfoImage,
                }
            };

        } catch (error) {
            debugger;
            ctx.body= {
                status:"error",
                message: error,
                data: error,
            };
        }
    }
    // 保存照片文件：最新和按日期分类存放
    classifyPhoto(pathSrcFile,id,strDateTime){
        let urlDate,urlLatest;
        const { ctx, app } = this;
        const service=ctx.service[SERVICE_NAME];
        const pathLatestFile=path.join(service.uploadDir,"/images/",id,"/imgLatest.jpg");
        if(strDateTime){
            const date=strDateTime.split("_")[0];
            const time=strDateTime.split("_")[1].split(".")[0];
            const pathClassifiedFile=path.join(service.uploadDir,"/images/",id,date,strDateTime+".jpg")
            urlDate=service.mv(pathSrcFile,pathClassifiedFile);
            urlDate=urlDate && service.pathToURL(pathClassifiedFile)
            // 软连接imgLatest.jpg
            urlLatest=service.symLink(pathClassifiedFile,pathLatestFile);
            urlLatest = urlLatest && service.pathToURL(pathLatestFile)
        }else{
            urlLatest=service.mv(pathSrcFile,pathLatestFile);
            urlLatest = urlLatest && service.pathToURL(pathLatestFile);            
        }
        return {urlLatest,urlDate}
    }
    // 摄像头上传文件，并归类整理；$imei/$date/$date_$time.jpg   $imei/imageLatest.jpg
    async savePhoto() {
        const { ctx, app } = this;
        const service=ctx.service[SERVICE_NAME];
        let res=false;
        try {
            res = await service.create();
        } catch (error) {
            debugger;
            ctx.body= {
                status:"error",
                message: error,
                data: error,
            };
        }
        // 读imei
        let resURL={}
        if(res && res.fields && res.listInfoImage){
            res.listInfoImage.forEach(v=>{
                let id=res.fields.imei;
                let strDateTime=res.fields.time;
                let pathSrcFile=v.pathServer;
                resURL=this.classifyPhoto(pathSrcFile,id,strDateTime);
                console.log("savePhoto.uploadFiles.controller:resURL:",resURL);
            })
            // 设置响应内容和响应状态码
            ctx.body= {
                data: resURL
            };
        }
    }
    async listImages(){
        const {
            ctx,
            app
        } = this;
        let service=ctx.service[SERVICE_NAME];
        let listURLImages=false;
        let folder=path.join("upload/images",this.ctx.params.folder || "")
        try {
            listURLImages = await service.listUrlImg(folder);
        } catch (error) {
            debugger;
            ctx.body= {
                status:"error",
                message: error,
                data: error,
            };
        }
        if(listURLImages && listURLImages.length>0){
            // 设置响应内容和响应状态码
            console.log(listURLImages);
            ctx.body= {
                status:200,
                data: {
                    listURLImages,
                },
                msg:"",
            };
        }else{
            ctx.body= {
                status:404,
                data: {
                    listURLImages,
                },
                msg:"此设备尚未上传任何文件"
            };
        }
    
    }
    // mjpeg代理
    async proxy(){
        const ctx = this.ctx;
        let urlMJPEG=ctx.query.url || "http://mjpeg.sanford.io/count.mjpeg";//"http://192.168.1.159:8081/camera/start"//

        const result = await ctx.curl(urlMJPEG, {
            streaming: true, //
        });
        // result.res is stream
        ctx.body = result.res;
        ctx.set(result.headers); //要用headers,不是header
    }
}

module.exports = UserController;