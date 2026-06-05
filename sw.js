// 缓存版本和缓存列表
const CACHE_VERSION = 'v1.0.0';
const CACHE_LIST = [
  '/',
  '/index.html',
  '/favicon.png',
  '/manifest.json',
  '/assets/index-DP_KkA8D.js',
  '/assets/index-B7WN4Ygs.css',
  'https://miaoda-font.cdn.bcebos.com/static/font_v1/fonts-code.css'
];

// 安装阶段：缓存核心资源
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then(cache => cache.addAll(CACHE_LIST))
      .then(() => self.skipWaiting()) // 跳过等待，直接激活
  );
});

// 激活阶段：清理旧缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.filter(name => name !== CACHE_VERSION)
          .map(name => caches.delete(name))
      );
    }).then(() => self.clients.claim()) // 接管所有客户端
  );
});

// 请求拦截：优先从缓存读取，无缓存则请求网络
self.addEventListener('fetch', (event) => {
  // 忽略跨域字体/脚本的特殊请求（避免缓存跨域资源报错）
  if (event.request.url.includes('miaoda-font.cdn.bcebos.com')) {
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    );
    return;
  }

  // 核心资源：缓存优先
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        return response || fetch(event.request).then(fetchRes => {
          // 缓存新的请求结果（非核心资源也缓存）
          return caches.open(CACHE_VERSION).then(cache => {
            cache.put(event.request, fetchRes.clone());
            return fetchRes;
          });
        });
      }).catch(() => {
        // 离线且无缓存时，返回基础页面（仅针对HTML）
        if (event.request.mode === 'navigate') {
          return caches.match('/index.html');
        }
      })
  );
});