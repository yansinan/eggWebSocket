/*
 * @Author: dr 
 * @Date: 2021-1-23 
 * @Description local 本地
 * @Last Modified by: dr
 * @Last Modified time: 2022-01-12 04:09:27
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
    // 摄像头上传文件，并归类整理；$imei/$date/$date_$time.jpg   $imei/imageLatest.jpg
    async savePhoto() {
        const {
            ctx,
            app
        } = this;
        let service=ctx.service[SERVICE_NAME];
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
        if(res && res.fields && res.listInfoImage){
            let date,time,urlDate,urlLatest;
            res.listInfoImage.forEach(v=>{
                if(res.fields.time){
                    date=res.fields.time.split("_")[0];
                    time=res.fields.time.split("_")[1].split(".")[0];
                    urlDate=service.cp(v.pathServer,path.join(service.uploadDir,"/images/",res.fields.imei,date,res.fields.time+".jpg"));
                    urlDate=urlDate && service.joinPublic("upload","/images/",res.fields.imei,date,res.fields.time+".jpg")
                }
                let pathDest=path.join(service.uploadDir,"/images/",res.fields.imei,"/imgLatest.jpg");
                urlLatest=service.mv(v.pathServer,pathDest);
                urlLatest = urlLatest && service.joinPublic("upload","/images/",res.fields.imei,"/imgLatest.jpg")
            })
            // 设置响应内容和响应状态码
            console.log(urlLatest,urlDate);
            ctx.body= {
                data: {
                    urlLatest,
                    urlDate,
                }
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
        try {
            listURLImages = await service.listUrlImg("upload/images");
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
                data: {
                    listURLImages,
                }
            };
        }
    
    }
}

module.exports = UserController;