/*
 * @Author: dr 
 * @Date: 2021-01-26 
 * @Last Modified by: dr
 * @Last Modified time: 2022-01-22 08:12:07
 */

'use strict';
const Service = require('egg').Service;
// const Model_NAME=__filename.slice(__dirname.length + 1, -3);

// const _ = require('lodash');
// const awaitWriteStream = require('await-stream-ready').write
const sendToWormhole = require('stream-wormhole')
const fs = require('fs')
const path = require('path')

// 上传前获取文件基础信息
let getFileInfoByStream = (ctx, stream) => {

        let uploadForder = "upload/images";
        // 所有表单字段都能通过 `stream.fields` 获取到
        const fileName = path.basename(stream.filename) // 文件名称
        const extname = path.extname(stream.filename).toLowerCase() // 文件扩展名称
        if (!extname) {
            throw new Error(res.__('validate_error_params'));
        }
        // 生成文件名
        // let ms = (new Date()).getTime().toString() + extname;
        return {
            uploadForder,
            // uploadFileName: newFileName,
            fileName,
            fileType: extname
        }

}

class ServicePlugin extends Service {
    async multipart() {
        const tmp = require('tmp')
        const fs = require('fs')
        const ctx = this.ctx
        const files = [];
        ctx.files = files
        let fields, part;
        if (this.ctx.get('Content-Type').startsWith('multipart/')) {
          try {
            // const file = await ctx.getFileStream()
            // files.push(file);
            // fields = stream.fields;
            // const sendToWormhole = require('stream-wormhole');
            // let result = await ctx.oss.put('egg-multipart-test/' + part.filename, part);
            // await sendToWormhole(part);
            const parts = ctx.multipart({ autoFields: true });
            while ((part = await parts()) != null) {
              if (part.length) {
              } else if (part.filename) {
                const tmpFile = tmp.fileSync({prefix: 'eggjs-upload-'})
                const ws = fs.createWriteStream(null, {fd:tmpFile.fd})
                part.pipe(ws)
                part.path = tmpFile.name
                part.fd = tmpFile.fd
                files.push(part)
              }
            }
            fields = parts.field
          } catch (err) {
            //await sendToWormhole(part);
            throw err;
          }
        }
        return [files, fields];
    }
    async create() {
        const console=this.logger;
        const {
            ctx,
            app
        } = this;            
        //存放路径
        // let options = !_.isEmpty(app.config.doraUploadFile.uploadFileFormat) ? app.config.doraUploadFile.uploadFileFormat : {};
        const publicDir = this.publicDir;
        let pathServer, returnPath;
        let listReturenPath=[];
        let listObjImage=[];//返回的文件信息对象数组
        const parts = ctx.multipart({ autoFields: true });
        // 存储结果的 字段和文件数组
        const files = [];
        ctx.files = files
        let fields, part;
        while ((part = await parts()) != null) {
            if (part.length) {
                console.info("field: " + part[0]);
                console.info("value: " + part[1]);
            } else if (part.filename) {
                // console.info("uploadFiles.service=>uploading fileInfo from part: " , part);
                //// 在upload/images下，按控制器分文件夹
                //options.subdirMod=parts.field.nameMod?parts.field.nameMod:'';
                ////控制器文件夹下是否按id分文件夹
                //options.subPath=parts.field.subPath?parts.field.subPath:'';
                //// isKeepName按文件名保存
                //let isKeepName = parts.field.isKeepName || false; // 默认不保留原文件名，防止乱码
                
                let {
                    uploadForder,
                    // uploadFileName,
                    fileName,
                    fileType
                } = await getFileInfoByStream(ctx, part);

                //// 可能原名保存，或者使用服务器端名称；
                //let nameServerFile=isKeepName?fileName:uploadFileName+fileType;
                let nameServerFile=fileName
                let tmp=path.join(this.publicDir,uploadForder, nameServerFile);
                pathServer=this.existsSyncFolder(tmp);
                
                const writeStream = fs.createWriteStream(pathServer)
                try {
                    await part.pipe(writeStream);
                } catch (err) {
                    // 必须将上传的文件流消费掉，要不然浏览器响应会卡死
                    await sendToWormhole(part)
                    throw err
                }
                part.path = pathServer
                files.push(part)

                returnPath=`${app.config.static.prefix}/${uploadForder}/${nameServerFile}`;//${app.config.server_path}
                listReturenPath.push(returnPath);
                listObjImage.push({
                    pathServer,
                    name:fileName,//+fileType,
                    nameServerFile:`${nameServerFile}`,
                    url:returnPath,
                    type:part.mime,
                })
            }
        }
        fields = parts.field
        ctx.request.body=Object.assign(ctx.request.body,parts.field);
        let res={
            pathServer,
            path: listReturenPath[0] || returnPath,
            listPath:listReturenPath,
            listInfoImage:listObjImage,
            fields
        }
        // 设置响应内容和响应状态码
        return res
    }
    async symLink(pathSrc,pathNew){
        try{
            if (fs.existsSync(pathNew)) fs.unlinkSync(pathNew);
            fs.symlinkSync(pathSrc,pathNew);
            return pathNew;
        }catch(e){
            return false;
        }
    }
    async mv(oldPath,newPath){
        const console=this.logger;
        try{
            if(this.existsSyncFolder(oldPath) && this.existsSyncFolder(newPath)){
                fs.renameSync(oldPath, newPath);
                return newPath;
            }                
        }catch(e){
            throw e;
            debugger;
            return false
        }
        return false;
    }
    async cp(oldPath,newPath){
        const console=this.logger;
        // 验证路径 & 复制
        const readStream = this.existsSync(oldPath) && fs.createReadStream(oldPath);
        const writeStream = this.existsSyncFolder(newPath) && fs.createWriteStream(newPath);
        try{
            if(readStream && writeStream)readStream.pipe(writeStream);
            return newPath;
        }catch(e){
            throw new Error("复制文件出错"+(readStream?"true":"false")+" , "+(writeStream?"true":"false"));
            debugger;
            return false;
        }
        return false;
    }
    // 删除单个文件
    async delete(inPayload) {
        const {
            ctx,
            app
        } = this;            
        // if (!checkCurrentId(ids)) {
        //     throw new Error(ctx.__("validate_error_params"));
        // } else {
        //     ids = ids.split(',');
        // }
        let payload=inPayload || ctx.request.body || ctx.query || {} ;
        let urlFile=payload.url;
        //存放路径
        let options = !_.isEmpty(app.config.doraUploadFile.uploadFileFormat) ? app.config.doraUploadFile.uploadFileFormat : {};
        const publicDir = options.upload_path || (process.cwd() + '/app/public');
        let res={
            status:"fail",
            message:"",
            data:payload,
        }
        if(urlFile){
            res.urlFile=urlFile;
            // 文件本地路径：
            let pathFile=urlFile.split(`${app.config.static.prefix}/`);//${app.config.server_path}
            pathFile=`${publicDir}/`+pathFile[1];

            res.pathFile=pathFile;
            // 文件是否存在;
            if (!fs.existsSync(pathFile)) {
                res.status="fail:no-exist";
                res.message="no-exist:"+pathFile;
                return res;
            }
            fs.unlinkSync(pathFile);
            res.status="success";
            return res;
        }
        res.status="fail:no-url";
        res.message="no-url:"+ JSON.stringify(payload)
        return res;
    }

    // 遍历文件,inPath相对于app/public
    listUrlImg(inPath){
        const {
            ctx,
            app
        } = this;
        let that=this;
        //存放路径
        const root = this.joinPublic(inPath) || this.publicDir;

        let listFilePathTree=[];
        listFilePathTree=getListFile(root,listFilePathTree);
        function getListFile(dir,list){
            if(!that.existsSyncFolder(dir,true))return list;
            var arr = fs.readdirSync(dir);
            arr.forEach(function(item){
                var fullpath = path.join(dir,item);
                var stats = fs.statSync(fullpath);
                if(stats.isDirectory()){
                    getListFile(fullpath,list);
                }else{
                    // let urlRoot=path.join(app.config.static.prefix,inPath);//${app.config.server_path}
                    list.push(fullpath.replace(that.publicDir,app.config.static.prefix));
                    // list.push(path.join(app.config.static.prefix,inPath))
                }
            });
            return list;
        }
        return listFilePathTree;
    }
    //缓存json数据
    async cacheJSON(pathFile,objCallBack,isLocalFirst=true,isUpdateAfter=true){
        const {
            ctx,
            app
        } = this; 
        let that=this;
        // const console=this.logger;
        const folder=path.dirname(pathFile);
        const strFile=path.basename(pathFile);
        if (!fs.existsSync(folder)) fs.mkdirSync(folder,{recursive: true});
        let data=false;
        let res = false;
        // 强制更新
        if(isLocalFirst){
            // 优先用内存缓存
            data = app.cache.get(strFile);
            if(!_.isEmpty(data)){
                //data=JSON.parse(data);
                // console.info("缓存from:memory:",strFile);
            }else if (fs.existsSync(pathFile)) {
                // 同步读取:TODO错误处理
                data = JSON.parse(fs.readFileSync(pathFile, 'utf-8'));
                // console.info("缓存from:file:",strFile);
            }
        }
        if((!isLocalFirst || _.isEmpty(data))){// 如果强制更新，或者没有缓存，或者强制后更新             
            data=await objCallBack.fun.call(objCallBack.tar || this,...(objCallBack.params || []));//:TODO错误处理
            ctx.runInBackground(async () => {
                let jsonData=JSON.stringify(data);
                // 写入内存缓存
                ctx.helper.setMemoryCache(strFile, data, 1000 * 60 * 60 * 24);
                // 写入缓存目录:TODO错误处理
                res = fs.writeFileSync(pathFile, jsonData);
                // console.info("service.uploadFiles.cacheJSON 延迟缓存memory&file完成",strFile);
            });
        }
        if(isUpdateAfter){
            ctx.runInBackground(async () => {
                try{
                    // 这里面的异常都会统统被 Backgroud 捕获掉，并打印错误日志
                    res = await this.cacheJSON(pathFile,objCallBack,false,false);
                    // console.info("service.uploadFiles.cacheJSON 事后更新",strFile);
                }catch(err){
                    debugger;
                    that.logger.error("service.uploadFiles.cacheJSON 事后更新失败；清除所有缓存",strFile);
                    ctx.helper.setMemoryCache(strFile, false, 0);
                    // 文件是否存在;
                    if (fs.existsSync(pathFile)) {
                        fs.unlinkSync(pathFile);
                    }
                    throw err;
                }
            });
            //new Promise((resolve,reject)=>{
            //    return this.cacheJSON(pathFile,objCallBack,false,false);
            //}).then(res=>{
            //    console.info("service.uploadFiles.cacheJSON 事后更新",res);
            //})
        }
        return data || res;
    }
    // 保存二进制文件:return=>{pathFile:服务器绝对路径,url:访问的相对}
    async saveBinary(urlFile,data){
        let pathFile=this.joinPublic(urlFile)
        let folder=this.existsSyncFolder(path.dirname(pathFile));
        if (!folder) return false;
        // 写入缓存目录:TODO错误处理
        let res = fs.writeFileSync(pathFile, data ,"binary");
        res=res || {};
        res.pathFile=pathFile;
        res.url="/static/"+urlFile;
        return res;  
    }
    // 检查文件，无论是否存在都创建文件夹
    existsSyncFolder(inPath,isFolderPath=false){
        const console=this.logger;
        let folder=isFolderPath ? inPath: path.dirname(inPath);
        if (!fs.existsSync(folder)) {
            fs.mkdirSync(folder,{recursive: true});
        }
        if(fs.existsSync(folder))return inPath
        else return false;
    }
    existsSync(pathFile){
        const console=this.logger;
        let folder=this.existsSyncFolder(path.dirname(pathFile));
        if(folder && fs.existsSync(pathFile))return pathFile
        else return false;
    }
    // 检查文件，无论是否存在都创建文件夹
    //existsURLSync(urlFile){
    //    const console=this.logger;
    //    const {
    //        ctx,
    //        app
    //    } = this;   
    //    let pathFile=this.joinPublic(urlFile)
    //    let folder=path.dirname(pathFile);
    //    if (!fs.existsSync(folder)) {
    //        fs.mkdirSync(folder,{recursive: true});
    //    }
    //    if(fs.existsSync(pathFile))return path.join(app.config.static.prefix,urlFile)//`${app.config.static}/${uploadForder}/${nameServerFile}`;
    //    else return false;
    //}
    // 根据绝对路径path生成url
    pathToURL(inPath){ return path.join(this.app.config.static.prefix,inPath.replace(this.publicDir,""));}
    joinPublic(...params){return path.join(this.publicDir,...params)}
    get publicDir(){return (process.cwd() + '/app/public');}
    get uploadDir(){return (process.cwd() + '/app/public/upload');}
    get model(){
        if(!this._model)this._model=this.ctx.model[__filename.slice(__dirname.length + 1, -3)];
        return this._model;
    }
}

module.exports = ServicePlugin;
