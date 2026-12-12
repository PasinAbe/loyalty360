import Customer from '../models/Customer.js';

// Every query below filters by req.businessId (from the JWT). Never use findById(id) alone.

export async function listCustomers(req, res, next) {
  try {
    const { search } = req.query;
    const filter = { businessId: req.businessId };
    if (search) {
      const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { phone: rx }, { email: rx }];
    }
    const customers = await Customer.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json({ customers });
  } catch (err) {
    next(err);
  }
}

export async function getCustomer(req, res, next) {
  try {
    const customer = await Customer.findOne({ _id: req.params.id, businessId: req.businessId });
    if (!customer) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Customer not found' } });
    res.json({ customer });
  } catch (err) {
    next(err);
  }
}

export async function createCustomer(req, res, next) {
  try {
    const { name, phone, email, messagingConsent } = req.body || {};
    const customer = await Customer.create({
      businessId: req.businessId,
      name,
      phone,
      email,
      messagingConsent: Boolean(messagingConsent),
    });
    res.status(201).json({ customer });
  } catch (err) {
    next(err);
  }
}

export async function updateCustomer(req, res, next) {
  try {
    const { name, phone, email, messagingConsent } = req.body || {};
    const update = {};
    if (name !== undefined) update.name = name;
    if (phone !== undefined) update.phone = phone;
    if (email !== undefined) update.email = email;
    if (messagingConsent !== undefined) update.messagingConsent = Boolean(messagingConsent);

    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, businessId: req.businessId },
      update,
      { new: true, runValidators: true }
    );
    if (!customer) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Customer not found' } });
    res.json({ customer });
  } catch (err) {
    next(err);
  }
}

export async function deleteCustomer(req, res, next) {
  try {
    const customer = await Customer.findOneAndDelete({ _id: req.params.id, businessId: req.businessId });
    if (!customer) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Customer not found' } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
