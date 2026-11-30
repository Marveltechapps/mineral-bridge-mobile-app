export type SellerPayoutInput = {
  method?: string;
  holder?: string;
  bank?: string;
  account?: string;
  account2?: string;
  code?: string;
};

const BANK = new Set(['Bank transfer', 'NEFT', 'RTGS']);
const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const SWIFT = /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/;
const UPI = /^[\w.-]{2,}@[a-zA-Z]{2,}$/;

export function sellerPayoutErrors(input: SellerPayoutInput): Record<string, string> {
  const e: Record<string, string> = {};
  const method = input.method || '';
  if (!method) {
    e.method = 'Choose how you want to be paid';
    return e;
  }
  if (method === 'UPI') {
    if ((input.bank || '').trim().length < 2) e.bank = 'Account holder name is required';
    if (!UPI.test((input.account || '').trim())) e.account = 'Enter a valid UPI ID, e.g. name@okbank';
    return e;
  }
  if (BANK.has(method)) {
    const account = (input.account || '').replace(/\s/g, '');
    const code = (input.code || '').trim().toUpperCase();
    if ((input.holder || '').trim().length < 2) e.holder = 'Enter the account holder name';
    if ((input.bank || '').trim().length < 2) e.bank = 'Enter the bank name';
    if (!/^\d{6,18}$/.test(account)) e.account = 'Enter a 6–18 digit account number';
    if ((input.account2 || '').replace(/\s/g, '') !== account) e.account2 = 'Account numbers do not match';
    if (!(IFSC.test(code) || SWIFT.test(code))) e.code = 'Enter a valid IFSC (11 characters) or SWIFT (8 or 11)';
    return e;
  }
  if ((input.bank || '').trim().length < 2) e.bank = 'Bank / wallet name is required';
  if ((input.account || '').trim().length < 6) e.account = 'Enter a valid account or wallet number';
  return e;
}

export function sellerPayoutBody(input: SellerPayoutInput) {
  const method = input.method || '';
  if (method === 'UPI') {
    return { method: 'upi', label: method, holder: (input.bank || '').trim(), upiId: (input.account || '').trim() };
  }
  if (BANK.has(method)) {
    return {
      method: 'bank_transfer',
      label: method,
      holder: (input.holder || '').trim(),
      bankName: (input.bank || '').trim(),
      account: (input.account || '').replace(/\s/g, ''),
      ifsc: (input.code || '').trim().toUpperCase(),
    };
  }
  const wire = method === 'Bitcoin' ? 'btc' : 'other';
  return {
    method: wire,
    label: method,
    holder: (input.bank || '').trim(),
    bankName: (input.bank || '').trim(),
    account: (input.account || '').trim(),
  };
}
