import { computed, Injectable, signal } from '@angular/core';
import { ChatMessage, Conversation } from '../models/chat.models';

@Injectable({
    providedIn: 'root',
})
export class ChatStateService {
    // Private writable state
    private readonly _conversations = signal<Conversation[]>([]);
    private readonly _activeConversationId = signal<string | null>(null);
    private readonly _isLoading = signal(false);
    private readonly _error = signal<string | null>(null);

    // Public read-only state
    readonly conversations = this._conversations.asReadonly();
    readonly activeConversationId =
        this._activeConversationId.asReadonly();
    readonly isLoading = this._isLoading.asReadonly();
    readonly error = this._error.asReadonly();

    // Derived state
    readonly activeConversation = computed(() =>
        this._conversations().find(
            (conversation) =>
                conversation.id === this._activeConversationId(),
        ) ?? null,
    );

    readonly messages = computed(
        () => this.activeConversation()?.messages ?? [],
    );

    readonly hasConversations = computed(
        () => this._conversations().length > 0,
    );

    // Create a new conversation
    createConversation(): Conversation {
        const now = new Date();

        const conversation: Conversation = {
            id: crypto.randomUUID(),
            title: 'New chat',
            messages: [],
            createdAt: now,
            updatedAt: now,
        };

        this._conversations.update((conversations) => [
            conversation,
            ...conversations,
        ]);

        this._activeConversationId.set(conversation.id);
        this.clearError();

        return conversation;
    }

    // Switch active conversation
    setActiveConversation(id: string): void {
        const exists = this._conversations().some(
            (conversation) => conversation.id === id,
        );

        if (!exists) {
            this.setError('Conversation not found.');
            return;
        }

        this._activeConversationId.set(id);
        this.clearError();
    }

    // Add a user message
    sendUserMessage(content: string): ChatMessage | null {
        const trimmedContent = content.trim();

        if (!trimmedContent) {
            return null;
        }

        const conversation =
            this.activeConversation() ?? this.createConversation();

        const message = this.createMessage('user', trimmedContent);

        this.updateConversation(conversation.id, (current) => ({
            ...current,
            title:
                current.messages.length === 0
                    ? this.generateTitle(trimmedContent)
                    : current.title,
            messages: [...current.messages, message],
            updatedAt: message.createdAt,
        }));

        this.clearError();

        return message;
    }

    // Add an assistant response
    addAssistantMessage(
        content: string,
        conversationId = this._activeConversationId(),
    ): ChatMessage | null {
        if (!conversationId || !content.trim()) {
            return null;
        }

        const message = this.createMessage(
            'assistant',
            content.trim(),
        );

        this.updateConversation(conversationId, (conversation) => ({
            ...conversation,
            messages: [...conversation.messages, message],
            updatedAt: message.createdAt,
        }));

        this._isLoading.set(false);

        return message;
    }

    // Loading state
    setLoading(isLoading: boolean): void {
        this._isLoading.set(isLoading);
    }

    // Error state
    setError(message: string): void {
        this._error.set(message);
        this._isLoading.set(false);
    }

    clearError(): void {
        this._error.set(null);
    }

    // Clear all conversations
    clearConversations(): void {
        this._conversations.set([]);
        this._activeConversationId.set(null);
        this._isLoading.set(false);
        this.clearError();
    }
    // Internal helpers
    private createMessage(
        role: ChatMessage['role'],
        content: string,
    ): ChatMessage {
        return {
            id: crypto.randomUUID(),
            role,
            content,
            createdAt: new Date(),
        };
    }

    private updateConversation(
        id: string,
        updater: (conversation: Conversation) => Conversation,
    ): void {
        this._conversations.update((conversations) =>
            conversations.map((conversation) =>
                conversation.id === id
                    ? updater(conversation)
                    : conversation,
            ),
        );
    }

    private generateTitle(content: string): string {
        const normalized = content.replace(/\s+/g, ' ').trim();

        return normalized.length > 40
            ? `${normalized.slice(0, 40)}...`
            : normalized;
    }
}