import { JwtTokenService } from '../../../src/infrastructure/jwt-token-service';

describe('JwtTokenService', () => {
  const tokens = new JwtTokenService('test-secret', 3600);
  const payload = { userId: 'user-1', role: 'admin' as const };

  it('issues a token that verifies back to the same payload', () => {
    const token = tokens.issue(payload);

    expect(tokens.verify(token)).toEqual(payload);
  });

  it('rejects a token that was tampered with', () => {
    const token = tokens.issue(payload);

    expect(tokens.verify(token.slice(0, -2) + 'xx')).toBeNull();
  });

  it('rejects a token signed with another secret', () => {
    const foreignToken = new JwtTokenService('another-secret', 3600).issue(payload);

    expect(tokens.verify(foreignToken)).toBeNull();
  });

  it('rejects an expired token', () => {
    const expiredToken = new JwtTokenService('test-secret', -10).issue(payload);

    expect(tokens.verify(expiredToken)).toBeNull();
  });

  it('rejects text that is not a token at all', () => {
    expect(tokens.verify('not-a-token')).toBeNull();
  });
});
