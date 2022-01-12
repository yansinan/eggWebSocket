/* eslint valid-jsdoc: "off" */

'use strict';
const path = require('path')
/**
 * @param {Egg.EggAppInfo} appInfo app info
 */
module.exports = appInfo => {
  /**
   * built-in config
   * @type {Egg.EggAppConfig}
   **/
  const config = exports = {};

  // use for cookie sign key, should change to your own and keep security
  config.keys = appInfo.name + '_1641738196421_7475';

  // add your middleware config here
  config.middleware = [];

  // add your user config here
  const userConfig = {
    // myAppName: 'egg',
  };
  //config.multipart = {
  //  mode: 'file',
  //};
  // 文件上传
  config.multipart= {
    fileSize: '5mb',
    mode: 'stream',
    fileExtensions: ['.jpg','.doc', '.docx'], // 扩展几种上传的文件格式
  }
  
  config.static= {
    prefix: '/static',
    dir: [path.join(appInfo.baseDir, 'app/public'), ],
    maxAge: 0,//31536000,
    buffer:false,//是否将缓存文件保存在内存中
    dynamic :true,// 如果当前访问的静态资源没有缓存，则缓存静态文件，和`preload`配合使用；
    preload: false,
  }
  // 安全防范关闭：TOTO优化20220112
  config.security = {
    csrf: {
      enable: false,
    },
  };
  return {
    ...config,
    ...userConfig,
  };
};
