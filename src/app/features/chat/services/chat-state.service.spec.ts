
import { TestBed } from '@angular/core/testing';
import {
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import { ChatStateService } from './chat-state.service';

describe('ChatStateService', () => {
  let service: ChatStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ChatStateService],
    });

    service = TestBed.inject(ChatStateService);
  });

  describe('Conversation creation', () => {
    it('should create a new conversation', () => {
      const conversation = service.createConversation();

      expect(conversation).toBeDefined();
      expect(conversation.id).toBeTruthy();
      expect(conversation.title).toBe('New chat');
      expect(conversation.messages).toEqual([]);
      expect(conversation.createdAt).toBeInstanceOf(Date);
      expect(conversation.updatedAt).toBeInstanceOf(Date);
    });

    it('should add the new conversation to the collection', () => {
      const conversation = service.createConversation();

      expect(service.conversations()).toHaveLength(1);
      expect(service.conversations()[0]).toEqual(conversation);
      expect(service.hasConversations()).toBe(true);
    });

    it('should automatically activate the new conversation', () => {
      const conversation = service.createConversation();

      expect(service.activeConversationId()).toBe(
        conversation.id,
      );

      expect(service.activeConversation()).toEqual(conversation);
    });
  });

  describe('Active conversation switching', () => {
    it('should switch to an existing conversation', () => {
      const first = service.createConversation();
      const second = service.createConversation();

      service.setActiveConversation(first.id);

      expect(service.activeConversationId()).toBe(first.id);
      expect(service.activeConversation()?.id).toBe(first.id);
    });

    it('should set an error for an invalid conversation ID', () => {
      service.createConversation();

      service.setActiveConversation('invalid-id');

      expect(service.error()).toBe('Conversation not found.');
    });
  });

  describe('User message insertion', () => {
    it('should add a user message to the active conversation', () => {
      const conversation = service.createConversation();

      const message = service.sendUserMessage('Hello AI');

      expect(message).not.toBeNull();
      expect(message?.role).toBe('user');
      expect(message?.content).toBe('Hello AI');
      expect(message?.id).toBeTruthy();
      expect(message?.createdAt).toBeInstanceOf(Date);

      expect(service.messages()).toHaveLength(1);
      expect(service.messages()[0]).toEqual(message);
      expect(service.activeConversation()?.id).toBe(
        conversation.id,
      );
    });

    it('should create a conversation when none is active', () => {
      const message = service.sendUserMessage('Start a chat');

      expect(message?.content).toBe('Start a chat');
      expect(service.hasConversations()).toBe(true);
      expect(service.activeConversation()).not.toBeNull();
      expect(service.messages()).toHaveLength(1);
    });

    it('should generate a title from the first user message', () => {
      service.createConversation();

      service.sendUserMessage('How does Angular Signals work?');

      expect(service.activeConversation()?.title).toBe(
        'How does Angular Signals work?',
      );
    });

    it('should not overwrite the title with subsequent messages', () => {
      service.createConversation();

      service.sendUserMessage('First question');
      service.sendUserMessage('Second question');

      expect(service.activeConversation()?.title).toBe(
        'First question',
      );
    });
  });

  describe('Assistant message insertion', () => {
    it('should add an assistant message to the active conversation', () => {
      service.createConversation();

      service.setLoading(true);

      const message = service.addAssistantMessage(
        'Hello! How can I help?',
      );

      expect(message?.role).toBe('assistant');
      expect(message?.content).toBe('Hello! How can I help?');
      expect(service.messages()).toHaveLength(1);
      expect(service.isLoading()).toBe(false);
    });

    it('should return null when no conversation is active', () => {
      const message = service.addAssistantMessage('Hello');

      expect(message).toBeNull();
      expect(service.conversations()).toHaveLength(0);
    });
  });

  describe('Computed message updates', () => {
    it('should update computed messages when a user message is added', () => {
      service.createConversation();

      expect(service.messages()).toHaveLength(0);

      service.sendUserMessage('First message');

      expect(service.messages()).toHaveLength(1);
      expect(service.messages()[0].content).toBe('First message');
    });

    it('should update computed messages when an assistant responds', () => {
      service.createConversation();

      service.sendUserMessage('Hello');
      service.addAssistantMessage('Hi there!');

      expect(service.messages()).toHaveLength(2);
      expect(service.messages()[0].role).toBe('user');
      expect(service.messages()[1].role).toBe('assistant');
    });

    it('should keep messages isolated between conversations', () => {
      const first = service.createConversation();

      service.sendUserMessage('First conversation');

      const second = service.createConversation();

      service.sendUserMessage('Second conversation');

      expect(service.messages()).toHaveLength(1);
      expect(service.messages()[0].content).toBe(
        'Second conversation',
      );

      service.setActiveConversation(first.id);

      expect(service.messages()).toHaveLength(1);
      expect(service.messages()[0].content).toBe(
        'First conversation',
      );

      expect(service.conversations()).toHaveLength(2);
      expect(second.id).not.toBe(first.id);
    });
  });

  describe('Loading and error states', () => {
    it('should update the loading state', () => {
      service.setLoading(true);

      expect(service.isLoading()).toBe(true);

      service.setLoading(false);

      expect(service.isLoading()).toBe(false);
    });

    it('should set an error and stop loading', () => {
      service.setLoading(true);

      service.setError('Something went wrong');

      expect(service.error()).toBe('Something went wrong');
      expect(service.isLoading()).toBe(false);
    });

    it('should clear the error state', () => {
      service.setError('Test error');

      service.clearError();

      expect(service.error()).toBeNull();
    });

    it('should clear conversations and reset state', () => {
      service.createConversation();
      service.setLoading(true);
      service.setError('Test error');

      service.clearConversations();

      expect(service.conversations()).toEqual([]);
      expect(service.activeConversationId()).toBeNull();
      expect(service.activeConversation()).toBeNull();
      expect(service.messages()).toEqual([]);
      expect(service.isLoading()).toBe(false);
      expect(service.error()).toBeNull();
      expect(service.hasConversations()).toBe(false);
    });
  });

  describe('Empty message validation', () => {
    beforeEach(() => {
      service.createConversation();
    });

    it('should reject an empty message', () => {
      const message = service.sendUserMessage('');

      expect(message).toBeNull();
      expect(service.messages()).toHaveLength(0);
    });

    it('should reject a whitespace-only message', () => {
      const message = service.sendUserMessage('   \n  ');

      expect(message).toBeNull();
      expect(service.messages()).toHaveLength(0);
    });

    it('should trim whitespace from a valid message', () => {
      const message = service.sendUserMessage('  Hello AI  ');

      expect(message?.content).toBe('Hello AI');
    });

    it('should reject an empty assistant response', () => {
      const message = service.addAssistantMessage('   ');

      expect(message).toBeNull();
      expect(service.messages()).toHaveLength(0);
    });
  });
});
