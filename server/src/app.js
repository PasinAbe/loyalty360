const express = require('express');
const cors = require('cors');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());

// E (integrations): mount the Polar webhook HERE, before express.json(), with
// express.raw({ type: 'application/json' }) so the signature is checked on the raw body:
// app.use('/api/webhooks/polar', express.raw({ type: 'application/json' }), require('./routes/polarWebhook'));

const { handlePolarWebhook } = require('./integrations/polar/polar.webhook');
const { verifyWebhook, updateWhatsAppStatuses } = require('./integrations/whatsapp/whatsapp.webhook');

app.post('/api/webhooks/polar', express.raw({ type: 'application/json' }), handlePolarWebhook);
app.get('/api/webhooks/whatsapp', verifyWebhook);
app.post('/api/webhooks/whatsapp', express.raw({ type: 'application/json' }), updateWhatsAppStatuses);

app.use(express.json());
app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/purchases', require('./routes/purchases'));
app.use('/api/rewards', require('./routes/rewards'));
app.use('/api/redemptions', require('./routes/redemptions'));
app.use('/api/me', require('./routes/me'));
app.use('/api/rules', require('./routes/rules'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/subscription', require('./routes/subscription'));
app.use('/api/billing', require('./routes/billing'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
