import { sellerPayoutBody, sellerPayoutErrors } from '../src/lib/sellerPayout';

describe('seller confirmation payout', () => {
  it('rejects an empty bank transfer and accepts a complete one', () => {
    const empty = sellerPayoutErrors({ method: 'Bank transfer' });
    expect(empty.holder).toBeTruthy();
    expect(empty.account).toBeTruthy();
    expect(empty.code).toBeTruthy();
    expect(sellerPayoutErrors({
      method: 'NEFT', holder: 'Ada Obi', bank: 'HDFC Bank', account: '123456789012', account2: '123456789012', code: 'HDFC0001234',
    })).toEqual({});
  });

  it('builds the same payload the API validates', () => {
    expect(sellerPayoutBody({ method: 'UPI', bank: 'Ada Obi', account: 'ada@okbank' })).toEqual({
      method: 'upi', label: 'UPI', holder: 'Ada Obi', upiId: 'ada@okbank',
    });
    expect(sellerPayoutErrors({ method: '' }).method).toBeTruthy();
  });
});
