function normalizePhone(input) {
  let p = String(input).replace(/[\s\-()]/g, '');
  if (p.startsWith('0')) p = '+94' + p.slice(1);   // 077... -> +9477...
  if (p.startsWith('94')) p = '+' + p;               // 9477... -> +9477...
  if (!/^\+94\d{9}$/.test(p)) throw new Error('Invalid phone number');
  return p;
}

module.exports = { normalizePhone };
