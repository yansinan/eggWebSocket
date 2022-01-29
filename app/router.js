'use strict';

/**
 * @param {Egg.Application} app - egg application
 */
module.exports = app => {
  const { router, controller } = app;
  router.get('/', controller.home.index);
  router.post('/u', controller.uploadFiles.savePhoto);
  router.get('/list/:folder', controller.uploadFiles.listImages);
  router.get('/static/mjpeg', controller.uploadFiles.proxy);
};
