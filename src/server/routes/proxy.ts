import { Router, Request, Response } from 'express';
import axios from 'axios';

const router = Router();

// 支持的书源代理配置
// 起点使用移动端（PC 端 www.qidian.com 被 WAF 拦截）
const PROXY_SOURCES: Record<string, { origin: string; ua: string; needsFrameBustRemoval?: boolean }> = {
  qidian: {
    origin: 'https://m.qidian.com',
    ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    needsFrameBustRemoval: true, // 起点有 frame-busting 脚本，需要移除
  },
  fanqie: {
    origin: 'https://fanqienovel.com',
    ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
  },
};

// 注入到代理页面的检测脚本
// 功能：
// 1. 拦截所有 <a> 点击：
//    - 匹配书籍 URL → postMessage 通知父窗口跳转到 tools 详情页
//    - 同站链接 → 重写为代理 URL，让导航继续走代理（闭环浏览）
// 2. 重写 pushState/replaceState + popstate + setInterval 监控 SPA URL 变化
// 3. 拦截表单提交：将 action 重写为代理 URL，让搜索等功能也走代理
const DETECTION_SCRIPT = `<script>(function(){
  var SOURCE = window.__PROXY_SOURCE__;
  var PROXY_BASE = '/api/proxy/' + SOURCE + '/';
  // 书源 origin（从 base 标签获取，或硬编码）
  var ORIGINS = {
    qidian: ['m.qidian.com', 'www.qidian.com', 'qidian.com'],
    fanqie: ['fanqienovel.com', 'www.fanqienovel.com']
  };
  var origins = ORIGINS[SOURCE] || [];

  // 通知父窗口当前 URL
  function notify(url) {
    try { window.parent.postMessage({ type: 'proxy-url', url: url, source: SOURCE }, '*'); } catch(e) {}
  }

  // 检测书籍 URL，匹配则通知父窗口跳转，返回 true
  function detectBook(url) {
    var m;
    if (SOURCE === 'qidian' && (m = url.match(/qidian\\.com\\/book\\/(\\d+)/))) {
      try { window.parent.postMessage({ type: 'book-detected', source: 'qidian', bookId: m[1], url: url }, '*'); } catch(e) {}
      return true;
    }
    if (SOURCE === 'fanqie' && (m = url.match(/fanqienovel\\.com\\/page\\/(\\d+)/))) {
      try { window.parent.postMessage({ type: 'book-detected', source: 'fanqie', bookId: m[1], url: url }, '*'); } catch(e) {}
      return true;
    }
    return false;
  }

  // 判断 URL 是否属于当前书源
  function isSameSite(url) {
    try {
      var host = new URL(url).hostname;
      return origins.indexOf(host) >= 0;
    } catch(e) { return false; }
  }

  // 将原站 URL 转换为代理 URL
  function toProxyUrl(url) {
    try {
      var u = new URL(url);
      var path = u.pathname + u.search + u.hash;
      return PROXY_BASE + path.replace(/^\\//, '');
    } catch(e) { return url; }
  }

  var lastUrl = location.href;
  notify(lastUrl);
  detectBook(lastUrl);

  // 重写 pushState/replaceState 捕获 SPA 导航
  ['pushState', 'replaceState'].forEach(function(method) {
    var orig = history[method];
    history[method] = function() {
      orig.apply(this, arguments);
      var newUrl = location.href;
      if (newUrl !== lastUrl) {
        lastUrl = newUrl;
        notify(newUrl);
        detectBook(newUrl);
      }
    };
  });

  window.addEventListener('popstate', function() {
    var newUrl = location.href;
    if (newUrl !== lastUrl) {
      lastUrl = newUrl;
      notify(newUrl);
      detectBook(newUrl);
    }
  });

  // 兜底轮询
  setInterval(function() {
    var newUrl = location.href;
    if (newUrl !== lastUrl) {
      lastUrl = newUrl;
      notify(newUrl);
      detectBook(newUrl);
    }
  }, 800);

  // 拦截所有点击
  document.addEventListener('click', function(e) {
    var node = e.target;
    while (node && node !== document) {
      if (node.tagName === 'A' && node.href) {
        var href = node.href;
        // 书籍 URL → 通知父窗口跳转，阻止默认导航
        if (detectBook(href)) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        // 同站链接 → 重写为代理 URL，继续走代理
        if (isSameSite(href) && href.indexOf('javascript:') !== 0) {
          e.preventDefault();
          e.stopPropagation();
          window.location.href = toProxyUrl(href);
          return;
        }
        // 外站链接 → 在新窗口打开（不脱离 iframe 代理环境）
        if (href.indexOf('javascript:') !== 0 && href.indexOf('#') !== 0) {
          e.preventDefault();
          e.stopPropagation();
          try { window.open(href, '_blank'); } catch(err) {}
          return;
        }
        break;
      }
      node = node.parentNode;
    }
  }, true);

  // 拦截表单提交：将 action 重写为代理 URL
  document.addEventListener('submit', function(e) {
    var form = e.target;
    if (form && form.tagName === 'FORM') {
      var action = form.getAttribute('action');
      if (action) {
        var actionUrl;
        try { actionUrl = new URL(action, location.href).href; } catch(err) { actionUrl = action; }
        if (isSameSite(actionUrl)) {
          form.setAttribute('action', toProxyUrl(actionUrl));
        }
      } else {
        // 默认提交到当前 URL（代理 URL）
        form.setAttribute('action', location.href);
      }
    }
  }, true);

  // 重写 XMLHttpRequest 和 fetch，让 API 请求也走代理（可选，处理 SPA 数据请求）
  // 注意：这可能过于激进，暂时注释掉，仅处理页面导航
  /*
  var origFetch = window.fetch;
  window.fetch = function(input, init) {
    if (typeof input === 'string' && isSameSite(input)) {
      input = toProxyUrl(input);
    }
    return origFetch.call(this, input, init);
  };
  */
})();</script>`;

// 代理路由：/api/proxy/:source/*
// 同时支持 GET 和 POST（表单提交）
function handleProxy(req: Request, res: Response) {
  const { source } = req.params;
  const config = PROXY_SOURCES[source];
  if (!config) {
    return res.status(404).send('Unknown proxy source: ' + source);
  }

  // 构建目标 URL
  const restPath = req.params[0] || '';
  const query = req.url.includes('?') ? '?' + req.url.split('?')[1] : '';
  const targetUrl = config.origin + '/' + restPath + query;

  const isPost = req.method === 'POST';

  const axiosConfig: any = {
    headers: {
      'User-Agent': config.ua,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9',
      'Referer': config.origin + '/',
    },
    timeout: 15000,
    maxRedirects: 5,
    validateStatus: (s: number) => s < 500,
    responseType: 'text',
  };

  if (isPost) {
    axiosConfig.method = 'post';
    axiosConfig.data = req.body;
    // 传递 Content-Type
    if (req.headers['content-type']) {
      axiosConfig.headers['Content-Type'] = req.headers['content-type'];
    }
  }

  axios(targetUrl, axiosConfig).then((response: any) => {
    const contentType = String(response.headers['content-type'] || '');

    // HTML 页面：注入 base 标签和检测脚本
    if (contentType.includes('text/html')) {
      let html: string = response.data;

      // 起点专用：移除 frame-busting 脚本（检测 iframe 嵌入的逻辑）
      // 起点的脚本：if (top.location !== self.location) { ... top.location = self.location; }
      if (config.needsFrameBustRemoval) {
        // 注入 frame-bust 中和脚本（必须在页面最前面执行）
        // 策略：
        // 1. 让 top === self 返回 true（通过重写 window.top）
        // 2. 让 top.location 返回 self.location（避免 !== 比较为 true）
        // 3. 让 top.location = xxx 赋值变成空操作（避免跳转逃出 iframe）
        const frameBustNeutralize = `<script>(function(){
          try {
            // 重写 window.top 让其指向 window.self
            Object.defineProperty(window, 'top', {
              get: function() { return window.self; },
              set: function() {},
              configurable: true
            });
          } catch(e) {}
          try {
            // 重写 parent 也指向 self
            Object.defineProperty(window, 'parent', {
              get: function() { return window.self; },
              set: function() {},
              configurable: true
            });
          } catch(e) {}
        })();</script>`;
        html = html.replace(/<head[^>]*>/i, (m) => m + frameBustNeutralize);
      }

      // 注入 base 标签，让相对资源（CSS/JS/图片）从原站加载
      const baseTag = `<base href="${config.origin}/">`;
      if (/<head[^>]*>/i.test(html)) {
        html = html.replace(/<head[^>]*>/i, (m) => m + baseTag);
      } else if (/<html[^>]*>/i.test(html)) {
        html = html.replace(/<html[^>]*>/i, (m) => m + baseTag);
      } else {
        html = baseTag + html;
      }

      // 注入代理源标识
      const sourceVar = `<script>window.__PROXY_SOURCE__="${source}";</script>`;

      // 在 </head> 前注入源标识，在 </body> 前注入检测脚本
      if (/<\/head>/i.test(html)) {
        html = html.replace(/<\/head>/i, sourceVar + '</head>');
      }
      if (/<\/body>/i.test(html)) {
        html = html.replace(/<\/body>/i, DETECTION_SCRIPT + '</body>');
      } else {
        html += DETECTION_SCRIPT;
      }

      res.set('Content-Type', 'text/html; charset=utf-8');
      res.set('X-Proxy-Source', source);
      res.set('X-Proxy-Target', targetUrl);
      return res.send(html);
    }

    // 非 HTML 资源：直接转发
    res.set('Content-Type', contentType);
    return res.send(response.data);
  }).catch((err: any) => {
    console.error('[Proxy] 代理失败:', source, targetUrl, err.message);
    return res.status(502).send(`
      <html><body style="font-family:system-ui;padding:40px;color:#333;background:#fff">
      <h2>代理请求失败 / Proxy Error</h2>
      <p>书源: ${source}</p>
      <p>目标: ${targetUrl}</p>
      <p>错误: ${err.message}</p>
      <p style="margin-top:20px;color:#999">可能是书源 WAF 拦截或网络问题，请稍后重试或直接访问原站。</p>
      </body></html>
    `);
  });
}

router.get('/proxy/:source/*', handleProxy);
router.post('/proxy/:source/*', handleProxy);

export { router as proxyRouter };
