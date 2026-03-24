# eggWebSocket

基于 [Egg.js](https://eggjs.org/) 框架的 WebSocket 服务示例。

## 项目简介

eggWebSocket 提供了一个简单的 WebSocket 服务端实现，适合用于学习、实验和小型项目。通过在 Egg.js 框架中集成 WebSocket，可实现 HTTP 与 WebSocket 服务的统一管理。

## 主要特性
- 基于 Egg.js 框架，易于扩展
- 支持 WebSocket 连接初始化
- 事件驱动，便于自定义处理逻辑

## 目录结构

- `app.js`：应用入口，负责 HTTP 服务和 WebSocket 初始化
- 其余目录和文件请根据实际项目结构补充

## 关键代码说明

`app.js` 示例：
```js
module.exports = app => {
	app.once('server', server => {
		// websocket
		app.initWebSocket && app.initWebSocket(server);
	});
	app.on('error', (err, ctx) => {
		// report error
	});
};
```




## QuickStart

<!-- add docs here for user -->

see [egg docs][egg] for more detail.

### Development

```bash
$ npm i
$ npm run dev
$ open http://localhost:7001/
```

### Deploy

```bash
$ npm start
$ npm stop
```

### npm scripts

- Use `npm run lint` to check code style.
- Use `npm test` to run unit test.
- Use `npm run autod` to auto detect dependencies upgrade, see [autod](https://www.npmjs.com/package/autod) for more detail.


[egg]: https://eggjs.org