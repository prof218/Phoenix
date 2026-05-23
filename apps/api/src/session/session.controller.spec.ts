
import { SessionController } from './session.controller';

import { vi, describe, it, expect, beforeEach } from 'vitest';

describe('SessionController', () => {
  let controller: SessionController;

  const mockService = {
    startSession: vi.fn(),
    submitAnswer: vi.fn(),
    getSession: vi.fn(),
  };

  beforeEach(() => {
    controller = new SessionController(mockService as any);
    vi.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('startSession', () => {
    it('should delegate to service.startSession', async () => {
      mockService.startSession.mockResolvedValue({ id: '123' });
      const result = await controller.startSession({ userId: 'user1' });
      expect(mockService.startSession).toHaveBeenCalledWith({ userId: 'user1' });
      expect(result).toEqual({ id: '123' });
    });
  });

  describe('submitAnswer', () => {
    it('should delegate to service.submitAnswer', async () => {
      mockService.submitAnswer.mockResolvedValue({ id: '123' });
      const result = await controller.submitAnswer('123', { screenId: 'age', answer: 25 });
      expect(mockService.submitAnswer).toHaveBeenCalledWith('123', { screenId: 'age', answer: 25 });
      expect(result).toEqual({ id: '123' });
    });
  });

  describe('getSession', () => {
    it('should delegate to service.getSession', async () => {
      mockService.getSession.mockResolvedValue({ id: '123' });
      const result = await controller.getSession('123');
      expect(mockService.getSession).toHaveBeenCalledWith('123');
      expect(result).toEqual({ id: '123' });
    });
  });
});
