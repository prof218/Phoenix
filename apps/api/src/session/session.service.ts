import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { SessionRepository } from './session.repository';
import { StartSessionDto } from './dto/start-session.dto';
import { AnswerDto } from './dto/answer.dto';
import { glp1EligibilityForm, getNextScreenId, computeField, runFinalEvaluation } from '@glp1/shared-types';

@Injectable()
export class SessionService {
  constructor(private readonly sessionRepository: SessionRepository) {}

  async startSession(dto: StartSessionDto) {
    const session = await this.sessionRepository.create({
      userId: dto.userId,
      currentScreenId: glp1EligibilityForm.initialScreenId,
      answers: {},
    });

    const firstScreen = glp1EligibilityForm.screens.find(
      (s) => s.id === glp1EligibilityForm.initialScreenId,
    );

    return {
      ...session,
      screen: firstScreen,
    };
  }

  async getSession(id: string) {
    const session = await this.sessionRepository.findById(id);

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    const currentScreen = glp1EligibilityForm.screens.find(
      (s) => s.id === session.currentScreenId,
    );

    return {
      ...session,
      screen: currentScreen,
    };
  }

  async submitAnswer(id: string, dto: AnswerDto) {
    const session = await this.sessionRepository.findById(id);

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    if (session.status === 'COMPLETED') {
      throw new BadRequestException('Session is already completed');
    }

    const currentScreen = glp1EligibilityForm.screens.find(
      (s) => s.id === session.currentScreenId,
    );

    if (!currentScreen) {
      throw new BadRequestException('Invalid screen state');
    }

    if (dto.screenId !== currentScreen.id) {
      throw new BadRequestException(
        `Expected answer for screen ${currentScreen.id}, got ${dto.screenId}`,
      );
    }

    // Build mutable answers map from the persisted JSON
    const answers: Record<string, any> =
      typeof session.answers === 'object' &&
      session.answers !== null &&
      !Array.isArray(session.answers)
        ? { ...(session.answers as Record<string, any>) }
        : {};

    answers[dto.screenId] = dto.answer;

    // Resolve computed fields (e.g. BMI calculation)
    if (currentScreen.type === 'computed' && currentScreen.computedField) {
      const computed = computeField(currentScreen, answers);
      answers[currentScreen.id] = computed;

      // If this is the final evaluation screen, the computed result is a terminal screen ID
      if (currentScreen.computedField.type === 'evaluation' && typeof computed === 'string') {
        const terminalScreen = glp1EligibilityForm.screens.find(s => s.id === computed);
        const updatedSession = await this.sessionRepository.update(id, {
          answers,
          currentScreenId: computed,
          status: 'COMPLETED',
          terminalState: terminalScreen?.terminalState ?? null,
        });

        return {
          ...updatedSession,
          screen: terminalScreen,
        };
      }
    }

    // Evaluate branching logic to determine the next screen
    const nextScreenId = getNextScreenId(currentScreen, answers);

    let status = session.status;
    let terminalState = session.terminalState;

    if (nextScreenId) {
      const nextScreen = glp1EligibilityForm.screens.find(s => s.id === nextScreenId);
      
      // If next screen is terminal, mark session as completed
      if (nextScreen?.type === 'terminal') {
        status = 'COMPLETED';
        terminalState = nextScreen.terminalState ?? null;
      }

      // If next screen is the evaluation computed screen, auto-process it
      if (nextScreen?.type === 'computed' && nextScreen.computedField?.type === 'evaluation') {
        const evalResult = runFinalEvaluation(answers);
        const termScreen = glp1EligibilityForm.screens.find(s => s.id === evalResult);

        const updatedSession = await this.sessionRepository.update(id, {
          answers,
          currentScreenId: evalResult,
          status: 'COMPLETED',
          terminalState: termScreen?.terminalState ?? null,
        });

        return {
          ...updatedSession,
          screen: termScreen,
        };
      }
    }

    if (!nextScreenId) {
      status = 'COMPLETED';
      if (currentScreen.type === 'terminal') {
        terminalState = currentScreen.terminalState ?? null;
      }
    }

    const updatedSession = await this.sessionRepository.update(id, {
      answers,
      currentScreenId: nextScreenId ?? session.currentScreenId,
      status,
      terminalState,
    });

    const nextScreen = nextScreenId 
      ? glp1EligibilityForm.screens.find(s => s.id === nextScreenId)
      : glp1EligibilityForm.screens.find(s => s.id === session.currentScreenId);

    return {
      ...updatedSession,
      screen: nextScreen,
    };
  }
}
