
import { SessionService } from './session.service';

import { BadRequestException, NotFoundException } from '@nestjs/common';

import { vi, expect, describe, beforeEach, it } from 'vitest';

describe('SessionService', () => {
  let service: SessionService;

  const mockRepository = {
    create: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
  };

  beforeEach(() => {
    service = new SessionService(mockRepository as any);
    vi.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('startSession', () => {
    it('should create a new session and return the first screen', async () => {
      const mockSession = { id: '123', currentScreenId: 'age', answers: {} };
      mockRepository.create.mockResolvedValue(mockSession);

      const result = await service.startSession({ userId: 'user-1' });

      expect(mockRepository.create).toHaveBeenCalledWith({
        userId: 'user-1',
        currentScreenId: 'age',
        answers: {},
      });
      expect(result.id).toBe('123');
      expect((result as any).screen.id).toBe('age');
    });
  });

  describe('getSession', () => {
    it('should throw NotFoundException if session does not exist', async () => {
      mockRepository.findById.mockResolvedValue(null);
      await expect(service.getSession('invalid')).rejects.toThrow(NotFoundException);
    });

    it('should return session with current screen data', async () => {
      const mockSession = { id: '123', currentScreenId: 'weight', answers: { age: 30 } };
      mockRepository.findById.mockResolvedValue(mockSession);

      const result = await service.getSession('123');

      expect(result.id).toBe('123');
      expect((result as any).screen.id).toBe('weight');
      expect((result.answers as any).age).toBe(30);
    });
  });

  describe('submitAnswer', () => {
    it('should throw BadRequestException if session is completed', async () => {
      mockRepository.findById.mockResolvedValue({ id: '123', status: 'COMPLETED' });
      await expect(service.submitAnswer('123', { screenId: 'age', answer: 30 })).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for wrong screen', async () => {
      mockRepository.findById.mockResolvedValue({ id: '123', currentScreenId: 'age' });
      await expect(service.submitAnswer('123', { screenId: 'weight', answer: 80 })).rejects.toThrow(BadRequestException);
    });

    it('should save answer and return next screen', async () => {
      mockRepository.findById.mockResolvedValue({ id: '123', currentScreenId: 'age', answers: {} });
      mockRepository.update.mockResolvedValue({ id: '123', currentScreenId: 'weight', answers: { age: 30 } });

      const result = await service.submitAnswer('123', { screenId: 'age', answer: 30 });

      expect(mockRepository.update).toHaveBeenCalledWith('123', expect.objectContaining({
        answers: { age: 30 },
        currentScreenId: 'weight',
      }));
      expect((result as any).screen.id).toBe('weight');
    });

    it('should handle terminal state transitions (age < 18)', async () => {
      mockRepository.findById.mockResolvedValue({ id: '123', currentScreenId: 'age', answers: {} });
      mockRepository.update.mockResolvedValue({ 
        id: '123', 
        currentScreenId: 'terminal-ineligible-underage', 
        status: 'COMPLETED',
        terminalState: 'ineligible' 
      });

      await service.submitAnswer('123', { screenId: 'age', answer: 17 });

      expect(mockRepository.update).toHaveBeenCalledWith('123', expect.objectContaining({
        status: 'COMPLETED',
        terminalState: 'ineligible',
        currentScreenId: 'terminal-ineligible-underage'
      }));
    });
  });
});
