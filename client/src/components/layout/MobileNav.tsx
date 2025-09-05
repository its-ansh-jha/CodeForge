import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Code, MessageSquare, Search, Terminal } from "lucide-react";

type TabType = 'editor' | 'ai-chat' | 'web-search' | 'terminal';

interface MobileNavProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export default function MobileNav({ activeTab, onTabChange }: MobileNavProps) {
  const tabs = [
    { id: 'editor' as const, icon: Code, label: 'Code' },
    { id: 'ai-chat' as const, icon: MessageSquare, label: 'AI Chat' },
    { id: 'web-search' as const, icon: Search, label: 'Search' },
    { id: 'terminal' as const, icon: Terminal, label: 'Terminal' },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border z-30">
      <div className="flex">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          
          return (
            <Button
              key={tab.id}
              variant="ghost"
              size="sm"
              data-testid={`mobile-tab-${tab.id}`}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "flex-1 flex-col h-14 rounded-none space-y-1 touch-target-lg",
                isActive && "bg-primary/10 text-primary"
              )}
            >
              <Icon className={cn(
                "w-6 h-6",
                isActive && "text-primary",
                tab.id === 'ai-chat' && isActive && "text-secondary"
              )} />
              <span className="text-xs leading-none hidden xs:block">{tab.label}</span>
            </Button>
          );
        })}
      </div>
    </nav>
  );
}
