import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { aiService } from "./ai/openai";
import { mcpServer } from "./ai/mcpTools";
import { webSearchService } from "./ai/webSearch";
import { 
  insertProjectSchema, 
  insertProjectFileSchema, 
  insertAiConversationSchema, 
  insertAiMessageSchema 
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Project routes
  app.get("/api/projects", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const projects = await storage.getProjectsForUser(userId);
      res.json(projects);
    } catch (error) {
      console.error("Error fetching projects:", error);
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });

  app.post("/api/projects", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const projectData = insertProjectSchema.parse({
        ...req.body,
        ownerId: userId,
      });
      
      const project = await storage.createProject(projectData);
      res.json(project);
    } catch (error) {
      console.error("Error creating project:", error);
      res.status(400).json({ message: "Failed to create project", error: error.message });
    }
  });

  app.get("/api/projects/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const projectId = req.params.id;
      
      // Check if user has access to project
      const userRole = await storage.getUserProjectRole(projectId, userId);
      if (!userRole) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const project = await storage.getProject(projectId);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      
      res.json(project);
    } catch (error) {
      console.error("Error fetching project:", error);
      res.status(500).json({ message: "Failed to fetch project" });
    }
  });

  app.put("/api/projects/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const projectId = req.params.id;
      
      // Check if user is owner or editor
      const userRole = await storage.getUserProjectRole(projectId, userId);
      if (!userRole || !['owner', 'editor'].includes(userRole)) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const updates = insertProjectSchema.partial().parse(req.body);
      const project = await storage.updateProject(projectId, updates);
      
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      
      res.json(project);
    } catch (error) {
      console.error("Error updating project:", error);
      res.status(400).json({ message: "Failed to update project", error: error.message });
    }
  });

  app.delete("/api/projects/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const projectId = req.params.id;
      
      // Check if user is owner
      const userRole = await storage.getUserProjectRole(projectId, userId);
      if (userRole !== 'owner') {
        return res.status(403).json({ message: "Only project owner can delete project" });
      }
      
      const success = await storage.deleteProject(projectId);
      if (!success) {
        return res.status(404).json({ message: "Project not found" });
      }
      
      res.json({ message: "Project deleted successfully" });
    } catch (error) {
      console.error("Error deleting project:", error);
      res.status(500).json({ message: "Failed to delete project" });
    }
  });

  // File routes
  app.get("/api/projects/:id/files", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const projectId = req.params.id;
      
      // Check if user has access to project
      const userRole = await storage.getUserProjectRole(projectId, userId);
      if (!userRole) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const files = await storage.getFilesByProject(projectId);
      res.json(files);
    } catch (error) {
      console.error("Error fetching files:", error);
      res.status(500).json({ message: "Failed to fetch files" });
    }
  });

  app.post("/api/projects/:id/files", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const projectId = req.params.id;
      
      // Check if user can edit project
      const userRole = await storage.getUserProjectRole(projectId, userId);
      if (!userRole || !['owner', 'editor'].includes(userRole)) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      // Ensure filename has proper extension if not provided
      const { name, path, content, language } = req.body;
      const fileData = insertProjectFileSchema.parse({
        name: name || path,
        path: path || name,
        content,
        language,
        projectId,
      });
      
      const file = await storage.createFile(fileData);
      res.json(file);
    } catch (error) {
      console.error("Error creating file:", error);
      res.status(400).json({ message: "Failed to create file", error: error.message });
    }
  });

  app.put("/api/files/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const fileId = req.params.id;
      
      const file = await storage.getFile(fileId);
      if (!file) {
        return res.status(404).json({ message: "File not found" });
      }
      
      // Check if user can edit project
      const userRole = await storage.getUserProjectRole(file.projectId, userId);
      if (!userRole || !['owner', 'editor'].includes(userRole)) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const updates = insertProjectFileSchema.partial().parse(req.body);
      const updatedFile = await storage.updateFile(fileId, updates);
      
      res.json(updatedFile);
    } catch (error) {
      console.error("Error updating file:", error);
      res.status(400).json({ message: "Failed to update file", error: error.message });
    }
  });

  app.delete("/api/files/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const fileId = req.params.id;
      
      const file = await storage.getFile(fileId);
      if (!file) {
        return res.status(404).json({ message: "File not found" });
      }
      
      // Check if user can edit project
      const userRole = await storage.getUserProjectRole(file.projectId, userId);
      if (!userRole || !['owner', 'editor'].includes(userRole)) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const success = await storage.deleteFile(fileId);
      res.json({ success, message: success ? "File deleted" : "File not found" });
    } catch (error) {
      console.error("Error deleting file:", error);
      res.status(500).json({ message: "Failed to delete file" });
    }
  });

  // AI Chat routes
  app.get("/api/projects/:id/conversations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const projectId = req.params.id;
      
      // Check if user has access to project
      const userRole = await storage.getUserProjectRole(projectId, userId);
      if (!userRole) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const conversations = await storage.getConversationsForProject(projectId);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  app.post("/api/projects/:id/conversations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const projectId = req.params.id;
      
      // Check if user has access to project
      const userRole = await storage.getUserProjectRole(projectId, userId);
      if (!userRole) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const conversationData = insertAiConversationSchema.parse({
        ...req.body,
        projectId,
        userId,
      });
      
      const conversation = await storage.createConversation(conversationData);
      res.json(conversation);
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(400).json({ message: "Failed to create conversation", error: error.message });
    }
  });

  app.get("/api/conversations/:id/messages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;
      
      const conversation = await storage.getConversation(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      
      // Check if user has access to project
      const userRole = await storage.getUserProjectRole(conversation.projectId, userId);
      if (!userRole) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const messages = await storage.getMessages(conversationId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post("/api/conversations/:id/messages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;
      
      const conversation = await storage.getConversation(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      
      // Check if user has access to project
      const userRole = await storage.getUserProjectRole(conversation.projectId, userId);
      if (!userRole) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const { content } = req.body;
      
      // Save user message
      const userMessage = await storage.addMessage({
        conversationId,
        role: 'user',
        content: content.trim(),
      });
      
      // Get project context for AI
      const files = await storage.getFilesByProject(conversation.projectId);
      const project = await storage.getProject(conversation.projectId);
      
      // Get conversation history
      const messages = await storage.getMessages(conversationId);
      const conversationHistory = messages.slice(-10).map(m => ({ 
        role: m.role, 
        content: m.content 
      }));
      
      // Generate AI response
      const aiResponse = await aiService.chatWithAI({
        message: content,
        conversationHistory,
        projectContext: {
          files: files.map(f => ({
            name: f.name,
            content: f.content || '',
            language: f.language || 'text'
          })),
          framework: project?.framework,
          description: project?.description,
        }
      });
      
      // Save AI message
      const assistantMessage = await storage.addMessage({
        conversationId,
        role: 'assistant',
        content: aiResponse.message || 'Sorry, I encountered an error generating a response.',
        metadata: {
          codeBlocks: aiResponse.codeBlocks || [],
          suggestions: aiResponse.suggestions || [],
          actions: aiResponse.actions || [],
        }
      });
      
      res.json({
        userMessage,
        assistantMessage,
        aiResponse: {
          message: aiResponse.message,
          codeBlocks: aiResponse.codeBlocks || [],
          suggestions: aiResponse.suggestions || [],
          actions: aiResponse.actions || []
        }
      });
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ message: "Failed to send message", error: error.message });
    }
  });

  // MCP Tools routes
  app.get("/api/mcp/tools", isAuthenticated, async (req, res) => {
    try {
      const tools = await mcpServer.listTools();
      res.json(tools);
    } catch (error) {
      console.error("Error listing MCP tools:", error);
      res.status(500).json({ message: "Failed to list MCP tools" });
    }
  });

  app.post("/api/mcp/execute", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { toolName, args, projectId, conversationId } = req.body;
      
      // Check project access if projectId provided
      if (projectId) {
        const userRole = await storage.getUserProjectRole(projectId, userId);
        if (!userRole) {
          return res.status(403).json({ message: "Access denied to project" });
        }
      }
      
      const context = { userId, projectId, conversationId };
      const result = await mcpServer.executeTool(toolName, args, context);
      
      res.json(result);
    } catch (error) {
      console.error("Error executing MCP tool:", error);
      res.status(400).json({ message: "MCP tool execution failed", error: error.message });
    }
  });

  // Web Search routes
  app.post("/api/search", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { query, maxResults = 5, projectId } = req.body;
      
      if (!query) {
        return res.status(400).json({ message: "Query is required" });
      }
      
      // Check project access if projectId provided
      if (projectId) {
        const userRole = await storage.getUserProjectRole(projectId, userId);
        if (!userRole) {
          return res.status(403).json({ message: "Access denied to project" });
        }
      }
      
      const results = await webSearchService.search(query, maxResults);
      
      // Save search to history
      await storage.saveWebSearch({
        userId,
        projectId,
        query,
        results,
      });
      
      res.json({ query, results });
    } catch (error) {
      console.error("Error performing web search:", error);
      res.status(500).json({ message: "Web search failed", error: error.message });
    }
  });

  app.get("/api/search/history", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const projectId = req.query.projectId as string;
      
      // Check project access if projectId provided
      if (projectId) {
        const userRole = await storage.getUserProjectRole(projectId, userId);
        if (!userRole) {
          return res.status(403).json({ message: "Access denied to project" });
        }
      }
      
      const history = await storage.getWebSearchHistory(userId, projectId);
      res.json(history);
    } catch (error) {
      console.error("Error fetching search history:", error);
      res.status(500).json({ message: "Failed to fetch search history" });
    }
  });

  // AI Code generation route
  app.post("/api/ai/generate", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { prompt, language, framework, projectId } = req.body;
      
      if (!prompt) {
        return res.status(400).json({ message: "Prompt is required" });
      }
      
      let files: any[] = [];
      if (projectId) {
        // Check project access
        const userRole = await storage.getUserProjectRole(projectId, userId);
        if (!userRole) {
          return res.status(403).json({ message: "Access denied to project" });
        }
        
        // Get project files for context
        const projectFiles = await storage.getFilesByProject(projectId);
        files = projectFiles.map(f => ({ name: f.name, content: f.content || "" }));
      }
      
      const result = await aiService.generateCode({
        prompt,
        language,
        framework,
        files
      });
      
      res.json(result);
    } catch (error) {
      console.error("Error generating code:", error);
      res.status(500).json({ message: "Code generation failed", error: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
