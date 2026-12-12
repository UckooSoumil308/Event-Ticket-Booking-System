import cors from 'cors';
import express, { Request, Response } from 'express';
import { errorHandler } from './middlewares/error.middleware';
import { authRouter } from './routes/auth.routes';

export const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRouter);

app.use(errorHandler);
