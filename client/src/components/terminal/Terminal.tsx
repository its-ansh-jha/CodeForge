import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { 
  Terminal as TerminalIcon, 
  Trash2, 
  Play, 
  Square, 
  RotateCcw,
  Folder,
  Zap
} from "lucide-react";
import type { Project } from "@shared/schema";

interface TerminalProps {
  project: Project | null;
  className?: string;
}

interface TerminalLine {
  id: string;
  type: 'command' | 'output' | 'error' | 'success';
  content: string;
  timestamp: Date;
}

export default function Terminal({ project, className }: TerminalProps) {
  const [currentCommand, setCurrentCommand] = useState("");
  const [history, setHistory] = useState<TerminalLine[]>([]);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isRunning, setIsRunning] = useState(false);
  const [currentDirectory, setCurrentDirectory] = useState("~");
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-focus input and scroll to bottom
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history]);

  // Initialize with welcome message
  useEffect(() => {
    if (project && history.length === 0) {
      const welcomeLines: TerminalLine[] = [
        {
          id: '1',
          type: 'success',
          content: `Welcome to CodeCraft AI Terminal`,
          timestamp: new Date()
        },
        {
          id: '2',
          type: 'output',
          content: `Project: ${project.name}`,
          timestamp: new Date()
        },
        {
          id: '3',
          type: 'output',
          content: `Framework: ${project.framework || 'Unknown'}`,
          timestamp: new Date()
        },
        {
          id: '4',
          type: 'output',
          content: `Type 'help' for available commands`,
          timestamp: new Date()
        }
      ];
      setHistory(welcomeLines);
      setCurrentDirectory(`~/${project.name}`);
    }
  }, [project, history.length]);

  const addToHistory = (line: Omit<TerminalLine, 'id' | 'timestamp'>) => {
    const newLine: TerminalLine = {
      ...line,
      id: Date.now().toString(),
      timestamp: new Date()
    };
    setHistory(prev => [...prev, newLine]);
  };

  const simulateCommand = async (command: string): Promise<void> => {
    const cmd = command.trim().toLowerCase();
    const args = cmd.split(' ');
    const baseCmd = args[0];

    // Add command to history
    addToHistory({
      type: 'command',
      content: `${currentDirectory}$ ${command}`
    });

    // Simulate processing delay
    setIsRunning(true);
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));
    setIsRunning(false);

    switch (baseCmd) {
      case 'help':
        addToHistory({
          type: 'output',
          content: `Available commands:
  help          - Show this help message
  ls            - List files and directories
  cd <dir>      - Change directory
  pwd           - Print working directory
  clear         - Clear terminal
  npm install   - Install dependencies
  npm start     - Start development server
  npm run build - Build project
  npm test      - Run tests
  git status    - Show git status
  git add .     - Add all files to git
  git commit    - Commit changes
  code <file>   - Open file in editor`
        });
        break;

      case 'ls':
        const files = project?.framework === 'react' 
          ? ['src/', 'public/', 'package.json', 'README.md', 'node_modules/']
          : ['index.html', 'style.css', 'script.js', 'README.md'];
        addToHistory({
          type: 'output',
          content: files.join('  ')
        });
        break;

      case 'pwd':
        addToHistory({
          type: 'output',
          content: currentDirectory
        });
        break;

      case 'cd':
        const newDir = args[1] || '~';
        setCurrentDirectory(newDir === '..' ? '~' : `~/${newDir}`);
        break;

      case 'clear':
        setHistory([]);
        return;

      case 'npm':
        const npmCmd = args[1];
        switch (npmCmd) {
          case 'install':
            addToHistory({
              type: 'output',
              content: 'Installing dependencies...'
            });
            await new Promise(resolve => setTimeout(resolve, 2000));
            addToHistory({
              type: 'success',
              content: '✓ Dependencies installed successfully'
            });
            break;
          case 'start':
            addToHistory({
              type: 'output',
              content: 'Starting development server...'
            });
            await new Promise(resolve => setTimeout(resolve, 1500));
            addToHistory({
              type: 'success',
              content: '✓ Development server running on http://localhost:3000'
            });
            break;
          case 'run':
            if (args[2] === 'build') {
              addToHistory({
                type: 'output',
                content: 'Building project...'
              });
              await new Promise(resolve => setTimeout(resolve, 3000));
              addToHistory({
                type: 'success',
                content: '✓ Build completed successfully'
              });
            }
            break;
          case 'test':
            addToHistory({
              type: 'output',
              content: 'Running tests...'
            });
            await new Promise(resolve => setTimeout(resolve, 2000));
            addToHistory({
              type: 'success',
              content: '✓ All tests passed'
            });
            break;
          default:
            addToHistory({
              type: 'error',
              content: `Unknown npm command: ${npmCmd}`
            });
        }
        break;

      case 'git':
        const gitCmd = args[1];
        switch (gitCmd) {
          case 'status':
            addToHistory({
              type: 'output',
              content: `On branch main
Your branch is up to date with 'origin/main'.

Changes not staged for commit:
  modified:   src/App.js
  modified:   src/index.css

Untracked files:
  src/components/NewComponent.js`
            });
            break;
          case 'add':
            addToHistory({
              type: 'success',
              content: '✓ Changes added to staging area'
            });
            break;
          case 'commit':
            addToHistory({
              type: 'success',
              content: '✓ Changes committed successfully'
            });
            break;
          default:
            addToHistory({
              type: 'error',
              content: `Unknown git command: ${gitCmd}`
            });
        }
        break;

      case 'code':
        const fileName = args[1];
        if (fileName) {
          addToHistory({
            type: 'success',
            content: `✓ Opening ${fileName} in editor`
          });
        } else {
          addToHistory({
            type: 'error',
            content: 'Please specify a file to open'
          });
        }
        break;

      case '':
        // Empty command, just show prompt again
        break;

      default:
        addToHistory({
          type: 'error',
          content: `Command not found: ${baseCmd}. Type 'help' for available commands.`
        });
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!currentCommand.trim() || isRunning) return;

    const command = currentCommand;
    setCurrentCommand("");
    setCommandHistory(prev => [...prev, command]);
    setHistoryIndex(-1);

    await simulateCommand(command);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (historyIndex < commandHistory.length - 1) {
        const newIndex = historyIndex + 1;
        setHistoryIndex(newIndex);
        setCurrentCommand(commandHistory[commandHistory.length - 1 - newIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        setCurrentCommand(commandHistory[commandHistory.length - 1 - newIndex]);
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setCurrentCommand("");
      }
    }
  };

  const clearTerminal = () => {
    setHistory([]);
  };

  const quickCommands = [
    { label: "Install", command: "npm install", icon: Play },
    { label: "Start", command: "npm start", icon: Zap },
    { label: "Build", command: "npm run build", icon: Folder },
    { label: "Test", command: "npm test", icon: TerminalIcon },
  ];

  if (!project) {
    return (
      <div className={cn("flex items-center justify-center bg-background", className)}>
        <div className="text-center">
          <TerminalIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No project selected</p>
          <p className="text-sm text-muted-foreground mt-1">Select a project to use the terminal</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col h-full bg-background font-mono", className)}>
      {/* Terminal Header */}
      <div className="border-b border-border px-4 py-2 flex items-center justify-between bg-card">
        <div className="flex items-center space-x-2">
          <TerminalIcon className="w-4 h-4" />
          <span className="text-sm font-medium font-sans">Terminal</span>
          <Badge variant="secondary" className="bg-chart-1/20 text-chart-1">
            {project.name}
          </Badge>
        </div>
        
        <div className="flex items-center space-x-2">
          {/* Quick Command Buttons */}
          <div className="hidden md:flex items-center space-x-1">
            {quickCommands.map((cmd, index) => {
              const Icon = cmd.icon;
              return (
                <Button
                  key={index}
                  variant="ghost"
                  size="sm"
                  data-testid={`quick-command-${cmd.label.toLowerCase()}`}
                  onClick={() => {
                    setCurrentCommand(cmd.command);
                    handleSubmit();
                  }}
                  disabled={isRunning}
                  className="text-xs"
                >
                  <Icon className="w-3 h-3 mr-1" />
                  {cmd.label}
                </Button>
              );
            })}
          </div>
          
          <Button 
            variant="ghost" 
            size="sm"
            data-testid="clear-terminal"
            onClick={clearTerminal}
            className="touch-target"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Terminal Content */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-1 text-sm">
          {history.map((line) => (
            <div
              key={line.id}
              className={cn(
                "font-mono whitespace-pre-wrap",
                line.type === 'command' && "text-chart-1",
                line.type === 'output' && "text-muted-foreground",
                line.type === 'error' && "text-destructive",
                line.type === 'success' && "text-chart-1"
              )}
              data-testid={`terminal-line-${line.type}`}
            >
              {line.content}
            </div>
          ))}
          
          {isRunning && (
            <div className="flex items-center space-x-2 text-muted-foreground">
              <div className="flex space-x-1">
                <div className="w-1 h-1 bg-current rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-1 h-1 bg-current rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-1 h-1 bg-current rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
              <span className="text-xs">Processing...</span>
            </div>
          )}
          
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      {/* Terminal Input */}
      <div className="border-t border-border p-4 bg-card">
        <form onSubmit={handleSubmit} className="flex items-center space-x-2">
          <span className="text-chart-1 text-sm font-mono shrink-0">
            {currentDirectory}$
          </span>
          <Input
            ref={inputRef}
            data-testid="terminal-input"
            value={currentCommand}
            onChange={(e) => setCurrentCommand(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter command..."
            className="flex-1 bg-transparent border-none shadow-none focus-visible:ring-0 font-mono text-sm"
            disabled={isRunning}
            autoComplete="off"
          />
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            data-testid="execute-command"
            disabled={!currentCommand.trim() || isRunning}
            className="touch-target"
          >
            {isRunning ? (
              <Square className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4" />
            )}
          </Button>
        </form>
        
        <div className="mt-2 text-xs text-muted-foreground">
          Use ↑/↓ arrows for command history • Type 'help' for available commands
        </div>
      </div>
    </div>
  );
}
