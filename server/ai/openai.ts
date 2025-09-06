import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || ""
});

export interface CodeGenerationRequest {
  prompt: string;
  language?: string;
  framework?: string;
  context?: string[];
  files?: { name: string; content: string }[];
}

export interface CodeGenerationResponse {
  code: string;
  explanation: string;
  suggestions?: string[];
  files?: { path: string; content: string }[];
}

export interface ChatRequest {
  message: string;
  conversationHistory?: { role: string; content: string }[];
  projectContext?: {
    files: { name: string; content: string; language: string }[];
    framework?: string;
    description?: string;
  };
}

export interface ChatResponse {
  message: string;
  codeBlocks?: { language: string; code: string; filename?: string }[];
  suggestions?: string[];
  actions?: { type: string; data: any }[];
}

export class AIService {
  async generateCode(request: CodeGenerationRequest): Promise<CodeGenerationResponse> {
    try {
      const contextFiles = request.files?.map(f => `File: ${f.name}\n${f.content}`).join('\n\n') || '';
      const contextInfo = request.context?.join('\n') || '';

      const systemPrompt = `You are an expert software developer and code generator. You specialize in ${request.framework || 'modern web development'} using ${request.language || 'JavaScript/TypeScript'}.

Generate high-quality, production-ready code that follows best practices. Always respond with a JSON object containing:
- code: the generated code
- explanation: clear explanation of what the code does
- suggestions: array of improvement suggestions
- files: array of additional files if needed (with path and content)

Consider the provided context files and project structure.`;

      const userPrompt = `${request.prompt}

${contextInfo ? `Context: ${contextInfo}` : ''}
${contextFiles ? `\nExisting Files:\n${contextFiles}` : ''}

Please generate the requested code following best practices and considering the existing codebase.`;

      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');

      return {
        code: result.code || '',
        explanation: result.explanation || '',
        suggestions: result.suggestions || [],
        files: result.files || [],
      };
    } catch (error) {
      console.error('Error generating code:', error);
      throw new Error(`Code generation failed: ${error.message}`);
    }
  }

  async chatWithAI(request: ChatRequest): Promise<ChatResponse> {
    try {
      const systemPrompt = `You are an AI coding assistant powered by GPT-5. You help developers with code generation, debugging, refactoring, and project analysis.

You have access to the full project context and can:
1. Generate and modify code
2. Debug and fix issues
3. Explain code and concepts
4. Provide best practice recommendations
5. Search the web for current information when needed

Always provide helpful, actionable responses. When suggesting code changes, format them clearly and explain the reasoning.

You must respond with JSON containing:
- message: your response text
- codeBlocks: array of code blocks (optional) with structure: { language: string, code: string, filename: string } - ALWAYS provide a meaningful filename with proper extension
- suggestions: array of helpful suggestions (optional)
- actions: array of actionable items (optional) with structure: { type: string, data: any }

When providing code blocks:
1. Always specify the language
2. Always provide a meaningful filename with proper extension (e.g., "components/Button.tsx", "utils/api.js", "styles/main.css")
3. Provide complete, functional code
4. Include helpful comments
5. Follow best practices for the language/framework`;

      const contextInfo = request.projectContext ? 
        `Project Context:
Framework: ${request.projectContext.framework || 'Unknown'}
Description: ${request.projectContext.description || 'No description'}

Files:
${request.projectContext.files.map(f => `${f.name} (${f.language}): ${f.content.slice(0, 500)}...`).join('\n')}` : '';

      const messages: any[] = [
        { role: "system", content: systemPrompt }
      ];

      // Add conversation history
      if (request.conversationHistory) {
        messages.push(...request.conversationHistory.map(msg => ({
          role: msg.role,
          content: msg.content
        })));
      }

      // Add current message with context
      messages.push({
        role: "user",
        content: `${request.message}\n\n${contextInfo}`
      });

      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages,
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');

      return {
        message: result.message || '',
        codeBlocks: result.codeBlocks || [],
        suggestions: result.suggestions || [],
        actions: result.actions || [],
      };
    } catch (error) {
      console.error('Error in AI chat:', error);
      throw new Error(`AI chat failed: ${error.message}`);
    }
  }

  async debugCode(code: string, error: string, language: string = 'javascript'): Promise<{
    diagnosis: string;
    fixedCode: string;
    explanation: string;
  }> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: `You are an expert debugger. Analyze code errors and provide fixes. Respond with JSON containing:
- diagnosis: explanation of the issue
- fixedCode: corrected code
- explanation: step-by-step fix explanation`
          },
          {
            role: "user",
            content: `Debug this ${language} code:

Code:
${code}

Error:
${error}

Please diagnose the issue and provide a fix.`
          }
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');

      return {
        diagnosis: result.diagnosis || '',
        fixedCode: result.fixedCode || code,
        explanation: result.explanation || '',
      };
    } catch (error) {
      console.error('Error debugging code:', error);
      throw new Error(`Code debugging failed: ${error.message}`);
    }
  }

  async analyzeProject(files: { name: string; content: string; language: string }[]): Promise<{
    framework: string;
    structure: string;
    suggestions: string[];
    issues: string[];
  }> {
    try {
      const fileList = files.map(f => `${f.name} (${f.language}): ${f.content.slice(0, 300)}...`).join('\n\n');

      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: `You are a project analyzer. Analyze codebases and provide insights. Respond with JSON containing:
- framework: detected framework/technology
- structure: project structure analysis
- suggestions: improvement recommendations
- issues: potential problems found`
          },
          {
            role: "user",
            content: `Analyze this project:

${fileList}

Please analyze the framework, structure, and provide suggestions.`
          }
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');

      return {
        framework: result.framework || 'unknown',
        structure: result.structure || '',
        suggestions: result.suggestions || [],
        issues: result.issues || [],
      };
    } catch (error) {
      console.error('Error analyzing project:', error);
      throw new Error(`Project analysis failed: ${error.message}`);
    }
  }
}

export const aiService = new AIService();