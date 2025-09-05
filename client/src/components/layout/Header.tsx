import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Menu, Plus, Search, Code, Zap } from "lucide-react";

interface HeaderProps {
  onMenuToggle: () => void;
  onCreateProject: () => void;
  isCreatingProject: boolean;
}

export default function Header({ onMenuToggle, onCreateProject, isCreatingProject }: HeaderProps) {
  const { user } = useAuth();

  const getInitials = (firstName?: string, lastName?: string) => {
    const first = firstName?.charAt(0) || '';
    const last = lastName?.charAt(0) || '';
    return (first + last) || 'U';
  };

  return (
    <header className="bg-card border-b border-border px-4 py-3 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center space-x-2">
        <Button 
          variant="ghost" 
          size="sm"
          data-testid="menu-toggle"
          onClick={onMenuToggle}
          className="touch-target-lg md:hidden p-2"
        >
          <Menu className="w-6 h-6" />
        </Button>
        
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center flex-shrink-0">
            <Code className="w-5 h-5 text-primary-foreground" />
          </div>
          <h1 className="text-lg font-semibold hidden sm:block">CodeCraft AI</h1>
          <h1 className="text-base font-semibold sm:hidden">CodeCraft</h1>
        </div>
      </div>
      
      <div className="hidden md:flex items-center space-x-4">
        <Badge variant="secondary" className="bg-muted">
          <div className="w-2 h-2 bg-chart-1 rounded-full mr-2"></div>
          <span className="text-sm">GPT-5 Connected</span>
        </Badge>
        
        <Button 
          data-testid="create-project-button"
          onClick={onCreateProject}
          disabled={isCreatingProject}
          className="touch-target bg-primary text-primary-foreground hover:opacity-90"
        >
          {isCreatingProject ? (
            <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2" />
          ) : (
            <Plus className="w-4 h-4 mr-2" />
          )}
          New Project
        </Button>
      </div>

      <div className="flex items-center space-x-1">
        <Button 
          variant="ghost" 
          size="sm" 
          data-testid="search-button"
          className="touch-target-lg hidden sm:flex p-2"
        >
          <Search className="w-5 h-5" />
        </Button>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="touch-target-lg p-1" data-testid="user-menu">
              <Avatar className="w-8 h-8 md:w-7 md:h-7">
                <AvatarImage src={user?.profileImageUrl || ''} alt={user?.email || 'User'} />
                <AvatarFallback className="bg-accent text-accent-foreground text-sm">
                  {getInitials(user?.firstName, user?.lastName)}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">
                  {user?.firstName || user?.lastName 
                    ? `${user.firstName || ''} ${user.lastName || ''}`.trim()
                    : 'User'
                  }
                </p>
                <p className="text-xs leading-none text-muted-foreground">
                  {user?.email || 'No email'}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem>
              Help & Support
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              data-testid="logout-button"
              onClick={() => window.location.href = '/api/logout'}
              className="text-destructive"
            >
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
