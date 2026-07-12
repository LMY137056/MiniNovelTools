import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import { novelRouter } from './routes/novel';
import { proxyRouter } from './routes/proxy';

const app: Express = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', `http://localhost:${PORT}`],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true,
}));

app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/novel', novelRouter);
app.use('/api', proxyRouter);

app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', message: 'MiniNovelTools API is running', timestamp: new Date().toISOString() });
});

// 静态文件服务：提供前端构建产物
// 开发时 web/dist，打包后 resources/web-dist
const webDistCandidates = [
  path.join(__dirname, '../../web/dist'),
  path.join(__dirname, '../../web-dist'),
  path.join((process as any).resourcesPath || '', 'web-dist'),
  path.join(__dirname, '../web-dist'),
];
let webDistPath = '';
for (const candidate of webDistCandidates) {
  if (fs.existsSync(candidate)) {
    webDistPath = candidate;
    break;
  }
}
if (webDistPath) {
  app.use(express.static(webDistPath));
  // SPA 回退：所有非 API 请求返回 index.html
  app.get('*', (req: Request, res: Response) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'Not Found' });
    }
    res.sendFile(path.join(webDistPath, 'index.html'));
  });
} else {
  app.use((req: Request, res: Response) => {
    res.status(404).json({ error: 'Not Found' });
  });
}

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
  });
});

// 导出启动函数，供 Electron 主进程调用
export function startServer(port: number = 3001): Promise<void> {
  return new Promise((resolve) => {
    app.listen(port, () => {
      console.log(`Server is running on http://localhost:${port}`);
      resolve();
    });
  });
}

// 直接运行时自动启动（开发模式）
if (require.main === module) {
  startServer(Number(PORT));
}
