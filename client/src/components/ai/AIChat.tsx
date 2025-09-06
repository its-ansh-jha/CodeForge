import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { 
  Send, 
  Paperclip, 
  Bot, 
  User, 
  Copy, 
  Plus,
  Code,
  Bug,
  Search,
  Wand2,
  Check,
  Loader2
} from "lucide-react";
import type { Project, AiConversation, AiMessage } from "@shared/schema";

interface AIChatProps {
  project: Project | null;
  className?: string;
}

interface MessageWithMetadata extends AiMessage {
  metadata?: {
    codeBlocks?: { language: string; code: string; filename?: string }[];
    suggestions?: string[];
    actions?: { type: string; data: any }[];
  };
}

export default function AIChat({ project, className }: AIChatProps) {
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch conversations for the project
  const { data: conversations = [] } = useQuery({
    queryKey: ['/api/projects', project?.id, 'conversations'],
    enabled: !!project?.id,
    retry: false,
  });

  // Fetch messages for current conversation
  const { data: messages = [], isLoading: isLoadingMessages } = useQuery({
    queryKey: ['/api/conversations', currentConversationId, 'messages'],
    enabled: !!currentConversationId,
    retry: false,
  });

  // Create conversation mutation
  const createConversationMutation = useMutation({
    mutationFn: async (title: string) => {
      const response = await apiRequest('POST', `/api/projects/${project?.id}/conversations`, {
        title: title || 'New Conversation'
      });
      return response.json();
    },
    onSuccess: (conversation: AiConversation) => {
      setCurrentConversationId(conversation.id);
      queryClient.invalidateQueries({ queryKey: ['/api/projects', project?.id, 'conversations'] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to create conversation",
        variant: "destructive",
      });
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest('POST', `/api/conversations/${currentConversationId}/messages`, {
        content
      });
      return response.json();
    },
    onSuccess: (data) => {
      // Add the new messages directly to the cache instead of invalidating
      queryClient.setQueryData(
        ['/api/conversations', currentConversationId, 'messages'],
        (oldMessages: any[] = []) => {
          // Check if messages already exist to prevent duplicates
          const userMessageExists = oldMessages.some(msg => msg.id === data.userMessage?.id);
          const assistantMessageExists = oldMessages.some(msg => msg.id === data.assistantMessage?.id);
          
          const newMessages = [...oldMessages];
          
          if (data.userMessage && !userMessageExists) {
            newMessages.push(data.userMessage);
          }
          
          if (data.assistantMessage && !assistantMessageExists) {
            newMessages.push(data.assistantMessage);
          }
          
          return newMessages;
        }
      );
      setMessageInput("");
      setIsTyping(false);
    },
    onError: (error: Error) => {
      setIsTyping(false);
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
      });
    },
  });

  // Apply code mutation
  const applyCodeMutation = useMutation({
    mutationFn: async ({ filename, code, language }: { filename: string; code: string; language: string }) => {
      await apiRequest('POST', `/api/projects/${project?.id}/files`, {
        name: filename,
        path: filename,
        content: code,
        language: language,
        isDirectory: false
      });
    },
    onSuccess: () => {
      toast({
        title: "Code Applied",
        description: "Code has been applied to your project successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/projects', project?.id, 'files'] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to apply code",
        variant: "destructive",
      });
    },
  });

  // Create file mutation
  const createFileMutation = useMutation({
    mutationFn: async ({ filename, content, language }: { filename: string; content: string; language: string }) => {
      await apiRequest('POST', `/api/projects/${project?.id}/files`, {
        name: filename,
        path: filename,
        content: content,
        language: language,
        isDirectory: false
      });
    },
    onSuccess: () => {
      toast({
        title: "File Created",
        description: "File has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/projects', project?.id, 'files'] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to create file",
        variant: "destructive",
      });
    },
  });

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Create initial conversation if none exists
  useEffect(() => {
    if (project && conversations.length === 0 && !createConversationMutation.isPending) {
      createConversationMutation.mutate("AI Assistant Chat");
    } else if (conversations.length > 0 && !currentConversationId) {
      setCurrentConversationId(conversations[0].id);
    }
  }, [project, conversations, currentConversationId, createConversationMutation]);

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !currentConversationId || sendMessageMutation.isPending) return;

    const messageToSend = messageInput.trim();
    setMessageInput(""); // Clear input immediately to prevent double-send
    setIsTyping(true);
    sendMessageMutation.mutate(messageToSend);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied",
        description: "Code copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const handleApplyCode = (codeBlock: { language: string; code: string; filename?: string }) => {
    const filename = codeBlock.filename || `new-file.${getExtensionFromLanguage(codeBlock.language)}`;
    applyCodeMutation.mutate({
      filename,
      code: codeBlock.code,
      language: codeBlock.language
    });
  };

  const createFileFromCodeBlock = (codeBlock: { language: string; code: string; filename?: string }) => {
    const filename = codeBlock.filename || `new-file.${getExtensionFromLanguage(codeBlock.language)}`;
    createFileMutation.mutate({
      filename,
      content: codeBlock.code,
      language: codeBlock.language
    });
  };

  const getExtensionFromLanguage = (language: string): string => {
    const extMap: Record<string, string> = {
      javascript: 'js',
      typescript: 'ts',
      jsx: 'jsx',
      tsx: 'tsx',
      python: 'py',
      html: 'html',
      css: 'css',
      json: 'json',
      markdown: 'md',
      yaml: 'yml',
      yml: 'yml',
      xml: 'xml',
      php: 'php',
      ruby: 'rb',
      go: 'go',
      rust: 'rs',
      java: 'java',
      cpp: 'cpp',
      'c++': 'cpp',
      c: 'c',
      bash: 'sh',
      shell: 'sh',
      sql: 'sql',
      dockerfile: 'dockerfile',
      text: 'txt',
      plaintext: 'txt',
    };
    
    // Normalize language name to lowercase
    const normalizedLanguage = language.toLowerCase().trim();
    return extMap[normalizedLanguage] || 'txt';
  };

  const quickActions = [
    {
      icon: Wand2,
      label: "Generate Component",
      prompt: "Create a new React component for this project"
    },
    {
      icon: Bug,
      label: "Debug Code",
      prompt: "Help me debug and fix issues in my code"
    },
    {
      icon: Search,
      label: "Search Web for Help",
      prompt: "Search the web for solutions related to my current project"
    }
  ];

  if (!project) {
    return (
      <div className={cn("flex items-center justify-center bg-background", className)}>
        <div className="text-center">
          <Bot className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No project selected</p>
          <p className="text-sm text-muted-foreground mt-1">Select a project to start chatting with AI</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col h-full bg-background", className)}>
      {/* Messages Area */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4 max-w-4xl mx-auto">
          {/* Welcome Message */}
          {messages.length === 0 && !isLoadingMessages && (
            <Card className="bg-card border border-border">
              <CardContent className="p-4">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-secondary rounded-md flex items-center justify-center flex-shrink-0">
                    <Bot className="w-5 h-5 text-secondary-foreground" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="font-medium">GPT-5 Assistant</span>
                      <Badge variant="secondary" className="bg-chart-1/20 text-chart-1">Online</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">
                      Hello! I'm your AI coding assistant powered by GPT-5. I can help you with code generation, 
                      debugging, refactoring, and project analysis. I have full access to your project files 
                      and can search the web for current information.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {quickActions.map((action, index) => {
                        const Icon = action.icon;
                        return (
                          <Button
                            key={index}
                            variant="outline"
                            size="sm"
                            data-testid={`quick-action-${action.label.toLowerCase().replace(' ', '-')}`}
                            onClick={() => {
                              setMessageInput(action.prompt);
                            }}
                          >
                            <Icon className="w-4 h-4 mr-2" />
                            {action.label}
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Messages */}
          {isLoadingMessages ? (
            <div className="text-center py-8">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Loading conversation...</p>
            </div>
          ) : (
            messages.map((message: MessageWithMetadata) => (
              <div
                key={message.id}
                className={cn(
                  "flex space-x-3",
                  message.role === 'user' ? "justify-end" : "justify-start"
                )}
              >
                {message.role === 'assistant' && (
                  <div className="w-8 h-8 bg-secondary rounded-md flex items-center justify-center flex-shrink-0 mt-1">
                    <Bot className="w-5 h-5 text-secondary-foreground" />
                  </div>
                )}

                <Card className={cn(
                  "max-w-[85%]",
                  message.role === 'user' 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-card border border-border"
                )}>
                  <CardContent className="p-4">
                    <div className="prose prose-sm max-w-none dark:prose-invert">
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    </div>

                    {/* Code Blocks */}
                    {message.metadata?.codeBlocks && message.metadata.codeBlocks.length > 0 && (
                      <div className="mt-3 space-y-3">
                        {message.metadata.codeBlocks.map((block, index) => (
                          <div key={index} className="bg-background border border-border rounded-md overflow-hidden">
                            <div className="flex items-center justify-between px-3 py-2 bg-muted border-b border-border">
                              <div className="flex items-center space-x-2">
                                <Code className="w-4 h-4" />
                                <span className="text-xs font-mono">{block.filename || `code.${getExtensionFromLanguage(block.language)}`}</span>
                                <Badge variant="secondary" className="text-xs">{block.language}</Badge>
                              </div>
                              <div className="flex space-x-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  data-testid={`copy-code-${index}`}
                                  onClick={() => copyToClipboard(block.code)}
                                >
                                  <Copy className="w-3 h-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  data-testid={`apply-code-${index}`}
                                  onClick={() => handleApplyCode(block)}
                                  disabled={applyCodeMutation.isPending}
                                >
                                  {applyCodeMutation.isPending ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Plus className="w-3 h-3" />
                                  )}
                                </Button>
                              </div>
                            </div>
                            <pre className="p-3 text-xs overflow-x-auto">
                              <code>{block.code}</code>
                            </pre>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Suggestions */}
                    {message.metadata?.suggestions && message.metadata.suggestions.length > 0 && (
                      <div className="mt-3">
                        <p className="text-xs text-muted-foreground mb-2">Suggestions:</p>
                        <div className="flex flex-wrap gap-1">
                          {message.metadata.suggestions.map((suggestion, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {suggestion}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {message.role === 'user' && (
                  <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <User className="w-5 h-5 text-accent-foreground" />
                  </div>
                )}
              </div>
            ))
          )}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex space-x-3">
              <div className="w-8 h-8 bg-secondary rounded-md flex items-center justify-center flex-shrink-0">
                <Bot className="w-5 h-5 text-secondary-foreground" />
              </div>
              <Card className="bg-card border border-border">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                    <span className="text-xs text-muted-foreground">GPT-5 is thinking...</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Input Area */}
      <div className="border-t border-border p-4 bg-card">
        <div className="max-w-4xl mx-auto">
          <div className="flex space-x-2">
            <div className="flex-1 relative">
              <Textarea
                data-testid="ai-chat-input"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Ask GPT-5 anything about your project..."
                className="min-h-[44px] max-h-32 resize-none pr-12"
                disabled={sendMessageMutation.isPending}
              />
              <Button 
                variant="ghost" 
                size="sm" 
                className="absolute right-2 top-2 touch-target-lg"
                data-testid="attach-file-button"
              >
                <Paperclip className="w-5 h-5" />
              </Button>
            </div>
            <Button
              data-testid="send-message-button"
              onClick={handleSendMessage}
              disabled={!messageInput.trim() || sendMessageMutation.isPending || !currentConversationId}
              className="touch-target-lg px-4 py-2"
            >
              {sendMessageMutation.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </Button>
          </div>

          <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
            <div className="flex items-center space-x-4">
              <span>Context: {project.name}</span>
              <span>•</span>
              <span>GPT-5 Active</span>
              <span>•</span>
              <span>MCP Tools: 4 connected</span>
            </div>
            <Badge variant="secondary" className="bg-chart-1/20 text-chart-1">
              <div className="w-2 h-2 bg-chart-1 rounded-full mr-1"></div>
              Online
            </Badge>
          </div>
        </div>
      </div>
    </div>
  );
}