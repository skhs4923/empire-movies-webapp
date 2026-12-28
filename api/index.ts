import express from 'express';
import { registerMovieApiRoutes } from '../server/movieApi.ts';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));

registerMovieApiRoutes(app);

export default app;
