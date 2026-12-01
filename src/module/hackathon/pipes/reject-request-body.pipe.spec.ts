import 'reflect-metadata';
import { BadRequestException } from '@nestjs/common';
import { RejectRequestBodyPipe } from './reject-request-body.pipe';

describe('RejectRequestBodyPipe', () => {
  const pipe = new RejectRequestBodyPipe();

  it('allows a request without a body', () => {
    expect(pipe.transform(undefined)).toBeUndefined();
  });

  it.each([null, {}, { userId: 12 }, 'payload', 1, []])(
    'rejects supplied body data',
    (body) => {
      expect(() => pipe.transform(body)).toThrow(BadRequestException);
    },
  );
});
