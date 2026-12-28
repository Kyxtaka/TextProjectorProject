import { JwtAuthGuard } from '../../jwt/guard/jwt-auth.guard';
import { Reflector } from '@nestjs/core';
import { ExecutionContext } from '@nestjs/common';

describe('JwtAuthGuard', () => {
  it('allows a route marked as anonymous', () => {
    const reflector = new Reflector();
    const handler = jest.fn();
    const context = {
      getHandler: () => handler,
      getClass: () => Object,
    } as ExecutionContext;
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);

    expect(new JwtAuthGuard(reflector).canActivate(context)).toBe(true);
  });
});
