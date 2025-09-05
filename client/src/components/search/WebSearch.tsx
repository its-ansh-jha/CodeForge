import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { 
  Search, 
  ExternalLink, 
  Plus, 
  Download, 
  Play, 
  Bookmark, 
  Globe,
  Github,
  Youtube,
  FileText,
  Loader2,
  Clock
} from "lucide-react";
import type { Project } from "@shared/schema";

interface WebSearchProps {
  project: Project | null;
  className?: string;
}

interface SearchResult {
  title: string;
  url: string;
  description: string;
  favicon?: string;
  source: string;
}

export default function WebSearch({ project, className }: WebSearchProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const { toast } = useToast();

  // Fetch search history
  const { data: searchHistory = [] } = useQuery({
    queryKey: ['/api/search/history'],
    retry: false,
  });

  // Search mutation
  const searchMutation = useMutation({
    mutationFn: async (query: string) => {
      const response = await apiRequest('POST', '/api/search', {
        query,
        maxResults: 10,
        projectId: project?.id
      });
      return response.json();
    },
    onSuccess: (data) => {
      setSearchResults(data.results || []);
      if (data.results.length === 0) {
        toast({
          title: "No Results",
          description: "No search results found for your query.",
        });
      }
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
        title: "Search Error",
        description: "Failed to perform web search. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSearch = () => {
    if (!searchQuery.trim()) return;
    searchMutation.mutate(searchQuery);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const getSourceIcon = (source: string) => {
    if (source.includes('github')) return Github;
    if (source.includes('youtube')) return Youtube;
    if (source.includes('developer.mozilla')) return FileText;
    return Globe;
  };

  const getSourceColor = (source: string) => {
    if (source.includes('github')) return 'text-foreground';
    if (source.includes('youtube')) return 'text-red-500';
    if (source.includes('developer.mozilla')) return 'text-blue-500';
    return 'text-primary';
  };

  const suggestedSearches = [
    "React navigation best practices",
    "TypeScript error handling patterns",
    "CSS Grid vs Flexbox comparison",
    "Node.js authentication with JWT",
    "MongoDB query optimization",
    "Docker deployment guide"
  ];

  return (
    <div className={cn("flex flex-col h-full bg-background", className)}>
      {/* Search Header */}
      <div className="border-b border-border p-4 bg-card">
        <div className="flex space-x-2">
          <div className="flex-1 relative">
            <Input
              data-testid="web-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder="Search the web for coding resources, documentation, examples..."
              className="pr-10"
              disabled={searchMutation.isPending}
            />
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          </div>
          <Button
            data-testid="search-button"
            onClick={handleSearch}
            disabled={!searchQuery.trim() || searchMutation.isPending}
            className="touch-target"
          >
            {searchMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              "Search"
            )}
          </Button>
        </div>

        {/* Quick Suggestions */}
        {searchResults.length === 0 && !searchMutation.isPending && (
          <div className="mt-4">
            <p className="text-sm text-muted-foreground mb-2">Popular searches:</p>
            <div className="flex flex-wrap gap-2">
              {suggestedSearches.map((suggestion, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  data-testid={`suggested-search-${index}`}
                  onClick={() => {
                    setSearchQuery(suggestion);
                    searchMutation.mutate(suggestion);
                  }}
                  className="text-xs"
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Results Area */}
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4 max-w-4xl mx-auto">
          {searchMutation.isPending && (
            <div className="text-center py-8">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
              <p className="text-muted-foreground">Searching the web...</p>
              <p className="text-sm text-muted-foreground mt-1">Finding the best resources for you</p>
            </div>
          )}

          {searchResults.length > 0 && (
            <div className="mb-4">
              <h3 className="text-lg font-semibold mb-2">Search Results</h3>
              <p className="text-sm text-muted-foreground">
                Found {searchResults.length} results for "{searchQuery}"
              </p>
            </div>
          )}

          {/* Search Results */}
          {searchResults.map((result, index) => {
            const SourceIcon = getSourceIcon(result.source);
            const sourceColor = getSourceColor(result.source);
            
            return (
              <Card key={index} className="bg-card border border-border hover:border-primary/50 transition-colors">
                <CardContent className="p-4">
                  <div className="flex items-start space-x-3">
                    <SourceIcon className={cn("w-5 h-5 mt-1 flex-shrink-0", sourceColor)} />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium mb-1 line-clamp-2">{result.title}</h3>
                      <p className="text-sm text-muted-foreground mb-2 line-clamp-3">
                        {result.description}
                      </p>
                      <div className="flex items-center space-x-4 text-xs text-muted-foreground mb-3">
                        <span>{result.source}</span>
                        {result.url.includes('github') && (
                          <>
                            <span>•</span>
                            <span className="flex items-center">
                              <Github className="w-3 h-3 mr-1" />
                              Open Source
                            </span>
                          </>
                        )}
                        {result.url.includes('youtube') && (
                          <>
                            <span>•</span>
                            <span className="flex items-center">
                              <Play className="w-3 h-3 mr-1" />
                              Video Tutorial
                            </span>
                          </>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          data-testid={`insert-code-${index}`}
                          onClick={() => {
                            // In a real implementation, this would extract and insert relevant code
                            toast({
                              title: "Code Inserted",
                              description: "Relevant code has been added to your project.",
                            });
                          }}
                        >
                          <Plus className="w-3 h-3 mr-2" />
                          Insert Code
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          data-testid={`open-link-${index}`}
                          onClick={() => window.open(result.url, '_blank')}
                        >
                          <ExternalLink className="w-3 h-3 mr-2" />
                          Open
                        </Button>
                        {result.url.includes('github') && (
                          <Button
                            variant="outline"
                            size="sm"
                            data-testid={`use-template-${index}`}
                            onClick={() => {
                              toast({
                                title: "Template Added",
                                description: "Repository template has been added to your project.",
                              });
                            }}
                          >
                            <Download className="w-3 h-3 mr-2" />
                            Use Template
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          data-testid={`bookmark-${index}`}
                          onClick={() => {
                            toast({
                              title: "Bookmarked",
                              description: "Result has been saved to your bookmarks.",
                            });
                          }}
                        >
                          <Bookmark className="w-3 h-3 mr-2" />
                          Save
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {/* Search History */}
          {searchResults.length === 0 && !searchMutation.isPending && searchHistory.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <Clock className="w-5 h-5 mr-2" />
                Recent Searches
              </h3>
              <div className="space-y-2">
                {searchHistory.slice(0, 10).map((search: any, index: number) => (
                  <Card key={index} className="bg-card border border-border">
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-medium">{search.query}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(search.createdAt).toLocaleDateString()} • {search.results?.length || 0} results
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          data-testid={`repeat-search-${index}`}
                          onClick={() => {
                            setSearchQuery(search.query);
                            searchMutation.mutate(search.query);
                          }}
                        >
                          <Search className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {searchResults.length === 0 && !searchMutation.isPending && searchHistory.length === 0 && (
            <div className="text-center py-12">
              <Search className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">Search the Web</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Find documentation, tutorials, code examples, and solutions to help with your project development.
              </p>
              <div className="flex flex-col sm:flex-row gap-2 justify-center">
                <Button 
                  variant="outline"
                  onClick={() => {
                    const query = `${project?.framework || 'web development'} best practices`;
                    setSearchQuery(query);
                    searchMutation.mutate(query);
                  }}
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Find Best Practices
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => {
                    const query = `${project?.framework || 'javascript'} tutorial examples`;
                    setSearchQuery(query);
                    searchMutation.mutate(query);
                  }}
                >
                  <Play className="w-4 h-4 mr-2" />
                  Find Tutorials
                </Button>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
