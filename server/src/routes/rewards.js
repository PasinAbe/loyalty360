const router = require('express').Router();
const { auth, allow, tenant } = require('../middleware/auth');
const { listRewards, createReward, updateReward, deleteReward } = require('../services/rewards');
const { AppError } = require('../services/points');
const wrap = require('../utils/wrap');

router.use(auth, allow('owner', 'cashier'), tenant);

// Both names are sent because the POS uses requiredPoints and the owner screen maps from pointsCost.
const shape = (r) => ({
  id: String(r._id),
  name: r.name,
  requiredPoints: r.pointsCost,
  pointsCost: r.pointsCost,
  status: r.active ? 'active' : 'inactive',
  active: r.active,
});

// GET /api/rewards?status=active   (cashier + owner)
router.get('/', wrap(async (req, res) => {
  const rewards = await listRewards(req.businessId, { onlyActive: req.query.status === 'active' });
  res.json(rewards.map(shape));
}));

// POST /api/rewards  { name, pointsCost }   (owner)
router.post('/', allow('owner'), wrap(async (req, res) => {
  const reward = await createReward(req.businessId, req.body || {});
  res.status(201).json(shape(reward));
}));

// PUT /api/rewards/:id  { name?, pointsCost?, active? }   (owner)
router.put('/:id', allow('owner'), wrap(async (req, res) => {
  const reward = await updateReward(req.businessId, req.params.id, req.body || {});
  if (!reward) throw new AppError(404, 'Reward not found');
  res.json(shape(reward));
}));

// DELETE /api/rewards/:id   (owner) - deactivates instead if it was already redeemed
router.delete('/:id', allow('owner'), wrap(async (req, res) => {
  const result = await deleteReward(req.businessId, req.params.id);
  if (!result) throw new AppError(404, 'Reward not found');
  res.json(result);
}));

module.exports = router;
