import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import customerRoutes from './routes/customers.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));

// E (integrations): mount the Polar webhook route HERE, before express.json(),
// using express.raw({ type: 'application/json' }) so the signature is checked on the raw body.
// app.use('/api/webhooks/polar', express.raw({ type: 'application/json' }), polarWebhookRouter);

app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
