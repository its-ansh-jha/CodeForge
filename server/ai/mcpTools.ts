import { storage } from "../storage";
import { aiService } from "./openai";
import { webSearchService } from "./webSearch";

export interface MCPTool {
  name: string;
  description: string;
  inputSchema: any;
  execute: (args: any, context: MCPContext) => Promise<any>;
}

export interface MCPContext {
  userId: string;
  projectId?: string;
  conversationId?: string;
}

export class MCPServer {
  private tools: Map<string, MCPTool> = new Map();

  constructor() {
    this.registerDefaultTools();
  }

  private registerDefaultTools() {
    // File Operations Tool
    this.registerTool({
      name: "file_operations",
      description: "Create, read, update, delete project files",
      inputSchema: {
        type: "object",
        properties: {
          operation: { type: "string", enum: ["create", "read", "update", "delete", "list"] },
          path: { type: "string" },
          content: { type: "string", required: false },
          name: { type: "string", required: false },
          language: { type: "string", required: false },
        },
        required: ["operation"]
      },
      execute: this.executeFileOperation.bind(this)
    });

    // Web Search Tool
    this.registerTool({
      name: "web_search",
      description: "Search the web for information",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string" },
          max_results: { type: "number", default: 5 },
        },
        required: ["query"]
      },
      execute: this.executeWebSearch.bind(this)
    });

    // Code Interpreter Tool
    this.registerTool({
      name: "code_interpreter",
      description: "Generate, analyze, or debug code",
      inputSchema: {
        type: "object",
        properties: {
          action: { type: "string", enum: ["generate", "debug", "analyze", "refactor"] },
          code: { type: "string", required: false },
          language: { type: "string", required: false },
          prompt: { type: "string", required: false },
          error: { type: "string", required: false },
        },
        required: ["action"]
      },
      execute: this.executeCodeInterpreter.bind(this)
    });

    // Project Analysis Tool
    this.registerTool({
      name: "project_analysis",
      description: "Analyze project structure and provide insights",
      inputSchema: {
        type: "object",
        properties: {
          analysis_type: { type: "string", enum: ["full", "framework", "structure", "issues"] },
        },
        required: ["analysis_type"]
      },
      execute: this.executeProjectAnalysis.bind(this)
    });
  }

  registerTool(tool: MCPTool) {
    this.tools.set(tool.name, tool);
  }

  async listTools(): Promise<MCPTool[]> {
    return Array.from(this.tools.values()).map(tool => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
      execute: undefined as any // Don't expose the execute function
    }));
  }

  async executeTool(toolName: string, args: any, context: MCPContext): Promise<any> {
    const tool = this.tools.get(toolName);
    if (!tool) {
      throw new Error(`Unknown tool: ${toolName}`);
    }

    try {
      return await tool.execute(args, context);
    } catch (error) {
      throw new Error(`Tool execution failed: ${error.message}`);
    }
  }

  private async executeFileOperation(args: any, context: MCPContext): Promise<any> {
    if (!context.projectId) {
      throw new Error("Project ID required for file operations");
    }

    const { operation, path, content, name, language } = args;

    switch (operation) {
      case "create":
        if (!path || !name) {
          throw new Error("Path and name required for create operation");
        }
        
        const newFile = await storage.createFile({
          projectId: context.projectId,
          path,
          name,
          content: content || "",
          language: language || "text",
          isDirectory: false,
        });
        
        return {
          success: true,
          file: newFile,
          message: `Created file: ${name}`
        };

      case "read":
        if (!path) {
          throw new Error("Path required for read operation");
        }
        
        const files = await storage.getFilesByProject(context.projectId);
        const file = files.find(f => f.path === path);
        
        if (!file) {
          throw new Error(`File not found: ${path}`);
        }
        
        return {
          success: true,
          file,
          content: file.content
        };

      case "update":
        if (!path) {
          throw new Error("Path required for update operation");
        }
        
        const filesToUpdate = await storage.getFilesByProject(context.projectId);
        const fileToUpdate = filesToUpdate.find(f => f.path === path);
        
        if (!fileToUpdate) {
          throw new Error(`File not found: ${path}`);
        }
        
        const updatedFile = await storage.updateFile(fileToUpdate.id, {
          content,
          language: language || fileToUpdate.language,
        });
        
        return {
          success: true,
          file: updatedFile,
          message: `Updated file: ${path}`
        };

      case "delete":
        if (!path) {
          throw new Error("Path required for delete operation");
        }
        
        const filesToDelete = await storage.getFilesByProject(context.projectId);
        const fileToDelete = filesToDelete.find(f => f.path === path);
        
        if (!fileToDelete) {
          throw new Error(`File not found: ${path}`);
        }
        
        await storage.deleteFile(fileToDelete.id);
        
        return {
          success: true,
          message: `Deleted file: ${path}`
        };

      case "list":
        const projectFiles = await storage.getFilesByProject(context.projectId);
        
        return {
          success: true,
          files: projectFiles.map(f => ({
            id: f.id,
            path: f.path,
            name: f.name,
            language: f.language,
            isDirectory: f.isDirectory,
            updatedAt: f.updatedAt,
          }))
        };

      default:
        throw new Error(`Unknown file operation: ${operation}`);
    }
  }

  private async executeWebSearch(args: any, context: MCPContext): Promise<any> {
    const { query, max_results = 5 } = args;
    
    try {
      const results = await webSearchService.search(query, max_results);
      
      // Save search to history
      await storage.saveWebSearch({
        userId: context.userId,
        projectId: context.projectId,
        query,
        results,
      });
      
      return {
        success: true,
        query,
        results,
        count: results.length
      };
    } catch (error) {
      throw new Error(`Web search failed: ${error.message}`);
    }
  }

  private async executeCodeInterpreter(args: any, context: MCPContext): Promise<any> {
    const { action, code, language = "javascript", prompt, error } = args;

    switch (action) {
      case "generate":
        if (!prompt) {
          throw new Error("Prompt required for code generation");
        }
        
        // Get project context if available
        let projectFiles: any[] = [];
        if (context.projectId) {
          projectFiles = await storage.getFilesByProject(context.projectId);
        }
        
        const generationResult = await aiService.generateCode({
          prompt,
          language,
          files: projectFiles.map(f => ({ name: f.name, content: f.content || "" }))
        });
        
        return {
          success: true,
          action: "generate",
          result: generationResult
        };

      case "debug":
        if (!code || !error) {
          throw new Error("Code and error required for debugging");
        }
        
        const debugResult = await aiService.debugCode(code, error, language);
        
        return {
          success: true,
          action: "debug",
          result: debugResult
        };

      case "analyze":
        if (!code) {
          throw new Error("Code required for analysis");
        }
        
        const analysisResult = await aiService.analyzeProject([
          { name: "code", content: code, language }
        ]);
        
        return {
          success: true,
          action: "analyze",
          result: analysisResult
        };

      case "refactor":
        if (!code) {
          throw new Error("Code required for refactoring");
        }
        
        const refactorResult = await aiService.generateCode({
          prompt: `Refactor this code to improve readability and performance:\n\n${code}`,
          language,
        });
        
        return {
          success: true,
          action: "refactor",
          result: refactorResult
        };

      default:
        throw new Error(`Unknown code interpreter action: ${action}`);
    }
  }

  private async executeProjectAnalysis(args: any, context: MCPContext): Promise<any> {
    if (!context.projectId) {
      throw new Error("Project ID required for project analysis");
    }

    const { analysis_type } = args;
    const projectFiles = await storage.getFilesByProject(context.projectId);
    
    const files = projectFiles.map(f => ({
      name: f.name,
      content: f.content || "",
      language: f.language || "text"
    }));

    const analysis = await aiService.analyzeProject(files);
    
    switch (analysis_type) {
      case "full":
        return {
          success: true,
          analysis_type,
          result: analysis
        };
        
      case "framework":
        return {
          success: true,
          analysis_type,
          result: { framework: analysis.framework }
        };
        
      case "structure":
        return {
          success: true,
          analysis_type,
          result: { structure: analysis.structure }
        };
        
      case "issues":
        return {
          success: true,
          analysis_type,
          result: { issues: analysis.issues }
        };
        
      default:
        throw new Error(`Unknown analysis type: ${analysis_type}`);
    }
  }
}

export const mcpServer = new MCPServer();
